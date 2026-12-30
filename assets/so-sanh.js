/* So sánh 2–4 mã (trang Tra cứu, tab So sánh). Dùng số liệu sẵn có: rank.json (P/E, P/B, vốn hoá theo giá hôm nay), px/<MÃ>.json (giá, KQKD quý). Không chấm mã nào tốt hơn. */
(function () {
  'use strict';
  var D = document, box = D.getElementById('soSanh'); if (!box || window.PG !== 'tra-cuu') return;
  var MAU = ['#0E7490', '#D97706', '#7C3AED', '#475569'], CUR = '', THEM = [], TAY = false, KY = 250, PX = {}, LUOT = 0;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var ok = function (x) { return typeof x === 'number' && isFinite(x); }, nf = function (x, n) { return ok(x) ? x.toLocaleString('vi-VN', { minimumFractionDigits: n || 0, maximumFractionDigits: n || 0 }).replace('-', '−') : '–'; };
  var pc = function (x) { return ok(x) ? nf(x * 100, 1) + '%' : '–'; }, sg = function (x) { return ok(x) ? '<span class="' + (x > 0 ? 'up' : x < 0 ? 'dn' : '') + '">' + (x > 0 ? '+' : '') + pc(x) + '</span>' : '–'; }, gr = function (a, b) { return ok(a) && ok(b) && b > 0 ? a / b - 1 : null; };
  var lay = function (c) { return PX[c] || (PX[c] = fetch('/data/px/' + c + '.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; })); };
  var GD = null, hang = function () { return typeof loadRank === 'function' ? loadRank().then(function (j) { return j && j.groups || {}; }) : Promise.resolve({}); };
  function goiY(G) { // chưa tự chọn thì lấy 2 mã vốn hoá lớn nhất cùng ngành
    var k = Object.keys(G).filter(function (x) { return G[x].some(function (r) { return r[0] === CUR; }); })[0];
    return k ? G[k].filter(function (r) { return r[0] !== CUR && r[5] > 0 && (!GD || GD[r[0]] >= 1); }).sort(function (a, b) { return b[5] - a[5]; }).slice(0, 2).map(function (r) { return r[0]; }) : [];
  }
  function ve(loi) {
    var L = ++LUOT;
    (typeof loadGD === 'function' ? loadGD() : Promise.resolve(null)).then(function (x) { GD = x; return hang(); }).then(function (G) {
      if (!TAY) THEM = goiY(G);
      var M = [CUR].concat(THEM.filter(function (c) { return c !== CUR; })).slice(0, 4), R = {}; Object.keys(G).forEach(function (k) { G[k].forEach(function (r) { R[r[0]] = r; }); });
      return Promise.all(M.map(lay)).then(function (A) {
        if (L !== LUOT) return;
        var S = M.map(function (c, i) {
          var p = A[i] || {}, b = p.bars || [], n = b.length, r = R[c] || [], f = p.fin || {}, m = f.np ? f.np.length - 1 : -1, x = n ? b[n - 1][4] : null, nay = ok(r[6]) && r[6] > 0 ? r[6] : x;
          var t = function (k) { return n > k ? nay / b[n - 1 - k][4] - 1 : null; }, y = b.slice(-250), hi = y.length ? Math.max.apply(null, y.map(function (z) { return z[2]; })) : null;
          return { c: c, i: i, b: b, q: m >= 0 && f.q ? String(f.q[m]).replace(/\/(\d\d)$/, '/20$1') : '', o: [nay, r[5], r[1], r[2], r[3], r[4], m >= 4 && f.rev ? gr(f.rev[m], f.rev[m - 4]) : null, m >= 4 ? gr(f.np[m], f.np[m - 4]) : null, t(21), t(63), t(250), hi ? Math.min(0, nay / hi - 1) : null] };
        });
        var qs = S.map(function (s) { return s.q; }).filter(function (q, i, a) { return q && a.indexOf(q) === i; }), q1 = qs.length === 1 ? qs[0] : '';
        var lan = function (n) { return function (x) { return ok(x) && x > 0 ? nf(x, n) + ' lần' : '–'; }; }, tien = function (x) { return nf(x); };
        var H = [['Giá (đồng)', tien], ['Vốn hoá (tỷ đồng)', tien], ['P/E', lan(1)], ['P/B', lan(2)], ['ROE 4 quý', pc], ['Biên lợi nhuận ròng', pc], ['Doanh thu ' + (q1 || 'quý') + ' so cùng kỳ', sg, 1], ['Lợi nhuận ' + (q1 || 'quý') + ' so cùng kỳ', sg, 1], ['Giá 1 tháng', sg], ['Giá 3 tháng', sg], ['Giá 1 năm', sg], ['So với đỉnh 52 tuần', sg]];
        box.innerHTML = '<div class="card ss"><div class="ss-h"><h3>So sánh ' + esc(CUR) + ' với mã khác</h3><p>' + (TAY ? 'Chọn tối đa 4 mã.' : 'Gợi ý mã vốn hoá lớn cùng ngành. Bạn có thể đổi, tối đa 4 mã.') + '</p></div>' +
          '<form class="ss-f"><div class="ss-m">' + S.map(function (s) { return '<span style="--m:' + MAU[s.i] + '"><b>' + esc(s.c) + '</b>' + (s.i ? '<button type="button" data-bo="' + esc(s.c) + '" aria-label="Bỏ mã ' + esc(s.c) + '">×</button>' : '') + '</span>'; }).join('') + '</div>' +
          (S.length < 4 ? '<input id="ssMa" maxlength="3" placeholder="Thêm mã" aria-label="Thêm mã để so sánh" autocomplete="off" autocapitalize="characters" spellcheck="false"><button type="submit">Thêm</button>' : '') + '</form><p class="ss-e" role="alert">' + esc(loi || '') + '</p>' +
          '<div class="ss-c"><div class="ss-ky">' + [[63, '3 tháng'], [250, '1 năm'], [750, '3 năm']].map(function (k) { return '<button type="button" data-ky="' + k[0] + '" aria-pressed="' + (KY === k[0]) + '">' + k[1] + '</button>'; }).join('') + '</div><div id="ssBd"></div></div>' +
          '<div class="ss-w"><table><thead><tr><th></th>' + S.map(function (s) { return '<th style="--m:' + MAU[s.i] + '"><a href="/tra-cuu/?ma=' + esc(s.c) + '">' + esc(s.c) + '</a></th>'; }).join('') + '</tr></thead><tbody>' + H.map(function (h, i) { return '<tr><td>' + esc(h[0]) + '</td>' + S.map(function (s) { return '<td>' + h[1](s.o[i]) + (h[2] && !q1 && ok(s.o[i]) ? '<small>' + esc(s.q) + '</small>' : '') + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>' +
          '<p class="ss-n">P/E, P/B, vốn hoá theo giá hôm nay. Chỉ nên so các mã cùng ngành; P/E thấp hơn chưa chắc là rẻ hơn. Thông tin để tham khảo, không phải khuyến nghị mua/bán.</p></div>';
        bieuDo(S);
      });
    });
  }
  function bieuDo(S) {
    if (typeof LC !== 'function') return;
    var goc = S[0].b.slice(-KY - 1), ng = goc.map(function (x) { return x[0]; });
    var ser = S.map(function (s) { var m = {}; s.b.slice(-KY - 60).forEach(function (x) { m[x[0]] = x[4]; }); var d = null; return { n: s.c, c: MAU[s.i], w: s.i ? 1.8 : 2.6, v: ng.map(function (t) { var v = m[t]; if (!ok(v)) return null; if (d == null) d = v; return (v / d - 1) * 100; }) }; });
    LC(D.getElementById('ssBd'), { labels: ng, series: ser, zero: true, h: 240, aria: 'Biểu đồ so sánh diễn biến giá', fmt: function (v) { return (v > 0 ? '+' : '') + nf(v, Math.abs(v) < 10 ? 1 : 0) + '%'; } });
  }
  box.addEventListener('click', function (e) {
    var b = e.target.closest('[data-bo]'), k = e.target.closest('[data-ky]');
    if (b) { THEM = THEM.filter(function (c) { return c !== b.dataset.bo; }); TAY = true; ve(); }
    if (k) { KY = +k.dataset.ky; ve(); }
  });
  box.addEventListener('submit', function (e) {
    e.preventDefault(); var c = D.getElementById('ssMa').value.trim().toUpperCase(); if (!/^[A-Z0-9]{3}$/.test(c)) return ve('Mã gồm 3 ký tự, ví dụ HPG.');
    if (c === CUR || THEM.indexOf(c) >= 0) return ve('Mã ' + c + ' đã có trong bảng.');
    lay(c).then(function (p) { if (!p || !p.bars || !p.bars.length) { delete PX[c]; return ve('Chưa có số liệu mã ' + c + '.'); } THEM.push(c); TAY = true; ve(); if (window.gc) window.gc('so-sanh/' + c, 'So sánh: thêm ' + c); });
  });
  // chỉ tải khi mở tab So sánh
  var can = function () { var c = (window.curCode || '').toUpperCase(); if (!c || box.parentElement.hidden) return; if (c !== CUR) { CUR = c; TAY = false; THEM = []; ve(); } };
  new MutationObserver(can).observe(box.parentElement, { attributes: true, attributeFilter: ['hidden'] });
  new MutationObserver(can).observe(D.getElementById('askCode'), { childList: true, characterData: true, subtree: true });
  D.addEventListener('gia:moi', function () { if (CUR && !box.parentElement.hidden && !(D.activeElement && box.contains(D.activeElement))) ve(); });
})();
