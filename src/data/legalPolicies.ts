export const COMPANY = {
  name: 'CÔNG TY TNHH NEXTGEN EDUCATION',
  address: 'Tòa G3, Vinhomes Green Bay Mễ Trì, phường Đại Mỗ, Hà Nội',
  hotlines: ['094.324.6678', '039.487.2139'],
  email: 'maxgenglobaleducation@gmail.com',
  hours: 'Thứ 2 – Chủ nhật: 08:00 – 21:00',
};

export interface LegalSection {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
}

export interface LegalPolicy {
  slug: string;
  title: string;
  summary: string;
  updated: string;
  body: string[];
  sections: LegalSection[];
}

const UPDATED = '17/12/2026';

export const LEGAL_POLICIES: readonly LegalPolicy[] = [
  {
    slug: 'dieu-khoan', title: 'Điều khoản sử dụng và điều kiện giao dịch chung', updated: UPDATED,
    summary: 'Quy định chung khi giáo viên, học sinh và phụ huynh sử dụng SmartPlanAI.',
    body: [
      'SmartPlanAI là phần mềm hỗ trợ giáo viên soạn giáo án, tạo đề, chấm bài và quản lý lớp học. Khi tạo tài khoản hoặc dùng thử, người dùng đồng ý với các điều khoản này.',
      'Điều khoản áp dụng cho mọi vai trò truy cập hệ thống: giáo viên, học sinh, phụ huynh và khách dùng thử.',
    ],
    sections: [
      {
        heading: '1. Phạm vi dịch vụ',
        bullets: [
          'Dịch vụ được cung cấp dưới dạng phần mềm web, không cần cài đặt; một số tính năng có thể thay đổi theo gói hoặc hạn mức.',
          'Tính năng AI tạo bản nháp, gợi ý và chấm sơ bộ; giáo viên là người duyệt cuối cùng trước khi dùng chính thức.',
          'Khách dùng thử có thể bị giới hạn số lượt, thời gian lưu và tính năng so với tài khoản giáo viên.',
        ],
      },
      {
        heading: '2. Tài khoản và phân quyền',
        bullets: [
          'Giáo viên đăng nhập bằng Google đã xác minh email. Mỗi người dùng một tài khoản, không chia sẻ khoá AI hoặc mã PIN lớp.',
          'Học sinh và phụ huynh truy cập bằng mã lớp, mã PIN hoặc phiên do giáo viên cấp; giáo viên có thể thu hồi quyền bất cứ lúc nào.',
          'Người dùng chịu trách nhiệm về thao tác phát sinh từ phiên đang mở trên thiết bị của mình.',
        ],
      },
      {
        heading: '3. Nội dung tải lên và quyền sử dụng',
        bullets: [
          'Người dùng cam kết có quyền với giáo án, đề thi, bài làm, hình ảnh và thông tin học sinh tải lên.',
          'Nội dung của người dùng vẫn thuộc về người dùng; đơn vị vận hành chỉ xử lý để cung cấp dịch vụ, sao lưu và khắc phục sự cố.',
          'Nội dung có thể được chuyển tới nhà cung cấp AI đã chọn để xử lý theo yêu cầu của người dùng.',
        ],
      },
      {
        heading: '4. Điều kiện giao dịch chung',
        bullets: [
          'Tính năng dùng khoá chung miễn phí trong hạn mức; vượt hạn mức cần dùng khoá AI riêng hoặc nạp ví web.',
          'Giá và phí dịch vụ được công bố trước khi nạp hoặc tiêu; giao dịch phát sinh khi người dùng bấm xác nhận.',
          'Dịch vụ không tự động gia hạn gói trừ khi có thông báo riêng trên trang thanh toán.',
        ],
      },
      {
        heading: '5. Tạm ngưng và chấm dứt',
        bullets: [
          'Dịch vụ có thể tạm ngừng để bảo trì, nâng cấp hoặc xử lý sự cố; thời gian bảo trì dài sẽ được thông báo khi có thể.',
          'Tài khoản vi phạm điều khoản, gian lận hạn mức hoặc không thanh toán có thể bị tạm khoá hoặc chấm dứt.',
          'Điều khoản có thể cập nhật; bản mới có hiệu lực khi đăng tại trang này và ghi ngày cập nhật.',
        ],
      },
    ],
  },
  {
    slug: 'bao-mat', title: 'Chính sách bảo mật', updated: UPDATED,
    summary: 'Dữ liệu nào được lưu, ở đâu, ai đọc được và người dùng kiểm soát thế nào.',
    body: [
      'SmartPlanAI chỉ thu thập dữ liệu cần thiết để vận hành lớp học và các tính năng AI. Chính sách này mô tả cách dữ liệu được xử lý.',
      'Đơn vị vận hành là bên kiểm soát dữ liệu; nhà cung cấp hạ tầng và nhà cung cấp AI là bên xử lý theo hợp đồng hoặc điều khoản dịch vụ.',
    ],
    sections: [
      {
        heading: '1. Dữ liệu thu thập',
        bullets: [
          'Dữ liệu tài khoản: email Google, tên hiển thị, UID Firebase, vai trò và cấu hình giao diện.',
          'Dữ liệu giảng dạy: giáo án, đề thi, ma trận, bài nộp, ảnh bài làm, điểm, nhận xét, thông tin lớp và học sinh do giáo viên nhập.',
          'Dữ liệu kỹ thuật: mã lỗi, thời điểm, loại thiết bị, nhật ký dùng AI và mã giao dịch ví. Không lưu mật khẩu Google hoặc nội dung thẻ ngân hàng.',
        ],
      },
      {
        heading: '2. Mục đích và căn cứ xử lý',
        bullets: [
          'Đăng nhập, phân quyền, đồng bộ bài học và cung cấp đúng phạm vi lớp cho từng vai trò.',
          'Chạy tính năng AI theo yêu cầu, chấm bài, đối soát hạn mức và xử lý khiếu nại.',
          'Thực hiện nghĩa vụ kế toán, bảo mật và phòng chống lạm dụng.',
        ],
      },
      {
        heading: '3. Lưu trữ và bảo vệ',
        bullets: [
          'Dữ liệu nằm trên Firebase của dự án; Firestore Rules và Storage Rules giới hạn quyền theo UID, lớp và vai trò.',
          'Ảnh bài làm nằm trong vùng lưu trữ riêng; học sinh và phụ huynh chỉ mở được qua phiên/PIN hợp lệ, giáo viên có thể thu hồi.',
          'Khoá AI cá nhân mặc định lưu trên trình duyệt; khi giáo viên chủ động lưu cấu hình, khoá được bảo vệ theo tài khoản.',
          'Dữ liệu được sao lưu theo hạ tầng Firebase; bản sao lưu có thể tồn tại thêm một thời gian ngắn sau khi xoá.',
        ],
      },
      {
        heading: '4. Chia sẻ với bên thứ ba',
        bullets: [
          'Chỉ phần nội dung cần xử lý được gửi tới nhà cung cấp AI đã chọn (Gemini, Claude, OpenAI, Grok hoặc DeepSeek).',
          'Hạ tầng Firebase và Vercel xử lý lưu trữ, xác thực và phân phối ứng dụng theo điều khoản của họ.',
          'Đơn vị vận hành không bán dữ liệu và không dùng bài làm của học sinh cho quảng cáo.',
        ],
      },
      {
        heading: '5. Thời hạn và quyền của người dùng',
        bullets: [
          'Dữ liệu được giữ trong thời gian tài khoản hoạt động và một khoảng hợp lý sau đó để khôi phục hoặc đối soát.',
          'Giáo viên có thể xoá lớp, bài, thu hồi PIN, đổi khoá và xoá tệp do mình tải lên.',
          'Người dùng có thể yêu cầu xem, sửa hoặc xoá dữ liệu bằng email liên hệ kèm email tài khoản và mô tả phạm vi.',
        ],
      },
      {
        heading: '6. Cookie và bộ nhớ trình duyệt',
        bullets: [
          'Ứng dụng dùng localStorage để giữ phiên, giao diện, bản nháp và cấu hình AI trên thiết bị.',
          'Xoá dữ liệu trình duyệt có thể đăng xuất hoặc mất bản nháp chưa lưu; dữ liệu đã đồng bộ vẫn còn trên tài khoản.',
          'Hiện chưa dùng cookie quảng cáo của bên thứ ba.',
        ],
      },
    ],
  },
  {
    slug: 'khieu-nai', title: 'Chính sách khiếu nại', updated: UPDATED,
    summary: 'Quy trình tiếp nhận, thời hạn và cách xem xét lại khiếu nại.',
    body: [
      'Người dùng có quyền khiếu nại về chất lượng dịch vụ, dữ liệu, điểm số hoặc thanh toán. Mọi khiếu nại được ghi nhận và trả kết quả bằng văn bản điện tử.',
      'Việc gửi khiếu nại không làm gián đoạn quyền truy cập còn hiệu lực, trừ khi cần tạm khoá để điều tra gian lận.',
    ],
    sections: [
      {
        heading: '1. Kênh tiếp nhận',
        bullets: [
          'Email hỗ trợ hoặc hotline tại chân trang và trang Liên hệ là kênh chính thức.',
          'Nội dung cần có email tài khoản, mã lớp (nếu có), thời điểm, mô tả sự việc và bằng chứng kèm theo.',
          'Khiếu nại ẩn danh được tiếp nhận nhưng thời gian xác minh có thể dài hơn.',
        ],
      },
      {
        heading: '2. Thời hạn xử lý',
        bullets: [
          'Phản hồi tiếp nhận trong 24 giờ làm việc.',
          'Khiếu nại thông thường được giải quyết trong tối đa 07 ngày làm việc; vụ việc cần đối soát thanh toán hoặc nhà cung cấp AI có thể lâu hơn và được thông báo mốc mới.',
          'Thời gian chờ người dùng bổ sung thông tin không tính vào thời hạn xử lý.',
        ],
      },
      {
        heading: '3. Cách xử lý theo loại việc',
        bullets: [
          'Khiếu nại điểm/bài chấm: đối chiếu bài nộp, ảnh gốc, rubric và lịch sử sửa; giáo viên quyết định điểm cuối.',
          'Khiếu nại dữ liệu: kiểm tra nhật ký truy cập, phạm vi chia sẻ và thực hiện thu hồi hoặc khôi phục nếu cần.',
          'Khiếu nại thanh toán: đối soát mã giao dịch với đối tác; giao dịch trùng hoặc cộng sai được xử lý theo chính sách hoàn tiền.',
        ],
      },
      {
        heading: '4. Kết quả và xem xét lại',
        bullets: [
          'Kết quả nêu rõ nội dung đã kiểm tra, kết luận và hướng khắc phục.',
          'Người dùng có thể yêu cầu xem xét lại một lần trong 07 ngày kể từ khi nhận kết quả; cần nêu điểm chưa đồng ý.',
          'Quyết định sau xem xét lại là quyết định cuối cùng của đơn vị vận hành; hồ sơ được lưu để tra cứu.',
        ],
      },
    ],
  },
  {
    slug: 'quyen-nghia-vu', title: 'Quyền và nghĩa vụ các bên', updated: UPDATED,
    summary: 'Quyền, nghĩa vụ của người dùng và đơn vị vận hành trong quan hệ sử dụng dịch vụ.',
    body: [
      'Quyền và nghĩa vụ được xác lập khi tài khoản được tạo và áp dụng trong suốt thời gian sử dụng dịch vụ.',
      'Hai bên thực hiện đúng phạm vi vai trò; giáo viên chịu trách nhiệm chuyên môn, đơn vị vận hành chịu trách nhiệm vận hành hệ thống.',
    ],
    sections: [
      {
        heading: '1. Quyền của người dùng',
        bullets: [
          'Sử dụng tính năng theo gói, hạn mức và khoá đã cấu hình.',
          'Xem, chỉnh, xuất và xoá dữ liệu thuộc phạm vi của mình.',
          'Được thông báo về thay đổi giá, điều khoản quan trọng và thời gian bảo trì dài.',
          'Yêu cầu hỗ trợ, khiếu nại và xem xét lại theo chính sách khiếu nại.',
        ],
      },
      {
        heading: '2. Nghĩa vụ của người dùng',
        bullets: [
          'Bảo mật tài khoản, PIN, khoá AI và thiết bị đang đăng nhập.',
          'Dùng dịch vụ cho mục đích giáo dục, không tải mã độc, không dò mã PIN hoặc khai thác hạn mức quá mức.',
          'Kiểm tra nội dung AI trước khi dùng chính thức; không coi bản nháp là kết quả đã duyệt.',
          'Tôn trọng bản quyền tài liệu tải lên và quyền riêng tư của học sinh, phụ huynh.',
        ],
      },
      {
        heading: '3. Quyền của đơn vị vận hành',
        bullets: [
          'Tạm khoá tài khoản vi phạm, giới hạn hạn mức để chống lạm dụng và sửa lỗi hệ thống.',
          'Cập nhật tính năng, giá và chính sách theo quy trình thông báo.',
          'Từ chối xử lý nội dung có nguy cơ pháp lý hoặc vượt giới hạn kỹ thuật.',
        ],
      },
      {
        heading: '4. Nghĩa vụ của đơn vị vận hành',
        bullets: [
          'Duy trì dịch vụ trong khả năng và khắc phục sự cố trong thời gian hợp lý.',
          'Bảo vệ dữ liệu theo chính sách bảo mật và phân quyền tối thiểu.',
          'Thông báo thay đổi giá hoặc điều khoản quan trọng trước khi áp dụng.',
          'Tiếp nhận và trả kết quả khiếu nại đúng thời hạn.',
        ],
      },
    ],
  },
  {
    slug: 'gia', title: 'Chính sách về giá', updated: UPDATED,
    summary: 'Cách tính chi phí AI, hạn mức miễn phí và nguyên tắc thay đổi giá.',
    body: [
      'SmartPlanAI không bán gói cố định theo tháng. Chi phí phát sinh theo lượng AI thực dùng và hình thức khoá mà người dùng chọn.',
      'Mọi khoản phí hiển thị trước khi xác nhận; người dùng luôn thấy số dư và lịch sử trừ trong trang Chi phí AI.',
    ],
    sections: [
      {
        heading: '1. Hình thức dùng',
        bullets: [
          'Khoá AI riêng: giáo viên trả trực tiếp cho nhà cung cấp theo bảng giá của họ; SmartPlanAI không thu thêm.',
          'Ví web: giá theo giá niêm yết của nhà cung cấp cộng phí dịch vụ công bố trước, hiện là 20% trên giá hãng.',
          'Hạn mức dùng khoá chung miễn phí theo ngày; hết hạn mức cần chuyển sang khoá riêng hoặc nạp ví.',
        ],
      },
      {
        heading: '2. Cách hiển thị chi phí',
        bullets: [
          'Trước khi chạy tác vụ tốn phí, hệ thống ước tính theo mô hình và độ dài đầu vào.',
          'Sau khi chạy, chi phí thực tế được trừ theo lượng token nhà cung cấp báo về, làm tròn theo đơn vị công bố.',
          'Lịch sử trừ ghi thời điểm, tác vụ, mô hình và số tiền để đối soát.',
        ],
      },
      {
        heading: '3. Thay đổi giá',
        bullets: [
          'Giá có thể đổi khi nhà cung cấp AI đổi bảng giá hoặc tỷ giá; mức mới áp dụng cho lượt dùng sau thời điểm công bố.',
          'Thay đổi không hồi tố với lượt đã chạy và số dư đã nạp.',
          'Phí dịch vụ thay đổi sẽ được thông báo trước ít nhất 07 ngày trên trang Chi phí AI.',
        ],
      },
    ],
  },
  {
    slug: 'phan-anh', title: 'Phương thức tiếp nhận và giải quyết phản ánh, yêu cầu, khiếu nại', updated: UPDATED,
    summary: 'Các kênh chính thức, trạng thái xử lý và mốc phản hồi.',
    body: [
      'Phản ánh, yêu cầu và khiếu nại được tiếp nhận qua kênh chính thức tại trang Liên hệ, email và hotline.',
      'Mỗi phản ánh có mã tiếp nhận để người gửi theo dõi, tránh thất lạc giữa nhiều kênh.',
    ],
    sections: [
      {
        heading: '1. Kênh và thông tin cần gửi',
        bullets: [
          'Email hỗ trợ hoặc hotline tại chân trang; với lỗi trong lớp, kèm mã lớp và thời điểm để đối chiếu nhanh.',
          'Nêu email tài khoản, vai trò, thiết bị/trình duyệt nếu là lỗi kỹ thuật và kết quả mong muốn.',
          'Không gửi mật khẩu, mã PIN đầy đủ hoặc khoá AI trong nội dung phản ánh.',
        ],
      },
      {
        heading: '2. Quy trình và trạng thái',
        bullets: [
          'Mới: đã ghi nhận, chờ phân loại.',
          'Đang xử lý: đã giao người phụ trách và đang xác minh.',
          'Hoàn tất: đã có kết quả và hướng khắc phục; người gửi được thông báo khi trạng thái đổi.',
        ],
      },
      {
        heading: '3. Gộp, hỏi lại và chuyển cấp',
        bullets: [
          'Phản ánh trùng nội dung được gộp vào hồ sơ đang mở và thông báo cho người gửi.',
          'Phản ánh thiếu thông tin được hỏi lại một lần; quá 07 ngày không bổ sung có thể đóng hồ sơ.',
          'Vụ việc vượt thẩm quyền được chuyển cấp và thông báo lý do, người phụ trách mới.',
        ],
      },
    ],
  },
  {
    slug: 'dieu-kien-han-che', title: 'Các điều kiện hoặc hạn chế trong việc cung cấp hàng hóa hoặc dịch vụ', updated: UPDATED,
    summary: 'Giới hạn kỹ thuật, điều kiện tài khoản và giới hạn của AI.',
    body: [
      'Dịch vụ phụ thuộc trình duyệt, mạng và nhà cung cấp AI. Các giới hạn dưới đây được công bố để người dùng chủ động chuẩn bị.',
      'Giới hạn có thể được nới khi hạ tầng hoặc nhà cung cấp thay đổi; mức đang áp dụng hiển thị ngay tại ô tải tệp.',
    ],
    sections: [
      {
        heading: '1. Điều kiện kỹ thuật',
        bullets: [
          'Cần Internet ổn định, trình duyệt hiện đại và JavaScript bật.',
          'Một số tính năng cần quyền camera, micro hoặc tệp của trình duyệt.',
          'Chế độ ẩn danh chặn lưu trữ có thể làm mất phiên và bản nháp.',
        ],
      },
      {
        heading: '2. Giới hạn tệp',
        bullets: [
          'Ảnh bài làm tối đa 6 MB mỗi ảnh; PDF/DOCX nhập đề tối đa 20 MB.',
          'Chỉ nhận định dạng phù hợp từng chức năng; tệp sai định dạng bị từ chối trước khi tải.',
          'Tệp scan mờ, nghiêng hoặc thiếu trang có thể cho kết quả AI kém chính xác.',
        ],
      },
      {
        heading: '3. Giới hạn AI và hạ tầng',
        bullets: [
          'Hàm chạy tối đa 60 giây trên gói Hobby; tác vụ dài có thể cần chia nhỏ.',
          'Chất lượng phụ thuộc nhà cung cấp và tài liệu gốc; công thức, hình vẽ phức tạp có thể cần chỉnh tay.',
          'Nhà cung cấp AI có thể giới hạn tần suất, hết hạn mức hoặc tạm ngừng dịch vụ ngoài tầm kiểm soát.',
        ],
      },
      {
        heading: '4. Giới hạn tài khoản',
        bullets: [
          'Giáo viên cần tài khoản Google đã xác minh email.',
          'Không hỗ trợ nhiều người dùng chung một tài khoản giáo viên.',
          'Tài khoản bị tạm khoá do vi phạm không dùng được tính năng AI cho tới khi xử lý xong.',
        ],
      },
    ],
  },
  {
    slug: 'thanh-toan', title: 'Chính sách về thanh toán', updated: UPDATED,
    summary: 'Nạp ví, cộng số dư, phí dịch vụ, đối soát và hoá đơn.',
    body: [
      'Ví web dùng để trả cho các lượt AI khi không dùng khoá riêng. Mỗi giao dịch có mã riêng để đối soát.',
      'Người dùng kiểm tra kỹ số tiền, nội dung chuyển khoản và thông tin nhận trước khi xác nhận.',
    ],
    sections: [
      {
        heading: '1. Phương thức nạp',
        bullets: [
          'Nạp qua chuyển khoản hoặc QR do đối tác thanh toán cung cấp trong trang Chi phí AI.',
          'Nội dung chuyển khoản phải đúng mã hiển thị để hệ thống cộng tự động.',
          'Chưa hỗ trợ thẻ quốc tế, ví điện tử khác hoặc trả sau.',
        ],
      },
      {
        heading: '2. Cộng số dư và phí',
        bullets: [
          'Số dư được cộng sau khi đối tác báo giao dịch thành công; thời gian thường dưới 15 phút.',
          'Mỗi lượt dùng ví chịu phí dịch vụ 20% trên giá hãng, hiển thị trước khi chạy.',
          'Số dư không âm; tác vụ vượt số dư bị chặn trước khi gọi AI.',
        ],
      },
      {
        heading: '3. Giao dịch lỗi và hoàn trùng',
        bullets: [
          'Nạp chậm hoặc không tự cộng: gửi mã giao dịch tới hỗ trợ để đối soát trong 24 giờ làm việc.',
          'Giao dịch trùng do lỗi hệ thống được cộng bù hoặc hoàn theo yêu cầu.',
          'Chuyển sai nội dung được xử lý thủ công; thời gian phụ thuộc đối tác ngân hàng.',
        ],
      },
      {
        heading: '4. Hoá đơn và đối soát',
        bullets: [
          'Hoá đơn điện tử được cấp theo thông tin đơn vị/cá nhân cung cấp khi yêu cầu.',
          'Yêu cầu hoá đơn gửi trong 30 ngày kể từ giao dịch, kèm mã giao dịch.',
          'Lịch sử trừ và biên nhận nạp hiển thị trong trang Chi phí AI để tự đối soát.',
        ],
      },
    ],
  },
  {
    slug: 'phuong-thuc-cung-cap', title: 'Chính sách về phương thức cung cấp dịch vụ', updated: UPDATED,
    summary: 'Dịch vụ được cung cấp dưới dạng phần mềm web và cách cập nhật, hỗ trợ.',
    body: [
      'SmartPlanAI cung cấp dưới dạng dịch vụ web (SaaS), truy cập qua trình duyệt tại smartplanai.vercel.app; không cần cài đặt.',
      'Bản cập nhật được phát hành dần và không làm gián đoạn dữ liệu đã lưu.',
    ],
    sections: [
      {
        heading: '1. Hình thức cung cấp',
        bullets: [
          'Truy cập qua trình duyệt trên máy tính, máy tính bảng hoặc điện thoại.',
          'Không phát hành ứng dụng desktop hoặc di động riêng ở phiên bản hiện tại.',
          'Tài khoản giáo viên dùng chung dữ liệu giữa các thiết bị sau khi đăng nhập.',
        ],
      },
      {
        heading: '2. Cập nhật và bảo trì',
        bullets: [
          'Tính năng mới được phát hành theo đợt; giao diện có thể thay đổi nhưng luồng chính được giữ ổn định.',
          'Bảo trì định kỳ thường ngoài giờ cao điểm; bảo trì dài được thông báo trước.',
          'Sự cố khẩn cấp được xử lý trước, sau đó mới bổ sung thông báo.',
        ],
      },
      {
        heading: '3. Hỗ trợ',
        bullets: [
          'Hướng dẫn sử dụng nằm trong AI Tutor (mục Hướng dẫn) và tài liệu cấu hình.',
          'Hỗ trợ qua email/hotline trong giờ công bố; thời gian phản hồi ban đầu trong 24 giờ làm việc.',
          'Sự cố ảnh hưởng nhiều lớp được ưu tiên và cập nhật trạng thái qua kênh liên hệ.',
        ],
      },
    ],
  },
  {
    slug: 'cham-dut-hoan-tien', title: 'Chính sách về chấm dứt dịch vụ và hoàn tiền', updated: UPDATED,
    summary: 'Khi nào dừng tài khoản, xử lý số dư và điều kiện hoàn tiền.',
    body: [
      'Người dùng có thể ngừng sử dụng bất cứ lúc nào. Đơn vị vận hành chỉ chấm dứt khi có căn cứ theo điều khoản.',
      'Số dư và phí đã tiêu được xử lý riêng để bảo đảm quyền lợi hai bên.',
    ],
    sections: [
      {
        heading: '1. Người dùng chấm dứt',
        bullets: [
          'Ngừng dùng bằng cách đăng xuất; dữ liệu được giữ theo chính sách bảo mật để có thể quay lại.',
          'Yêu cầu xoá tài khoản gửi qua kênh liên hệ kèm email tài khoản.',
          'Số dư còn lại được giữ để dùng nếu quay lại trong 06 tháng, sau đó xử lý theo yêu cầu hoàn.',
        ],
      },
      {
        heading: '2. Đơn vị vận hành chấm dứt',
        bullets: [
          'Vi phạm điều khoản, gian lận hạn mức, tải mã độc hoặc không thanh toán.',
          'Tài khoản bị chấm dứt được thông báo lý do và hướng khắc phục khi có thể.',
          'Tài khoản vi phạm nghiêm trọng có thể bị khoá ngay để bảo vệ hệ thống.',
        ],
      },
      {
        heading: '3. Điều kiện hoàn tiền',
        bullets: [
          'Hoàn số dư chưa dùng khi chấm dứt do lỗi đơn vị vận hành hoặc giao dịch trùng.',
          'Phí đã tiêu cho lượt AI đã chạy không hoàn lại.',
          'Yêu cầu hoàn gửi kèm mã giao dịch, lý do và thông tin nhận tiền trong 30 ngày kể từ giao dịch.',
        ],
      },
      {
        heading: '4. Thời hạn xử lý',
        bullets: [
          'Yêu cầu hoàn hợp lệ được phản hồi trong 24 giờ làm việc và chuyển tiền trong tối đa 07 ngày làm việc.',
          'Thời gian về tài khoản phụ thuộc ngân hàng nhận, thường 1–3 ngày làm việc sau khi chuyển.',
          'Chi phí chuyển tiền do bên yêu cầu chịu nếu không phải lỗi của đơn vị vận hành.',
        ],
      },
    ],
  },
  {
    slug: 'khong-ap-dung', title: 'Thông báo về các chính sách không áp dụng', updated: UPDATED,
    summary: 'Các mục chưa áp dụng ở phiên bản hiện tại và cách thông báo khi bổ sung.',
    body: [
      'Một số chính sách thường gặp chưa áp dụng vì mô hình dịch vụ hiện tại chưa có. Danh sách này công bố công khai để tránh hiểu nhầm.',
      'Khi bổ sung, chính sách tương ứng được đăng trước khi áp dụng và ghi ngày hiệu lực.',
    ],
    sections: [
      {
        heading: '1. Chưa áp dụng',
        bullets: [
          'Hợp đồng theo năm và cam kết SLA bằng văn bản.',
          'Tài khoản tổ chức nhiều chi nhánh, phân quyền cấp trường.',
          'Hoá đơn tự động theo chu kỳ và chương trình đại lý.',
          'Đổi trả hàng vật lý vì dịch vụ thuần số.',
        ],
      },
      {
        heading: '2. Vẫn áp dụng',
        bullets: [
          'Điều khoản sử dụng, bảo mật, khiếu nại, giá, thanh toán và hoàn tiền.',
          'Giới hạn kỹ thuật và nghĩa vụ kiểm tra nội dung AI.',
          'Quyền và nghĩa vụ các bên trong phạm vi dịch vụ đang cung cấp.',
        ],
      },
      {
        heading: '3. Cách thông báo khi bổ sung',
        bullets: [
          'Đăng chính sách mới tại trang này và cập nhật mục lục.',
          'Thông báo trong ứng dụng hoặc email tới tài khoản bị ảnh hưởng.',
          'Áp dụng sau thời gian thông báo, trừ khi người dùng đồng ý sớm hơn.',
        ],
      },
    ],
  },
  {
    slug: 'chinh-sach', title: 'Tổng hợp chính sách', updated: UPDATED,
    summary: 'Danh mục toàn bộ chính sách đang áp dụng và ngày hiệu lực.',
    body: [
      'Tất cả chính sách đang áp dụng được liệt kê tại đây. Mỗi trang ghi ngày cập nhật và có mục lục riêng.',
      'Bản tiếng Việt là bản chính thức; khi có khác biệt giữa bản dịch và bản tiếng Việt, bản tiếng Việt được ưu tiên.',
    ],
    sections: [
      {
        heading: 'Cách đọc chính sách',
        bullets: [
          'Chọn đúng mục trong danh sách để xem nội dung đầy đủ.',
          'Mục nào chưa áp dụng được nêu rõ tại trang Thông báo chính sách không áp dụng.',
          'Câu hỏi hoặc khiếu nại gửi qua trang Liên hệ; thời hạn phản hồi theo chính sách khiếu nại.',
        ],
      },
    ],
  },
];

export const LEGAL_BY_SLUG = new Map(LEGAL_POLICIES.map(policy => [policy.slug, policy]));
