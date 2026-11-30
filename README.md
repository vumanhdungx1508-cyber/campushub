# 🎓 CampusHub - Nền tảng Kết nối Hoạt động, Diễn đàn & Quản trị Xác thực Học sinh Toàn diện

> **CampusHub** là giải pháp web app hiện đại giải quyết triệt để bài toán **phân tán thông tin** tại các trường phổ thông (thay thế hoàn toàn tình trạng thông báo bị trôi trên Facebook/Zalo), hỗ trợ các CLB/dự án tuyển dụng đúng nhân sự, cho phép học sinh xây dựng hồ sơ ngoại khóa chuẩn hóa xuất PDF, và tích hợp **hệ thống xác thực tập trung theo chuẩn an toàn thông tin trường học**.

---

## 🏛️ Kiến trúc Hệ thống Xác thực & Máy chủ Quản trị (Admin Server)

Khác với các ứng dụng mạng xã hội mở cho phép tự do đăng ký, **CampusHub được thiết kế chuẩn mực theo mô hình quản trị trường học chính thống**:

```
                  ┌───────────────────────────────────────────────┐
                  │            BAN GIÁM HIỆU & ĐOÀN TRƯỜNG        │
                  │   (Admin: Quản trị viên cấp trường / GV Đoàn) │
                  └───────────────────────┬───────────────────────┘
                                          │
                    1. Cấp tài khoản theo danh sách lớp / học sinh
                    2. Thiết lập mã học sinh & mật khẩu khởi tạo
                    3. Giám sát & Đặt lại mật khẩu khi cần
                                          │
                                          ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│              MÁY CHỦ QUẢN TRỊ CAMPUSHUB (PowerShell REST API & Database)        │
│    - Cổng phục vụ: http://localhost:8080                                        │
│    - Cơ sở dữ liệu tập trung: server/database.json                              │
│    - API: /api/login, /api/change-password, /api/admin/*, /api/data             │
│    - Nhật ký kiểm toán bảo mật (Audit Logs): Ghi nhận toàn bộ thao tác          │
└────────────────────────────────────────┬────────────────────────────────────────┘
                                         │
                   4. Học sinh đăng nhập bằng Email / Mã HS
                   5. Bắt buộc tự đổi mật khẩu mới trong lần đầu tiên
                   6. Toàn bộ mật khẩu mới được lưu thẳng vào server/database.json
                                         │
                                         ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│               GIAO DIỆN HỌC SINH (Student Portal Web App)                       │
│    - 🚫 Không có form tự đăng ký tự do (đảm bảo an toàn danh tính học đường)    │
│    - 🔑 Tự đổi mật khẩu cá nhân (bắt buộc lần đầu & chủ động trong Hồ sơ)       │
│    - 📋 Sàn tuyển dụng CLB | 📅 Lịch sự kiện | 💬 Diễn đàn | 👤 Portfolio PDF   │
└─────────────────────────────────────────────────────────────────────────────────┘
```

### 🔐 4 Quy tắc bảo mật cốt lõi:
1. **Học sinh KHÔNG THỂ tự tạo tài khoản:** Mọi tài khoản đều được Ban Chấp hành Đoàn trường hoặc Quản trị viên nhập sẵn theo danh sách học sinh chính thức. Mọi nỗ lực truy cập form đăng ký tự do đều hiển thị bảng quy định bảo mật của nhà trường.
2. **Quản trị viên cấp tài khoản linh hoạt:** Admin có thể tạo từng tài khoản hoặc **cấp tài khoản hàng loạt theo danh sách lớp** (10A1, 11A3,...) kèm mã học sinh (`HS2025-1005`,...) và mật khẩu ban đầu.
3. **Bắt buộc tự đổi mật khẩu lần đầu (`mustChangePassword: true`):** Khi học sinh đăng nhập bằng mật khẩu khởi tạo, hệ thống ngay lập tức khóa màn hình chính và hiển thị giao diện yêu cầu học sinh thiết lập mật khẩu riêng. Mật khẩu mới được cập nhật ngay lập tức vào cơ sở dữ liệu máy chủ (`server/database.json`).
4. **Học sinh chủ động đổi mật khẩu mọi lúc:** Tại trang **Hồ sơ cá nhân**, học sinh có thể bấm nút **"🔑 Đổi mật khẩu"** bất kỳ lúc nào để cập nhật mật khẩu mới lên máy chủ.

