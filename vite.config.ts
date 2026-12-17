import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig, loadEnv} from 'vite';

export default defineConfig(({mode, command}) => {
  const env = loadEnv(mode, '.', '');
  const apiTarget = env.VITE_API_TARGET || 'https://giaoandewey.vercel.app';
  const productionProxy = new URL(apiTarget).hostname === 'giaoandewey.vercel.app';
  return {
    plugins: [react(), tailwindcss(), ...(command === 'serve' && productionProxy ? [{
      name: 'production-api-warning',
      configureServer() { console.warn('CẢNH BÁO: /api trên localhost đang gọi production giaoandewey.vercel.app. Thao tác lưu/nộp/chấm sẽ tác động dữ liệu thật. Đổi VITE_API_TARGET để dùng backend thử nghiệm.'); },
      transformIndexHtml(html: string) {
        const banner = '<div role="alert" style="display:flex;align-items:center;justify-content:center;gap:8px;padding:7px 14px;background:linear-gradient(90deg,#fff7ed,#fffbeb 55%,#fff7ed);border-bottom:1px solid #fed7aa;color:#9a3412;font:600 12px/1.5 \'Be Vietnam Pro\',system-ui,-apple-system,sans-serif;text-align:center"><span aria-hidden="true" style="display:inline-flex;width:18px;height:18px;align-items:center;justify-content:center;border-radius:999px;background:#ffedd5;color:#c2410c;font-size:11px">!</span><span>Localhost đang gọi API production — thao tác lưu, nộp hoặc chấm sẽ tác động dữ liệu thật.</span></div>';
        return html.replace('<body>', '<body>' + banner);
      },
    }] : [])],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      // Dev-only: Vite không serve các Vercel Function trong api/ → proxy sang production
      // để các endpoint (exam, adaptive-progress, export-lesson...) hoạt động khi chạy
      // localhost (E2E, demo mode).
      proxy: {
        '/api': {
          target: apiTarget,
          changeOrigin: true,
        },
      },
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks: {
            'firebase': ['firebase/app', 'firebase/auth', 'firebase/firestore'],
            'pdf-export': ['html2pdf.js'],
            'pptx': ['pptxgenjs'],
            'katex': ['katex'],
            'pdfjs': ['pdfjs-dist'],
            'markdown': ['marked', 'react-markdown', 'remark-gfm', 'remark-math', 'rehype-katex', 'rehype-raw'],
            'motion': ['motion/react', 'framer-motion'],
            'docx-export': ['docx', 'jszip'],
            'diagram': ['pako'],
            'react-vendor': ['react', 'react-dom', 'react-router-dom'],
            'lucide': ['lucide-react'],
            'ai-sdks': ['@google/genai', '@anthropic-ai/sdk', 'openai'],
            'ui-vendor': ['sweetalert2', '@uiw/react-md-editor'],
            'export-utils': ['html2canvas-pro', 'jspdf', 'xlsx', 'mammoth'],
            'charting': ['recharts'],
            'three': ['three']
          },
        },
      },
    },
  };
});
