/* Menu dùng chung cho mọi trang nền sáng: sửa ở ĐÂY là đổi trên tất cả các trang.
   Gắn bằng <script src="/assets/menu.js?v=3"></script> ngay đầu <body> (chạy đồng bộ nên không bị nháy). */
(function () {
  'use strict';
  var D = document, S = D.currentScript;
  // chống sao chép nội dung
  var bv = D.createElement('script'); bv.src = '/assets/bao-ve.js?v=1'; D.head.appendChild(bv);
  // [tên nhóm trên thanh menu, đường dẫn, tên đếm lượt bấm, các mục con: [đường dẫn, tên, mô tả ngắn, tên đếm]]
  var G = [
    ['Trang chủ', '/', 'menu-trang-chu', []],
    ['Cổ phiếu', '/tra-cuu/', 'menu-co-phieu', [
      ['/tra-cuu/', 'Tra cứu cổ phiếu', 'Đồ thị, định giá, hồ sơ', 'menu-tra-cuu'],
      ['/tra-cuu/?tab=bo-loc', 'Bộ lọc cổ phiếu', 'Lọc theo tài chính, kỹ thuật', 'menu-bo-loc'],
      ['/tra-cuu/?tab=tin-hieu', 'Tín hiệu cuối phiên', 'Kỹ thuật và mẫu nến', 'menu-tin-hieu'],
      ['/tra-cuu/?tab=theo-doi', 'Danh mục theo dõi', 'Cần mã truy cập', 'menu-theo-doi']]],
    ['Thị trường', '/tin-tuc-thi-truong/', 'menu-thi-truong', [
      ['/tin-tuc-thi-truong/', 'Tin tức thị trường', 'Tin theo ngành, lịch sự kiện', 'menu-bang-tin'],
      ['/ban-tin/', 'Bản tin cuối phiên', 'Tổng kết từng phiên', 'menu-ban-tin-cuoi-phien'],
      ['/ngan-hang/', 'Ngành Ngân hàng', '27 ngân hàng, Q3/2026', 'menu-ngan-hang'],
      ['/chung-khoan/', 'Ngành Chứng khoán', '16 công ty, Q3/2026', 'menu-chung-khoan']]],
    ['Dòng tiền', '/dong-tien/', 'menu-dong-tien', [
      ['/dong-tien/', 'Tổng quan dòng tiền', 'Bản đồ 20 ngành', 'menu-dong-tien-2'],
      ['/dong-tien/#khoi-ngoai', 'Khối ngoại', 'Mua, bán ròng từng phiên', 'menu-khoi-ngoai']]],
    ['Bài viết', '/kien-thuc/', 'menu-kien-thuc', [
      ['/kien-thuc/', 'Bài viết và video', 'Kinh tế, ngành, cổ phiếu', 'menu-kien-thuc-2']]],
    ['Người mới', '/nguoi-moi/', 'menu-nguoi-moi', [
      ['/nguoi-moi/', 'Bắt đầu từ đâu?', '5 bước cho người mới', 'menu-nguoi-moi-2'],
      ['/mo-tai-khoan/', 'Mở tài khoản', 'Hướng dẫn 8 bước có hình', 'menu-mo-tai-khoan-2'],
      ['/cam-nang-nen-nhat/', 'Cẩm nang nến Nhật', '51 mẫu nến', 'menu-cam-nang-nen']]],
    ['Công cụ', '/ung-dung/', 'menu-cong-cu', [
      ['/ung-dung/may-tinh-dau-tu/', 'Máy tính đầu tư', 'Lãi lỗ, giá vốn, ký quỹ', 'menu-may-tinh'],
      ['/ung-dung/vay-mua-nha/', 'Máy tính vay mua nhà', 'Khoản trả mỗi tháng', 'menu-vay-mua-nha'],
      ['/ung-dung/luyen-nen-nhat/', 'Luyện nến Nhật', 'Nhận diện trên biểu đồ thật', 'menu-luyen-nen']]],
    ['Minh Trí', '', '', [
      ['/gioi-thieu/', 'Giới thiệu', 'Lê Minh Trí, hoạt động', 'menu-gioi-thieu'],
      ['https://zalo.me/0833703936', 'Nhắn Zalo tư vấn', '0833.70.3936', 'zalo']]]
  ];
  var P = location.pathname.replace(/index\.html$/, '');
  var trong = function (u) { return u !== '/' && u.indexOf('#') < 0 && P.indexOf(u) === 0; };
  var a = function (x) {
    return '<a href="' + x[0] + '" data-goatcounter-click="' + x[3] + '"' + (x[0] === P ? ' aria-current="page"' : '') +
      (x[0].charAt(0) !== '/' ? ' target="_blank" rel="noopener"' : '') + '><b>' + x[1] + '</b><small>' + x[2] + '</small></a>';
  };
  var bar = '', panel = '';
  G.forEach(function (g) {
    var on = g[1] === P || trong(g[1]) || g[3].some(function (x) { return trong(x[0]); });
    if (g[1]) bar += '<a href="' + g[1] + '" data-goatcounter-click="' + g[2] + '"' + (on ? ' aria-current="' + (g[1] === P ? 'page' : 'true') + '"' : '') + '>' + g[0] + '</a>';
    if (g[3].length) panel += '<div class="mn-g"><p>' + g[0] + '</p><div>' + g[3].map(a).join('') + '</div></div>';
  });
  var css = '.mn{position:sticky;top:0;z-index:40;background:#fff;border-bottom:1px solid #DCE3EE;font-family:"Be Vietnam Pro",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;line-height:1.4}' +
    '.mn *{box-sizing:border-box}.mn a{text-decoration:none;color:#334155}' +
    '.mn-w{max-width:1180px;margin:auto;padding:0 24px;height:62px;display:flex;align-items:center;gap:24px;position:relative}' +
    '.mn .mn-br{display:flex;align-items:center;gap:8px;font-size:18px;font-weight:800;line-height:1.12;color:#0A090B;white-space:nowrap;margin-right:auto}.mn-br svg{width:40px;height:40px;flex:none}.mn-br i{display:block;font-style:normal;font-size:12px;font-weight:700}' +
    '.mn-l{display:flex;gap:24px;font-size:14px;font-weight:500;white-space:nowrap}.mn-l a{padding:10px 0}.mn-l a:hover{color:#0E7490}.mn-l a[aria-current]{color:#0E7490;font-weight:700;box-shadow:inset 0 -2px #0E7490}' +
    '.mn .mn-mo{background:#0E7490;color:#fff;font-weight:700;font-size:14px;border-radius:999px;padding:9px 16px;white-space:nowrap}.mn .mn-mo:hover{background:#0B5A78}' +
    '.mn-b{display:flex;align-items:center;gap:8px;font:inherit;font-size:14px;font-weight:600;color:#0F172A;background:#F1F5FB;border:1px solid #DCE3EE;border-radius:12px;height:42px;padding:0 12px;cursor:pointer}.mn-b svg{width:18px;height:18px;stroke:currentColor;stroke-width:2;fill:none;stroke-linecap:round}' +
    '.mn a:focus-visible,.mn-b:focus-visible{outline:3px solid #22D3EE;outline-offset:2px}' +
    '.mn-p{position:absolute;right:20px;top:calc(100% + 6px);width:560px;max-height:calc(100vh - 84px);overflow:auto;background:#fff;border:1px solid #DCE3EE;border-radius:16px;box-shadow:0 24px 50px rgba(15,23,42,.16);padding:16px;display:grid;gap:16px}.mn-p[hidden]{display:none}' +
    '.mn-g p{margin:0 0 6px 10px;font-size:12px;font-weight:700;color:#B45309}.mn-g>div{display:grid;grid-template-columns:1fr 1fr;gap:4px}' +
    '.mn-g a{display:block;padding:9px 10px;border-radius:12px}.mn-g a:hover,.mn-g a[aria-current]{background:#E6F6FA}.mn-g b{display:block;font-size:16px;color:#0F172A}.mn-g small{display:block;font-size:12px;color:#475569}' +
    '@media(max-width:960px){.mn-l{display:none}.mn-w{height:58px;padding:0 16px;gap:12px}.mn-p{left:0;right:0;top:100%;width:auto;border-radius:0 0 16px 16px;border-width:0 0 1px;padding:16px 10px 16px;max-height:calc(100vh - 58px);max-height:calc(100dvh - 58px);overflow:auto}}' +
    '@media(max-width:380px){.mn .mn-br{font-size:16px;gap:8px}.mn-br svg{width:36px;height:36px}.mn-br i{font-size:12px}.mn .mn-mo{padding:8px 12px;font-size:14px}.mn-b span{display:none}}@media print{.mn{display:none}}';
  S.insertAdjacentHTML('beforebegin', '<style>' + css + '</style><div class="mn" role="navigation" aria-label="Menu chính"><div class="mn-w"><a class="mn-br" href="/" aria-label="Minh Trí Chứng Khoán, trang chủ"><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22" fill="#0A090B" stroke="#D4AE5E" stroke-width="3"/><path d="M13.5 14h21v5.6h-7.4V35h-6.2V19.6h-7.4z" fill="#F0D595"/></svg><span>Minh Trí<i>Chứng Khoán</i></span></a><div class="mn-l">' + bar +
    '</div><a class="mn-mo" href="/mo-tai-khoan/" data-goatcounter-click="menu-mo-tai-khoan">Mở tài khoản</a><button type="button" class="mn-b" aria-expanded="false" aria-controls="mnP"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg><span>Menu</span></button><div class="mn-p" id="mnP" hidden>' + panel + '</div></div></div>');
  var b = D.querySelector('.mn-b'), p = D.getElementById('mnP');
  var set = function (o) { p.hidden = !o; b.setAttribute('aria-expanded', o); };
  b.addEventListener('click', function () { set(p.hidden); });
  D.addEventListener('click', function (e) { if (!p.hidden && (!e.target.closest('.mn-p,.mn-b') || e.target.closest('.mn-p a'))) set(false); });
  D.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !p.hidden) { set(false); b.focus(); } });
  // Nút Zalo nổi ở góc phải dưới, có trên mọi trang dùng menu này.
  // Bỏ qua trang bảng tin livestream (có dòng chữ chạy ở đáy, hay được quay lên video).
  if (P !== '/tin-tuc-thi-truong/') {
    S.insertAdjacentHTML('beforebegin', '<style>' +
      '.mn-z{position:fixed;right:20px;bottom:20px;z-index:39;display:flex;align-items:center;gap:8px;height:52px;padding:0 24px 0 16px;border-radius:999px;background:#0068FF;color:#fff!important;font:700 16px/1 "Be Vietnam Pro",system-ui,sans-serif;text-decoration:none;box-shadow:0 8px 24px rgba(15,23,42,.24)}' +
      '.mn-z:hover{background:#0054CC}.mn-z:focus-visible{outline:3px solid #22D3EE;outline-offset:3px}.mn-z svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2;stroke-linejoin:round}' +
      // điện thoại: nút tròn; trang có nút gọi (.fab) thì nằm phía trên nút đó
      '@media(max-width:1440px){.mn-z{width:56px;height:56px;padding:0;justify-content:center;font-size:14px}.mn-z svg,.mn-z i{display:none}}' +
      '@media(max-width:840px){.mn-z{right:16px;bottom:calc(16px + env(safe-area-inset-bottom));width:56px;height:56px;padding:0;justify-content:center;font-size:14px}.mn-z svg,.mn-z i{display:none}.mn-z.mn-z2{bottom:84px}.mn-z.mn-z0{display:none}}' +
      '@media print{.mn-z{display:none}}</style>' +
      '<a class="mn-z" href="https://zalo.me/0833703936" target="_blank" rel="noopener" data-goatcounter-click="zalo-nut-noi" aria-label="Nhắn Zalo tư vấn"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg><span><i style="font-style:normal">Nhắn </i>Zalo</span></a>');
    D.addEventListener('DOMContentLoaded', function () {
      var z = D.querySelector('.mn-z');
      if (D.querySelector('.fab')) z.classList.add('mn-z2');
      if (P === '/mo-tai-khoan/') z.classList.add('mn-z0'); // trang này đã có thanh nút ở đáy trên điện thoại
    });
  }
})();