---

## 🌟 Các chức năng cốt lõi của CampusHub

### 1. 📋 Sàn Tuyển dụng Ngoại khóa (Core Feature)
* **Đăng tin kèm Poster/Flyer:** Cho phép tải ảnh poster từ máy tính (`FileReader` Base64) hoặc dán link ảnh, có khu vực xem trước trực quan.
* **Chi tiêu đa vị trí:** Đăng tin tuyển dụng kèm số lượng theo từng ban (*Design, Content, Truyền thông, Logistics, MC, v.v.*), hạn chót nộp đơn, mô tả yêu cầu và link Google Form ứng tuyển.
* **Bộ lọc thông minh 2 tầng:** Lọc theo lĩnh vực (*Nghệ thuật, Thể thao, Học thuật, Tình nguyện*) và vị trí công việc muốn ứng tuyển, kết hợp thanh tìm kiếm thời gian thực.
* **Trạng thái bài đăng & Đếm ngược:** Tự động tính số ngày còn lại (Hôm nay, Còn 2 ngày,...), đổi màu cảnh báo gấp và tự động đóng tuyển dụng khi hết hạn.

### 2. 📅 Bảng tin Sự kiện & Lịch hoạt động
* **Lịch trường trực quan theo tháng:** Theo dõi toàn bộ kỳ thi, giải bóng đá, hội thao, ngày lễ lớn và sự kiện CLB.
* **Đăng ký tham gia 1-Click:** Học sinh đăng ký tham gia sự kiện chỉ với 1 cú click, tự động lưu vào danh sách cá nhân và hiển thị huy hiệu xác nhận.
* **Poster sự kiện & Xem chi tiết:** Xem ảnh poster kích thước lớn và địa điểm, thời gian cụ thể.

### 3. 💬 Diễn đàn Thảo luận, Đăng ảnh & Thông điệp lớn Toàn trường
* **Hỗ trợ đăng tải ảnh đa năng:** Tải ảnh từ máy tính hoặc dán URL với bộ xem trước tức thời và **Lightbox Zoom** khi click vào ảnh bài viết.
* **Thông điệp lớn toàn trường (Big School Broadcast Banners):** Thiết kế banner nổi bật trên đầu Trang chủ và Diễn đàn:
  * 🚨 **Khẩn cấp:** Nghỉ học do bão, thay đổi lịch thi, cảnh báo an toàn.
  * 🌟 **Tiêu điểm:** Khai mạc Hội trại truyền thống, Festival Thanh niên.
  * 🏆 **Vinh danh:** Chúc mừng giải Quốc gia, Học sinh Giỏi, CLB xuất sắc.
* **Phân mục nội dung phong phú:**
  * ❓ *Hỏi đáp học tập:* Trao đổi bài tập, hỏi công thức, kinh nghiệm chọn khối thi.
  * 📦 *Góc Pass đồ / Lost & Found:* Bán sách cũ giá học sinh, tìm thẻ học sinh/chìa khóa thất lạc trong trường.
  * ⭐ *Góc Review:* Đánh giá môn tự chọn, hoạt động của các CLB trong trường.
* **Chế độ ẩn danh có kiểm soát (Controlled Anonymous Mode):** Học sinh có thể ẩn tên khi cần tư vấn tâm lý, hướng nghiệp nhưng hệ thống vẫn lưu `authorId` trong cơ sở dữ liệu để Quản trị viên truy vết khi có vi phạm bạo lực học đường.

