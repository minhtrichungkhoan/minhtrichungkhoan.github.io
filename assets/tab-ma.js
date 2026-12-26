/* Trang Tra cứu: gom các khối của một mã thành 6 tab (Định giá, Phương pháp, Tài chính, So sánh, CTCK, Hồ sơ & tin) cho đỡ phải cuộn,
   và bảng nổi dùng chung window.BANG_NOI(tiêu đề, html): bấm ra ngoài hoặc phím Esc là đóng.
   Phải chạy TRƯỚC khoa.js, pttc.js, hs.js, ctck.js (các tệp đó chỉ tìm khối theo id nên không cần sửa khi đổi tab). */
(function () {
  'use strict';
  if (window.PG !== 'tra-cuu') return;
  var D = document, $ = function (i) { return D.getElementById(i); }, term = D.querySelector('#thi-truong .term'), mk = term && term.querySelector('.mk'); if (!mk) return;
  var dlg = D.createElement('dialog'); dlg.className = 'bn'; D.body.appendChild(dlg);
  dlg.addEventListener('click', function (e) { if (e.target === dlg || e.target.closest('.bn-x')) dlg.close(); });
  dlg.addEventListener('close', function () { D.documentElement.style.overflow = ''; });
  window.BANG_NOI = function (t, html) {
    dlg.innerHTML = '<div class="bn-w"><header><h3></h3><button type="button" class="bn-x" aria-label="Đóng">×</button></header><div class="bn-b" tabindex="0">' + html + '</div></div>';
    dlg.querySelector('h3').textContent = t; dlg.setAttribute('aria-label', t); D.documentElement.style.overflow = 'hidden'; dlg.showModal(); dlg.querySelector('.bn-b').scrollTop = 0;
  };
  var ss = D.createElement('div'); ss.id = 'soSanh';
  /* Tài chính: 3 phần, mỗi lần hiện một phần. #hq do index.html (renderRatios) điền, #hsTC do hs.js điền */
  var the = function (id) { var x = D.createElement('div'); x.id = id; return x; }, tc = D.createElement('div'), PH = [['quy', 'Theo quý', [$('qp'), $('hq')]], ['nam', '8 năm', [the('hsTC')]], ['pt', 'Phân tích', [$('pttc')]]];
  tc.innerHTML = '<div class="sg3" role="group" aria-label="Phần tài chính">' + PH.map(function (p, i) { return '<button type="button" data-ph="' + p[0] + '" aria-pressed="' + !i + '">' + p[1] + '</button>'; }).join('') + '</div>';
  PH.forEach(function (p, i) { var x = D.createElement('div'); x.className = 'sg3-p'; x.dataset.p = p[0]; x.hidden = !!i; p[2].forEach(function (y) { if (y) x.appendChild(y); }); tc.appendChild(x); });
  tc.firstChild.addEventListener('click', function (e) { var b = e.target.closest('[data-ph]'); if (!b) return; tc.querySelectorAll('[data-ph]').forEach(function (y) { y.setAttribute('aria-pressed', y === b); }); tc.querySelectorAll('.sg3-p').forEach(function (y) { y.hidden = y.dataset.p !== b.dataset.ph; }); if (window.gc) window.gc('tra-cuu/tai-chinh-' + b.dataset.ph, 'Tài chính: ' + b.textContent); });
  var T = [['gia', 'Định giá', [$('ratios') && $('ratios').parentElement, the('ptDG'), $('rank')]], ['pp', 'Phương pháp', [the('ptPP')]], ['tc', 'Tài chính', [tc]], ['ss', 'So sánh', [ss]], ['ctck', 'CTCK', [$('ctck')]], ['hs', 'Hồ sơ & tin', [$('hs')]]];
  var bar = D.createElement('div'), P = {}, cur = 'gia'; bar.className = 'mt'; bar.setAttribute('role', 'tablist'); bar.setAttribute('aria-label', 'Thông tin về mã');
  bar.innerHTML = T.map(function (t) { return '<button type="button" role="tab" id="mt-' + t[0] + '" aria-controls="mp-' + t[0] + '" data-mt="' + t[0] + '">' + t[1].replace('&', '&amp;') + '</button>'; }).join('');
  mk.id = 'doThi'; mk.before(bar); /* đồ thị giá nằm dưới phần tab */ var sau = bar;
  T.forEach(function (t) { var p = D.createElement('div'); p.className = 'mp'; p.id = 'mp-' + t[0]; p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', 'mt-' + t[0]); t[2].forEach(function (x) { if (x) p.appendChild(x); }); P[t[0]] = p; sau.after(p); sau = p; });
  var trong = D.createElement('p'); trong.className = 'mp-0'; trong.textContent = 'Chưa có báo cáo của công ty chứng khoán về mã này.'; P.ctck.appendChild(trong);
  function mo(k, luu) {
    cur = k; T.forEach(function (t) { var on = t[0] === k, b = $('mt-' + t[0]); P[t[0]].hidden = !on; if (on && luu && bar.scrollWidth > bar.clientWidth) bar.scrollLeft = b.offsetLeft - bar.clientWidth / 2 + b.offsetWidth / 2; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
    if (luu && window.gc) window.gc('tra-cuu/tab-' + k, 'Tra cứu: tab ' + k);
  }
  bar.addEventListener('click', function (e) { var b = e.target.closest('[data-mt]'); if (b) mo(b.dataset.mt, 1); });
  bar.addEventListener('keydown', function (e) { var s = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!s) return; e.preventDefault(); var i = T.findIndex(function (t) { return t[0] === cur; }); mo(T[(i + s + T.length) % T.length][0], 1); $('mt-' + cur).focus(); });
  // mã không có số liệu: trang ẩn .mk (đồ thị); ẩn luôn tab để không hiện khung trống
  var dong = function () { var an = mk.hidden; bar.hidden = an; T.forEach(function (t) { P[t[0]].hidden = an || t[0] !== cur; }); trong.hidden = !$('ctck').hidden; };
  new MutationObserver(dong).observe(mk, { attributes: true, attributeFilter: ['hidden'] });
  new MutationObserver(dong).observe($('ctck'), { attributes: true, attributeFilter: ['hidden'] });
  mo(cur); dong();
})();
