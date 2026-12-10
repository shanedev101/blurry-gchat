# Release guide: Hushpane 2.0.0

Làm theo thứ tự. Quy trình chung cho mọi phiên bản nằm ở `RELEASING.md` (gốc repo).

## 0. Quyết định trước khi submit

- **Tên.** `Hushpane` đã có một sản phẩm phần mềm khác dùng (xem `studio/RENAME_RESEARCH.md`), chưa tra nhãn hiệu.
- **Chữ Google Chat trong tên** có thể bị store từ chối. Dự phòng: `Hushpane - Blur & Organize Chat` (sửa `name` trong `manifest.json` rồi đóng gói lại).

## 1. Thử trên Google Chat thật

Mở `chrome://extensions`, reload Hushpane (thư mục `dist` sau `npm run build`), tải lại tab Chat.

- [ ] Bấm một hàng trên Home và trên sidebar đều mở được chat.
- [ ] Vào một cuộc Meet thử, bấm trình bày màn hình: Chat tự che. Dừng trình bày: Chat tự bỏ che.
- [ ] Menu Nhắc hiện đủ 5 lựa chọn, chọn xong không mở chat.
- [ ] Đến giờ nhắc: có thông báo hệ thống và lời nhắc trong Chat, bấm vào thì mở đúng cuộc trò chuyện. Không bấm gì thì 5 phút sau nhắc lại; nút 10 phút nữa và Tắt hoạt động.
- [ ] Bấm nhãn thẻ thì gỡ thẻ, không mở chat.
- [ ] Trong khung chat không có nhãn Xong nằm cạnh tên người gửi.
- [ ] Bảng bên: bộ lọc, tìm kiếm, nút Hiện tất cả chạy đúng.
- [ ] Đổi Hiện, Mờ, Ẩn trong bảng bên thì trang đổi ngay.

Chưa kiểm được bằng tự động: Chat giao diện tiếng Việt, Cmd+Shift+K trên Mac.

## 2. Merge và tag

- [ ] PR vào `main` có CI xanh, merge kiểu thường (không squash).
- [ ] Tag `v2.0.0` đã push. Workflow `Release Extension` tạo **draft** release kèm `hushpane-v2.0.0.zip`.
- [ ] Vào GitHub Releases, đọc lại draft, bấm Publish.

Bản 1.0.0 đã có người dùng: bản này xin thêm quyền thông báo và `meet.google.com`, nên khi cập nhật Chrome có thể tắt tiện ích cho đến khi họ chấp nhận quyền mới.

Nếu cần sửa code sau khi đã publish: sửa, merge, rồi đổi sang phiên bản mới (2.0.1) trong `manifest.json` và `package.json`. Không dời tag đã publish.

## 3. YouTube

- [ ] Upload `en/video/hushpane-16x9.mp4`, dán tiêu đề và mô tả từ `en/posts.md`. Giữ link để dùng ở bước 4.

## 4. Chrome Web Store

Vào https://chrome.google.com/webstore/devconsole

- [ ] Package: upload `hushpane-v2.0.0.zip` tải từ GitHub Release.
- [ ] Store listing, ngôn ngữ mặc định (English): dán từ `en/store.md`, upload ảnh trong bảng EN.
- [ ] Store listing, thêm Tiếng Việt: dán từ `vi/store.md`, upload ảnh trong bảng VI.
- [ ] Category: Productivity.
- [ ] Video: dán link YouTube ở bước 3.
- [ ] Privacy practices: dán phần giải trình quyền trong `STORE_SUBMISSION.md`. Không thu thập dữ liệu nào.
- [ ] Privacy policy URL: `https://github.com/shanedev101/blurry-gchat/blob/main/PRIVACY.md`
- [ ] Submit for review.

## 5. Sau khi được duyệt

- [ ] Thay `[LINK]` trong `vi/posts.md` và `en/posts.md` bằng link store.
- [ ] Đổi avatar và banner trên các kênh.
- [ ] Đăng bài VI và EN. Clip không có tiếng, thêm nhạc trong app khi đăng.
- [ ] Cài thử từ store trên một máy sạch.

## Nếu có sự cố

- **Store từ chối vì tên:** đổi sang tên dự phòng, tăng phiên bản, đóng gói và submit lại.
- **Google đổi giao diện Chat làm hỏng tính năng:** người dùng tắt bằng công tắc Bật/Tắt trong bảng bên, phát hành bản vá 2.0.1.