### 4. 👤 Hồ sơ Hoạt động Học sinh (Activity Portfolio) & Xuất PDF
* **Tổng hợp hoạt động ngoại khóa:** Phân loại theo CLB đã tham gia, Dự án đã tham gia và Sự kiện/Giải thưởng.
* **Xuất file PDF 1-Click:** Sử dụng thư viện `html2pdf.js` tạo bản in PDF đẹp mắt, chuyên nghiệp để nộp hồ sơ xét tuyển Đại học (ĐGNL, học bạ, tuyển thẳng) và học bổng du học.
* **Quản trị mật khẩu học sinh:** Nút "🔑 Đổi mật khẩu" giúp học sinh cập nhật mật khẩu trực tiếp lên máy chủ.

### 5. ⚙️ Bảng Quản trị & Máy chủ Trường học (Admin Center)
* **Cấp phát tài khoản học sinh:**
  * Thêm từng học sinh kèm mã số và lớp học.
  * Cấp tài khoản hàng loạt theo danh sách lớp.
  * Đặt lại mật khẩu (Reset password) cho học sinh quên mật khẩu.
* **Nhật ký kiểm toán bảo mật (Audit Logs):** Theo dõi lịch sử tạo tài khoản, đổi mật khẩu của từng học sinh theo mốc thời gian thực.
* **Kiểm duyệt tin tuyển dụng:** Duyệt tin của các CLB trước khi cho phép hiển thị công khai trên sàn chung.
* **Bộ lọc từ khóa tự động (Auto-mod):** Chặn các từ ngữ tiêu cực, thô tục ngay khi soạn thảo.

---

## 🔑 Danh sách Tài khoản Thử nghiệm (Có sẵn nút 1-Click Login)

| Vai trò | Email / Mã HS | Mật khẩu ban đầu | Mô tả trải nghiệm |
| :--- | :--- | :--- | :--- |
| **🛡️ Quản trị viên (Admin)** | `admin@school.edu.vn` | `admin123` | Cấp tài khoản học sinh, đặt lại MK, duyệt tin tuyển dụng, xem nhật ký server |
| **🎓 Học sinh (Trần Hải Đăng)** | `student@school.edu.vn` | `student123` | Học sinh đã đổi mật khẩu riêng, đầy đủ hồ sơ hoạt động, xuất PDF |
| **🆕 Học sinh mới cấp (Hoàng Minh Trí)** | `tri.hm@school.edu.vn` | `School@2026` | **Trải nghiệm luồng bắt buộc đổi mật khẩu lần đầu ngay khi đăng nhập** |
| **📢 Chủ nhiệm CLB (Lê Thu Hà)** | `club@school.edu.vn` | `club123` | Đăng tin tuyển dụng kèm poster, phát động sự kiện CLB |

---

## 🚀 Hướng dẫn Khởi chạy Hệ thống Thực tế

### Cách 1: Chạy với Máy chủ Quản trị Thực tế (Khuyến nghị)
Máy chủ backend của CampusHub được viết bằng **PowerShell Native REST API Server**, hoạt động trực tiếp trên mọi máy tính Windows mà **không cần cài đặt Node.js hay Python**:

1. **Khởi động Máy chủ Backend:**
   * Mở thư mục `server/` và nhấp đúp chuột vào file **`start-server.bat`**  
   *(hoặc mở PowerShell tại thư mục này và gõ: `powershell -ExecutionPolicy Bypass -File server.ps1`)*
   * Cửa sổ máy chủ sẽ xuất hiện thông báo:  
     `🎓 CampusHub School Server dang chay tai: http://localhost:8080`
2. **Mở Ứng dụng Web:**
   * Mở trình duyệt bất kỳ (Chrome, Edge, Firefox, Brave) và truy cập địa chỉ:  
     **`http://localhost:8080`**
