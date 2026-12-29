/* Trang Dòng tiền: 3 ô tổng quan + bảng nổi chi tiết.
   Đường dẫn riêng từng bảng: /dong-tien/#thanh-khoan, #khoi-ngoai, #nganh, #lai-suat, #ty-gia (link cũ ?tab=khoi-ngoai, ?tab=dong-tien-nganh vẫn mở đúng).
   window.DT_NHIP: nhịp khớp lệnh HOSE từng 5 phút (bảng giá VPS, cho phép trình duyệt gọi).
     r = khối lượng khớp lũy kế hôm nay ÷ bình quân các phiên trước ở CÙNG THỜI ĐIỂM; chưa đủ số thì null, không ước đoán.
     Chỉ dùng phần khớp lệnh liên tục 9h15–14h30 vì nguồn hay thiếu nến ATC. */
/* Lãi suất, tỷ giá: /dong-tien/lai-suat.json, scripts/lai_suat.mjs ghép số mới trước khi đăng. Thiếu tệp thì hai ô này tự ẩn.
   Lãi suất qua đêm và bơm/hút tiền nhập tay; quá 30 ngày không có số mới thì tự ẩn. */
(function () {
  'use strict';
  if (window.PG !== 'dong-tien') return;
  var D = document, $ = function (i) { return D.getElementById(i); };
  var nf = function (v, d) { return Math.abs(v).toLocaleString('vi-VN', { maximumFractionDigits: d || 0 }); };
  var sg = function (v, d) { return (v > 0 ? '+' : v < 0 ? '−' : '') + nf(v, d); }, cl = function (v) { return v > 0 ? 'up' : v < 0 ? 'dn' : ''; };
  var dmy = function (d) { return String(d).split('-').reverse().join('/'); };
  var vn = function (ms) { return new Date(ms + 7 * 3600e3).toISOString(); };

  /* ---------- nhịp khớp lệnh ---------- */
  var N = window.DT_NHIP = { r: null, ng: null, nhan: [], nay: [], truoc: [], tb: [], so: 0, lay: lay }, luc = 0, dang = null;
  function lay() {
    if (dang) return dang; if (Date.now() - luc < 55000) return Promise.resolve(N);
    var t = Math.floor(Date.now() / 1000);
    dang = fetch('https://histdatafeed.vps.com.vn/tradingview/history?symbol=VNINDEX&resolution=5&from=' + (t - 32 * 86400) + '&to=' + t, { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { if (j && j.t && j.t.length) tinh(j, t); }).catch(function () {})
      .then(function () { luc = Date.now(); dang = null; ve(); return N; });
    return dang;
  }
  function tinh(j, t) {
    var P = {}, i;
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
    N.r = nay === vn(Date.now()).slice(0, 10) && N.tb.length && N.tb[k] > 0 ? N.nay[k] / N.tb[k] : null;
    N.rP = N.tb.length && N.tb[k] > 0 ? N.nay[k] / N.tb[k] : null;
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
    var s = window.sfApi && window.sfApi.get(), k = window.knApi && window.knApi.get();
    if (s) {
      var r = s.cung ? s.nhip : s.avg ? s.total / s.avg : null, p = r == null ? null : Math.round((r - 1) * 100);
      o('thanh-khoan', '<small>Thanh khoản</small><b>' + nf(s.total) + '<i>tỷ đồng</i></b><span>' + (p == null ? 'Phiên ' + dmy(s.date) : '<b class="' + cl(p) + '">' + sg(p) + '%</b> so với ' + (s.cung ? 'cùng thời điểm các phiên trước' : 'trung bình 20 phiên')) + '</span>' +
        (N.ng === s.date ? duong([{ v: N.tb, c: '#94A3B8', w: 1.8, g: 1 }, { v: N.nay, c: '#0E7490', w: 2.4 }].filter(function (x) { return x.v.length; })) : ''));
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
  }
  function veNhip() {
    if (!N.nhan.length) { $('dtNn').textContent = 'Chưa lấy được số khớp lệnh từng phút. Bạn mở lại sau ít phút.'; return; }
    var S = [{ n: 'Phiên ' + dmy(N.ng), c: '#0E7490', w: 2.8, v: N.nay }];
    if (N.truoc.length) S.push({ n: 'Phiên ' + dmy(N.ngT), c: '#D97706', w: 1.8, v: N.truoc });
    if (N.tb.length) S.push({ n: 'Bình quân ' + N.so + ' phiên trước', c: '#64748B', w: 1.8, dash: true, v: N.tb });
    $('dtNn').innerHTML = 'Khối lượng khớp lệnh lũy kế trên HOSE đến ' + N.den.replace(':', 'h') + (N.rP != null ? ': <b class="' + cl(N.rP - 1) + '">' + sg(Math.round((N.rP - 1) * 100)) + '%</b> so với bình quân ' + N.so + ' phiên trước ở cùng thời điểm.' : '.');
    $('dtNl').innerHTML = S.map(function (s) { return '<span><i style="background:' + s.c + '"></i>' + s.n + '</span>'; }).join('');
    window.LC($('dtNc'), { labels: N.nhan, series: S, zero: true, h: 300, aria: 'Biểu đồ khối lượng khớp lệnh lũy kế trong phiên so với các phiên trước', fmt: function (v, ax) { return nf(v) + (ax ? '' : ' triệu cp'); } });
    $('dtNg').textContent = 'Đơn vị: triệu cổ phiếu. Tính phần khớp lệnh đến 14h30, chưa gồm đợt đóng cửa (ATC) và thỏa thuận. Đường của phiên này nằm trên đường bình quân nghĩa là tiền vào nhanh hơn thường ngày.';
  }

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
  fetch('/dong-tien/lai-suat.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { if (!j) return; LS = j; oLS(); if (!daMo) moLink(); }).catch(function () {});

  /* ---------- bảng nổi ---------- */
  var CO = ['thanh-khoan', 'khoi-ngoai', 'nganh', 'lai-suat', 'ty-gia'];
  function mo(k, demLuot) {
    var d = $('dtd-' + k); if (!d || d.open) return; d.showModal(); d.querySelector('.bn-b').scrollTop = 0;
    if (k !== 'ma') { try { history.replaceState(null, '', location.pathname + '#' + k); } catch (e) {} }
    if (k === 'thanh-khoan') { veNhip(); lay(); }
    if (k === 'lai-suat') veLS(); if (k === 'ty-gia') veTG();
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
  $('dtK').addEventListener('click', function (e) { var b = e.target.closest('[data-mo]'); if (b) mo(b.dataset.mo, true); });
  // chi tiết một ngành: index.html điền vào #smDet, ở đây mở/đóng bảng nổi theo
  new MutationObserver(function () { var h = $('smDet').hidden, d = $('dtd-ma'); if (!h) mo('ma'); else if (d.open) d.close(); }).observe($('smDet'), { attributes: true, attributeFilter: ['hidden'] });
  (window.showTab || (window.showTab = {}))['dong-tien'] = function (k) { if (k === 'dong-tien-nganh') k = 'nganh'; if (CO.indexOf(k) >= 0) mo(k); };

  var daMo = false, moLink = function () {
    var q = new URLSearchParams(location.search).get('tab'), k = location.hash.slice(1); if (CO.indexOf(k) < 0) k = q === 'dong-tien-nganh' ? 'nganh' : q;
    if (CO.indexOf(k) < 0 || $('dong-tien').hidden) return; if ($('smap').hidden && k === 'nganh' || !LS && (k === 'lai-suat' || k === 'ty-gia')) return; daMo = true; mo(k);
  };
  var san = function () { ve(); if (!daMo) moLink(); };
  ['sf-ready', 'kn-ready', 'dt-moi'].forEach(function (e) { D.addEventListener(e, san); });
  window.addEventListener('hashchange', function () { D.querySelectorAll('.dtd[open]').forEach(function (d) { if (d.id !== 'dtd-' + location.hash.slice(1)) { var h = location.hash; d.close(); try { history.replaceState(null, '', location.pathname + h); } catch (e) {} } }); moLink(); });
  new MutationObserver(function () { if (!daMo) moLink(); }).observe($('smap'), { attributes: true, attributeFilter: ['hidden'] });
  san(); lay();
})();
