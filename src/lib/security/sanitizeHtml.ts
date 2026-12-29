import { fromHtml } from 'hast-util-from-html';
import { toHtml } from 'hast-util-to-html';

/**
 * Lọc HTML/SVG do AI, giáo viên hay tài liệu nhập sinh ra trước khi render vào trang.
 * Lọc trên cây đã parse theo chuẩn HTML5 (parse5, cùng thuật toán với trình duyệt) nên không bị lừa
 * bởi hoa/thường, entity hay ký tự điều khiển như khi lọc bằng regex.
 */

type Root = ReturnType<typeof fromHtml>;
type Element = Extract<Root['children'][number], { type: 'element' }>;
type Node = Root['children'][number];

/** Bỏ cả cây con: chạy được mã, nhúng tài liệu khác, đổi cách trang nạp tài nguyên, hoặc là vùng raw text dễ gây mXSS. */
const DROPPED_TAGS = new Set([
  'script', 'iframe', 'frame', 'frameset', 'object', 'embed', 'applet', 'portal', 'fencedframe',
  'base', 'link', 'meta', 'noscript', 'template', 'xmp', 'noembed', 'noframes', 'plaintext',
]);
/** Bỏ vỏ, giữ nội dung: form trong nội dung có thể gửi dữ liệu ra ngoài khi bấm. */
const UNWRAPPED_TAGS = new Set(['form']);
const ANIMATION_TAGS = new Set(['animate', 'set', 'animatemotion', 'animatetransform']);
/** Tên thuộc tính (dạng property của hast, viết thường) chứa URL. */
const URL_PROPERTIES = new Set([
  'href', 'xlinkhref', 'src', 'srcset', 'action', 'formaction', 'poster', 'background', 'data',
  'cite', 'longdesc', 'ping', 'codebase', 'manifest', 'lowsrc', 'dynsrc',
]);

const compact = (value: string): string => value.replace(/[\u0000-\u0020\u007f-\u009f]/g, '');
const hasScriptScheme = (value: string): boolean => /(?:java|vb|live)script:|data:text\/html/i.test(compact(value));

const isSafeUrl = (value: string): boolean => {
  const url = compact(value);
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(url)?.[1]?.toLowerCase();
  // Không có scheme = đường dẫn tương đối hoặc #neo.
  if (!scheme) return true;
  if (['http', 'https', 'mailto', 'tel', 'blob'].includes(scheme)) return true;
  return scheme === 'data' && /^data:image\/(?:png|jpe?g|gif|webp|bmp|svg\+xml)[;,]/i.test(url);
};

const stringValues = (value: unknown): string[] => (Array.isArray(value) ? value : [value])
  .filter((item): item is string => typeof item === 'string');

const cleanProperties = (node: Element): void => {
  const tag = node.tagName.toLowerCase();
  const kept: Element['properties'] = {};
  for (const [name, value] of Object.entries(node.properties || {})) {
    const key = name.toLowerCase();
    if (key.startsWith('on') || key === 'srcdoc') continue;
    const values = stringValues(value);
    if (values.some(hasScriptScheme)) continue;
    if (URL_PROPERTIES.has(key) && !values.every(isSafeUrl)) continue;
    // <use> chỉ được trỏ vào phần tử trong cùng SVG.
    if (tag === 'use' && (key === 'href' || key === 'xlinkhref') && !values.every(item => item.trim().startsWith('#'))) continue;
    kept[name] = value;
  }
  node.properties = kept;
};

const isDangerousAnimation = (node: Element): boolean => ANIMATION_TAGS.has(node.tagName.toLowerCase())
  && /href|^on/i.test(String(node.properties?.attributeName ?? ''));

// <style> trong SVG/MathML được parse như phần tử thường; chữ chứa "<" sẽ thành thẻ thật khi trình duyệt parse lại (mXSS).
const isUnsafeStyle = (node: Element): boolean => node.tagName.toLowerCase() === 'style'
  && node.children.some(child => child.type !== 'text' || child.value.includes('<'));

const cleanChildren = (parent: Root | Element): void => {
  const next: Node[] = [];
  for (const child of parent.children as Node[]) {
    if (child.type === 'comment' || child.type === 'doctype') continue;
    if (child.type !== 'element') {
      next.push(child);
      continue;
    }
    const tag = child.tagName.toLowerCase();
    if (DROPPED_TAGS.has(tag) || isDangerousAnimation(child) || isUnsafeStyle(child)) continue;
    cleanProperties(child);
    cleanChildren(child);
    if (UNWRAPPED_TAGS.has(tag)) next.push(...(child.children as Node[]));
    else next.push(child);
  }
  parent.children = next as typeof parent.children;
};

/** Lọc cây hast tại chỗ (dùng chung cho chuỗi HTML và pipeline react-markdown). */
export const sanitizeHastTree = (tree: Root): void => cleanChildren(tree);

/**
 * Plugin rehype đặt NGAY SAU `rehype-raw`: HTML thô trong markdown (AI sinh, tài liệu nhập) bị lọc
 * trước khi React dựng. KaTeX chạy sau nên công thức không bị ảnh hưởng.
 */
export const rehypeStripUnsafeHtml = () => (tree: Root): void => sanitizeHastTree(tree);

const MAX_PASSES = 3;

/**
 * Trả HTML an toàn để đưa vào `dangerouslySetInnerHTML`. Lặp parse → lọc → serialize tới khi ổn định để
 * kết quả parse lại ra đúng cây đã lọc; không ổn định sau vài lượt thì trả rỗng (đóng an toàn).
 */
export const sanitizeHtml = (html: string): string => {
  let current = html;
  for (let pass = 0; pass < MAX_PASSES; pass += 1) {
    const tree = fromHtml(current, { fragment: true });
    sanitizeHastTree(tree);
    const next = toHtml(tree);
    if (next === current) return next;
    current = next;
  }
  return '';
};

/**
 * SVG nhúng trực tiếp (Kroki, AI, TikZ). Bỏ phần mở đầu `<?xml …?>`/comment, lọc như HTML và chỉ nhận khi
 * kết quả đúng là một khối `<svg>…</svg>`; ngược lại trả rỗng.
 */
export const sanitizeSvgMarkup = (svg: string): string => {
  const clean = sanitizeHtml(svg).trim();
  return /^<svg[\s>]/i.test(clean) && /<\/svg>$/i.test(clean) ? clean : '';
};