3. **Trải nghiệm tính năng máy chủ thực tế:**
   * **Test 1 - Đổi mật khẩu học sinh:** Bấm vào nút 1-Click **"🆕 Học sinh mới cấp (Hoàng Minh Trí)"** (mật khẩu `School@2026`). Hệ thống sẽ bật popup yêu cầu đổi mật khẩu. Hãy nhập mật khẩu mới (ví dụ: `Matkhau@2026`). Mật khẩu mới sẽ lập tức được lưu vào file `server/database.json`. Đăng xuất và đăng nhập lại bằng mật khẩu mới để kiểm chứng!
   * **Test 2 - Admin cấp tài khoản:** Đăng nhập tài khoản **Admin Đoàn trường** (`admin@school.edu.vn`). Vào mục **"⚙️ Quản trị"**, bấm **"➕ Cấp tài khoản học sinh"** hoặc **"⚡ Cấp tài khoản theo lớp"**. Sau khi tạo, tài khoản mới lập tức xuất hiện trong `server/database.json` và có thể dùng để đăng nhập ngay.
   * **Test 3 - Nhật ký kiểm toán:** Tại trang Quản trị, xem mục **"Nhật ký kiểm toán hệ thống"** để thấy mọi thao tác đổi mật khẩu và cấp tài khoản được ghi lại chi tiết.

### Cách 2: Trải nghiệm Trực tiếp (Standalone / Offline Mode)
CampusHub được tích hợp **Kiến trúc Dual-Mode thông minh**:
* Nếu máy chủ chưa được bật, khi mở trực tiếp file `index.html` (qua `file:///...`), ứng dụng sẽ tự động chuyển sang chế độ **Lưu trữ Cục bộ (Local Storage Persistence)**.
* Mọi quy tắc an toàn (không cho học sinh tự đăng ký, bắt buộc đổi mật khẩu lần đầu, phân quyền Admin) vẫn hoạt động 100% đầy đủ và trơn tru.

---

## 📁 Cấu trúc Thư mục Toàn diện

```
campushub/
├── index.html                   # Giao diện chính học sinh & cổng đăng nhập tập trung
├── README.md                    # Tài liệu hướng dẫn & kiến trúc giải pháp
├── css/
│   └── custom.css               # Phong cách giao diện, badge thông điệp lớn, Lightbox zoom, in PDF
├── js/
│   ├── data.js                  # Lớp tích hợp REST API server & fallback LocalStorage
│   ├── utils.js                 # Tiện ích định dạng, avatar, Toast notifications, Modal, Lightbox
│   ├── auth.js                  # Xác thực tập trung, xử lý đổi mật khẩu bắt buộc, ngăn tự đăng ký
│   ├── dashboard.js             # Bảng tin tổng hợp, Banner thông điệp lớn toàn trường
│   ├── recruitment.js           # Sàn tuyển dụng: tải ảnh poster, bộ lọc 2 tầng, tính hạn chót
│   ├── events.js                # Lịch sự kiện tháng, đăng ký 1-click, đính kèm poster
│   ├── forum.js                 # Diễn đàn: Q&A, Pass đồ, Review, tải ảnh đề thi/sách, chế độ ẩn danh
│   ├── portfolio.js             # Hồ sơ hoạt động, nút tự đổi mật khẩu học sinh, xuất file PDF
│   ├── admin.js                 # Bảng quản trị: Cấp tài khoản (đơn lẻ & theo lớp), Reset MK, Nhật ký Audit
│   └── app.js                   # Điều hướng (Router), menu di động, thanh tìm kiếm toàn cục
└── server/
    ├── server.ps1               # Native PowerShell REST API & Static File Web Server
    ├── start-server.bat         # File thực thi 1-Click khởi chạy máy chủ trên Windows
    └── database.json            # Cơ sở dữ liệu tập trung lưu trữ User, Mật khẩu, Bài đăng & Audit Logs
```

---

## 🏆 Đánh giá & Tiềm năng Phát triển
* **Phù hợp thực tế:** Giải quyết đúng vấn đề nhức nhối của các trường THPT về phân tán thông tin và an toàn danh tính học đường.
* **Tính sẵn sàng cao:** 0 dependency (không yêu cầu cài đặt phần mềm bên ngoài), chạy ngay lập tức trên môi trường Windows của mọi phòng máy trường học.
* **Khả năng mở rộng:** Dễ dàng kết nối với hệ thống sổ điểm điện tử hoặc Google Workspace for Education của trường trong các giai đoạn tiếp theo.
