/** The made-up chat page and copy shared by the store images and the release images and video. */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const fontDir = fileURLToPath(new URL('../../src/brand/fonts/', import.meta.url));
// Embedded, because a made-up page cannot load file: fonts.
const font = (name) => `data:font/woff2;base64,${readFileSync(fontDir + name).toString('base64')}`;

export const FONT_CSS = [400, 500, 600]
  .map(
    (w) => `
@font-face{font-family:BVP;font-weight:${w};src:url(${font(`be-vietnam-pro-latin-${w}-normal.woff2`)});unicode-range:U+0000-00FF,U+0131,U+2000-206F,U+20AC}
@font-face{font-family:BVP;font-weight:${w};src:url(${font(`be-vietnam-pro-vietnamese-${w}-normal.woff2`)});unicode-range:U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB}`
  )
  .join('');

/** The two founders open the list in every image, as a small signature. */
const FOUNDER_HUES = ['#2e4256', '#76918f'];

export const COPY = {
  vi: {
    founders: [
      ['Đình Sang', 'Bản mới lên sóng rồi nhé'],
      ['Thùy Dương', 'Ảnh quảng bá đẹp đó'],
    ],
    head: ['Che tin nhắn, ghim và gắn thẻ', 'trong Google Chat'],
    sub: ['Làm mờ tên, tin nhắn và ảnh khi có người nhìn vào.', 'Ghim, gắn thẻ và nhắc việc để không sót cuộc nào.'],
    tile: ['Che tin nhắn,', 'ghim và gắn thẻ'],
    caps: [
      'Che tên, tin nhắn và ảnh trong danh sách và cuộc trò chuyện',
      'Một nút che hết trước khi chia sẻ màn hình',
      'Đặt tên riêng cho cuộc trò chuyện, cả trên tiêu đề và tab',
      'Dọn nhiều cuộc trò chuyện cùng lúc, có hoàn tác',
      'Lọc theo thẻ, ghim, nhắc việc và đã xử lý',
    ],
    people: [
      ['Nhóm thiết kế', 'Bản nháp đã sẵn sàng'],
      ['Minh Anh', 'Mai họp lúc 9 giờ nhé'],
      ['Đội kinh doanh', 'Gửi báo giá cho khách'],
      ['Thu Hà', 'Cảm ơn bạn nhiều'],
      ['Dự án Mùa Xuân', 'Đã cập nhật tiến độ'],
      ['Quốc Bảo', 'Để mình xem lại'],
      ['Nhóm vận hành', 'Ca tối ổn định'],
      ['Hải Yến', 'Hẹn gặp lại sau'],
    ],
    alias: ['Khách A', 'Khách B'],
    tags: ['bán hàng', 'gấp'],
    msgs: ['Mình gửi bản mới, bạn xem giúp nhé.', 'Ok, chiều nay mình phản hồi.', 'Cảm ơn, đã nhận được.'],
    ask: 'khách',
  },
  en: {
    founders: [
      ['Đình Sang', 'The new version is live'],
      ['Thùy Dương', 'Love the new images'],
    ],
    head: ['Blur, pin and tag', 'your Google Chat'],
    sub: ['Blur names, messages and photos from prying eyes.', 'Pin, tag and set reminders so nothing slips.'],
    tile: ['Blur, pin', 'and tag chats'],
    caps: [
      'Cover names, messages and photos in the list and the open chat',
      'One button covers everything before you share your screen',
      'Give a conversation your own name, in the title and the tab',
      'Clear many conversations at once, with Undo',
      'Filter by tag, pin, reminder and handled',
    ],
    people: [
      ['Design team', 'The draft is ready'],
      ['Emma Clark', 'Meeting at 9 tomorrow'],
      ['Sales crew', 'Send the quote today'],
      ['Noah Reed', 'Thanks a lot'],
      ['Project Spring', 'Progress is updated'],
      ['Liam Hart', 'Let me take another look'],
      ['Ops team', 'Evening shift is stable'],
      ['Ava Stone', 'Talk to you later'],
    ],
    alias: ['Client A', 'Client B'],
    tags: ['sales', 'urgent'],
    msgs: ['Sending the new version, please take a look.', 'Okay, I will reply this afternoon.', 'Thanks, received.'],
    ask: 'client',
  },
};

