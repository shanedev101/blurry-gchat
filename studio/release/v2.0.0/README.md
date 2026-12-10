# Phát hành Hushpane 2.0.0

Làm theo [RELEASE_GUIDE.md](RELEASE_GUIDE.md) từ trên xuống. Hai bảng dưới đây cho biết mỗi thị trường dùng file nào.

## Bảng tiếng Việt (VI)

| Cần gì | File | Dùng ở đâu | Kích thước |
| --- | --- | --- | --- |
| Tên, mô tả ngắn, mô tả chi tiết, có gì mới | [vi/store.md](vi/store.md) | Chrome Web Store, ngôn ngữ Tiếng Việt | mô tả ngắn tối đa 132 ký tự |
| 5 ảnh chụp màn hình | `../../brand/kit-v2.0/store/vi/screenshot-1.png` đến `screenshot-5.png` | Chrome Web Store | 1280x800 |
| Ô quảng bá nhỏ | `../../brand/kit-v2.0/store/vi/promo-tile.png` | Chrome Web Store | 440x280 |
| Ảnh marquee | `../../brand/kit-v2.0/store/vi/marquee.png` | Chrome Web Store | 1400x560 |
| Bài đăng Facebook, X, TikTok, YouTube, tin nhắn đồng nghiệp | [vi/posts.md](vi/posts.md) | Mạng xã hội | - |
| Avatar | `vi/images/avatar-1024.png` | Mọi kênh | 1024x1024 |
| Banner X | `vi/images/banner-x-1500x500.png` | X | 1500x500 |
| Ảnh bìa Facebook | `vi/images/cover-facebook-1640x624.png` | Facebook | 1640x624 |
| Banner YouTube | `vi/images/banner-youtube-2560x1440.png` | YouTube | 2560x1440 |
| Ảnh bài đăng | `vi/images/post-1080x1080.png` | Facebook, X | 1080x1080 |
| Ảnh story | `vi/images/story-1080x1920.png` | Story | 1080x1920 |
| Clip dọc | `vi/video/hushpane-9x16.mp4` | TikTok, Reels, Shorts | 1080x1920, 21,5 giây |
| Clip ngang | `vi/video/hushpane-16x9.mp4` | YouTube | 1920x1080, 21,5 giây |

## Bảng tiếng Anh (EN)

| Item | File | Where it goes | Size |
| --- | --- | --- | --- |
| Name, short and detailed description, what's new | [en/store.md](en/store.md) | Chrome Web Store, default listing | short description 132 characters max |
| 5 screenshots | `../../brand/kit-v2.0/store/en/screenshot-1.png` to `screenshot-5.png` | Chrome Web Store | 1280x800 |
| Small promo tile | `../../brand/kit-v2.0/store/en/promo-tile.png` | Chrome Web Store | 440x280 |
| Marquee | `../../brand/kit-v2.0/store/en/marquee.png` | Chrome Web Store | 1400x560 |
| Posts for X, LinkedIn, TikTok, YouTube, Product Hunt | [en/posts.md](en/posts.md) | Social | - |
| Avatar | `en/images/avatar-1024.png` | Every channel | 1024x1024 |
| X banner | `en/images/banner-x-1500x500.png` | X | 1500x500 |
| Facebook cover | `en/images/cover-facebook-1640x624.png` | Facebook | 1640x624 |
| YouTube banner | `en/images/banner-youtube-2560x1440.png` | YouTube | 2560x1440 |
| Post image | `en/images/post-1080x1080.png` | X, LinkedIn | 1080x1080 |
| Story image | `en/images/story-1080x1920.png` | Stories | 1080x1920 |
| Vertical clip | `en/video/hushpane-9x16.mp4` | TikTok, Reels, Shorts | 1080x1920, 21.5 s |
| Wide clip | `en/video/hushpane-16x9.mp4` | YouTube, store video link | 1920x1080, 21.5 s |

## Dựng lại ảnh và clip từ code

Chạy từ gốc repo, cần ffmpeg cho clip. File mp4 không commit vào git.

```bash
npm run build
node studio/brand/store.mjs
node studio/release/v2.0.0/images.mjs
node studio/release/v2.0.0/video.mjs
```
