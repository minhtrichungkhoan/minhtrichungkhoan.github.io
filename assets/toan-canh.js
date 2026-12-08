/* Khối "Toàn cảnh thị trường" trên trang chủ: bản rút gọn của Bảng tin thị trường (/ung-dung/livestream/)
   Dữ liệu: /data/sector-map.json, /data/ta.json, /data/lich-su-kien.json, /ung-dung/livestream/xnk.json */
(function () {
  'use strict';
  var box = document.getElementById('toanCanh'); if (!box) return;
  var get = function (u) { return fetch(u, { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); };
  var vn = function (v, d) { return Number(v).toLocaleString('vi-VN', { minimumFractionDigits: d, maximumFractionDigits: d }); };
  var sg = function (v) { return v == null ? '–' : (v > 0 ? '+' : '') + vn(v, 1) + '%'; };
  var cl = function (v) { return v == null ? '' : v > 0 ? 'up' : v < 0 ? 'dn' : ''; };
  var dmy = function (s) { return String(s || '').slice(0, 10).split('-').reverse().join('/'); };
  var esc = function (x) { return String(x).replace(/[&<>"]/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]; }); };
  var B = '/ung-dung/livestream/';
  var card = function (id, t, body, link) { return '<div class="tc-c card"><div class="tc-h"><b>' + t + '</b></div>' + body + '<a class="tc-a" data-goatcounter-click="toan-canh-' + id + '" href="' + B + '#' + id + '">Xem đầy đủ →</a></div>'; };
  var go = function () {
    Promise.all([get('/data/sector-map.json'), get('/data/ta.json'), get('/data/lich-su-kien.json'), get(B + 'xnk.json')]).then(function (r) {
      var sm = r[0], ta = r[1], ev = r[2], xn = r[3], out = [];
      /* sức mạnh ngành 1 tháng */
      if (sm && sm.sectors) {
        var L = sm.sectors.map(function (s) { var w = 0, a = 0; s.s.forEach(function (x) { var c = x[5] || [], n = c.length; if (n > 20 && c[n - 1] && c[n - 21] && x[1] > 0) { w += x[1]; a += x[1] * (c[n - 1] / c[n - 21] - 1) * 100; } }); return { n: s.n, v: w ? a / w : null }; }).filter(function (x) { return x.v != null; }).sort(function (a, b) { return b.v - a.v; });
        if (L.length) {
          var row = function (x) { return '<li><span>' + esc(x.n) + '</span><em class="' + cl(x.v) + '">' + sg(x.v) + '</em></li>'; };
          out.push(card('vi-mo', 'Sức mạnh ngành 1 tháng', '<div class="tc-2"><div><small>Mạnh nhất</small><ul>' + L.slice(0, 3).map(row).join('') + '</ul></div><div><small>Yếu nhất</small><ul>' + L.slice(-3).reverse().map(row).join('') + '</ul></div></div>'));
        }
      }
      /* tín hiệu cuối phiên */
      if (ta && ta.rows) {
        var R = ta.rows, ds = Object.keys(R).map(function (k) { return R[k][12]; }).filter(Boolean).sort(), d = ds[ds.length - 1];
        if (d) {
          var G = [['Bứt phá kèm khối lượng', function (a) { return a[9] === 1 && a[7] >= 1.5; }, 1], ['MACD cắt lên', function (a) { return a[6] === 1; }, 1], ['Giá cắt lên MA50', function (a) { return a[13] === 1; }, 1], ['Giá thủng MA50', function (a) { return a[13] === -1; }, 0], ['MACD cắt xuống', function (a) { return a[6] === -1; }, 0]];
          var C = Object.keys(R).filter(function (k) { return R[k][12] === d && (R[k][11] || 0) >= 3; });
          out.push(card('tin-hieu', 'Tín hiệu kỹ thuật · phiên ' + dmy(d), '<ul class="tc-l">' + G.map(function (g) { var n = C.filter(function (k) { return g[1](R[k]); }); return '<li><span>' + g[0] + '</span><em class="' + (g[2] ? 'up' : 'dn') + '">' + n.length + ' mã</em>' + (n.length ? '<small>' + n.sort(function (a, b) { return (R[b][11] || 0) - (R[a][11] || 0); }).slice(0, 4).join(', ') + '</small>' : '') + '</li>'; }).join('') + '</ul>'));
        }
      }
      /* lịch sự kiện 7 ngày */
      if (ev && ev.items) {
        var td = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10), t7 = new Date(Date.now() + 7 * 3600e3 + 7 * 864e5).toISOString().slice(0, 10);
        var E = ev.items.filter(function (e) { return e[1] >= td && e[1] <= t7; });
        out.push(card('lich-su-kien', 'Lịch sự kiện 7 ngày tới', E.length ? '<ul class="tc-l">' + E.slice(0, 5).map(function (e) { return '<li><span><b>' + e[0] + '</b> ' + esc(e[2]) + '</span><em>' + dmy(e[1]).slice(0, 5) + '</em></li>'; }).join('') + '</ul>' + (E.length > 5 ? '<p class="tc-n">và ' + (E.length - 5) + ' sự kiện khác</p>' : '') : '<p class="tc-n">Chưa có sự kiện trong 7 ngày tới.</p>'));
      }
      /* xuất nhập khẩu */
      if (xn && xn.thang && xn.thang.length) {
        var T = xn.thang[xn.thang.length - 1], b = T.xk - T.nk, y = T.lk_xk - T.lk_nk;
        out.push(card('xuat-nhap-khau', 'Xuất nhập khẩu ' + xn.nam, '<ul class="tc-l"><li><span>Tháng ' + T.t + '</span><em class="' + cl(b) + '">' + (b >= 0 ? 'Xuất siêu ' : 'Nhập siêu ') + vn(Math.abs(b), 2) + ' tỷ USD</em></li><li><span>Xuất khẩu ' + T.t + ' tháng</span><em>' + vn(T.lk_xk, 2) + ' tỷ USD</em><small>' + (T.tg_xk != null ? '+' + vn(T.tg_xk, 1) + '% so với cùng kỳ' : '') + '</small></li><li><span>Cán cân ' + T.t + ' tháng</span><em class="' + cl(y) + '">' + (y >= 0 ? 'Xuất siêu ' : 'Nhập siêu ') + vn(Math.abs(y), 2) + ' tỷ USD</em></li></ul><p class="tc-n">Nguồn: Cục Thống kê</p>'));
      }
      if (!out.length) return;
      document.getElementById('tcG').innerHTML = out.join('');
      try { if (window.goatcounter && window.goatcounter.bind_events) window.goatcounter.bind_events(); } catch (e) {}
      box.hidden = false;
    });
  };
  if ('IntersectionObserver' in window) { var io = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); go(); } }, { rootMargin: '600px' }); io.observe(document.getElementById('toan-canh') || box); } else go();
})();