const HUES = ['#4d6781', '#76918f', '#8a7a9e', '#9a7f6a', '#5f8a74', '#7a869a', '#6d7f8f', '#8f7f7f'];

const PIXEL = 'data:image/gif;base64,R0lGODlhAQABAAAAACw=';

/** A sidebar row with the structure of the real page (names in bdi, nine levels deep). */
function row(id, hue, [name, text]) {
  return `<span role="listitem" class="IL9EXe PL5Wwe dHI9xe" data-starred="false" data-group-id="space/${id}" data-display-timestamp="1000"
    style="display:block;position:relative;height:48px;width:260px;box-sizing:border-box">
    <div class="fh7VDd"><div class="LoYJxb" role="link"><div class="Eb3cg"><div class="ajDw2c" style="display:flex;align-items:center;gap:10px;padding:8px 12px">
    <div class="E2XEef"><div class="SwwApf qkl0pe" style="width:32px;height:32px;border-radius:50%;background:${hue};color:#fff;display:grid;place-items:center;font-size:13px;overflow:hidden">${name[0]}<img class="iiJ4W" src="${PIXEL}" style="display:none"></div></div>
    <div class="JwR1Pc" style="min-width:0"><div class="wzx93"><span class="t5F5nf NXfF8b ojqkvd" role="presentation" style="display:block">
    <span class="yue6if jy2fzc" role="presentation" style="display:block;font-weight:600;font-size:14px"><bdi>${name}</bdi></span>
    <span class="cPjwNc" role="presentation" style="display:block;font-size:12px;color:#4d6781">${text}</span></span></div></div>
    </div></div></div></div></span>`;
}

/** The chat page. `current` is the open conversation, whose name is the title and the tab. */
export function chatPage(c, current = 0) {
  const name = c.people[current][0];
  const msg = (i, who, text) =>
    `<div data-is-message="true" style="display:flex;gap:12px;margin:0 0 20px">
       <span class="d8C7wd" style="width:36px;height:36px;border-radius:50%;background:${HUES[i]};flex:none"></span>
       <div><span class="njhDLd" style="font-weight:600;font-size:14px">${who}</span>
       <div class="DTp27d" style="font-size:14px;margin-top:2px">${text}</div></div></div>`;
  return `<!doctype html><html><head><meta charset="utf-8"><title>${name} - Chat</title></head>
  <body style="margin:0;font-family:BVP,Arial,sans-serif;background:#fff;color:#131b23;display:flex;height:100vh">
  <style>${FONT_CSS}</style>
  <div class="Y2L8Ee" style="width:260px;background:#f1f3f5;border-right:1px solid #d3dae1;padding-top:12px">${c.founders.map((p, i) => row(`founder-${i}`, FOUNDER_HUES[i], p)).join('')}${c.people.map((p, i) => row('abcdefgh'[i], HUES[i], p)).join('')}</div>
  <main style="flex:1;padding:28px 36px">
    <div class="FKiqKb" style="margin-bottom:24px;border-bottom:1px solid #d3dae1;padding-bottom:16px"><div class="EK9Mqd"><span class="YtEe7c GVSFtd"><span class="nk7hB Pa7Iqd NXfF8b" role="presentation">
      <span class="wWf0Bc ojqkvd" style="font-size:22px"><bdi>${name}</bdi></span></span></span></div></div>
    ${msg(1, c.people[1][0], c.msgs[0])}${msg(3, c.people[3][0], c.msgs[1])}${msg(5, c.people[5][0], c.msgs[2])}
  </main></body></html>`;
}

