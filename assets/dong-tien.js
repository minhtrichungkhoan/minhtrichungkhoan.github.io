/* Trang Dòng tiền: nhịp khớp lệnh, số vĩ mô và các bảng nổi chi tiết. Phần khách thấy đầu tiên nằm ở assets/dong-tien-xem.js.
   Đường dẫn riêng (khoi-ngoai, thanh-khoan, nganh mở tab; còn lại mở bảng nổi): /dong-tien/#thanh-khoan, #khoi-ngoai, #nganh, #lai-suat, #ty-gia, #toan-cau (link cũ ?tab=khoi-ngoai, ?tab=dong-tien-nganh vẫn mở đúng).
   window.DT_NHIP: nhịp khớp lệnh HOSE từng 5 phút (bảng giá VPS, cho phép trình duyệt gọi).
     rP, rTP = KHỐI LƯỢNG lũy kế ÷ bình quân, ÷ phiên trước: chỉ dùng cho biểu đồ khối lượng.
     soGT(ngày, phiên trước, phút, hàm cộng) = GIÁ TRỊ hôm nay ÷ giá trị phiên trước, ÷ TB ở CÙNG THỜI ĐIỂM (data/nhip-gia-tri.json, scripts/nhip_gia_tri.mjs).
     Số đang hiện là giá trị (tỷ đồng) thì chỉ được so với giá trị; thiếu số thì null, không lấy khối lượng thay.
     Chỉ dùng phần khớp lệnh liên tục 9h15–14h30 vì nguồn hay thiếu nến ATC. */
/* Lãi suất, tỷ giá: /dong-tien/lai-suat.json, scripts/lai_suat.mjs ghép số mới trước khi đăng. Thiếu tệp thì hai ô này tự ẩn.
   Lãi suất qua đêm và bơm/hút tiền nhập tay; quá 30 ngày không có số mới thì tự ẩn. */
