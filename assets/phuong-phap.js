/* Phương pháp đầu tư (trang Tra cứu, tab Tài chính): chấm từng tiêu chí đạt / chưa đạt / thiếu số liệu, xem được cách tính.
   Hàm thuần: PHUONG_PHAP(d, g, P, H, V) trả danh sách phương pháp; pttc.js gọi và hiển thị.
   d = goc() và g = gia() của pttc.js; P = data/px/<MÃ>.json; H = data/hs/<MÃ>.json; V = bars của VN-Index (có thể null).
   Mỗi tiêu chí: [tên, true|false|null, số liệu]. Thiếu số thì null, KHÔNG ước đoán. Không cộng thành điểm mua bán. */
(function () {
  'use strict';
  var ok = function (x) { return typeof x === 'number' && isFinite(x); };
  var nf = function (x, n) { return x.toLocaleString('vi-VN', { minimumFractionDigits: n || 0, maximumFractionDigits: n || 0 }).replace('-', '−'); };
  var pc = function (x, n) { return nf(x * 100, n == null ? 1 : n) + '%'; }, sg = function (x) { return (x > 0 ? '+' : '') + pc(x); };
  var gr = function (a, b) { return ok(a) && ok(b) && b > 0 ? a / b - 1 : null; };
  var tc = function (ten, can, dk, chu) { var du = can.every(ok); return [ten, du ? !!dk() : null, du ? chu() : 'Thiếu số liệu']; };
  window.PHUONG_PHAP = function (d, g, P, H, V) {
    var L = d.L, Y = d.Y, r = d.r, a = r[L], b = r[L - 1] || {}, B = d.B, C = d.C, y = Y[L], me = d.me, out = [];
    var at = function (x, i) { return x && ok(x[i]) ? x[i] : null; }, cagr = function (n) { var s = at(me, L - n), e = at(me, L); return s > 0 && e > 0 ? Math.pow(e / s, 1 / n) - 1 : null; };
    var day = function (n, f) { var o = []; for (var i = L - n + 1; i <= L; i++) o.push(i >= 0 ? f(i) : null); return o; }, min = function (x) { return Math.min.apply(null, x); };
    var c5 = cagr(5), c3 = cagr(3), cap = g.sh && g.px ? g.sh * g.px / 1e9 : null, vld = at(B.ca, L) != null && at(B.cl, L) != null ? B.ca[L] - B.cl[L] : null;
    var F = P && P.fin || {}, m = F.np ? F.np.length - 1 : -1, gq = m >= 4 ? gr(F.np[m], F.np[m - 4]) : null, gd = m >= 4 && F.rev ? gr(F.rev[m], F.rev[m - 4]) : null;
    var q = m >= 0 && F.q ? String(F.q[m]).replace(/\/(\d\d)$/, '/20$1') : 'Quý gần nhất';
    if (d.k === 'dn') {
      var l8 = day(Math.min(8, d.n), function (i) { return at(me, i); }), ct = day(5, function (i) { return at(C.div, i); }), pg = ok(g.pe) && ok(g.pb) ? g.pe * g.pb : null;
      out.push(['graham', 'Benjamin Graham', 'An toàn, mua giá thấp', [
        tc('Vốn hoá từ 5.000 tỷ đồng', [cap], function () { return cap >= 5000; }, function () { return nf(cap) + ' tỷ đồng'; }),
        tc('Tài sản ngắn hạn từ 2 lần nợ ngắn hạn', [a.hh], function () { return a.hh >= 2; }, function () { return y + ': ' + nf(a.hh, 2) + ' lần'; }),
        tc('Nợ vay dài hạn không quá vốn lưu động ròng', [at(B.ltd, L), vld], function () { return B.ltd[L] <= vld; }, function () { return y + ': vay dài hạn ' + nf(B.ltd[L]) + ' tỷ, vốn lưu động ròng ' + nf(vld) + ' tỷ'; }),
        tc('Có lãi mọi năm trong ' + l8.length + ' năm', l8, function () { return min(l8) > 0; }, function () { return 'Năm thấp nhất: ' + nf(min(l8)) + ' tỷ đồng'; }),
        tc('Trả cổ tức tiền mặt cả 5 năm', ct, function () { return ct.every(function (x) { return x < 0; }); }, function () { return ct.filter(function (x) { return x < 0; }).length + '/5 năm có chi cổ tức'; }),
        tc('P/E không quá 15 lần', [g.pe], function () { return g.pe <= 15; }, function () { return nf(g.pe, 1) + ' lần'; }),
        tc('P/E × P/B không quá 22,5', [pg], function () { return pg <= 22.5; }, function () { return nf(g.pe, 1) + ' × ' + nf(g.pb, 2) + ' = ' + nf(pg, 1); })
      ], 'Bản gốc xét lợi nhuận 10 năm và cổ tức 20 năm; ở đây rút ngắn theo số liệu hiện có. Mức vốn hoá được chọn cho thị trường Việt Nam.']);
      var r5 = day(5, function (i) { return r[i].roe; }), f5 = day(5, function (i) { return r[i].fcf; }), l5 = day(6, function (i) { return at(me, i); });
      out.push(['buffett', 'Warren Buffett', 'Doanh nghiệp tốt, bền vững', [
        tc('ROE từ 15% cả 5 năm', r5, function () { return min(r5) >= .15; }, function () { return 'Năm thấp nhất: ' + pc(min(r5)); }),
        tc('Biên lợi nhuận ròng từ 10%', [a.br], function () { return a.br >= .1; }, function () { return y + ': ' + pc(a.br); }),
        tc('Nợ vay không quá 0,5 lần vốn chủ', [a.de], function () { return a.de <= .5; }, function () { return y + ': ' + nf(a.de, 2) + ' lần'; }),
        tc('Dòng tiền tự do dương cả 5 năm', f5, function () { return min(f5) > 0; }, function () { return f5.filter(function (x) { return x > 0; }).length + '/5 năm dương, ' + y + ': ' + nf(a.fcf) + ' tỷ'; }),
        tc('Lợi nhuận không năm nào giảm trong 5 năm', l5, function () { return l5.every(function (x, i) { return !i || x >= l5[i - 1]; }); }, function () { return l5.filter(function (x, i) { return i && x >= l5[i - 1]; }).length + '/5 năm tăng'; })
      ], 'Ông không công bố công thức; đây là các tiêu chí thường được rút ra từ thư gửi cổ đông. Lợi thế cạnh tranh và ban lãnh đạo cần tự đánh giá thêm.']);
      var tk = gr(at(B.inv, L), at(B.inv, L - 1)), dt = gr(at(d.dt, L), at(d.dt, L - 1)), peg = ok(g.pe) && c5 > 0 ? g.pe / (c5 * 100) : null;
      out.push(['lynch', 'Peter Lynch', 'Tăng trưởng với giá hợp lý', [
        tc('Lợi nhuận tăng 15–30%/năm trong 5 năm', [c5], function () { return c5 >= .15 && c5 <= .3; }, function () { return Y[L - 5] + '–' + y + ': ' + sg(c5) + '/năm'; }),
        tc('PEG không quá 1', [peg], function () { return peg <= 1; }, function () { return nf(g.pe, 1) + ' ÷ ' + nf(c5 * 100, 1) + ' = ' + nf(peg, 2); }),
        tc('Nợ vay không quá 0,8 lần vốn chủ', [a.de], function () { return a.de <= .8; }, function () { return y + ': ' + nf(a.de, 2) + ' lần'; }),
        tc('Tiền nhiều hơn nợ vay', [a.rong], function () { return a.rong > 0; }, function () { return y + ': tiền ròng ' + nf(a.rong) + ' tỷ'; }),
        tc('Tồn kho không tăng nhanh hơn doanh thu', [tk, dt], function () { return tk <= dt; }, function () { return y + ': tồn kho ' + sg(tk) + ', doanh thu ' + sg(dt); })
      ], 'PEG = P/E ÷ tốc độ tăng lợi nhuận bình quân 5 năm (%). Dùng số quá khứ, không phải dự báo. Tăng trên 30%/năm bị coi là khó bền nên cũng tính là chưa đạt.']);
      var ta = function (i) { return r[i] && ok(r[i].vay) && at(B.ta, i) > 0 ? r[i].vay / B.ta[i] : null; }, n1 = ta(L), n0 = ta(L - 1), cf = at(C.cfo, L), ln = at(d.ln, L);
      out.push(['piotroski', 'Piotroski', 'Sức khoẻ tài chính đang tốt lên', [
        tc('ROA dương', [a.roa], function () { return a.roa > 0; }, function () { return y + ': ' + pc(a.roa); }),
        tc('Dòng tiền kinh doanh dương', [cf], function () { return cf > 0; }, function () { return y + ': ' + nf(cf) + ' tỷ'; }),
        tc('ROA cao hơn năm trước', [a.roa, b.roa], function () { return a.roa > b.roa; }, function () { return pc(b.roa) + ' → ' + pc(a.roa); }),
        tc('Dòng tiền kinh doanh lớn hơn lợi nhuận', [cf, ln], function () { return cf > ln; }, function () { return nf(cf) + ' tỷ so với ' + nf(ln) + ' tỷ'; }),
        tc('Nợ vay / tổng tài sản giảm', [n1, n0], function () { return n1 < n0; }, function () { return pc(n0) + ' → ' + pc(n1); }),
        tc('Thanh toán hiện hành cải thiện', [a.hh, b.hh], function () { return a.hh > b.hh; }, function () { return nf(b.hh, 2) + ' → ' + nf(a.hh, 2) + ' lần'; }),
        tc('Biên lợi nhuận gộp cao hơn năm trước', [a.bg, b.bg], function () { return a.bg > b.bg; }, function () { return pc(b.bg) + ' → ' + pc(a.bg); }),
        tc('Vòng quay tài sản cao hơn năm trước', [a.vq, b.vq], function () { return a.vq > b.vq; }, function () { return nf(b.vq, 2) + ' → ' + nf(a.vq, 2) + ' lần'; }),
        ['Không phát hành thêm cổ phiếu', null, 'Thiếu số liệu']
      ], 'Bản gốc có 9 tiêu chí; tiêu chí phát hành cổ phiếu chưa chấm vì web chưa có số cổ phiếu từng năm. So sánh năm ' + y + ' với ' + (Y[L - 1] || '') + ', dùng tổng nợ vay thay cho riêng nợ dài hạn.']);
    }
    // nhóm theo giá: dùng được cho mọi ngành
    var X = P && P.bars || [], n = X.length, c = X.map(function (x) { return x[4]; }), px = g.px || c[n - 1], tb = function (k, lui) { lui = lui || 0; if (n < k + lui) return null; var s = 0; for (var i = n - lui - k; i < n - lui; i++) s += c[i]; return s / k; };
    var m50 = tb(50), m150 = tb(150), m200 = tb(200), m2t = tb(200, 22), nam = X.slice(-250), hi = nam.length >= 200 ? Math.max.apply(null, nam.map(function (x) { return x[2]; })) : null, lo = nam.length >= 200 ? min(nam.map(function (x) { return x[3]; })) : null;
    var v = V || [], ln1 = n > 250 ? px / c[n - 251] - 1 : null, vn1 = null, vn50 = null, vnc = null;
    if (v.length > 250) { var ng = n > 250 ? X[n - 251][0] : null, i0 = -1; for (var i = v.length - 1; i >= 0 && ng; i--) if (v[i][0] <= ng) { i0 = i; break; } vnc = v[v.length - 1][4]; if (i0 >= 0) vn1 = vnc / v[i0][4] - 1; vn50 = v.slice(-50).reduce(function (s, x) { return s + x[4]; }, 0) / 50; }
    var gx = function (x) { return nf(x) + 'đ'; }, manh = tc('Mạnh hơn VN-Index trong 1 năm', [ln1, vn1], function () { return ln1 > vn1; }, function () { return sg(ln1) + ' so với ' + sg(vn1); });
    var roe = P && P.ratios && ok(P.ratios.roe) ? P.ratios.roe : null, kn = H.f && H.f.n >= 20 && ok(H.f.d20) ? H.f.d20 : null, kl = n > 51 ? X.slice(-51, -1).reduce(function (s, x) { return s + x[5]; }, 0) / 50 : null, k5 = n > 51 ? X.slice(-5).reduce(function (s, x) { return s + x[5]; }, 0) / 5 : null;
    out.push(['canslim', 'CANSLIM (O’Neil)', 'Lợi nhuận tăng nhanh, giá dẫn dắt', [
      tc('C: lợi nhuận quý tăng từ 25%', [gq], function () { return gq >= .25; }, function () { return q + ': ' + sg(gq) + ' so với cùng kỳ'; }),
      tc('C: doanh thu quý tăng từ 25%', [gd], function () { return gd >= .25; }, function () { return q + ': ' + sg(gd) + ' so với cùng kỳ'; }),
      tc('A: lợi nhuận năm tăng từ 25%/năm trong 3 năm', [c3], function () { return c3 >= .25; }, function () { return Y[L - 3] + '–' + y + ': ' + sg(c3) + '/năm'; }),
      tc('A: ROE từ 17%', [roe], function () { return roe >= .17; }, function () { return '4 quý gần nhất: ' + pc(roe); }),
      tc('N: giá cách đỉnh 52 tuần không quá 15%', [px, hi], function () { return px >= hi * .85; }, function () { return 'Thấp hơn đỉnh ' + pc(Math.max(0, 1 - px / hi)); }),
      tc('S: khối lượng 5 phiên cao hơn bình quân 50 phiên', [k5, kl], function () { return k5 > kl; }, function () { return nf(k5 / kl, 2) + ' lần'; }),
      ['L: ' + manh[0].charAt(0).toLowerCase() + manh[0].slice(1), manh[1], manh[2]],
      tc('I: khối ngoại mua ròng 20 phiên', [kn], function () { return kn > 0; }, function () { return (kn > 0 ? '+' : '') + nf(kn, 1) + ' tỷ đồng'; }),
      tc('M: VN-Index trên MA50', [vnc, vn50], function () { return vnc > vn50; }, function () { return nf(vnc, 1) + ' so với ' + nf(vn50, 1); })
    ], 'I trong bản gốc là các tổ chức lớn; ở đây dùng khối ngoại thay thế. L dùng mức tăng so với VN-Index thay cho điểm RS.']);
    out.push(['minervini', 'Mark Minervini', 'Cổ phiếu trong xu hướng tăng', [
      tc('Giá trên MA150 và MA200', [px, m150, m200], function () { return px > m150 && px > m200; }, function () { return gx(px) + '; MA150 ' + gx(m150) + ', MA200 ' + gx(m200); }),
      tc('MA150 trên MA200', [m150, m200], function () { return m150 > m200; }, function () { return gx(m150) + ' so với ' + gx(m200); }),
      tc('MA200 đi lên ít nhất 1 tháng', [m200, m2t], function () { return m200 > m2t; }, function () { return '1 tháng trước ' + gx(m2t) + ', nay ' + gx(m200); }),
      tc('MA50 trên MA150 và MA200', [m50, m150, m200], function () { return m50 > m150 && m50 > m200; }, function () { return 'MA50 ' + gx(m50); }),
      tc('Giá trên MA50', [px, m50], function () { return px > m50; }, function () { return gx(px) + ' so với ' + gx(m50); }),
      tc('Giá cao hơn đáy 52 tuần từ 30%', [px, lo], function () { return px >= lo * 1.3; }, function () { return 'Cao hơn đáy ' + pc(px / lo - 1); }),
      tc('Giá cách đỉnh 52 tuần không quá 25%', [px, hi], function () { return px >= hi * .75; }, function () { return 'Thấp hơn đỉnh ' + pc(Math.max(0, 1 - px / hi)); }),
      manh
    ], 'Bản gốc yêu cầu điểm sức mạnh tương đối (RS) từ 70; ở đây dùng mức tăng so với VN-Index trong 1 năm thay thế.']);
    return out;
  };
})();
