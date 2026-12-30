/* Trạng thái dòng tiền + 3 điểm nổi bật. Dùng ở trang chủ (#tong-quan) và trang Dòng tiền (#dtTN, bảng nổi #dtb-trang-thai).
   6 yếu tố, mỗi yếu tố tích cực +1, kém tích cực -1, còn lại 0. Tổng từ +2 là Tích cực, từ -2 là Kém tích cực, đủ 6 yếu tố đều -1 mới là Tiêu cực, ở giữa là Trung tính.
   Mốc chấm do Minh Trí duyệt 30/12/2026; đổi mốc thì sửa hàm cham() VÀ cột quy tắc bên cạnh. Cần đủ 5/6 yếu tố mới hiện, thiếu số thì bỏ, không ước đoán. */
(function () {
  'use strict';
  var D = document, HOME = window.PG === 'home', DT = window.PG === 'dong-tien'; if (!HOME && !DT) return;
  var TC = null, LS = null;
  var nf = function (v, d) { return Math.abs(v).toLocaleString('vi-VN', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); };
  var sg = function (v, d) { return (v > 0 ? '+' : v < 0 ? '−' : '') + nf(v, d); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]; }); };
  var dmy = function (d) { return String(d).split('-').reverse().join('/'); };
  var cuoi = function (a) { return a[a.length - 1]; };
  var cu = function (d, n) { return Date.now() - Date.parse(d) > n * 864e5; }; // số quá cũ thì không dùng để chấm
  var moc = function (v, len, xuong) { return v >= len ? 1 : v <= xuong ? -1 : 0; };
  var lay = function () { return { s: window.sfApi && window.sfApi.get(), k: window.knApi && window.knApi.get(), m: window.smApi && window.smApi.get && window.smApi.get() }; };
  // thanh khoản so với TB và phiên trước (trong phiên: cùng thời điểm)
  function tk(s) {
    if (!s) return {}; // luôn là giá trị so với giá trị
    return { tb: s.cung ? s.nhip : s.avg ? s.total / s.avg : null, truoc: s.cung ? s.nhipT : s.truoc ? s.total / s.truoc : null, cung: !!s.cung };
  }
  function cham() {
    var x = lay(), s = x.s, k = x.k, m = x.m, F = [], t = tk(s), vni = m && m.vni, dv = vni && vni.length > 1 ? (cuoi(vni) / vni[vni.length - 2] - 1) * 100 : null;
    var them = function (ten, so, diem, quy) { F.push({ t: ten, so: so, d: diem, q: quy }); };
    var p = t.tb == null ? null : (t.tb - 1) * 100;
    them('Thanh khoản', p == null || dv == null ? null : sg(Math.round(p)) + '% so với TB, VN-Index ' + sg(dv, 2) + '%', p == null || dv == null ? null : Math.round(p) >= 10 ? (dv > 0 ? 1 : dv < 0 ? -1 : 0) : 0, 'Cao hơn TB từ 10%: VN-Index tăng là tích cực, giảm là kém tích cực');
    var K = k && k.days ? k.days.slice(-5) : [], ok = K.length === 5 && K.every(function (d) { return d[3] != null; }) && !cu(cuoi(K)[0], 7), t5 = ok ? K.reduce(function (a, d) { return a + d[3]; }, 0) : null;
    them('Khối ngoại 5 phiên', ok ? (t5 >= 0 ? 'Mua ròng ' : 'Bán ròng ') + nf(t5) + ' tỷ đồng' : null, ok ? moc(t5, 500, -500) : null, 'Mua ròng từ 500 tỷ là tích cực, bán ròng từ 500 tỷ là kém tích cực');
    var N = s ? s.sectors.filter(function (z) { return z.c5 != null; }) : [], up = N.filter(function (z) { return z.c5 > 0; }).length;
    them('Độ rộng ngành 5 phiên', N.length >= 10 ? up + '/' + N.length + ' ngành tăng' : null, N.length >= 10 ? moc(up / N.length, 0.6, 0.4) : null, 'Từ 12/20 ngành tăng là tích cực, từ 8/20 trở xuống là kém tích cực');
    var u = LS && LS.usd, g = u && u.length > 20 && !cu(cuoi(u)[0], 8) ? (cuoi(u)[1] / u[u.length - 21][1] - 1) * 100 : null;
    them('Tỷ giá USD/VND 20 phiên', g == null ? null : sg(g, 2) + '%', g == null ? null : g <= -0.5 ? 1 : g >= 0.5 ? -1 : 0, 'USD giảm trên 0,5% là tích cực, tăng trên 0,5% là kém tích cực');
    var y = LS && LS.my10, l = y && y.length > 20 && !cu(cuoi(y)[0], 10) ? Math.round((cuoi(y)[1] - y[y.length - 21][1]) * 100) / 100 : null;
    them('Lợi suất Mỹ 10 năm, 20 phiên', l == null ? null : sg(l, 2) + ' điểm phần trăm', l == null ? null : l <= -0.15 ? 1 : l >= 0.15 ? -1 : 0, 'Giảm từ 0,15 điểm phần trăm là tích cực, tăng từ 0,15 là kém tích cực');
    var C = TC && TC.cs ? ['my', 'nhat', 'han', 'trung'].map(function (c) { return TC.cs[c]; }).filter(function (L) { return L && L.length > 5 && !cu(cuoi(L)[0], 10); }) : [], w = C.filter(function (L) { return cuoi(L)[1] > L[L.length - 6][1]; }).length;
    them('Chứng khoán Mỹ, Nhật, Hàn, Trung 5 phiên', C.length === 4 ? w + '/4 thị trường tăng' : null, C.length === 4 ? moc(w, 3, 1) : null, 'Từ 3/4 thị trường tăng là tích cực, từ 1/4 trở xuống là kém tích cực');
    var co = F.filter(function (f) { return f.d != null; }); if (co.length < 5) return null;
    var d = co.reduce(function (a, f) { return a + f.d; }, 0);
    return { F: F, d: d, n: co.length, ngay: s && s.date, live: !!(s && s.live), kq: d >= 2 ? 'Tích cực' : d === -F.length ? 'Tiêu cực' : d <= -2 ? 'Kém tích cực' : 'Trung tính', c: d >= 2 ? 1 : d <= -2 ? -1 : 0 };
  }
  var NH = { '1': ['Tích cực', 'up'], '-1': ['Kém tích cực', 'dn'], '0': ['Trung tính', ''] };
  var thanh = function (c) { return '<span class="tn3" aria-hidden="true"><i class="n' + (c < 0 ? ' on' : '') + '"></i><i class="t' + (c === 0 ? ' on' : '') + '"></i><i class="p' + (c > 0 ? ' on' : '') + '"></i></span>'; };
  var khi = function (R) { return (R.live ? 'Tạm tính trong phiên ' : 'Phiên ') + dmy(R.ngay); };

  function noiBat() {
    var x = lay(), s = x.s, k = x.k, m = x.m, L = [], v = m && m.vni; if (!s) return '';
    var cs = function (c) { return c > 0 ? 'up' : c < 0 ? 'dn' : ''; }, t = tk(s);
    if (v && v.length > 1) {
      var a = (cuoi(v) / v[v.length - 2] - 1) * 100, tr = t.truoc == null ? null : Math.round((t.truoc - 1) * 100), tb = t.tb == null ? null : Math.round((t.tb - 1) * 100);
      var so = function (p, voi) { return p === 0 ? 'ngang ' + voi : (p > 0 ? 'cao hơn ' : 'thấp hơn ') + voi + ' ' + nf(p) + '%'; };
      L.push(['VN-Index ' + (a >= 0 ? 'tăng' : 'giảm'), [tr != null ? 'Thanh khoản ' + so(tr, 'phiên trước') : '', tb != null ? so(tb, 'TB') : ''].filter(Boolean).join(', ') + (t.cung ? ' (cùng thời điểm)' : ''), sg(a, 2) + '%', cs(a), '/dong-tien/#thanh-khoan']);
    }
    var p1 = k && k.per && k.per[1];
    if (p1) { var top = p1.net >= 0 ? p1.top.buy[0] : p1.top.sell[0]; L.push(['Khối ngoại ' + (p1.net >= 0 ? 'mua ròng' : 'bán ròng'), top ? 'Nhiều nhất là ' + esc(top[0]) + ', ' + nf(top[2]) + ' tỷ đồng' : '', sg(p1.net) + ' tỷ', cs(p1.net), '/dong-tien/#khoi-ngoai']); }
    var h = s.sectors.filter(function (z) { return z.ratio != null && z.share >= 1; }).sort(function (a, b) { return b.ratio - a.ratio; })[0];
    if (h && h.ratio > 1) L.push(['Ngành ' + esc(h.name) + ' hút tiền mạnh nhất', 'Giao dịch bằng ' + nf(h.ratio * 100) + '% mức TB, giá ' + (h.c1 >= 0 ? 'tăng' : 'giảm'), sg(h.c1, 1) + '%', cs(h.c1), '/dong-tien/#nganh']);
    return L.length ? '<div class="tq-c wmk"><h3>' + L.length + ' điểm nổi bật</h3>' + L.map(function (i) { return '<a href="' + i[4] + '" data-goatcounter-click="home-noi-bat"><span><b>' + i[0] + '</b>' + (i[1] ? '<small>' + i[1] + '</small>' : '') + '</span><em class="' + i[3] + '">' + i[2] + '</em></a>'; }).join('') + '</div>' : '';
  }
  var ghi = function (el, h) { if (el && el._h !== h) { el._h = h; el.innerHTML = h; } };
  function ve() {
    var R = cham();
    if (HOME) {
      var nb = noiBat(), g = '';
      if (R) {
        var ch = R.F.filter(function (f) { return f.d; }), tt = R.n - ch.length;
        g = '<a class="tq-c tq-t wmk" href="/dong-tien/#trang-thai" data-goatcounter-click="home-thuan-nghich"><small>Trạng thái dòng tiền</small><strong class="' + NH[R.c][1] + '">' + R.kq + '</strong>' + thanh(R.c) +
          ch.map(function (f) { return '<span class="tq-r"><span>' + f.t + '</span><em class="' + NH[f.d][1] + '">' + NH[f.d][0] + '</em></span>'; }).join('') + (tt ? '<span class="tq-r"><span>' + (ch.length ? tt + ' yếu tố còn lại' : 'Cả ' + tt + ' yếu tố') + '</span><em>Trung tính</em></span>' : '') + '<u>Xem cách tính →</u></a>';
      }
      if (!nb && !g) return;
      ghi(D.getElementById('tqG'), g + nb); D.getElementById('tqN').textContent = R ? khi(R) : '';
      D.getElementById('tong-quan').hidden = false;
      try { if (window.goatcounter && window.goatcounter.bind_events) window.goatcounter.bind_events(); } catch (e) {}
      return;
    }
    var b = D.getElementById('dtTN'); if (!R) { b.hidden = true; return; }
    ghi(b, '<span>Trạng thái dòng tiền: <b class="' + NH[R.c][1] + '">' + R.kq + '</b></span>' + thanh(R.c) + '<small>' + (R.F.filter(function (f) { return f.d; }).map(function (f) { return f.t.replace(/ \d+ phiên$/, '').replace(/,? 20 phiên$/, '') + ': ' + NH[f.d][0].toLowerCase(); }).join('. ') || 'Các yếu tố đều trung tính') + '.</small><em>Xem cách tính →</em>'); b.hidden = false;
    ghi(D.getElementById('dtb-trang-thai'), '<div class="wmk"><p class="lc-note">' + khi(R) + '. Tổng điểm <b>' + (R.d > 0 ? '+' : R.d < 0 ? '−' : '') + Math.abs(R.d) + '</b>: <b class="' + NH[R.c][1] + '">' + R.kq + '</b>.</p>' + thanh(R.c) + '<div class="tnb">' + R.F.map(function (f) {
      return '<div><span><b>' + f.t + '</b><small>' + f.q + '.</small></span><span>' + (f.so || 'Chưa đủ số') + '</span><em class="' + (f.d == null ? '' : NH[f.d][1]) + '">' + (f.d == null ? 'Không tính' : NH[f.d][0]) + '</em></div>'; }).join('') + '</div></div>' +
      '<p class="sf-note">Mỗi yếu tố tích cực được +1 điểm, kém tích cực −1 điểm, trung tính 0 điểm. Tổng từ +2 trở lên là Tích cực, từ −2 trở xuống là Kém tích cực, còn lại là Trung tính. Chỉ khi cả 6 yếu tố đều kém tích cực mới là Tiêu cực. Cách chấm này mô tả điều kiện hiện tại, không dự báo giá và không phải khuyến nghị mua bán.</p>');
  }
  var J = function (u) { return fetch(u, { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); };
  J('/data/toan-cau.json').then(function (j) { TC = j; ve(); }); J('/dong-tien/lai-suat.json').then(function (j) { LS = j; ve(); });
  ['sf-ready', 'kn-ready', 'sm-ready', 'dt-moi'].forEach(function (e) { D.addEventListener(e, ve); });
  window.TK_SO = tk; ve();
})();
