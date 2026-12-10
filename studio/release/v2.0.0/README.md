# Phát hành Hushpane 2.0.0

## Có gì trong thư mục này

| Thứ cần | Tiếng Việt | Tiếng Anh |
| --- | --- | --- |
| Text trang store | `vi/store.md` | `en/store.md` |
| Bài đăng mạng xã hội | `vi/posts.md` | `en/posts.md` |
| Avatar 1024x1024 | `vi/images/avatar-1024.png` | `en/images/avatar-1024.png` |
| Banner X, Facebook, YouTube | `vi/images/` | `en/images/` |
| Ảnh bài đăng 1080x1080 và story 1080x1920 | `vi/images/` | `en/images/` |
| Clip 9:16 và 16:9 (21,5 giây, không tiếng) | `vi/video/` | `en/video/` |
| Ảnh store (5 screenshot, promo tile, marquee) | `../../brand/kit-v2.0/store/vi/` | `../../brand/kit-v2.0/store/en/` |

Giải trình quyền và mục Privacy practices: dùng bảng trong `STORE_SUBMISSION.md` ở gốc repo. Privacy policy: link tới `PRIVACY.md` trên GitHub.

## Dựng lại từ code

Chạy từ gốc repo, cần ffmpeg cho clip:

```bash
npm run build
node studio/brand/store.mjs
node studio/release/v2.0.0/images.mjs
node studio/release/v2.0.0/video.mjs
```

File mp4 không commit vào git, dựng lại bằng lệnh trên.

## Checklist phát hành

1. [ ] Reload bản mới trong `chrome://extensions` và thử trên Google Chat thật: menu Nhắc hiện đủ, bấm trong menu và bấm nhãn thẻ không mở chat, khung chat không có nhãn Xong lạc chỗ, bộ lọc mới trong bảng bên.
2. [ ] Quyết định tên (xem Rủi ro bên dưới).
3. [ ] Push nhánh `release/1.1.0`, mở PR vào `main`, đợi CI xanh.
4. [ ] Merge, tạo tag `v2.0.0`, push tag. CI tạo draft release kèm file zip.
5. [ ] Xem lại draft release, bấm Publish.
6. [ ] Upload clip 16:9 lên YouTube để lấy link.
7. [ ] Chrome Web Store Developer Console: upload zip, dán text `en` làm mặc định và `vi` cho tiếng Việt, upload ảnh store, dán link video, điền Privacy practices.
8. [ ] Submit và chờ duyệt.
9. [ ] Sau khi được duyệt: thay `[LINK]` trong `posts.md`, đổi avatar và banner, đăng bài.

Zip làm tại máy: `npm run pack`, ra `hushpane-v2.0.0.zip` với `manifest.json` ở gốc.

## Rủi ro cần biết trước khi submit

- **Tên Hushpane đã có một sản phẩm phần mềm khác dùng** (ghi trong `studio/RENAME_RESEARCH.md`). Chưa tra cứu nhãn hiệu.
- **Tên có chữ Google Chat** có thể bị store từ chối theo quy định thương hiệu của Google. Phương án dự phòng: `Hushpane - Blur & Organize Chat`.
- **Google đổi giao diện Chat** có thể làm một phần tính năng ngừng chạy.

## Chưa kiểm chứng

- Google Chat giao diện tiếng Việt.
- Cmd+Shift+K trên máy Mac thật.
- Side panel trên Chat thật (công cụ tự động không bấm vào được, mới test trên trang giả).
- Kích thước banner theo quy chuẩn mới nhất của X, Facebook, YouTube: dùng kích thước phổ biến, chưa đối chiếu trang trợ giúp của từng nền tảng.
