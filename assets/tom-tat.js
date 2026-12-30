/* Trang Cổ phiếu: hàng tóm tắt dưới giá (#tomTat), 5 ô: định giá, tài chính, xu hướng giá, khối ngoại, giá mục tiêu. Bấm ô nào mở phần đó.
   Không tự tính số: index.html, assets/tai-chinh.js, hs.js, ctck.js gọi TT_GHI(mã, ô, {v: dòng chính, s: dòng phụ, c: up|dn|''}). Phần nào thiếu số thì không có ô. */
(function () {
  'use strict';
  var D = document, box = D.getElementById('tomTat'); if (!box || window.PG !== 'tra-cuu') return;
  var O = [['gia', 'Định giá'], ['tc', 'Tài chính'], ['xh', 'Xu hướng giá'], ['kn', 'Khối ngoại 20 phiên'], ['ctck', 'Giá mục tiêu CTCK']], CU = '';
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  function ve() {
    var T = window.TT || {}, L = T.code && T.code === window.curCode ? O.filter(function (o) { return T.o[o[0]]; }) : [];
    var h = L.map(function (o) { var x = T.o[o[0]]; return '<button type="button" data-o="' + o[0] + '"><small>' + o[1] + '</small><b class="' + (x.c || '') + '">' + esc(x.v) + '</b><span>' + esc(x.s || '') + '</span></button>'; }).join('');
    if (h === CU) return; CU = h; box.innerHTML = h; box.hidden = L.length < 2; box.dataset.n = L.length;
  }
  D.addEventListener('tt:moi', ve);
  box.addEventListener('click', function (e) {
    var b = e.target.closest('[data-o]'); if (!b) return; var k = b.dataset.o, t = D.getElementById('mt-' + (k === 'kn' ? 'hs' : k)), den = t && t.parentElement;
    if (k === 'xh') den = D.getElementById('doThi'); else if (t) t.click(); if (k === 'kn' && window.HS_MO) window.HS_MO('kn');
    if (den) { var g = D.getElementById('sForm'), y = den.getBoundingClientRect().top - (g ? Math.max(0, 62 + g.offsetHeight + 20) : 80); window.scrollBy({ top: y, behavior: window.matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }
    if (window.gc) window.gc('tom-tat/' + k, 'Tóm tắt mã: ' + k);
  });
  ve();
})();
