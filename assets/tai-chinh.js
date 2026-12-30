/* Trang Cổ phiếu, tab Tài chính (#tcA xem tự do, #tcB cần mã truy cập, khoá ở khoa.js).
   #tcA: nhận định nhanh, 6 chỉ số, 2 biểu đồ đầu. #tcB: nguồn lợi nhuận, dòng tiền, nợ vay, cùng ngành, bảng số liệu.
   Số liệu: data/hs/<MÃ>.json (y = 8 năm, q = 8 quý), nhận qua sự kiện 'pttc:ve' của pttc.js. Câu chữ tự viết theo quy tắc cố định bên dưới, không dự báo, không khuyến nghị.
   Thiếu số thì bỏ mục đó. Mã không có hồ sơ: hiện khối kết quả quý cũ (#qp, #hq). */
(function () {
  'use strict';
  if (window.PG !== 'tra-cuu') return;
  var D = document, A = D.getElementById('tcA'), B = D.getElementById('tcB'), CU = D.getElementById('tcCu'); if (!A || !B) return;
  var ok = function (x) { return typeof x === 'number' && isFinite(x); }, at = function (a, i) { return a && ok(a[i]) ? a[i] : null; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var nf = function (x, d) { if (!ok(x)) return '–'; var m = Math.pow(10, d || 0), r = Math.round(x * m) / m; return (r < 0 ? '−' : '') + Math.abs(r).toLocaleString('vi-VN', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); };
  var ty = function (x) { return nf(x, ok(x) && Math.abs(x) < 100 ? 1 : 0); }, pc = function (x, d) { return ok(x) ? nf(x * 100, d == null ? 1 : d) + '%' : '–'; };
  var gr = function (a, b) { return ok(a) && ok(b) && b > 0 ? a / b - 1 : null; }, div = function (a, b) { return ok(a) && ok(b) && b !== 0 ? a / b : null; };
  var sg = function (x) { return ok(x) ? (x > 0 ? '+' : '') + pc(x) : '–'; }, tg = function (g) { return g >= 9 ? 'tăng mạnh từ nền thấp' : g >= 2 ? 'gấp ' + nf(1 + g, 1) + ' lần' : (g >= 0 ? 'tăng ' : 'giảm ') + pc(Math.abs(g), Math.abs(g) < .1 ? 1 : 0); };
  var cong = function () { var s = 0, c = 0; for (var i = 0; i < arguments.length; i++) if (ok(arguments[i])) { s += arguments[i]; c++; } return c ? s : null; };
  var tong = function (a, n, bo) { if (!a) return null; var e = a.length - (bo || 0), v = a.slice(e - n, e); return v.length === n && v.every(ok) ? v.reduce(function (x, y) { return x + y; }, 0) : null; };
  var tv = function (a) { a = a.filter(ok).sort(function (x, y) { return x - y; }); return a.length ? a[Math.floor(a.length / 2)] : null; };
  var X = '#0E7490', Xn = '#8FC1CF', V = '#D97706', Vn = '#F3C48B', S = '#94A3B8', T = '#7C3AED';
  var CODE = '', H = null, G = {}, DL = {}, KY = 'q', LOAI = 'k', CHON = {}, HANG = null, LOC = null;

  /* ---------- ghép số liệu: k = 'dn' doanh nghiệp, 'nh' ngân hàng, 'ck' chứng khoán; bh = bảo hiểm ---------- */
  function gop(R, quy) {
    if (!R || !R.is || !R.is.y || R.is.y.length < (quy ? 5 : 2)) return null;
    var I = R.is, y = I.y, d = { y: y, quy: quy, b: quy ? 4 : 1, L: y.length - 1 }, khop = function (P, f) { return P && P.y && P[f] ? y.map(function (t) { return at(P[f], P.y.indexOf(t)); }) : null; };
    Object.keys(I).forEach(function (f) { if (f !== 'y') d[f] = I[f]; });
    ['ta', 'cash', 'sti', 'recv', 'inv', 'liab', 'std', 'ltd', 'eq', 'ca', 'cl', 'loan', 'dep', 'loan_ck', 'fvtpl_a'].forEach(function (f) { d[f === 'dep' ? 'gui' : f] = khop(R.bs, f); });
    ['cfo', 'capex', 'cfi', 'cff', 'div'].forEach(function (f) { d[f] = khop(R.cf, f); });
    var m = function (f) { return y.map(function (_, i) { return f(i); }); }, a = function (f, i) { return at(d[f], i); };
    if (!d.eq && d.ta && d.liab) d.eq = m(function (i) { return a('ta', i) != null && a('liab', i) != null ? d.ta[i] - d.liab[i] : null; });
    d.np = d.parent || d.npat; d.dt = H.k === 'nh' ? d.toi : d.rev;
    if (H.k === 'dn') {
      d.sg = m(function (i) { return cong(a('sell', i), a('admin', i)); }); d.lo = d.gp ? m(function (i) { return a('gp', i) == null ? null : d.gp[i] + (d.sg[i] || 0); }) : null;
      d.tc = m(function (i) { return cong(a('finrev', i), a('fincost', i)); }); d.kh = d.lo && m(function (i) { return a('pbt', i) == null || d.lo[i] == null ? null : d.pbt[i] - d.lo[i] - (d.tc[i] || 0); });
      d.vay = d.std || d.ltd ? m(function (i) { return a('eq', i) == null ? null : cong(a('std', i), a('ltd', i)) || 0; }) : null; d.fcf = d.cfo ? m(function (i) { return a('cfo', i) == null ? null : d.cfo[i] - Math.abs(a('capex', i) || 0); }) : null;
      d.cx = d.capex ? m(function (i) { return a('capex', i) == null ? null : -Math.abs(d.capex[i]); }) : null; d.bg = d.gp ? m(function (i) { return a('rev', i) > 0 ? div(a('gp', i), d.rev[i]) : null; }) : null; d.nv = d.vay && m(function (i) { return a('eq', i) > 0 ? div(d.vay[i], d.eq[i]) : null; });
    } else if (H.k === 'nh') {
      d.khac = m(function (i) { return a('toi', i) == null ? null : d.toi[i] - (a('nii', i) || 0) - (a('fee', i) || 0); }); d.cir = m(function (i) { return a('toi', i) > 0 && a('opex', i) != null ? Math.abs(d.opex[i]) / d.toi[i] : null; });
      d.pv = m(function (i) { return a('prov', i) == null ? null : Math.abs(d.prov[i]); }); d.tdp = m(function (i) { return a('ppop', i) > 0 && d.pv[i] != null ? d.pv[i] / d.ppop[i] : null; }); d.ldr = m(function (i) { return div(a('loan', i), a('gui', i)); });
    } else {
      d.khac = m(function (i) { return a('rev', i) == null ? null : d.rev[i] - (a('fvtpl', i) || 0) - (a('lend', i) || 0) - (a('brok', i) || 0); }); d.mg = m(function (i) { return a('eq', i) > 0 ? div(a('loan_ck', i), d.eq[i]) : null; });
      d.bt = m(function (i) { return a('rev', i) > 0 ? div(a('pbt', i), d.rev[i]) : null; });
    }
    d.bn = m(function (i) { return at(d.dt, i) > 0 ? div(at(d.np, i), d.dt[i]) : null; });
    return d;
  }
  var yy = function (d, f) { return d[f] ? gr(at(d[f], d.L), at(d[f], d.L - d.b)) : null; };
  var QQ = function (s) { return String(s).replace(/^Q(\d)\/(\d\d)$/, 'quý $1/20$2').replace(/^(\d{4})$/, 'năm $1'); };
  var hoa = function (s) { return s.charAt(0).toUpperCase() + s.slice(1); };
  var truoc = function (d) { return d.quy ? 'cùng kỳ' : 'năm trước'; };
  var lien = function (a) { var n = 0; for (var i = a.length - 1; i > 0 && ok(a[i]) && ok(a[i - 1]) && a[i] > a[i - 1]; i--) n++; return n; };

  /* ---------- nhận định nhanh ---------- */
  // khoản thu tài chính hoặc thu nhập khác đột biến trong 4 quý gần nhất (gấp 3 lần mức giữa của 8 quý và trên 15% lợi nhuận trước thuế 4 quý)
  function batThuong(q) {
    if (!q || H.k !== 'dn' || !q.gp) return null; var p4 = tong(q.pbt, 4); if (!(p4 > 0)) return null; var r = null;
    [['finrev', 'doanh thu tài chính'], ['oth', 'thu nhập khác ròng']].forEach(function (x) { var a = q[x[0]]; if (!a) return; var m = Math.max(0, tv(a) || 0); for (var i = Math.max(0, q.L - 3); i <= q.L; i++) if (ok(a[i]) && a[i] > 3 * m && a[i] - m > .15 * p4) { var cu = r ? r.tong : 0, them = (a[i] - m) * .8 * Math.min(1, at(q.parent, i) > 0 && at(q.npat, i) > 0 ? q.parent[i] / q.npat[i] : 1); if (!r || a[i] > r.v) r = { v: a[i], k: q.y[i], t: x[1], i: i }; r.tong = cu + them; } });
    return r;
  }
  // báo cho tab Định giá (index.html): phần lãi vượt mức thường, sau thuế 20%, phần cổ đông công ty mẹ
  function baoBT() { var b = batThuong(DL.q); window.LAI_BT = b ? { code: CODE, v: b.tong, t: hoa(QQ(b.k)) + ' có ' + ty(b.v) + ' tỷ đồng ' + b.t + ', cao hơn hẳn các quý khác. Đã trừ thuế 20%, chỉ là ước tính.' } : null; if (window.VE_LAI_DG) window.VE_LAI_DG(); }
  function nhanDinh(d) {
    var L = d.L, dn = H.k === 'dn', bh = dn && !d.gp, /* bảo hiểm: không chấm dòng tiền và tiền mặt vì phần lớn là tiền của người mua bảo hiểm */ nh = H.k === 'nh', n0 = at(d.np, L), n1 = at(d.np, L - d.b), g = yy(d, 'np'), gd = yy(d, 'dt'), ky = QQ(d.y[L]), td = '', P = [], N = [], n4 = d.quy ? 4 : 1, chu4 = d.quy ? '4 quý gần nhất' : ky, tenDT = nh ? 'thu nhập hoạt động' : 'doanh thu';
    if (n0 == null) return null;
    var glo = dn && d.lo ? yy(d, 'lo') : null, gb = dn && d.bg && at(d.bg, L) != null && at(d.bg, L - d.b) != null ? d.bg[L] - d.bg[L - d.b] : null, dv = ok(at(d.pbt, L)) && ok(at(d.pbt, L - d.b)) ? d.pbt[L] - d.pbt[L - d.b] : null;
    if (n0 < 0) td = (d.quy ? 'Quý gần nhất' : hoa(ky)) + ' thua lỗ ' + ty(-n0) + ' tỷ đồng' + (n1 > 0 ? ', cùng kỳ có lãi'.replace('cùng kỳ', truoc(d)) : '');
    else if (n1 != null && n1 <= 0) td = 'Có lãi trở lại, đạt ' + ty(n0) + ' tỷ đồng';
    else if (g == null) td = 'Lợi nhuận ' + ty(n0) + ' tỷ đồng';
    else {
      td = 'Lợi nhuận ' + (d.quy ? 'quý ' : 'năm ') + (Math.abs(g) < .03 ? 'đi ngang so với ' + truoc(d) : g >= 9 ? 'tăng mạnh từ nền thấp, lên ' + ty(n0) + ' tỷ đồng từ ' + ty(n1) + ' tỷ đồng ' + truoc(d) : g >= 1 ? 'gấp ' + nf(1 + g, 1) + ' lần ' + truoc(d) : tg(g) + ' so với ' + truoc(d));
      var vi = '';
      if (dn && Math.abs(g) >= .03) {
        var dl = d.lo && ok(at(d.lo, L)) && ok(at(d.lo, L - d.b)) ? d.lo[L] - d.lo[L - d.b] : null;
        if (dl != null && dv && dl / dv < .5) vi = g > 0 ? 'phần lớn không đến từ hoạt động chính' : 'chủ yếu do các khoản ngoài hoạt động chính'; else if (gd != null && gb != null) vi = g > 0 ? (gd > .03 && gb > .003 ? 'doanh thu và biên gộp cùng tăng' : gd > .03 ? 'nhờ doanh thu tăng' : gb > .003 ? 'nhờ biên gộp tăng' : '') : (gd < -.03 && gb < -.003 ? 'doanh thu và biên gộp cùng giảm' : gd < -.03 ? 'do doanh thu giảm' : gb < -.003 ? 'do biên gộp giảm' : '');
      } else if (nh) { var gp = yy(d, 'pv'); if (g < .1 && gd > .05 && gp > .3) vi = 'thu nhập tăng nhưng dự phòng tăng mạnh'; else if (Math.abs(g) < .03) vi = ''; else if (g > 0) vi = gd > .03 ? (gp != null && gp < -.05 ? 'thu nhập tăng và dự phòng giảm' : 'nhờ thu nhập tăng') : gp != null && gp < -.05 ? 'nhờ dự phòng giảm' : ''; else vi = gp > .1 ? 'do dự phòng tăng' : gd < -.03 ? 'do thu nhập giảm' : ''; }
      else if (H.k === 'ck' && Math.abs(g) >= .03) { var M = [['fvtpl', 'tự doanh'], ['lend', 'cho vay'], ['brok', 'môi giới']].map(function (x) { return [at(d[x[0]], L) - at(d[x[0]], L - d.b), x[1]]; }).sort(function (a, b) { return g > 0 ? b[0] - a[0] : a[0] - b[0]; })[0]; if (M && M[0] * g > 0) vi = 'thay đổi nhiều nhất ở mảng ' + M[1]; }
      if (vi && g < 9) td += ', ' + vi;
    }
    var them = function (c, w, t) { (c > 0 ? P : N).push([w, t]); };
    var n4t = tong(d.npat || d.np, n4), pb4 = tong(d.pbt, n4), c4 = tong(d.cfo, n4);
    if (dn) {
      if (glo != null && at(d.lo, L) > 0) { if (glo >= .1) them(1, 9, 'Lãi từ hoạt động chính ' + ty(d.lo[L]) + ' tỷ đồng, ' + tg(glo) + '.' + (gb > .003 ? ' Biên lợi nhuận gộp lên ' + pc(d.bg[L]) + ' từ ' + pc(d.bg[L - d.b]) + '.' : '')); if (glo <= -.1) them(-1, 8, 'Lãi từ hoạt động chính ' + ty(d.lo[L]) + ' tỷ đồng, ' + tg(glo) + '.'); }
      else if (d.lo && at(d.lo, L) < 0) them(-1, 9, 'Hoạt động chính lỗ ' + ty(-d.lo[L]) + ' tỷ đồng.');
      if (gb != null && gb < -.01) them(-1, 7, 'Biên lợi nhuận gộp xuống ' + pc(d.bg[L]) + ' từ ' + pc(d.bg[L - d.b]) + '.');
      if (!bh && c4 != null && n4t > 0) { var f4 = tong(d.fcf, n4); if (c4 >= n4t) them(1, 8, 'Dòng tiền kinh doanh ' + chu4 + ' đạt ' + ty(c4) + ' tỷ đồng, cao hơn lợi nhuận sau thuế.' + (f4 != null ? ' Sau khi chi đầu tư ' + (f4 >= 0 ? 'còn dư ' : 'thiếu ') + ty(Math.abs(f4)) + ' tỷ đồng.' : '')); else if (c4 < 0) them(-1, 8.5, hoa(chu4) + ' có lãi nhưng dòng tiền kinh doanh âm ' + ty(-c4) + ' tỷ đồng.'); else if (c4 < .5 * n4t) them(-1, 6, 'Dòng tiền kinh doanh ' + chu4 + ' chỉ bằng ' + pc(c4 / n4t, 0) + ' lợi nhuận sau thuế.'); }
      var bt = batThuong(d.quy ? d : null); if (bt) them(-1, 9.5, hoa(QQ(bt.k)) + ' có ' + ty(bt.v) + ' tỷ đồng ' + bt.t + ', cao bất thường và có thể không lặp lại.' + (G.pe > 0 ? ' P/E ' + nf(G.pe, 1) + ' lần vì vậy có thể trông rẻ hơn thực chất.' : ''));
      var l0 = Math.abs(at(d.int, L)), gl = d.int && at(d.int, L - d.b) ? l0 / Math.abs(d.int[L - d.b]) - 1 : null, gv = d.vay ? yy(d, 'vay') : null; if (gl > .3 && l0 > .1 * Math.abs(at(d.pbt, L) || 0)) them(-1, 7.5, 'Chi phí lãi vay ' + ty(l0) + ' tỷ đồng, ' + tg(gl) + (gv != null ? ', trong khi nợ vay ' + tg(gv) : '') + '.');
      var nv = d.nv && at(d.nv, L), t0 = cong(at(d.cash, L), at(d.sti, L)); if (nv > 1.5) them(-1, 8.2, 'Nợ vay bằng ' + nf(nv, 2) + ' lần vốn chủ sở hữu.'); if (!bh && d.vay && t0 != null && t0 > d.vay[L]) them(1, 6, 'Tiền và đầu tư ngắn hạn nhiều hơn nợ vay ' + ty(t0 - d.vay[L]) + ' tỷ đồng.');
      if (at(d.ca, L) > 0 && at(d.cl, L) > 0 && d.ca[L] < d.cl[L]) them(-1, 6.5, 'Tài sản ngắn hạn bằng ' + nf(d.ca[L] / d.cl[L], 2) + ' lần nợ ngắn hạn, dưới mức đủ trả nợ.');
      var lk = at(d.assoc, L), p0 = at(d.pbt, L); if (p0 > 0 && lk > .15 * p0) them(1, 5.5, 'Công ty liên kết góp ' + ty(lk) + ' tỷ đồng, bằng ' + pc(lk / p0, 0) + ' lợi nhuận trước thuế.');
      [['recv', 'Phải thu ngắn hạn'], ['inv', 'Hàng tồn kho']].forEach(function (x) { var gx = d[x[0]] ? yy(d, x[0]) : null; if (gx != null && gd != null && gx - gd > .25 && gx > .2 && d[x[0]][L] > .08 * at(d.ta, L)) them(-1, 5, x[1] + ' ' + tg(gx) + ', nhanh hơn doanh thu (' + sg(gd) + ').'); });
    } else if (nh) {
      var gn = yy(d, 'nii'), gpv = yy(d, 'pv'), gc = yy(d, 'loan'), c0 = at(d.cir, L);
      if (gn != null) gn >= .05 ? them(1, 9, 'Thu nhập lãi thuần ' + ty(d.nii[L]) + ' tỷ đồng, ' + tg(gn) + '.') : gn <= -.03 && them(-1, 9, 'Thu nhập lãi thuần ' + ty(d.nii[L]) + ' tỷ đồng, ' + tg(gn) + '.');
      if (gpv != null && Math.abs(gpv) > .15) gpv < 0 ? them(1, 7, 'Chi phí dự phòng ' + ty(d.pv[L]) + ' tỷ đồng, ' + tg(gpv) + '.') : them(-1, 8, 'Chi phí dự phòng ' + ty(d.pv[L]) + ' tỷ đồng, ' + tg(gpv) + ', bằng ' + pc(d.tdp[L], 0) + ' lợi nhuận trước dự phòng.');
      if (c0 != null) c0 <= .35 ? them(1, 6, 'Chi phí hoạt động chỉ chiếm ' + pc(c0) + ' thu nhập.') : c0 > .45 && them(-1, 6, 'Chi phí hoạt động chiếm ' + pc(c0) + ' thu nhập.');
      if (gc > .1) them(1, 5, 'Cho vay khách hàng ' + tg(gc) + ' so với ' + truoc(d) + '.'); var ld = at(d.ldr, L); if (ld > 1.05) them(-1, 7, 'Cho vay bằng ' + pc(ld) + ' tiền gửi khách hàng, phải dựa thêm nguồn vốn khác.');
    } else {
      [['lend', 'Lãi từ cho vay'], ['brok', 'Doanh thu môi giới'], ['fvtpl', 'Lãi từ tài sản tự doanh']].forEach(function (x, i) { var a = d[x[0]] ? yy(d, x[0]) : null; if (a != null && Math.abs(a) > .1) them(a, 9 - i, x[1] + ' ' + ty(d[x[0]][L]) + ' tỷ đồng, ' + tg(a) + '.'); });
      var mg = at(d.mg, L); if (mg > 1.5) them(-1, 9.5, 'Dư nợ cho vay bằng ' + pc(mg, 0) + ' vốn chủ, gần trần 200%.'); var fv = div(at(d.fvtpl_a, L), at(d.ta, L)); if (fv > .5) them(-1, 7, 'Tài sản tự doanh chiếm ' + pc(fv, 0) + ' tổng tài sản, lợi nhuận dễ biến động theo thị trường.');
    }
    var lay = function (a) { return a.sort(function (x, y) { return y[0] - x[0]; }).slice(0, 2).map(function (x) { return x[1]; }); };
    /* 4 thẻ đánh giá */
    var C = [], the = function (t, s, m) { if (m) C.push([t, s, m]); };
    the('Tăng trưởng', n0 < 0 || g <= -.1 ? -1 : (g >= .1 || n1 <= 0) && !(gd < 0) ? 1 : 0, hoa([gd != null ? tenDT + ' ' + sg(gd) : '', g != null ? 'lợi nhuận ' + sg(g) : ''].filter(Boolean).join(', ')) + (gd != null || g != null ? ' so với ' + truoc(d) : ''));
    var e0 = at(d.eq, L), e1 = at(d.eq, L - (d.quy ? 4 : 1)), roe = n4t != null && e0 > 0 ? n4t / (e1 > 0 ? (e0 + e1) / 2 : e0) : null;
    if (roe != null) the('Sinh lời', roe >= .15 ? 1 : roe < .08 ? -1 : 0, 'ROE ' + (d.quy ? '4 quý' : ky) + ' ' + pc(roe) + (at(d.bn, L) != null ? ', biên lợi nhuận ròng ' + pc(d.bn[L]) : ''));
    if (dn && d.nv && at(d.nv, L) != null) { var li = tong(d.int, n4), tl = li && pb4 != null ? (pb4 + Math.abs(li)) / Math.abs(li) : null, w = d.nv[L], rong = !bh && cong(at(d.cash, L), at(d.sti, L)) > d.vay[L]; the('An toàn tài chính', w > 1.5 || (tl != null && tl < 3) ? -1 : rong || (w < .5 && (tl == null || tl > 6)) ? 1 : 0, 'Nợ vay bằng ' + nf(w, 2) + ' lần vốn chủ' + (tl != null && tl > 0 && tl < 100 ? ', lợi nhuận gấp ' + nf(tl, 1) + ' lần lãi vay' : '')); }
    if (nh && at(d.tdp, L) != null) { var gx = yy(d, 'pv'); the('Dự phòng rủi ro', gx > .3 ? -1 : gx < -.2 ? 1 : 0, 'Bằng ' + pc(d.tdp[L], 0) + ' lợi nhuận trước dự phòng' + (gx != null ? ', ' + tg(gx) : '')); }
    if (H.k === 'ck' && at(d.mg, L) != null) the('An toàn tài chính', d.mg[L] >= 1.5 ? -1 : d.mg[L] < 1 ? 1 : 0, 'Dư nợ cho vay bằng ' + pc(d.mg[L], 0) + ' vốn chủ, trần 200%');
    if (dn && !bh && c4 != null && n4t > 0) the('Dòng tiền', c4 >= n4t ? 1 : c4 < .5 * n4t ? -1 : 0, c4 < 0 ? 'Dòng tiền kinh doanh ' + (d.quy ? '4 quý' : ky) + ' âm' : 'Tiền thu về bằng ' + nf(c4 / n4t, 2) + ' lần lợi nhuận sau thuế');
    if (nh && at(d.cir, L) != null) the('Hiệu quả chi phí', d.cir[L] <= .35 ? 1 : d.cir[L] > .45 ? -1 : 0, 'Chi phí chiếm ' + pc(d.cir[L]) + ' thu nhập hoạt động');
    return { td: td, ky: ky, P: lay(P), N: lay(N), C: C };
  }

  /* ---------- 5 biểu đồ theo loại doanh nghiệp: c = [khoá, tên, màu]; l = đường, s = chồng cột ---------- */
  function boBD(d) {
    var L = d.L, k = H.k, q = d.quy, dv = q ? ' quý liền' : ' năm liền', ck = truoc(d), y = QQ(d.y[L]);
    var bd = function (ten) { var g = yy(d, 'dt'), n = yy(d, 'np'), s = lien(d.dt || []); return hoa([g != null ? ten + ' ' + tg(g) : '', n != null ? 'lợi nhuận ' + tg(n) : at(d.np, L) < 0 ? 'lỗ ' + ty(-d.np[L]) + ' tỷ đồng' : ''].filter(Boolean).join(', ') + ' so với ' + ck + '.') + (s >= 3 ? ' ' + ten + ' tăng ' + s + dv + '.' : ''); };
    var vt = function (f, ten) { var a = d[f], v = at(a, L), v1 = at(a, L - d.b); if (v == null) return ''; var A = a.filter(ok), cx = v >= Math.max.apply(null, A) ? ', cao nhất ' : v <= Math.min.apply(null, A) ? ', thấp nhất ' : ''; return ten + ' ' + pc(v) + (v1 != null ? ', ' + ck + ' ' + pc(v1) : '') + (cx && A.length > 5 ? cx + A.length + (q ? ' quý' : ' năm') : '') + '.'; };
    if (k === 'dn') {
      var bt = batThuong(q ? d : null), gop1 = d.lo && at(d.pbt, L) > 0 && at(d.lo, L) != null ? d.lo[L] / d.pbt[L] : null, n4 = q ? 4 : 1, c4 = tong(d.cfo, n4), x4 = tong(d.cx, n4), f4 = tong(d.fcf, n4), w = d.nv && at(d.nv, L), w1 = d.nv && at(d.nv, L - d.b);
      return [
        { id: 'tang-truong', t: d.rev ? 'Doanh thu và lợi nhuận sau thuế' : 'Lợi nhuận sau thuế', c: [['rev', 'Doanh thu', Xn], ['np', 'Lợi nhuận sau thuế', X]], m: bd('Doanh thu') },
        { id: 'bien', t: 'Biên lợi nhuận', l: 1, c: [['bg', 'Biên gộp', X], ['bn', 'Biên ròng', V]], m: d.bg ? vt('bg', 'Biên gộp') : vt('bn', 'Biên ròng') },
        { id: 'nguon', t: 'Lợi nhuận trước thuế đến từ đâu?', s: 1, c: [['lo', 'Hoạt động chính', X], ['tc', 'Tài chính', V], ['kh', 'Khác', S]], m: bt ? hoa(QQ(bt.k)) + ' có ' + ty(bt.v) + ' tỷ đồng ' + bt.t + ', cao bất thường.' + (yy(d, 'lo') != null ? ' Lãi hoạt động chính quý gần nhất ' + tg(yy(d, 'lo')) + ' so với cùng kỳ.' : '') : gop1 != null ? (gop1 >= 1 ? 'Toàn bộ lợi nhuận ' + y + ' đến từ hoạt động chính, các khoản còn lại làm giảm lợi nhuận.' : 'Hoạt động chính góp ' + pc(Math.max(0, gop1), 0) + ' lợi nhuận trước thuế ' + y + '.') : '' },
        { id: 'dong-tien', t: 'Dòng tiền', c: [['cfo', 'Từ kinh doanh', X], ['cx', 'Chi đầu tư', S], ['fcf', 'Còn lại', V]], m: c4 != null && f4 != null ? (q ? '4 quý gần nhất' : hoa(y)) + ': kinh doanh ' + (c4 >= 0 ? 'thu về ' : 'âm ') + ty(Math.abs(c4)) + ' tỷ đồng' + (x4 ? ', chi đầu tư ' + ty(-x4) + ' tỷ đồng' : '') + ', ' + (f4 >= 0 ? 'còn dư ' : 'thiếu ') + ty(Math.abs(f4)) + ' tỷ đồng.' : '' },
        { id: 'no', t: 'Nợ vay và vốn chủ sở hữu', s: 1, r: 1, c: [['std', 'Vay ngắn hạn', V], ['ltd', 'Vay dài hạn', Vn], ['eq', 'Vốn chủ sở hữu', X]], p: ['nv', 'nợ vay trên vốn chủ', function (v) { return nf(v, 2) + ' lần'; }], m: w != null ? (d.vay[L] ? 'Nợ vay ' + ty(d.vay[L]) + ' tỷ đồng, bằng ' + nf(w, 2) + ' lần vốn chủ' + (w1 != null ? ', ' + ck + ' ' + nf(w1, 2) + ' lần' : '') + '.' + (w > .3 && at(d.std, L) > .6 * d.vay[L] ? ' Vay ngắn hạn chiếm ' + pc(d.std[L] / d.vay[L], 0) + ', cần theo dõi khi lãi suất tăng.' : '') : 'Không có nợ vay.') : '' }];
    }
    if (k === 'nh') return [
      { id: 'tang-truong', t: 'Thu nhập hoạt động và lợi nhuận', c: [['toi', 'Thu nhập hoạt động', Xn], ['np', 'Lợi nhuận sau thuế', X]], m: bd('Thu nhập hoạt động') },
      { id: 'bien', t: 'Chi phí và dự phòng', l: 1, c: [['cir', 'Chi phí / thu nhập', X], ['tdp', 'Dự phòng / lợi nhuận trước dự phòng', V]], m: vt('cir', 'Chi phí trên thu nhập') },
      { id: 'nguon', t: 'Thu nhập đến từ đâu?', s: 1, c: [['nii', 'Lãi thuần', X], ['fee', 'Dịch vụ', V], ['khac', 'Khác', S]], m: at(d.nii, L) != null && at(d.toi, L) > 0 ? 'Thu nhập lãi thuần chiếm ' + pc(d.nii[L] / d.toi[L], 0) + ' thu nhập ' + y + (at(d.fee, L) > 0 ? ', dịch vụ ' + pc(d.fee[L] / d.toi[L], 0) : '') + '.' : '' },
      { id: 'dong-tien', t: 'Cho vay và tiền gửi khách hàng', c: [['loan', 'Cho vay', X], ['gui', 'Tiền gửi', S]], p: ['ldr', 'cho vay trên tiền gửi', pc], m: yy(d, 'loan') != null ? 'Cho vay ' + tg(yy(d, 'loan')) + (yy(d, 'gui') != null ? ', tiền gửi ' + tg(yy(d, 'gui')) : '') + ' so với ' + ck + '.' : '' },
      { id: 'no', t: 'Chi phí dự phòng', r: 1, c: [['ppop', 'Lợi nhuận trước dự phòng', Xn], ['pv', 'Chi phí dự phòng', V]], m: at(d.tdp, L) != null ? 'Dự phòng lấy đi ' + pc(d.tdp[L], 0) + ' lợi nhuận trước dự phòng' + (at(d.tdp, L - d.b) != null ? ', ' + ck + ' ' + pc(d.tdp[L - d.b], 0) : '') + '. Nợ xấu, NIM, CASA có ở trang <a href="/ngan-hang/">Ngành Ngân hàng</a>.' : '' }];
    var mk = [['fvtpl', 'tự doanh'], ['lend', 'cho vay'], ['brok', 'môi giới']].filter(function (x) { return at(d[x[0]], L) != null; }).sort(function (a, b) { return d[b[0]][L] - d[a[0]][L]; })[0];
    return [
      { id: 'tang-truong', t: 'Doanh thu hoạt động và lợi nhuận', c: [['rev', 'Doanh thu hoạt động', Xn], ['np', 'Lợi nhuận sau thuế', X]], m: bd('Doanh thu') },
      { id: 'bien', t: 'Biên lợi nhuận', l: 1, c: [['bt', 'Biên trước thuế', X], ['bn', 'Biên ròng', V]], m: vt('bn', 'Biên ròng') },
      { id: 'nguon', t: 'Doanh thu đến từ đâu?', s: 1, c: [['fvtpl', 'Tự doanh', V], ['lend', 'Cho vay', X], ['brok', 'Môi giới', T], ['khac', 'Khác', S]], m: mk && at(d.rev, L) > 0 ? 'Mảng ' + mk[1] + ' góp nhiều nhất, ' + pc(d[mk[0]][L] / d.rev[L], 0) + ' doanh thu ' + y + '.' : '' },
      { id: 'dong-tien', t: 'Cho vay và tài sản tự doanh', c: [['loan_ck', 'Dư nợ cho vay', X], ['fvtpl_a', 'Tài sản tự doanh', V]], m: yy(d, 'loan_ck') != null ? 'Dư nợ cho vay ' + tg(yy(d, 'loan_ck')) + (yy(d, 'fvtpl_a') != null ? ', tài sản tự doanh ' + tg(yy(d, 'fvtpl_a')) : '') + ' so với ' + ck + '.' : '' },
      { id: 'no', t: 'Nợ phải trả và vốn chủ sở hữu', s: 1, r: 1, c: [['liab', 'Nợ phải trả', V], ['eq', 'Vốn chủ sở hữu', X]], p: ['mg', 'dư nợ cho vay trên vốn chủ', function (v) { return pc(v, 0); }], m: at(d.mg, L) != null ? 'Dư nợ cho vay bằng ' + pc(d.mg[L], 0) + ' vốn chủ, trần quy định 200%. Thị phần theo quý có ở trang <a href="/chung-khoan/">Ngành Chứng khoán</a>.' : '' }];
  }
  var du = function (d, f) { return d[f] && d[f].filter(function (v) { return ok(v) && v !== 0; }).length >= 2; };
  function loc(d) { return boBD(d).map(function (p) { p.c = p.c.filter(function (c) { return du(d, c[0]); }); return p; }).filter(function (p) { return p.c.length && !(p.id === 'dong-tien' && H.k === 'dn' && !du(d, 'cfo')) && !(p.id === 'nguon' && p.c.length < 2) && !(p.id === 'no' && H.k === 'dn' && !d.eq); }); }

  function veBD(p, d) {
    var b = D.getElementById('tc-' + p.id); if (!b) return; var g = b.querySelector('svg'), W = g.clientWidth; if (!W) return;
    var Hh = 220, n = d.y.length, x0 = 42, cw = (W - x0) / n, R = p.c.map(function (c) { return d[c[0]]; }), hi = 0, lo = 0, i;
    for (i = 0; i < n; i++) { if (p.s) { var a = 0, z = 0; R.forEach(function (v) { var x = v[i] || 0; if (x > 0) a += x; else z += x; }); hi = Math.max(hi, a); lo = Math.min(lo, z); } else R.forEach(function (v) { if (ok(v[i])) { hi = Math.max(hi, v[i]); lo = Math.min(lo, v[i]); } }); }
    if (p.l) { hi = Math.min(hi, 2); lo = Math.max(lo, -1); }
    var tho = (hi - lo) / 4 || 1, mu = Math.pow(10, Math.floor(Math.log10(tho))), st = [1, 2, 2.5, 5, 10].filter(function (s) { return s * mu >= tho * .85; })[0] * mu; hi = Math.ceil(hi / st - 1e-9) * st; lo = Math.floor(lo / st + 1e-9) * st;
    var Y = function (v) { return 10 + (hi - Math.max(lo, Math.min(hi, v))) / (hi - lo) * (Hh - 38); }, c = CHON[p.id] == null ? n - 1 : CHON[p.id], ng = !p.l && Math.max(hi, -lo) >= 5000, o = '<rect x="' + (x0 + c * cw) + '" y="4" width="' + cw + '" height="' + (Hh - 28) + '" rx="6" fill="#E6F1F5"/>', r1 = function (v) { return v.toFixed(1); };
    for (var v = lo; v <= hi + st / 9; v += st) o += '<line x1="' + x0 + '" x2="' + W + '" y1="' + r1(Y(v)) + '" y2="' + r1(Y(v)) + '" stroke="' + (Math.abs(v) < st / 9 ? '#64748B' : '#E2E8F0') + '"/><text x="' + (x0 - 6) + '" y="' + r1(Y(v) + 4) + '" text-anchor="end">' + (p.l ? nf(v * 100, st < .01 ? 1 : 0) + '%' : Math.abs(v) < st / 9 ? '0' : ng ? nf(v / 1000, st % 1000 ? 1 : 0) : nf(v, st < 1 ? 1 : 0)) + '</text>';
    if (p.l) R.forEach(function (a, j) { var P = a.map(function (x, k) { return ok(x) ? r1(x0 + (k + .5) * cw) + ',' + r1(Y(x)) : null; }); o += '<polyline fill="none" stroke="' + p.c[j][2] + '" stroke-width="3" stroke-linejoin="round" points="' + P.filter(Boolean).join(' ') + '"/>' + P.map(function (q, k) { return q ? '<circle cx="' + q.split(',')[0] + '" cy="' + q.split(',')[1] + '" r="' + (k === c ? 5 : 3) + '" fill="' + p.c[j][2] + '"/>' : ''; }).join(''); });
    else for (i = 0; i < n; i++) { var up = 0, dn = 0, bw = p.s ? cw * .62 : cw * .8 / R.length; R.forEach(function (a, j) { var x = a[i]; if (!ok(x) || !x) return; var f = p.s ? (x > 0 ? up : dn) : 0; o += '<rect x="' + r1(x0 + i * cw + (p.s ? cw * .19 : cw * .1 + j * bw)) + '" y="' + r1(Y(Math.max(f, f + x))) + '" width="' + r1(Math.max(1, bw - (p.s ? 0 : 1))) + '" height="' + r1(Math.max(1, Math.abs(Y(f) - Y(f + x)))) + '" rx="1.5" fill="' + p.c[j][2] + '"/>'; if (p.s) { if (x > 0) up += x; else dn += x; } }); }
    var hep = cw < 42; d.y.forEach(function (t, k) { if (!hep || (n - 1 - k) % 2 === 0) o += '<text x="' + (hep && k === n - 1 ? W : r1(x0 + (k + .5) * cw)) + '" y="' + (Hh - 6) + '" text-anchor="' + (hep && k === n - 1 ? 'end' : 'middle') + '">' + esc(t) + '</text>'; });
    g.setAttribute('viewBox', '0 0 ' + W + ' ' + Hh); g.innerHTML = o; var tr = b.querySelector('.tc-tr'); if (tr) tr.textContent = 'Trục: ' + (ng ? 'nghìn tỷ đồng' : 'tỷ đồng');
    var pv = p.p && at(d[p.p[0]], c); b.querySelector('.tc-gt').innerHTML = '<b>' + esc(d.y[c]) + '</b>: ' + p.c.map(function (k) { var x = at(d[k[0]], c); return k[1].charAt(0).toLowerCase() + k[1].slice(1) + ' <b>' + (p.l ? pc(x) : ty(x)) + '</b>'; }).join(', ') + (p.l ? '' : ' tỷ đồng') + (pv != null ? '; ' + p.p[1] + ' <b>' + p.p[2](pv) + '</b>' : '') + '.';
  }

  /* ---------- khung ---------- */
  var seg = function (id, L, v, nhan) { return '<div class="tc-seg" id="' + id + '" role="group" aria-label="' + nhan + '">' + L.map(function (x) { return '<button type="button" data-v="' + x[0] + '" aria-pressed="' + (x[0] === v) + '">' + x[1] + '</button>'; }).join('') + '</div>'; };
  var khung = function (p) { return '<section class="tc-c wmk' + (p.r ? ' r' : '') + '" id="tc-' + p.id + '"><h3>' + p.t + '</h3><p class="tc-kq">' + p.m + '</p><div class="tc-lg">' + p.c.map(function (c) { return '<span><i style="background:' + c[2] + '"></i>' + c[1] + '</span>'; }).join('') + (p.l ? '' : '<span class="tc-tr"></span>') + '</div><svg class="tc-bd" role="img" aria-label="' + p.t + '"></svg><p class="tc-gt" aria-live="polite"></p></section>'; };
  function nho(d) {
    var C = H.k === 'nh' ? [['toi', 'Thu nhập hoạt động'], ['nii', 'Thu nhập lãi thuần'], ['ppop', 'Trước dự phòng'], ['pv', 'Chi phí dự phòng', -1], ['np', 'Lợi nhuận sau thuế'], ['loan', 'Cho vay khách hàng']] : H.k === 'ck' ? [['rev', 'Doanh thu hoạt động'], ['fvtpl', 'Tự doanh'], ['lend', 'Lãi cho vay'], ['brok', 'Môi giới'], ['np', 'Lợi nhuận sau thuế'], ['loan_ck', 'Dư nợ cho vay']] : [['rev', 'Doanh thu'], ['gp', 'Lợi nhuận gộp'], ['lo', 'Lãi hoạt động chính'], ['np', 'Lợi nhuận sau thuế'], ['cfo', 'Dòng tiền kinh doanh'], ['vay', 'Nợ vay', 0]];
    C = C.filter(function (c) { return du(d, c[0]) && at(d[c[0]], d.L) != null; }); if (C.length < 3) return '';
    return '<div class="tc-so n' + C.length + '">' + C.map(function (c) { var a = d[c[0]], v = a[d.L], v1 = at(a, d.L - d.b), g = gr(v, v1), m = Math.max.apply(null, a.filter(ok).map(Math.abs)) || 1, h = c[2] === 0 ? 'tb' : g == null ? '' : (g >= 0) === (c[2] !== -1) ? 'up' : 'dn', n = a.length;
      return '<div><small>' + c[1] + '</small><b>' + ty(v) + '</b><em class="' + (g != null && Math.abs(g) < .0005 ? '' : h) + '">' + (g == null ? (v1 != null && v1 <= 0 ? truoc(d) + ' ' + ty(v1) : '–') : Math.abs(g) < .0005 ? 'Đi ngang' : g > 9.99 ? 'gấp ' + nf(1 + g) + ' lần' : sg(g)) + '</em><svg viewBox="0 0 ' + n * 10 + ' 28" preserveAspectRatio="none" aria-hidden="true">' + a.map(function (x, i) { if (!ok(x)) return ''; var hh = Math.max(1.5, Math.abs(x) / m * 26); return '<rect x="' + (i * 10 + 1) + '" width="8" y="' + (28 - hh).toFixed(1) + '" height="' + hh.toFixed(1) + '" rx="1" fill="' + (x < 0 ? '#EF4444' : i === n - 1 ? X : '#A9C9D4') + '"/>'; }).join('') + '</svg></div>'; }).join('') + '</div><p class="tc-nt">' + hoa(QQ(d.y[d.L])) + ', tỷ đồng. Phần trăm so với ' + truoc(d) + '. Cột nhỏ là ' + d.y.length + (d.quy ? ' quý' : ' năm') + ' gần nhất' + (a5(d) ? ', cột đỏ là số âm' : '') + '.</p>';
  }
  var a5 = function (d) { return ['np', 'cfo', 'lo', 'fvtpl'].some(function (f) { return d[f] && d[f].some(function (v) { return v < 0; }); }); };

  function cungNganh() {
    var el = D.getElementById('tc-nganh'), M = window.smApi && window.smApi.get(); if (!el) return;
    var s = M && M.sectors.filter(function (x) { return x.s.some(function (r) { return r[0] === CODE; }); })[0]; if (!s) { el.hidden = true; return; }
    if (!HANG) { HANG = typeof loadRank === 'function' ? loadRank().catch(function () { return null; }) : Promise.resolve(null); LOC = fetch('/data/loc.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); }
    var c0 = CODE; Promise.all([HANG, LOC]).then(function (x) {
      if (c0 !== CODE || !x[0] || !x[0].groups) return; var R = {}, lq = x[1] ? x[1].cols.indexOf('lnq') : -1, gd = x[1] ? x[1].cols.indexOf('gd20') : -1; Object.keys(x[0].groups).forEach(function (g) { x[0].groups[g].forEach(function (r) { R[r[0]] = r; }); });
      var L = s.s.map(function (r) { return R[r[0]]; }).filter(function (r) { return r && ok(r[5]) && (r[0] === CODE || gd < 0 || !x[1].rows[r[0]] || x[1].rows[r[0]][gd] >= 1); }).sort(function (a, b) { return b[5] - a[5]; }), me = R[CODE]; if (!me || L.length < 3) { el.hidden = true; return; }
      var top = L.filter(function (r) { return r[0] !== CODE; }).slice(0, 5); var D5 = [me].concat(top), hr = D5.filter(function (r) { return ok(r[3]) && r[3] > me[3]; }).length + 1, coP = D5.filter(function (r) { return r[1] > 0; }), hp = me[1] > 0 ? coP.filter(function (r) { return r[1] < me[1]; }).length + 1 : 0;
      el.hidden = false; el.innerHTML = '<h3>So với doanh nghiệp cùng ngành ' + esc(s.n) + '</h3><p class="tc-kq">' + CODE + ' có ROE cao thứ ' + hr + '/' + D5.length + (hp ? ', P/E thấp thứ ' + hp + '/' + coP.length : '') + ' trong nhóm vốn hoá lớn cùng ngành.</p><div class="tc-w"><table class="tc-n"><thead><tr><th>Mã</th><th>ROE</th><th>Biên ròng</th><th>P/E</th><th>P/B</th><th>Lợi nhuận</th></tr></thead><tbody>' + D5.map(function (r) {
        var l = lq >= 0 && x[1].rows[r[0]] ? x[1].rows[r[0]][lq] : null; return '<tr' + (r[0] === CODE ? ' class="me"' : '') + '><td><a href="/tra-cuu/?ma=' + r[0] + '">' + r[0] + '</a></td><td>' + pc(r[3]) + '</td><td>' + pc(r[4]) + '</td><td>' + (r[1] > 0 ? nf(r[1], 1) : 'lỗ') + '</td><td>' + nf(r[2], 2) + '</td><td class="' + (l > 0 ? 'up' : l < 0 ? 'dn' : '') + '">' + (ok(l) ? (l > 999 ? '&gt;999%' : sg(Math.round(l) / 100).replace(',0', '')) : '–') + '</td></tr>'; }).join('') + '</tbody></table></div><p class="tc-nt">ROE, biên ròng, P/E tính trên 4 quý gần nhất. Lợi nhuận: quý gần nhất so với cùng kỳ. Mã có khoản lãi bất thường thì ROE cao, P/E thấp hơn thực chất.</p>';
    });
  }
  function bang(d) {
    var P = { k: 0, c: 0, t: 0 }, n0 = function (v) { return ty(v); }, R = H.k === 'nh' ? { k: [['Thu nhập lãi thuần', 'nii'], ['Thu nhập dịch vụ', 'fee'], ['Thu nhập khác', 'khac'], ['Tổng thu nhập hoạt động', 'toi', 1], ['Chi phí hoạt động', 'opex'], ['Chi phí / thu nhập', 'cir', 2], ['Lợi nhuận trước dự phòng', 'ppop', 1], ['Chi phí dự phòng', 'prov'], ['Lợi nhuận trước thuế', 'pbt'], ['LNST cổ đông mẹ', 'np', 1]], c: [['Tổng tài sản', 'ta', 1], ['Cho vay khách hàng', 'loan'], ['Tiền gửi khách hàng', 'gui'], ['Cho vay / tiền gửi', 'ldr', 2], ['Nợ phải trả', 'liab'], ['Vốn chủ sở hữu', 'eq', 1]] }
      : H.k === 'ck' ? { k: [['Lãi tài sản tự doanh', 'fvtpl'], ['Lãi cho vay', 'lend'], ['Môi giới', 'brok'], ['Khác', 'khac'], ['Doanh thu hoạt động', 'rev', 1], ['Chi phí hoạt động', 'opc'], ['Lợi nhuận trước thuế', 'pbt'], ['LNST cổ đông mẹ', 'np', 1], ['Biên ròng', 'bn', 2]], c: [['Tổng tài sản', 'ta', 1], ['Dư nợ cho vay', 'loan_ck'], ['Tài sản tự doanh', 'fvtpl_a'], ['Nợ phải trả', 'liab'], ['Vốn chủ sở hữu', 'eq', 1], ['Dư nợ / vốn chủ', 'mg', 2]] }
        : { k: [['Doanh thu thuần', 'rev', 1], ['Lợi nhuận gộp', 'gp'], ['Biên gộp', 'bg', 2], ['Bán hàng và quản lý', 'sg'], ['Lãi hoạt động chính', 'lo', 1], ['Doanh thu tài chính', 'finrev'], ['Chi phí tài chính', 'fincost'], ['Trong đó lãi vay', 'int'], ['Lợi nhuận trước thuế', 'pbt'], ['LNST cổ đông mẹ', 'np', 1], ['Biên ròng', 'bn', 2]], c: [['Tổng tài sản', 'ta', 1], ['Tiền và tương đương', 'cash'], ['Đầu tư ngắn hạn', 'sti'], ['Phải thu ngắn hạn', 'recv'], ['Hàng tồn kho', 'inv'], ['Nợ phải trả', 'liab', 1], ['Vay ngắn hạn', 'std'], ['Vay dài hạn', 'ltd'], ['Vốn chủ sở hữu', 'eq', 1], ['Nợ vay / vốn chủ, lần', 'nv', 3]], t: [['Từ kinh doanh', 'cfo', 1], ['Chi mua tài sản', 'cx'], ['Còn lại sau đầu tư', 'fcf', 1], ['Từ đầu tư', 'cfi'], ['Từ tài chính', 'cff'], ['Cổ tức đã trả', 'div']] };
    if (!d.quy) R.k.push(['EPS, đồng', 'eps', 4]);
    var T3 = [['k', 'Kinh doanh'], ['c', 'Cân đối'], ['t', 'Dòng tiền']].filter(function (t) { P[t[0]] = (R[t[0]] || []).filter(function (r) { return du(d, r[1]); }); return P[t[0]].length; }); if (!T3.length) return ''; if (!T3.some(function (t) { return t[0] === LOAI; })) LOAI = T3[0][0];
    return '<div class="tc-bh"><h3>Bảng số liệu ' + (d.quy ? 'theo quý' : 'theo năm') + '</h3>' + seg('tcLo', T3, LOAI, 'Loại báo cáo') + '</div><div class="tc-w" id="tcBg" tabindex="0"><table><thead><tr><th>Tỷ đồng</th>' + d.y.map(function (y) { return '<th>' + esc(y) + '</th>'; }).join('') + '</tr></thead><tbody>' + P[LOAI].map(function (r) { return '<tr' + (r[2] === 1 ? ' class="b"' : '') + '><td>' + r[0] + '</td>' + d[r[1]].map(function (v) { return '<td>' + (r[2] === 2 ? pc(v) : r[2] === 3 ? nf(v, 2) : r[2] === 4 ? nf(v) : n0(v)) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
  }

  var PH = [];
  function ve() {
    var d = DL[KY]; if (!d) return; var N = nhanDinh(DL.q || DL.n), M = [DL.q && ['q', 'Quý'], DL.n && ['n', 'Năm']].filter(Boolean); PH = loc(d);
    if (N && window.TT_GHI) { var tot = N.C.filter(function (c) { return c[1] > 0; }).length, xau = N.C.filter(function (c) { return c[1] < 0; }).length, d0 = DL.q || DL.n, g0 = yy(d0, 'np'), n0 = at(d0.np, d0.L); window.TT_GHI(CODE, 'tc', { v: tot > xau ? tot + '/' + N.C.length + ' mặt tích cực' : xau ? xau + '/' + N.C.length + ' mặt cần chú ý' : 'Trung tính', s: n0 < 0 ? (d0.quy ? 'Quý gần nhất lỗ ' : 'Năm gần nhất lỗ ') + ty(-n0) + ' tỷ' : 'Lợi nhuận ' + (d0.quy ? 'quý ' : 'năm ') + (g0 == null ? ty(n0) + ' tỷ' : g0 >= 9 ? 'tăng mạnh từ nền thấp' : sg(g0)), c: tot > xau ? 'up' : xau ? 'dn' : '' }); }
    A.innerHTML = (N ? '<section class="tc-c wmk tc-kl"><div><small>Nhận định nhanh, ' + N.ky + '</small><h3 aria-level="2">' + N.td + '</h3>' + (N.P.length + N.N.length ? '<ul>' + N.P.map(function (t) { return '<li class="c">' + t + '</li>'; }).join('') + N.N.map(function (t) { return '<li class="t">' + t + '</li>'; }).join('') + '</ul>' : '') + '</div><div class="tc-dg">' + N.C.map(function (c) { return '<div><b>' + c[0] + '</b><em class="' + (c[1] > 0 ? 'up' : c[1] < 0 ? 'dn' : 'tb') + '">' + (c[1] > 0 ? 'Tích cực' : c[1] < 0 ? 'Cần chú ý' : 'Trung tính') + '</em><small>' + c[2] + '</small></div>'; }).join('') + '</div></section>' : '') +
      '<div class="tc-nav"><span>' + (M.length > 1 ? seg('tcKy', M, KY, 'Xem theo quý hoặc theo năm') : '') + '</span><span class="tc-cu">' + PH.map(function (p) { return ['tang-truong', 'Tăng trưởng', 'bien', H.k === 'nh' ? 'Chi phí' : 'Biên lợi nhuận', 'nguon', H.k === 'dn' ? 'Nguồn lợi nhuận' : 'Nguồn thu', 'dong-tien', H.k === 'dn' ? 'Dòng tiền' : 'Cho vay', 'no', H.k === 'nh' ? 'Dự phòng' : H.k === 'ck' ? 'Nợ và vốn' : 'Nợ vay'].reduce(function (r, x, i, a) { return x === p.id && i % 2 === 0 ? '<button type="button" data-den="tc-' + p.id + '">' + a[i + 1] + '</button>' : r; }, ''); }).join('') + '<button type="button" data-den="tc-nganh">Cùng ngành</button><button type="button" data-den="tc-bang">Bảng số liệu</button></span></div>' + nho(d) + '<div class="tc-luoi">' + PH.slice(0, 2).map(khung).join('') + '</div>';
    D.getElementById('tcBv').innerHTML = '<div class="tc-luoi">' + PH.slice(2).map(khung).join('') + '</div><section class="tc-c wmk" id="tc-nganh" hidden></section><section class="tc-c wmk" id="tc-bang">' + bang(d) + '</section>';
    B.hidden = false; CU.hidden = true; A.hidden = false; veAll(); cungNganh();
  }
  function veAll() { var d = DL[KY]; if (d) PH.forEach(function (p) { veBD(p, d); }); var b = D.getElementById('tcBg'); if (b) b.scrollLeft = 9999; }
  function sach() { A.hidden = B.hidden = true; CU.hidden = false; A.innerHTML = D.getElementById('tcBv').innerHTML = ''; }

  D.addEventListener('pttc:ve', function (e) {
    var x = e.detail, doi = x.code !== CODE || x.H !== H; CODE = x.code; H = x.H; if (!H) return sach(); G = x.g || {}; if (!doi) return; // giá trong phiên đổi: không vẽ lại
    DL = { q: gop(H.q, true), n: gop(H.y, false) }; CHON = {}; LOAI = 'k'; if (!DL.q && !DL.n) return sach(); KY = DL.q ? 'q' : 'n'; baoBT(); ve();
  });
  D.addEventListener('sm-ready', function () { if (H && !A.hidden) cungNganh(); });
  var bam = function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.den) { var t = D.getElementById(b.dataset.den); if (t && t.offsetHeight) { var kh = B.hasAttribute('data-kh') && B.contains(t); (kh ? B.previousElementSibling || t : t).scrollIntoView({ block: 'start', behavior: 'smooth' }); } return; }
    var s = b.closest('.tc-seg'); if (!s) return;
    if (s.id === 'tcKy' && KY !== b.dataset.v) { KY = b.dataset.v; CHON = {}; var y0 = s.getBoundingClientRect().top; ve(); var s2 = D.getElementById('tcKy'); window.scrollBy(0, s2.getBoundingClientRect().top - y0); s2.querySelector('[aria-pressed="true"]').focus({ preventScroll: true }); if (window.gc) window.gc('tai-chinh/ky-' + KY, 'Tài chính: xem theo ' + (KY === 'q' ? 'quý' : 'năm')); }
    if (s.id === 'tcLo') { LOAI = b.dataset.v; D.getElementById('tc-bang').innerHTML = bang(DL[KY]); D.getElementById('tcBg').scrollLeft = 9999; D.querySelector('#tcLo [aria-pressed="true"]').focus({ preventScroll: true }); }
  };
  var ro = function (e) { var g = e.target.closest && e.target.closest('.tc-bd'), d = DL[KY]; if (!g || !d) return; var id = g.parentElement.id.slice(3), p = PH.filter(function (x) { return x.id === id; })[0], r = g.getBoundingClientRect(), i = Math.floor((e.clientX - r.left - 42) / ((r.width - 42) / d.y.length)); if (p && i >= 0 && i < d.y.length && CHON[id] !== i) { CHON[id] = i; veBD(p, d); } };
  [A, B].forEach(function (x) { x.addEventListener('click', bam); x.addEventListener('pointermove', ro); x.addEventListener('pointerdown', ro); });
  if (window.ResizeObserver) { var rong = 0; new ResizeObserver(function () { var w = A.clientWidth; if (w && w !== rong) { rong = w; veAll(); } }).observe(A); }
  sach();
})();
