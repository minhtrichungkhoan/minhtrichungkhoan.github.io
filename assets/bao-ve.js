/* Chống sao chép nội dung, dùng chung cho mọi trang có menu (menu.js tự gọi tệp này).
   Muốn cho phép chép ở một chỗ: thêm class "cho-chep" vào khối đó. Muốn tắt hết: bỏ dòng gọi bao-ve.js trong menu.js. */
(function () {
  'use strict';
  var GOC = 'https://minhtrichungkhoan.com.vn', D = document;
  var NHA = /^(www\.)?minhtrichungkhoan\.(com\.vn|github\.io)$|^minhtrichungkhoan-com-vn\.translate\.goog$|^(localhost|127\.0\.0\.1)$/;

  // 1. Trang bị chép nguyên sang nơi khác: đưa khách về trang gốc
  if (!NHA.test(location.hostname)) {
    location.replace(GOC + (/^https?:$/.test(location.protocol) ? location.pathname + location.search : '/'));
    return;
  }
  // 2. Trang bị nhúng vào trang của người khác: che nội dung, chỉ để lại đường dẫn về trang gốc
  if (window.top !== window) {
    var la = true;
    try { la = !NHA.test(window.top.location.hostname); } catch (e) {}
    if (la) {
      D.body.innerHTML = '<p style="padding:48px 20px;text-align:center;font:600 18px/1.6 system-ui,sans-serif"><a target="_blank" rel="noopener" href="' + GOC + '">Xem nội dung tại minhtrichungkhoan.com.vn</a></p>';
      return;
    }
  }

  // 3. Chặn bôi đen, chép, kéo ảnh, bấm chuột phải, lưu trang, in
  var MO = 'input,textarea,select,[contenteditable],footer,a[href^="tel:"],.cho-chep';
  var CSS = 'html{-webkit-user-select:none;user-select:none}' +
    MO.split(',').map(function (s) { return s + ',' + s + ' *'; }).join(',') + '{-webkit-user-select:text;user-select:text}' +
    'img{-webkit-touch-callout:none;-webkit-user-drag:none}img[src*="qr"]{-webkit-touch-callout:default}' +
    '@media print{body>*{display:none!important}body::after{content:"Nội dung thuộc bản quyền Minh Trí Chứng Khoán. Xem tại minhtrichungkhoan.com.vn";display:block;padding:40px;font:600 18px/1.6 system-ui,sans-serif}}';
  var el = function (n) { return n && n.nodeType === 3 ? n.parentElement : n; };
  var duoc = function (n) { n = el(n); return !!(n && n.closest && n.closest(MO)); };

  var hop, hen;
  function bao() {
    if (!hop) {
      hop = D.createElement('div');
      hop.setAttribute('role', 'status');
      hop.style.cssText = 'position:fixed;left:50%;bottom:92px;transform:translateX(-50%);z-index:9999;width:max-content;max-width:calc(100vw - 32px);box-sizing:border-box;display:flex;align-items:center;gap:14px;padding:12px 14px 12px 18px;border-radius:14px;background:#0F172A;color:#fff;font:500 14.5px/1.45 "Be Vietnam Pro",system-ui,sans-serif;box-shadow:0 12px 32px rgba(15,23,42,.32)';
      hop.innerHTML = '<span>Nội dung thuộc bản quyền Minh Trí Chứng Khoán. Bạn có thể chia sẻ bằng đường dẫn.</span><button type="button" style="flex:none;border:0;border-radius:999px;padding:10px 14px;background:#fff;color:#0F172A;font:inherit;font-weight:700;cursor:pointer">Chép đường dẫn</button>';
      hop.lastChild.onclick = function () {
        var b = this, u = location.href;
        (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(function () { b.textContent = 'Đã chép'; }, function () { prompt('Chép đường dẫn này:', u); });
      };
      D.body.appendChild(hop);
    }
    hop.lastChild.textContent = 'Chép đường dẫn';
    hop.style.display = 'flex';
    clearTimeout(hen); hen = setTimeout(function () { hop.style.display = 'none'; }, 5000);
  }

  function gan(d) {
    if (!d || !d.documentElement || d.__baoVe) return;
    d.__baoVe = 1;
    var s = d.createElement('style'); s.textContent = CSS; (d.head || d.documentElement).appendChild(s);
    var chan = function (e) {
      var g = d.getSelection(), n = g && g.anchorNode;
      if (duoc(e.target) || (n && !g.isCollapsed && duoc(n) && duoc(g.focusNode))) return;
      e.preventDefault(); bao();
    };
    d.addEventListener('copy', chan);
    d.addEventListener('cut', chan);
    d.addEventListener('dragstart', function (e) { if (!duoc(e.target)) e.preventDefault(); });
    d.addEventListener('contextmenu', function (e) {
      var t = el(e.target), anh = t.closest('img');
      if (duoc(t) || (anh && /qr/i.test(anh.src)) || (!anh && t.closest('a[href]'))) return; // vẫn mở đường dẫn ở thẻ mới, quét mã QR được
      e.preventDefault(); bao();
    });
    d.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && /^[su]$/i.test(e.key)) { e.preventDefault(); bao(); }
    });
  }
  gan(D);
  // khung số liệu nhúng trong chính web (ngành Ngân hàng, Chứng khoán)
  function khung(f) { try { gan(f.contentDocument); } catch (e) {} }
  D.addEventListener('load', function (e) { if (e.target.tagName === 'IFRAME') khung(e.target); }, true);
  [].forEach.call(D.querySelectorAll('iframe'), khung);
})();