(function () {
  'use strict';
  var DT = window.PG === 'dong-tien'; if (!DT && window.PG !== 'home') return; // trang chủ chỉ dùng phần nhịp khớp lệnh (DT_NHIP)
  var D = document, $ = function (i) { return D.getElementById(i); };
  var nf = function (v, d) { return Math.abs(v).toLocaleString('vi-VN', { maximumFractionDigits: d || 0 }); };
  var sg = function (v, d) { return (v > 0 ? '+' : v < 0 ? '−' : '') + nf(v, d); }, cl = function (v) { return v > 0 ? 'up' : v < 0 ? 'dn' : ''; };
  var dmy = function (d) { return String(d).split('-').reverse().join('/'); };
  var vn = function (ms) { return new Date(ms + 7 * 3600e3).toISOString(); };

  /* ---------- nhịp khớp lệnh ---------- */
  var N = window.DT_NHIP = { ng: null, gt: null, soG: 0, soGT: soGT, nhan: [], nay: [], truoc: [], tb: [], so: 0, lay: lay }, luc = 0, dang = null;
  /* ---------- giá trị khớp lệnh lũy kế các phiên trước ---------- */
  var G = null;
  function taiG() { return fetch('/data/nhip-gia-tri.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { if (j && j.ngay && j.moc && j.ma) G = N.g = j; }).catch(function () {}); }
  var choG = taiG();
  // giá trị lũy kế của phiên d đến phút m (nối thẳng giữa hai mốc 5 phút; nghỉ trưa đứng yên). Trước 9h20 chưa so được
  function taiPhut(L, m) {
    var M = G.moc, i; if (m < M[0]) return null; if (m >= M[M.length - 1]) return L[M.length - 1];
    for (i = 0; M[i + 1] <= m; i++); var dau = M[i + 1] - 5; return m <= dau ? L[i] : L[i] + (L[i + 1] - L[i]) * (m - dau) / 5;
  }
  function phienTruoc(d) { return Object.keys(G.ngay).filter(function (x) { return x < d; }).sort().slice(-10); }
  function soGT(d, truoc, m, cong) {
    N.gt = null; if (!G) return {}; var P = phienTruoc(d), v = cong(G.ma); if (!(v > 0) || !P.length) return {};
    var cu = P.map(function (x) { return taiPhut(G.ngay[x], m); }); if (cu[0] == null) return {};
    N.soG = P.length; N.gt = { d: d, m: m, v: v };
    if (N.vt > 0 && m < 870 && Date.now() - luc < 20000) N.gia = { d: d, a: v / N.vt }; // giá bình quân để vẽ đường giá trị hôm nay
    var t = P[P.length - 1] === truoc ? cu[cu.length - 1] : null; // đúng phiên liền trước mới so
    return { truoc: t > 0 ? v / t : null, tb: P.length >= 5 ? v / (cu.reduce(function (a, b) { return a + b; }, 0) / P.length) : null };
  }
  function lay() {
    if (dang) return dang; if (Date.now() - luc < 55000) return Promise.resolve(N);
    var t = Math.floor(Date.now() / 1000);
    dang = choG.then(function () { return fetch('https://histdatafeed.vps.com.vn/tradingview/history?symbol=VNINDEX&resolution=5&from=' + (t - 32 * 86400) + '&to=' + t, { cache: 'no-store' }); })
      .then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { if (j && j.t && j.t.length) tinh(j, t); }).catch(function () {})
      .then(function () { luc = Date.now(); dang = null; ve(); return N; });
    return dang;
  }
  function tinh(j, t) {
    var P = {}, i, hn = vn(t * 1000).slice(0, 10); N.vt = 0;
    for (i = 0; i < j.t.length; i++) if (vn(j.t[i] * 1000).slice(0, 10) === hn) N.vt += (+j.v[i] || 0) / 1e6; // gồm cả nến đang chạy
    for (i = 0; i < j.t.length; i++) { var s = vn(j.t[i] * 1000), h = s.slice(11, 16); if (h >= '14:30' || j.t[i] + 300 > t) continue; (P[s.slice(0, 10)] = P[s.slice(0, 10)] || {})[h] = +j.v[i] || 0; }
    var ng = Object.keys(P).sort(); if (!ng.length) return;
    // phiên trước phải đủ nến khớp liên tục (45 nến 5 phút), thiếu nhiều thì bỏ
    var nay = ng.pop(), cu = ng.filter(function (d) { return Object.keys(P[d]).length >= 43; }).slice(-10);
    var G = {}; cu.concat([nay]).forEach(function (d) { Object.keys(P[d]).forEach(function (h) { G[h] = 1; }); });
    var L = Object.keys(G).sort(), het = Object.keys(P[nay]).sort().pop();
    var cong = function (d) { var a = 0; return L.map(function (h) { a += P[d][h] || 0; return d === nay && h > het ? null : a / 1e6; }); };
    var A = cu.map(cong), k = L.indexOf(het);
    N.ng = nay; N.so = cu.length; N.nay = cong(nay); N.truoc = A.length ? A[A.length - 1] : []; N.ngT = cu[cu.length - 1];
    N.tb = A.length >= 5 ? L.map(function (_, x) { return A.reduce(function (s, a) { return s + a[x]; }, 0) / A.length; }) : [];
    // nhãn = lúc nến kết thúc
    N.nhan = L.map(function (h) { var m = +h.slice(0, 2) * 60 + +h.slice(3) + 5; return ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + m % 60).slice(-2); });
    N.den = N.nhan[k]; N.het = k === L.length - 1 && het >= '14:20';
    N.rTP = N.truoc.length && N.truoc[k] > 0 ? N.nay[k] / N.truoc[k] : null;
    N.rP = N.tb.length && N.tb[k] > 0 ? N.nay[k] / N.tb[k] : null;
  }

  // đường giá trị: phiên đã chốt dùng số chốt; hôm nay = khối lượng lũy kế × giá bình quân từ bảng giá
  function duongGT(d) {
    var P = phienTruoc(d), tr = P[P.length - 1], M = G.moc.map(function (m) { return ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + m % 60).slice(-2); }), nay = G.ngay[d];
    if (!nay && N.ng === d) {
      var x = N.nhan.indexOf('14:30'), a = N.gia && N.gia.d === d ? N.gia.a : tr && tr === N.ngT && N.truoc[x] > 0 ? taiPhut(G.ngay[tr], 870) / N.truoc[x] : null;
      if (a) nay = M.map(function (h) { var i = N.nhan.indexOf(h); return i < 0 || N.nay[i] == null ? null : N.nay[i] * a; });
    }
    return { M: M, nay: nay, tr: tr, so: P.length, tb: P.length >= 5 ? M.map(function (_, i) { return P.reduce(function (q, y) { return q + G.ngay[y][i]; }, 0) / P.length; }) : null };
  }

  /* ---------- ô tổng quan ---------- */
  var duong = function (S) {
    var all = [].concat.apply([], S.map(function (s) { return s.v; })).filter(function (v) { return v != null; }); if (all.length < 2) return '';
    var mx = Math.max.apply(null, all) || 1;
    return '<svg viewBox="0 0 100 44" preserveAspectRatio="none" aria-hidden="true">' + S.map(function (s) {
      var n = s.v.length - 1; return '<polyline fill="none" stroke="' + s.c + '" stroke-width="' + s.w + '"' + (s.g ? ' stroke-dasharray="4 4"' : '') + ' vector-effect="non-scaling-stroke" stroke-linejoin="round" points="' + s.v.map(function (v, i) { return v == null ? '' : (i / n * 100).toFixed(1) + ',' + (42 - v / mx * 40).toFixed(1); }).join(' ') + '"/>';
    }).join('') + '</svg>';
  };
  var cot = function (V) {
    var mx = Math.max.apply(null, V.map(function (v) { return Math.abs(v || 0); })) || 1, w = 100 / V.length;
    return '<svg viewBox="0 0 100 44" preserveAspectRatio="none" aria-hidden="true"><path d="M0 22H100" stroke="#CBD5E1" stroke-width="1" vector-effect="non-scaling-stroke"/>' + V.map(function (v, i) {
      if (v == null) return ''; var h = Math.max(1, Math.abs(v) / mx * 21); return '<rect x="' + (i * w + w * .15).toFixed(2) + '" width="' + (w * .7).toFixed(2) + '" y="' + (v >= 0 ? 22 - h : 22).toFixed(1) + '" height="' + h.toFixed(1) + '" fill="' + (v >= 0 ? '#10B981' : '#EF4444') + '"/>';
    }).join('') + '</svg>';
  };
  function o(k, html) { var b = D.querySelector('.dt-c[data-mo="' + k + '"]'); if (!b) return; if (b._h !== html) { b._h = html; b.innerHTML = html + '<em>Xem chi tiết →</em>'; } b.hidden = false; }
  function ve() {
    if (!DT) return;
    var s = window.sfApi && window.sfApi.get(), k = window.knApi && window.knApi.get();
    if (s) {
      var cg = G ? duongGT(s.date) : null, tk = window.TK_SO ? window.TK_SO(s) : {}, pc = function (r) { return r == null ? null : Math.round((r - 1) * 100); }, p = pc(tk.tb), q = pc(tk.truoc), phan = function (v, chu) { return '<b class="' + cl(v) + '">' + sg(v) + '%</b> so với ' + chu; };
      o('thanh-khoan', '<small>Thanh khoản</small><b>' + nf(s.total) + '<i>tỷ đồng</i></b><span>' + ([q == null ? '' : phan(q, 'phiên trước'), p == null ? '' : phan(p, s.cung ? 'TB ' + N.soG + ' phiên' : 'TB 20 phiên')].filter(Boolean).join('<br>') + (s.cung && (p != null || q != null) ? '<br>(cùng thời điểm)' : '') || 'Phiên ' + dmy(s.date)) + '</span>' +
        (cg && cg.nay ? duong([{ v: cg.tb || [], c: '#94A3B8', w: 1.8, g: 1 }, { v: cg.nay, c: '#0E7490', w: 2.4 }].filter(function (x) { return x.v.length; })) : ''));
      var L = s.sectors.filter(function (x) { return x.ratio != null && x.share >= 1; }).sort(function (a, b) { return b.ratio - a.ratio; });
      if (L.length >= 4) {
        var hang = function (x) { return '<span><span>' + x.name + '</span><b class="' + cl(Math.round((x.ratio - 1) * 100)) + '">' + sg(Math.round((x.ratio - 1) * 100)) + '%</b></span>'; };
        o('nganh', '<small>Ngành hút tiền mạnh và yếu nhất</small><div class="dt-n">' + L.slice(0, 2).map(hang).join('') + L.slice(-2).map(hang).join('') + '</div><span>Giá trị giao dịch so với mức thường có' + (s.cung ? ' ở cùng thời điểm' : '') + '</span>');
      }
    }
    if (k && k.per && k.per[1]) {
      var a = k.per[1], d = k.days.slice(-20), n5 = k.days.slice(-5), du = n5.length === 5 && n5.every(function (x) { return x[3] != null; }), t5 = n5.reduce(function (x, y) { return x + (y[3] || 0); }, 0);
      o('khoi-ngoai', '<small>Khối ngoại ' + (a.net >= 0 ? 'mua ròng' : 'bán ròng') + '</small><b class="' + cl(a.net) + '">' + sg(a.net) + '<i>tỷ đồng</i></b><span>' + (a.live ? 'Tạm tính. ' : '') + (du ? '5 phiên: <b class="' + cl(t5) + '">' + sg(t5) + ' tỷ</b>' : 'Phiên ' + dmy(a.to)) + '</span>' + cot(d.map(function (x) { return x[3]; })));
    }
    if ($('dtd-thanh-khoan').open) veNhip();
    D.dispatchEvent(new Event('dt-x'));
  }
  var KIEU = 'gt', pct = function (r) { var p = Math.round((r - 1) * 100); return '<b class="' + cl(p) + '">' + sg(p) + '%</b>'; }, chuC = function (a, b, so) { return [a != null ? pct(a) + ' so với phiên trước' : '', b != null ? pct(b) + ' so với TB ' + so + ' phiên' : ''].filter(Boolean).join(' và '); };
  function veDuong(nhan, S, don, ten) {
    $('dtNl').innerHTML = S.map(function (s) { return '<span><i style="background:' + s.c + '"></i>' + s.n + '</span>'; }).join('');
    window.LC($('dtNc'), { labels: nhan, series: S, zero: true, h: 300, aria: 'Biểu đồ ' + ten + ' khớp lệnh lũy kế trong phiên so với các phiên trước', fmt: function (v, ax) { return nf(v) + (ax ? '' : ' ' + don); } });
  }
  function trong(t) { $('dtNn').textContent = t; $('dtNl').innerHTML = $('dtNc').innerHTML = $('dtNg').textContent = ''; }
  function veNhip() { if (KIEU === 'gt') veGT(); else veKL(); }
  function veGT() {
    var s = window.sfApi && window.sfApi.get(), t = s && window.TK_SO ? window.TK_SO(s) : {}; if (!G || !s) { trong('Chưa đủ số giá trị khớp lệnh từng phút để so sánh. Bạn mở lại sau ít phút.'); return; }
    var d = s.date, C = duongGT(d), M = C.M, S = [];
    if (C.nay) S.push({ n: 'Phiên ' + dmy(d), c: '#0E7490', w: 2.8, v: C.nay });
    if (C.tr) S.push({ n: 'Phiên ' + dmy(C.tr), c: '#D97706', w: 1.8, v: G.ngay[C.tr] });
    if (C.tb) S.push({ n: 'TB ' + C.so + ' phiên trước', c: '#64748B', w: 1.8, dash: true, v: C.tb });
    var so = chuC(t.truoc, t.tb, s.cung ? N.soG : 20), g = s.cung && N.gt && N.gt.d === d ? Math.floor(N.gt.m) : null;
    $('dtNn').innerHTML = 'Giá trị khớp lệnh toàn thị trường ' + (g ? 'đến ' + Math.floor(g / 60) + 'h' + ('0' + g % 60).slice(-2) : 'phiên ' + dmy(d)) + ': <b>' + nf(s.total) + ' tỷ đồng</b>' + (so ? ', ' + so + (s.cung ? ', tính ở cùng thời điểm' : '') : '') + '.';
    veDuong(M, S, 'tỷ đồng', 'giá trị');
    $('dtNg').textContent = 'Đơn vị: tỷ đồng. Biểu đồ tính phần khớp lệnh đến 14h30, chưa gồm đợt đóng cửa (ATC) và thỏa thuận. Đường của phiên này nằm trên đường TB nghĩa là tiền vào nhanh hơn thường ngày.';
  }
  function veKL() {
    if (!N.nhan.length) { trong('Chưa lấy được số khớp lệnh từng phút. Bạn mở lại sau ít phút.'); return; }
    var S = [{ n: 'Phiên ' + dmy(N.ng), c: '#0E7490', w: 2.8, v: N.nay }];
    if (N.truoc.length) S.push({ n: 'Phiên ' + dmy(N.ngT), c: '#D97706', w: 1.8, v: N.truoc });
    if (N.tb.length) S.push({ n: 'TB ' + N.so + ' phiên trước', c: '#64748B', w: 1.8, dash: true, v: N.tb });
    var so = chuC(N.rTP, N.rP, N.so);
    $('dtNn').innerHTML = 'Khối lượng khớp lệnh trên HOSE đến ' + N.den.replace(':', 'h') + ': <b>' + nf(N.nay[N.nhan.indexOf(N.den)]) + ' triệu cổ phiếu</b>' + (so ? ', ' + so + ', tính ở cùng thời điểm' : '') + '.';
    veDuong(N.nhan, S, 'triệu cp', 'khối lượng');
    $('dtNg').textContent = 'Đơn vị: triệu cổ phiếu. Tính phần khớp lệnh đến 14h30, chưa gồm đợt đóng cửa (ATC) và thỏa thuận. Khối lượng và giá trị có thể tăng giảm khác nhau vì giá cổ phiếu mỗi phiên mỗi khác.';
  }
  if (DT) $('dtNk').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; KIEU = b.dataset.k; this.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); }); veNhip(); });

  if (!DT) { lay(); return; }
  /* ---------- lãi suất, tỷ giá ---------- */
  var LS = null, CX = '#0E7490', CM = '#D97706';
  var pt = function (v, d) { return v.toLocaleString('vi-VN', { minimumFractionDigits: d == null ? 2 : d, maximumFractionDigits: 2 }) + '%'; };
  var cuoi = function (a) { for (var i = a.length - 1; i > 0 && a[i] == null; i--); return a[i]; };
  var goc = function (u) { var y = cuoi(u)[0].slice(0, 4), g = u.filter(function (x) { return x[0].slice(0, 4) < y; }); return g.length ? cuoi(g) : u[0]; }; // giá cuối năm trước
  var chu = function (S) { return '<div class="dt-lg">' + S.map(function (s) { return '<span><i style="background:' + s.c + '"></i>' + s.n + '</span>'; }).join('') + '</div>'; };
  var khoi = function (id, t, p, S) { return '<section class="dt-s wmk"><h4>' + t + '</h4><p>' + p + '</p>' + (S ? chu(S) : '') + '<div class="lc-c" id="' + id + '"></div></section>'; };
  function oLS() {
    var h = LS.dieu_hanh, t = LS.tp10, u = LS.usd, a = cuoi(u), b = goc(u), p = (a[1] / b[1] - 1) * 100;
    o('lai-suat', '<small>Lãi suất Mỹ và Việt Nam</small><div class="dt-ls"><span>Fed<b>' + h.fed_khoang + '</b></span><span>Ngân hàng Nhà nước<b>' + pt(cuoi(h.vn)) + '</b></span><span>Trái phiếu Mỹ 10 năm<b>' + pt(cuoi(t.my)) + '</b></span><span>Trái phiếu Việt Nam 10 năm<b>' + pt(cuoi(t.vn)) + '</b></span></div><span>Cập nhật gần nhất: ' + LS.cap_nhat + '</span>');
    var v = u.map(function (x) { return x[1]; }), mn = Math.min.apply(null, v) - 50;
    o('ty-gia', '<small>Tỷ giá USD/VND</small><b>' + nf(a[1]) + '<i>đồng</i></b><span>' + (p > 0 ? 'Tăng ' : 'Giảm ') + nf(p, 2) + '% so với cuối năm ' + b[0].slice(0, 4) + '. Giá bán ngày ' + dmy(a[0]) + '</span>' + duong([{ v: v.map(function (x) { return x - mn; }), c: CX, w: 2.2 }]));
  }
  function veLS() {
    if (!LS) return; var h = LS.dieu_hanh, t = LS.tp10, q = LS.qua_dem, m = LS.omo, moi = Date.now() - Date.parse(cuoi(q)[0]) < 30 * 864e5, cl10 = cuoi(t.vn) - cuoi(t.my), box = $('dtb-lai-suat');
    var S1 = [{ n: 'Fed (mức trần)', c: CM, w: 2.6, v: h.fed }, { n: 'Ngân hàng Nhà nước (tái cấp vốn)', c: CX, w: 2.6, v: h.vn }];
    var S2 = [{ n: 'Mỹ', c: CM, w: 2.6, v: t.my }, { n: 'Việt Nam', c: CX, w: 2.6, v: t.vn }];
    var S3 = [{ n: 'Lãi suất qua đêm', c: CX, w: 2.6, v: q.map(function (x) { return x[1]; }) }, { n: 'Lãi suất tái cấp vốn', c: '#64748B', w: 1.8, dash: true, v: q.map(function () { return cuoi(h.vn); }) }];
    if (!box._x) {
      box._x = 1; var mx = Math.max.apply(null, m.map(function (x) { return Math.abs(x[1]); }));
      box.innerHTML = khoi('dtL1', 'Lãi suất điều hành', 'Fed đang ở ' + h.fed_khoang + ' (từ ' + h.fed_ngay + '). Ngân hàng Nhà nước giữ ' + pt(cuoi(h.vn)) + ' từ ' + h.vn_ngay + '. Fed tăng lãi suất thường làm USD mạnh lên và tạo áp lực lên tỷ giá.', S1) +
        khoi('dtL2', 'Lợi suất trái phiếu chính phủ 10 năm', 'Việt Nam ' + (cl10 < 0 ? 'thấp hơn' : 'cao hơn') + ' Mỹ ' + nf(cl10, 2) + ' điểm phần trăm. Lợi suất Mỹ càng cao hơn, dòng vốn ngoại càng có lý do ở lại Mỹ.', S2) +
        (moi ? khoi('dtL3', 'Lãi suất ngân hàng vay nhau qua đêm', 'Phiên ' + dmy(cuoi(q)[0]) + ': ' + pt(cuoi(q)[1]) + '. Lãi suất này tăng nhanh cho thấy ngân hàng đang cần tiền gấp, thường gặp vào cuối tháng, cuối năm.', S3) +
        '<section class="dt-s wmk"><h4>Ngân hàng Nhà nước bơm, hút tiền theo tuần (tỷ đồng)</h4><p>Bơm ròng là thêm tiền vào hệ thống ngân hàng, hút ròng là rút bớt về.</p>' + m.map(function (x) { var w = Math.abs(x[1]) / mx * 50; return '<div class="kn-s"><span>' + x[0] + '</span><div class="dv"><i style="' + (x[1] >= 0 ? 'left' : 'right') + ':50%;width:' + w + '%;background:' + (x[1] >= 0 ? '#10B981' : '#EF4444') + '"></i></div><span class="v ' + cl(x[1]) + '">' + sg(x[1]) + '</span></div>'; }).join('') + '</section>' : '') +
        '<p class="sf-note">Lợi suất Mỹ là số cuối tháng, tháng gần nhất tính đến ' + t.my_ngay + '. Lợi suất Việt Nam là lãi suất trúng thầu phiên cuối mỗi tháng, gần nhất ' + t.vn_ngay + '. Nguồn: Cục Dự trữ Liên bang Mỹ, Ngân hàng Nhà nước Việt Nam, Sở Giao dịch Chứng khoán Hà Nội. Cập nhật gần nhất: ' + LS.cap_nhat + '.</p>';
    }
    var f = function (v, ax) { return pt(v, ax ? 1 : 2); };
    window.LC($('dtL1'), { labels: h.thang, series: S1, fmt: f, zero: true, h: 230, aria: 'Biểu đồ lãi suất điều hành của Fed và Ngân hàng Nhà nước' });
    window.LC($('dtL2'), { labels: t.thang, series: S2, fmt: f, h: 230, aria: 'Biểu đồ lợi suất trái phiếu chính phủ 10 năm Mỹ và Việt Nam' });
    if (moi) window.LC($('dtL3'), { labels: q.map(function (x) { return x[0]; }), series: S3, fmt: f, zero: true, h: 220, aria: 'Biểu đồ lãi suất liên ngân hàng qua đêm' });
  }
  function veTG() {
    if (!LS) return; var u = LS.usd, a = cuoi(u), v = u.map(function (x) { return x[1]; }), hi = Math.max.apply(null, v), ng = u[v.indexOf(hi)][0], k = window.knApi && window.knApi.get(), box = $('dtb-ty-gia');
    var K = k && k.days ? k.days.filter(function (d) { return d[3] != null; }) : [], c = 0, S = K.map(function (d) { c += d[3]; return c; }), M = {}; u.forEach(function (x) { M[x[0]] = x[1]; });
    var U = K.map(function (d) { return M[d[0]] == null ? null : M[d[0]]; }), co = K.length > 5 && U.filter(function (x) { return x != null; }).length > 5;
    box.innerHTML = khoi('dtT1', 'Giá bán USD trong một năm', 'Ngày ' + dmy(a[0]) + ': ' + nf(a[1]) + ' đồng. Cao nhất trong một năm là ' + nf(hi) + ' đồng (' + dmy(ng) + '). USD tăng giá làm giảm lợi nhuận quy đổi của nhà đầu tư nước ngoài.') +
      (co ? khoi('dtT2', 'Cùng giai đoạn: tỷ giá', 'So biểu đồ này với biểu đồ khối ngoại bên dưới, hai biểu đồ cùng khoảng thời gian.') + khoi('dtT3', 'Cùng giai đoạn: khối ngoại mua, bán ròng cộng dồn', 'Từ ' + dmy(K[0][0]) + ' đến ' + dmy(cuoi(K)[0]) + ': ' + (c >= 0 ? 'mua ròng ' : 'bán ròng ') + nf(c) + ' tỷ đồng. Tỷ giá chỉ là một trong nhiều yếu tố ảnh hưởng đến khối ngoại.') : '') +
      '<p class="sf-note">Tỷ giá là giá bán ra niêm yết tại Vietcombank. Cập nhật gần nhất: ' + LS.cap_nhat + '.</p>';
    var d = function (x, ax) { return nf(x) + (ax ? '' : ' đồng'); };
    window.LC($('dtT1'), { labels: u.map(function (x) { return x[0]; }), series: [{ n: 'Giá bán USD', c: CX, w: 2.4, v: v }], fmt: d, h: 240, aria: 'Biểu đồ tỷ giá USD/VND trong một năm' });
    if (co) {
      var L = K.map(function (x) { return x[0]; });
      window.LC($('dtT2'), { labels: L, series: [{ n: 'Giá bán USD', c: CX, w: 2.4, v: U }], fmt: d, h: 180, aria: 'Biểu đồ tỷ giá USD/VND cùng giai đoạn' });
      window.LC($('dtT3'), { labels: L, series: [{ n: 'Khối ngoại cộng dồn', c: CM, w: 2.4, v: S }], fmt: function (x, ax) { return sg(x) + (ax ? '' : ' tỷ'); }, zero: true, h: 200, aria: 'Biểu đồ khối ngoại mua bán ròng cộng dồn' });
    }
  }
  fetch('/dong-tien/lai-suat.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { if (!j) return; LS = j; oLS(); D.dispatchEvent(new Event('dt-x')); if (!daMo) moLink(); }).catch(function () {});

  /* ---------- toàn cầu: data/toan-cau.json do scripts/toan_cau.mjs lấy ---------- */
  var TC = null, NC = [['my', 'Mỹ', 'S&P 500', '#D97706'], ['nhat', 'Nhật Bản', 'Nikkei 225', '#7C3AED'], ['han', 'Hàn Quốc', 'KOSPI', '#DB2777'], ['trung', 'Trung Quốc', 'Thượng Hải', '#64748B'], ['vn', 'Việt Nam', 'VN-Index', CX]];
  var doi = function (L, n) { return L && L.length > n ? (cuoi(L)[1] / L[L.length - 1 - n][1] - 1) * 100 : null; };
  var tongC = function (L, n) { return L && L.length >= n ? L.slice(-n).reduce(function (a, x) { return a + x[1]; }, 0) : null; };
  var ph = function (v) { return v == null ? '–' : '<b class="' + cl(+v.toFixed(1)) + '">' + (Math.abs(v) < 0.05 ? '0,0' : (v > 0 ? '+' : '−') + Math.abs(v).toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 })) + '%</b>'; };
  function oTC() {
    var L = NC.slice(0, 4).filter(function (x) { return TC.cs[x[0]] && TC.cs[x[0]].length > 5; }); if (L.length < 2) return;
    o('toan-cau', '<small>Chứng khoán toàn cầu</small><div class="dt-n">' + L.map(function (x) { return '<span><span>' + x[1] + ' (' + x[2].replace('&', '&amp;') + ')</span>' + ph(doi(TC.cs[x[0]], 5)) + '</span>'; }).join('') + '</div><span>Thay đổi trong 5 phiên gần nhất</span>');
  }
  function veTC() {
    if (!TC) return; var box = $('dtb-toan-cau'), C = TC.cs, D = TC.dt, T = TC.tg, h = '';
    var N = NC.filter(function (x) { return C[x[0]] && C[x[0]].length > 21; });
    h += '<section class="dt-s wmk"><h4>So sánh các thị trường</h4><div class="dt-w"><table><thead><tr><th>Thị trường</th><th>Điểm số</th><th>5 phiên</th><th>20 phiên</th><th>Từ đầu năm</th></tr></thead><tbody>' + N.map(function (x) {
      var L = C[x[0]], g = goc(L); return '<tr><td>' + x[1] + '<small>' + x[2].replace('&', '&amp;') + ', ' + dmy(cuoi(L)[0]).slice(0, 5) + '</small></td><td>' + nf(cuoi(L)[1]) + '</td><td>' + ph(doi(L, 5)) + '</td><td>' + ph(doi(L, 20)) + '</td><td>' + ph((cuoi(L)[1] / g[1] - 1) * 100) + '</td></tr>';
    }).join('') + '</tbody></table></div></section>';
    // quy ra tỷ USD để so được với nhau
    var R = [], k = window.knApi && window.knApi.get(), v20 = k && k.per && k.per[20], v;
    if (T.jpy && (v = tongC(D.nhat, 4)) != null) R.push(['Nhật Bản', '4 tuần đến ' + dmy(cuoi(D.nhat)[0]).slice(0, 5), v / 10 / T.jpy[1]]);
    if (T.krw && (v = tongC(D.han, 20)) != null) R.push(['Hàn Quốc', '20 phiên đến ' + dmy(cuoi(D.han)[0]).slice(0, 5), v / 10 / T.krw[1]]);
    if (v20 && v20.net != null && LS) R.push(['Việt Nam', '20 phiên đến ' + dmy(v20.to).slice(0, 5), v20.net / cuoi(LS.usd)[1]]);
    if (R.length > 1) { var mx = Math.max.apply(null, R.map(function (x) { return Math.abs(x[2]); })) || 1; h += '<section class="dt-s wmk"><h4>Khối ngoại mua, bán ròng cổ phiếu trong khoảng 4 tuần (tỷ USD)</h4><p>Đã đổi ra USD để so sánh. Quy mô mỗi thị trường khác nhau, nên xem chiều vào hay ra là chính.</p>' + R.map(function (x) { var w = Math.abs(x[2]) / mx * 50; return '<div class="kn-s dt-f"><span>' + x[0] + '<small>' + x[1] + '</small></span><div class="dv"><i style="' + (x[2] >= 0 ? 'left' : 'right') + ':50%;width:' + Math.max(w, .6) + '%;background:' + (x[2] >= 0 ? '#10B981' : '#EF4444') + '"></i></div><span class="v ' + cl(x[2]) + '">' + sg(x[2], 2) + '</span></div>'; }).join('') + '</section>'; }
    var S = N.map(function (x) { return { n: x[1], c: x[3], w: x[0] === 'vn' ? 3 : 1.9, L: C[x[0]] }; }), ng = {}, tu = N.length ? cuoi(C[N[0][0]].slice(0, -125)) : null;
    S.forEach(function (s) { s.L.forEach(function (d) { if (tu && d[0] >= tu[0]) ng[d[0]] = 1; }); });
    var nh = Object.keys(ng).sort();
    S.forEach(function (s) { var M = {}, g = null, tr = null; s.L.forEach(function (d) { M[d[0]] = d[1]; if (tu && d[0] <= nh[0]) g = d[1]; }); g = g || s.L[0][1]; tr = g; var het = cuoi(s.L)[0]; s.v = nh.map(function (d) { if (d > het) return null; if (M[d] != null) tr = M[d]; return (tr / g - 1) * 100; }); });
    if (nh.length > 20) h += khoi('dtC1', 'Diễn biến 6 tháng gần nhất', 'Các chỉ số cùng xuất phát từ 0%, đường nào cao hơn là tăng mạnh hơn.', S);
    var B = [];
    var o4 = function (t, p, L, n, th) { if (!L || L.length < 5) return; L = L.slice(-n); B.push('<div><h5>' + t + '</h5><p>' + p + '</p>' + cot(L.map(function (x) { return x[1]; })) + '<div><span>' + th(L[0][0]) + '</span><span>' + th(cuoi(L)[0]) + '</span></div></div>'); };
    var thg = function (d) { return d.slice(5) + '/' + d.slice(0, 4); }, chieu = function (x) { return x >= 0 ? 'mua ròng ' : 'bán ròng '; };
    if (D.my) o4('Mỹ: nước ngoài mua, bán cổ phiếu Mỹ', 'Tháng ' + thg(cuoi(D.my)[0]) + ': ' + chieu(cuoi(D.my)[1]) + nf(cuoi(D.my)[1] / 1000, 1) + ' tỷ USD.', D.my, 13, thg);
    if (D.nhat) o4('Nhật Bản: khối ngoại theo tuần', 'Tuần đến ' + dmy(cuoi(D.nhat)[0]) + ': ' + chieu(cuoi(D.nhat)[1]) + nf(cuoi(D.nhat)[1] / 10, 0) + ' tỷ yên.', D.nhat, 26, dmy);
    if (D.han) o4('Hàn Quốc: khối ngoại theo phiên', 'Phiên ' + dmy(cuoi(D.han)[0]) + ': ' + chieu(cuoi(D.han)[1]) + nf(cuoi(D.han)[1] / 10, 0) + ' tỷ won.', D.han, 60, dmy);
    if (D.hk) o4('Trung Quốc: tiền từ đại lục vào cổ phiếu Hồng Kông', 'Phiên ' + dmy(cuoi(D.hk)[0]) + ': ' + chieu(cuoi(D.hk)[1]) + nf(cuoi(D.hk)[1] / 1000, 2) + ' tỷ HKD.', D.hk, 60, dmy);
    if (B.length) h += '<section class="dt-s wmk"><h4>Dòng tiền từng thị trường</h4><p>Cột xanh là mua ròng, cột đỏ là bán ròng.</p><div class="dt-4">' + B.join('') + '</div></section>';
    h += '<p class="sf-note">Mỗi nước công bố theo nhịp riêng: Mỹ theo tháng và chậm khoảng 6 tuần, Nhật Bản theo tuần, Hàn Quốc và Hồng Kông theo phiên. Trung Quốc không còn công bố số mua, bán ròng của khối ngoại hằng ngày, nên dùng chiều tiền từ đại lục sang Hồng Kông. Nguồn: Bộ Tài chính Mỹ, Bộ Tài chính Nhật Bản, Ngân hàng Trung ương Hàn Quốc, Sở giao dịch Hồng Kông và Thượng Hải, FRED. Cập nhật gần nhất: ' + dmy(TC.luc) + '.</p>';
    box.innerHTML = h;
    if ($('dtC1')) window.LC($('dtC1'), { labels: nh, series: S, zero: true, h: 270, aria: 'Biểu đồ so sánh diễn biến các chỉ số chứng khoán', fmt: function (x, ax) { return (Math.abs(x) < 0.05 ? '0' : sg(x, ax ? 0 : 1)) + '%'; } });
  }
  fetch('/data/toan-cau.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { if (!j || !j.cs || !j.dt) return; j.tg = j.tg || {}; TC = j; oTC(); D.dispatchEvent(new Event('dt-x')); if (!daMo) moLink(); }).catch(function () {});

  /* ---------- cho phần hiển thị chính (assets/dong-tien-xem.js) ---------- */
  // từng dòng vĩ mô: [tên, giá trị, bảng nổi chi tiết]
  function vm() {
    var L = [];
    if (LS) { var h = LS.dieu_hanh, t = LS.tp10, u = cuoi(LS.usd); L.push(['Lãi suất Fed', h.fed_khoang, 'lai-suat'], ['Lãi suất Ngân hàng Nhà nước', pt(cuoi(h.vn)), 'lai-suat'], ['Trái phiếu Mỹ 10 năm', pt(cuoi(t.my)), 'lai-suat'], ['Trái phiếu Việt Nam 10 năm', pt(cuoi(t.vn)), 'lai-suat'], ['Tỷ giá USD/VND, ' + dmy(u[0]).slice(0, 5), nf(u[1]) + ' đồng', 'ty-gia']); }
    if (TC) NC.slice(0, 4).forEach(function (x) { if (TC.cs[x[0]] && TC.cs[x[0]].length > 5) L.push([x[1] + ', ' + x[2].replace('&', '&amp;') + ' (5 phiên)', ph(doi(TC.cs[x[0]], 5)), 'toan-cau']); });
    return L;
  }
  window.DT_X = { mo: mo, vm: vm, duongGT: function (d) { return G ? duongGT(d) : null; } };

  /* ---------- bảng nổi ---------- */
  var CO = ['trang-thai', 'thanh-khoan', 'khoi-ngoai', 'nganh', 'lai-suat', 'ty-gia', 'toan-cau', 'vi-mo'];
  function mo(k, demLuot) {
    var d = $('dtd-' + k); if (!d || d.open) return; d.showModal(); d.querySelector('.bn-b').scrollTop = 0;
    if (k !== 'ma') { try { history.replaceState(null, '', location.pathname + '#' + k); } catch (e) {} }
    if (k === 'thanh-khoan') { veNhip(); lay(); }
    if (k === 'lai-suat') veLS(); if (k === 'ty-gia') veTG(); if (k === 'toan-cau') veTC();
    if (k === 'khoi-ngoai' && window.DT_KN_NGANH) window.DT_KN_NGANH();
    if (demLuot && window.gc) window.gc('dong-tien/' + k, 'Dòng tiền: mở ' + k);
  }
  D.querySelectorAll('.dtd').forEach(function (d) {
    // chỉ đóng khi cả nhấn xuống lẫn thả ra đều ở vùng ngoài (kéo chọn chữ rồi thả ra ngoài thì không đóng)
    var ngoai = false; d.addEventListener('pointerdown', function (e) { ngoai = e.target === d; });
    d.addEventListener('click', function (e) { if ((e.target === d && ngoai) || e.target.closest('.bn-x')) d.close(); });
    d.addEventListener('close', function (e) {
      if (e.target !== d) return;
      if (d.id === 'dtd-ma') { var b = $('smDet').querySelector('.sm-dh button'); if (b && !$('smDet').hidden) b.click(); }
      else { try { history.replaceState(null, '', location.pathname); } catch (x) {} }
    });
  });
  $('dtTN').addEventListener('click', function () { mo('trang-thai', true); });
  $('dtK').addEventListener('click', function (e) { var b = e.target.closest('[data-mo]'); if (b) mo(b.dataset.mo, true); });
  // chi tiết một ngành: index.html điền vào #smDet, ở đây mở/đóng bảng nổi theo
  new MutationObserver(function () { var h = $('smDet').hidden, d = $('dtd-ma'); if (!h) mo('ma'); else if (d.open) d.close(); }).observe($('smDet'), { attributes: true, attributeFilter: ['hidden'] });
  (window.showTab || (window.showTab = {}))['dong-tien'] = function (k) { if (k === 'dong-tien-nganh') k = 'nganh'; if (CO.indexOf(k) >= 0 && !(window.DT_TAB && window.DT_TAB(k))) mo(k); };

  var daMo = false, moLink = function () {
    var q = new URLSearchParams(location.search).get('tab'), k = location.hash.slice(1); if (CO.indexOf(k) < 0) k = q === 'dong-tien-nganh' ? 'nganh' : q;
    if (CO.indexOf(k) < 0 || $('dong-tien').hidden) return; if ($('smap').hidden && k === 'nganh' || !LS && (k === 'lai-suat' || k === 'ty-gia') || !TC && k === 'toan-cau') return; daMo = true; if (!(window.DT_TAB && window.DT_TAB(k))) mo(k);
  };
  var san = function () { ve(); if (!daMo) moLink(); };
  ['sf-ready', 'kn-ready', 'dt-moi'].forEach(function (e) { D.addEventListener(e, san); });
  window.addEventListener('hashchange', function () { D.querySelectorAll('.dtd[open]').forEach(function (d) { if (d.id !== 'dtd-' + location.hash.slice(1)) { var h = location.hash; d.close(); try { history.replaceState(null, '', location.pathname + h); } catch (e) {} } }); moLink(); });
  new MutationObserver(function () { if (!daMo) moLink(); }).observe($('smap'), { attributes: true, attributeFilter: ['hidden'] });
  san(); lay();
})();
