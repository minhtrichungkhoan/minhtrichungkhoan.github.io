/* Khối "Toàn cảnh thị trường" trên trang chủ: bản rút gọn của Tổng quan thị trường (/ban-tin-thi-truong/)
   Dữ liệu: /data/ta.json, /data/lich-su-kien.json, /ban-tin-thi-truong/xnk.json */
(function () {
  'use strict';
  var box = document.getElementById('toanCanh'); if (!box) return;
  var get = function (u) { return fetch(u, { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); };
  var vn = function (v, d) { return Number(v).toLocaleString('vi-VN', { minimumFractionDigits: d, maximumFractionDigits: d }); };
  var sg = function (v) { return v == null ? '–' : (v > 0 ? '+' : '') + vn(v, 1) + '%'; };
  var cl = function (v) { return v == null ? '' : v > 0 ? 'up' : v < 0 ? 'dn' : ''; };
  var dmy = function (s) { return String(s || '').slice(0, 10).split('-').reverse().join('/'); };
  var esc = function (x) { return String(x).replace(/[&<>"]/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]; }); };
  var B = '/ban-tin-thi-truong/';
  var card = function (id, t, body, link) { return '<div class="tc-c card"><div class="tc-h"><b>' + t + '</b></div>' + body + '<a class="tc-a" data-goatcounter-click="toan-canh-' + id + '" href="' + (link || B + '#' + id) + '">' + (link ? 'Xem danh sách mã →' : 'Xem đầy đủ →') + '</a></div>'; };
  var go = function () {
    Promise.all([get('/data/ta.json'), get('/data/lich-su-kien.json'), get(B + 'xnk.json')]).then(function (r) {
      var ta = r[0], ev = r[1], xn = r[2], out = [];
      /* tín hiệu cuối phiên */
      if (ta && ta.rows) {
        var R = ta.rows, ds = Object.keys(R).map(function (k) { return R[k][12]; }).filter(Boolean).sort(), d = ds[ds.length - 1];
        if (d) {
          var G = [['Bứt phá kèm khối lượng', function (a) { return a[9] === 1 && a[7] >= 1.5; }, 1], ['MACD cắt lên', function (a) { return a[6] === 1; }, 1], ['Giá cắt lên MA50', function (a) { return a[13] === 1; }, 1], ['Giá thủng MA50', function (a) { return a[13] === -1; }, 0], ['MACD cắt xuống', function (a) { return a[6] === -1; }, 0]];
          var C = Object.keys(R).filter(function (k) { return R[k][12] === d && (R[k][11] || 0) >= 3; });
          out.push(card('tin-hieu', 'Tín hiệu kỹ thuật · phiên ' + dmy(d), '<ul class="tc-l">' + G.map(function (g) { var n = C.filter(function (k) { return g[1](R[k]); }); return '<li><span>' + g[0] + '</span><em class="' + (g[2] ? 'up' : 'dn') + '">' + n.length + ' mã</em>' + '' + '</li>'; }).join('') + '</ul>', '/tra-cuu/?tab=tin-hieu'));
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
