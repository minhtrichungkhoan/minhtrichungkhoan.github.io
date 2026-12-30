/* Phân tích tài chính doanh nghiệp cho trang Tra cứu: rút gọn từ app "Phân tích tài chính doanh nghiệp" của Minh Trí.
   Dùng số liệu web đã có: /data/hs/<MÃ>.json (BCTC năm, hs.js gửi sang qua sự kiện hs:load) và /data/px/<MÃ>.json (giá, P/E, P/B, KQKD quý).
   Ngưỡng điểm rủi ro giữ như app. Không tự đưa giá mục tiêu: phần định giá chỉ tính khi người xem nhập giả định. */
(function () {
  'use strict';
  var D = document, box = D.getElementById('pttc');
  if (!box || (window.PG && window.PG !== 'tra-cuu')) return;
  var NAY = {}, CODE = '', H = null, P = null, oPP = D.getElementById('ptPP'), oDG = D.getElementById('ptDG'), GT = {}, TL0 = { tien: 100, dtnh: 90, pt: 70, htk: 50, tscd: 40, khac: 30 }, TL = Object.assign({}, TL0);

  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var ok = function (x) { return typeof x === 'number' && isFinite(x); };
  var nf = function (x, d) { return ok(x) ? x.toLocaleString('vi-VN', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }).replace('-', '−') : '–'; };
  var pc = function (x, d) { return ok(x) ? nf(x * 100, d == null ? 1 : d) + '%' : '–'; };
  var sg = function (x) { return ok(x) ? (x > 0 ? '+' : '') + pc(x) : '–'; };
  var lan = function (x, d) { return ok(x) ? nf(x, d == null ? 2 : d) + ' lần' : '–'; };
  var at = function (a, i) { return a && ok(a[i]) ? a[i] : null; };
  var add = function () { var s = 0, c = 0; for (var i = 0; i < arguments.length; i++) if (ok(arguments[i])) { s += arguments[i]; c++; } return c ? s : null; };
  var div = function (a, b) { return ok(a) && ok(b) && b !== 0 ? a / b : null; };
  var gr = function (a, b) { return ok(a) && ok(b) && b > 0 ? a / b - 1 : null; };
  var tb = function (a, b) { return ok(a) ? (ok(b) ? (a + b) / 2 : a) : null; };
  var quy = function (q) { var m = String(q || '').match(/^Q(\d)\/(\d{2,4})$/); return m ? 'Q' + m[1] + '/' + (m[2].length === 2 ? '20' + m[2] : m[2]) : String(q || ''); };
  var dmy = function (s) { return s ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : ''; };

  var css = D.createElement('style');
  css.textContent = '#pttc{margin-top:var(--s-24)}.pt-c{position:relative;background:var(--card);border:1px solid var(--line);border-radius:var(--r-24);padding:var(--s-24) var(--s-24)}' +
    '.pt-c h3{font-size:var(--fs-20);font-weight:800;margin:0}.pt-c .pt-s{color:var(--muted);font-size:var(--fs-14);margin:4px 0 var(--s-16)}' +
    '.pt-n{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:var(--s-8);margin-bottom:var(--s-16)}.pt-n div{border:1px solid var(--line);border-top:4px solid #94A3B8;border-radius:var(--r-12);padding:9px var(--s-12)}.pt-n small{display:block;color:var(--muted);font-size:var(--fs-12)}.pt-n b{font-size:var(--fs-16)}.pt-n .g{border-top-color:#10B981}.pt-n .g b{color:#047857}.pt-n .b{border-top-color:#EF4444}.pt-n .b b{color:#C81E1E}' +
    '.pt-t{display:flex;gap:var(--s-8);flex-wrap:wrap;margin-bottom:var(--s-16)}.pt-t button{font:inherit;font-size:var(--fs-14);font-weight:600;min-height:38px;border:1px solid var(--line);background:transparent;color:var(--ink);padding:7px var(--s-16);border-radius:var(--r-tron);cursor:pointer}.pt-t button[aria-pressed="true"]{background:#0E7490;border-color:#0E7490;color:#fff}' +
    '.pt-f{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--s-16)}.pt-f h4,.pt-h{font-size:var(--fs-16);font-weight:700;margin:0 0 8px}.pt-f .gx{color:#047857}.pt-f .bx{color:#C81E1E}' +
    '.pt-i{border-left:3px solid #10B981;background:#F0FDF8;border-radius:0 var(--r-12) var(--r-12) 0;padding:9px var(--s-12);margin-bottom:8px}.pt-i.b{border-color:#EF4444;background:#FEF4F4}.pt-i.n{border-color:#64748B;background:#F1F5FB;margin:6px 0 0}.pt-i b{display:block;font-size:var(--fs-14);line-height:1.4}.pt-i span{color:#475569;font-size:var(--fs-14)}' +
    '.pt-d{display:grid;grid-template-columns:minmax(0,1fr) 20px minmax(0,1fr) 20px minmax(0,1fr) 20px minmax(0,1fr);align-items:center;gap:var(--s-8);text-align:center;margin-bottom:var(--s-16)}.pt-d.b2{grid-template-columns:minmax(0,1fr) 20px minmax(0,1fr) 20px minmax(0,1fr)}.pt-d div{background:#F1F5FB;border-radius:var(--r-12);padding:10px 6px}.pt-d div.k{background:#E0F2F7}.pt-d small{display:block;font-size:var(--fs-12);color:var(--muted)}.pt-d b{font-size:var(--fs-18)}.pt-d i{font-style:normal;color:var(--muted);font-weight:700}' +
    '.pt-w{overflow-x:auto;border:1px solid var(--line);border-radius:var(--r-16)}.pt-w table{width:100%;border-collapse:collapse;font-size:var(--fs-14);font-variant-numeric:tabular-nums}.pt-w th,.pt-w td{padding:8px 10px;text-align:right;white-space:nowrap;border-bottom:1px solid #EAF0F8}.pt-w th{color:var(--muted);font-weight:600;background:#F6F8FC}.pt-w td:first-child,.pt-w th:first-child{text-align:left;white-space:normal;min-width:140px}.pt-w tr:last-child td{border-bottom:0}.pt-w tr.s td{font-weight:700}' +
    '.pt-in{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:var(--s-12);margin:0 0 var(--s-12)}.pt-in label{font-size:var(--fs-14);font-weight:600}.pt-in small{display:block;font-weight:400;color:var(--muted);font-size:var(--fs-12);margin-top:4px}.pt-c input,.kh-tt input{font:inherit;font-size:var(--fs-16);width:100%;min-height:42px;border:1px solid #C7D2E2;border-radius:var(--r-12);padding:0 10px;background:#fff;color:var(--ink);margin-top:4px}.pt-w input{width:74px;min-height:34px;margin:0;text-align:right}.kh-tt input:focus-visible,.pt-c input:focus-visible,.pt-c button:focus-visible{outline:3px solid #0E7490;outline-offset:1px}' +
    '.pt-k{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:var(--s-12);margin:0 0 var(--s-16)}.pt-k div{background:#F1F5FB;border-radius:var(--r-12);padding:10px var(--s-12)}.pt-k small{display:block;color:var(--muted);font-size:var(--fs-12)}.pt-k b{font-size:var(--fs-20)}' +
    '.pt-o{color:var(--muted);font-size:var(--fs-14);line-height:1.55;margin:10px 0 0}' +
    '.pt-u{color:var(--muted);font-size:var(--fs-12);margin:var(--s-16) 0 0;padding-top:10px;border-top:1px dashed var(--line)}' +
    '@media(max-width:600px){.pt-c{padding:var(--s-16) var(--s-16)}.pt-n{grid-template-columns:repeat(2,minmax(0,1fr))}.pt-f{grid-template-columns:minmax(0,1fr);gap:var(--s-12)}.pt-in,.pt-k{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.pt-w.tl td,.pt-w.tl th{padding:7px 6px;font-size:var(--fs-14)}.pt-w.tl td:first-child,.pt-w.tl th:first-child{min-width:96px}.pt-w.tl th{white-space:normal}.pt-w.tl input{width:54px;padding:0 6px}.pt-d,.pt-d.b2{grid-template-columns:minmax(0,1fr);gap:var(--s-4)}.pt-d div{display:flex;justify-content:space-between;align-items:center;padding:8px var(--s-16);text-align:left}.pt-d i{line-height:1}}';
  D.head.appendChild(css);

  /* ---------- số liệu gốc và tỷ số ---------- */
  function goc() {
    var y = H.y || {}, I = y.is || {}, B = y.bs || {}, C = y.cf || {}, k = H.k || 'dn', Y = I.y || [], n = Y.length;
    // ba báo cáo có thể lệch năm: ghép theo tên năm, không ghép theo vị trí
    var khop = function (S) { if (!S.y) return {}; var o = {}; Object.keys(S).forEach(function (f) { if (f !== 'y') o[f] = Y.map(function (t) { return at(S[f], S.y.indexOf(t)); }); }); return o; };
    B = khop(B); C = khop(C);
    var eq = Y.map(function (_, i) { var e = at(B.eq, i); return e != null ? e : (at(B.ta, i) != null && at(B.liab, i) != null ? B.ta[i] - B.liab[i] : null); });
    var dt = k === 'nh' ? I.toi : I.rev, ln = I.npat || I.parent, me = I.parent || I.npat;
    var r = Y.map(function (_, i) {
      var o = {}, e = tb(eq[i], eq[i - 1]), t = tb(at(B.ta, i), at(B.ta, i - 1)), d = at(dt, i);
      o.roe = div(at(ln, i), e); o.roa = div(at(ln, i), t); o.dbay = div(t, e); o.vq = div(d, t); o.br = div(at(ln, i), d);
      o.bg = div(at(I.gp, i), d); o.vay = add(at(B.std, i), at(B.ltd, i)); o.de = div(o.vay, eq[i]);
      o.tien = add(at(B.cash, i), at(B.sti, i)); o.rong = o.tien == null ? null : o.tien - (o.vay || 0);
      o.dso = d > 0 ? div(tb(at(B.recv, i), at(B.recv, i - 1)), d / 365) : null;
      var gv = d != null && at(I.gp, i) != null ? d - I.gp[i] : null; o.dio = gv > 0 && at(B.inv, i) != null ? tb(B.inv[i], at(B.inv, i - 1)) * 365 / gv : null;
      var lv = at(I.int, i) == null ? null : Math.abs(I.int[i]); o.lai = lv ? div(add(at(I.pbt, i), lv), lv) : null;
      o.hh = div(at(B.ca, i), at(B.cl, i));
      o.fcf = at(C.cfo, i) == null ? null : C.cfo[i] - Math.abs(at(C.capex, i) || 0);
      o.loi = at(I.gp, i) == null ? null : add(I.gp[i], at(I.sell, i), at(I.admin, i));
      o.cir = k === 'nh' ? div(Math.abs(at(I.opex, i) == null ? NaN : I.opex[i]), d) : null;
      o.dp = k === 'nh' ? div(Math.abs(at(I.prov, i) == null ? NaN : I.prov[i]), tb(at(B.loan, i), at(B.loan, i - 1))) : null;
      o.ldr = k === 'nh' ? div(at(B.loan, i), at(B.dep, i)) : null;
      o.mg = k === 'ck' ? div(at(B.loan_ck, i), eq[i]) : null; o.fv = k === 'ck' ? div(at(B.fvtpl_a, i), at(B.ta, i)) : null;
      return o;
    });
    return { k: k, Y: Y, n: n, L: n - 1, I: I, B: B, C: C, eq: eq, dt: dt || [], ln: ln || [], me: me || [], r: r };
  }
  function gia() {
    var b = P && P.bars, L = b && b[b.length - 1], R = P && P.ratios || {}, h = R.hist || {}, o = { px: L ? L[4] : null, ngay: L ? L[0] : '' };
    var tk = function (f) { var v = (h[f] || []).slice(0, h.q && h.q[h.q.length - 1] === R.q ? -1 : undefined).filter(function (x) { return ok(x) && x > 0 && x < (f === 'pe' ? 200 : 50); }); return v.length >= 4 ? { n: v.length, tb: v.reduce(function (a, x) { return a + x; }, 0) / v.length, min: Math.min.apply(null, v), max: Math.max.apply(null, v) } : null; };
    // P/E, P/B của nguồn theo giá lúc lấy số (= vốn hoá / số cổ phiếu); quy về giá hôm nay
    if (NAY.code === CODE && NAY.gia > 0) { o.px = NAY.gia; o.ngay = NAY.ngay || o.ngay; }
    var ref = R.sh > 0 && R.cap > 0 ? R.cap / R.sh : null, k = ref && o.px ? o.px / ref : 1;
    o.pe = ok(R.pe) && R.pe > 0 ? R.pe * k : null; o.pb = ok(R.pb) && R.pb > 0 ? R.pb * k : null; o.hpe = tk('pe'); o.hpb = tk('pb'); o.q = quy(R.q);
    var sh = R.sh || H.p && H.p.sh; o.sh = sh > 0 ? sh : null;
    // EPS 4 quý và giá trị sổ sách phần công ty mẹ, suy từ vốn hoá và P/E, P/B cùng kỳ
    o.eps = o.sh && ok(R.cap) && o.pe ? R.cap / R.pe / o.sh : null; o.bv = o.sh && ok(R.cap) && o.pb ? R.cap / R.pb / o.sh : null;
    return o;
  }

  /* ---------- điểm nhấn và điểm rủi ro (quy tắc cố định, ngưỡng như app) ---------- */
  function co(d, g) {
    var out = [], L = d.L, Y = d.Y, a = d.r[L], b = d.r[L - 1] || {}, c = d.r[L - 2] || {}, y = Y[L];
    var T = function (n, t, ct) { out.push([1, n, t, ct]); }, X = function (n, t, ct) { out.push([-1, n, t, ct]); };
    var ten = d.k === 'nh' ? 'Thu nhập hoạt động' : 'Doanh thu';
    var gd = [gr(at(d.dt, L), at(d.dt, L - 1)), gr(at(d.dt, L - 1), at(d.dt, L - 2))], gl = [gr(at(d.me, L), at(d.me, L - 1)), gr(at(d.me, L - 1), at(d.me, L - 2))];
    if (gd.concat(gl).every(function (x) { return ok(x) && x > .15; })) T('tt', ten + ' và lợi nhuận tăng trên 15% hai năm liền', y + ': ' + ten.toLowerCase() + ' ' + sg(gd[0]) + ', lợi nhuận ' + sg(gl[0]));
    if (gl[0] != null && gl[0] < -.1) X('tt', 'Lợi nhuận năm giảm', y + ': ' + sg(gl[0]) + ' so với năm trước');
    var F = P && P.fin; if (F && F.np && F.np.length >= 5) { var m = F.np.length - 1, q = quy(F.q[m]), e = gr(F.np[m], F.np[m - 4]); if (e != null && e >= .2) T('tt', 'Lợi nhuận quý tăng mạnh', q + ': ' + sg(e) + ' so với cùng kỳ'); if (e != null && e <= -.15) X('tt', 'Lợi nhuận quý giảm mạnh', q + ': ' + sg(e) + ' so với cùng kỳ'); if (F.np[m] < 0) X('tt', 'Quý gần nhất thua lỗ', q + ': lỗ ' + nf(-F.np[m], 1) + ' tỷ đồng'); }
    if ([a, b, c].every(function (r) { return ok(r.roe) && r.roe >= .15; })) T('sl', 'ROE trên 15% trong 3 năm', Y.slice(-3).map(function (t, i) { return t + ': ' + pc([c, b, a][i].roe); }).join(', '));
    if (ok(a.roe) && a.roe < .08) X('sl', 'ROE thấp', y + ': ' + pc(a.roe));
    if (d.k === 'dn') {
      if ([a, b, c].every(function (r) { return ok(r.bg); })) { if (a.bg < b.bg && b.bg < c.bg) X('sl', 'Biên lợi nhuận gộp giảm 2 năm liên tiếp', Y[L - 2] + ': ' + pc(c.bg) + ' → ' + y + ': ' + pc(a.bg)); }
      if (ok(a.bg) && ok(b.bg) && a.bg - b.bg >= .01 && a.br - b.br >= .005) T('sl', 'Biên lợi nhuận mở rộng', y + ': biên gộp ' + pc(a.bg) + ', biên ròng ' + pc(a.br));
      var pbt = at(d.I.pbt, L); if (pbt > 0 && ok(a.loi) && a.loi / pbt < .6) X('sl', 'Lợi nhuận phụ thuộc nhiều vào hoạt động tài chính và khoản khác', y + ': hoạt động bán hàng chỉ góp ' + pc(Math.max(0, a.loi / pbt), 0) + ' lợi nhuận trước thuế');
      if (a.dbay > 3) X('at', 'ROE dựa nhiều vào đòn bẩy', y + ': tổng tài sản gấp ' + lan(a.dbay, 1) + ' vốn chủ');
      if (a.de > 1.5) X('at', 'Nợ vay cao so với vốn chủ', y + ': ' + lan(a.de));
      var gv = gr(a.vay, b.vay); if (gv > .3 && a.de > .5) X('at', 'Nợ vay tăng mạnh', y + ': ' + sg(gv) + ', nợ vay bằng ' + lan(a.de) + ' vốn chủ');
      if (ok(a.lai) && a.lai < 3) X('at', 'Khả năng trả lãi vay thấp', y + ': lợi nhuận trước lãi vay và thuế bằng ' + lan(a.lai, 1) + ' lãi vay');
      if (ok(a.hh) && a.hh < 1) X('at', 'Tài sản ngắn hạn không đủ trả nợ ngắn hạn', y + ': ' + lan(a.hh));
      if (ok(a.rong) && a.rong > 0) T('at', 'Tiền nhiều hơn nợ vay', y + ': tiền ròng ' + nf(a.rong) + ' tỷ đồng');
      var sc = 0, sl = 0, m3 = 0; for (var i = Math.max(0, L - 2); i <= L; i++) if (at(d.C.cfo, i) != null && at(d.ln, i) != null) { sc += d.C.cfo[i]; sl += d.ln[i]; m3++; }
      if (m3 >= 2 && sl > 0) { if (sc / sl < .7) X('tien', 'Lợi nhuận chưa chuyển thành tiền', 'Dòng tiền kinh doanh ' + m3 + ' năm bằng ' + pc(sc / sl, 0) + ' lợi nhuận'); else if (sc / sl >= 1) T('tien', 'Dòng tiền kinh doanh tốt hơn lợi nhuận', m3 + ' năm: dòng tiền kinh doanh ' + nf(sc) + ' tỷ, lợi nhuận ' + nf(sl) + ' tỷ'); }
      if (a.fcf < 0 && b.fcf < 0 && ok(a.fcf) && ok(b.fcf)) X('tien', 'Dòng tiền tự do âm 2 năm liền', Y[L - 1] + ': ' + nf(b.fcf) + ' tỷ; ' + y + ': ' + nf(a.fcf) + ' tỷ');
      var ts = at(d.B.ta, L), kt = function (f, t, ng) { var v = at(d.B[f], L), gx = gr(v, at(d.B[f], L - 1)); if (gx != null && gd[0] != null && gx - gd[0] > ng && v > .05 * ts) X('tien', t + (gx < 0 ? ' giảm chậm hơn doanh thu' : gd[0] < 0 ? ' tăng trong khi doanh thu giảm' : ' tăng nhanh hơn doanh thu'), y + ': ' + t.toLowerCase() + ' ' + sg(gx) + ', doanh thu ' + sg(gd[0])); };
      kt('recv', 'Phải thu', .1); kt('inv', 'Tồn kho', .15);
      var ct = at(d.C.div, L); if (ct != null && at(d.me, L) > 0 && Math.abs(ct) > d.me[L]) X('tien', 'Cổ tức tiền vượt lợi nhuận', y + ': bằng ' + pc(Math.abs(ct) / d.me[L], 0) + ' lợi nhuận');
    } else if (d.k === 'nh') {
      if (ok(a.cir) && a.cir <= .35) T('sl', 'Chi phí hoạt động thấp', y + ': CIR ' + pc(a.cir)); if (ok(a.cir) && a.cir > .5) X('sl', 'Chi phí hoạt động cao', y + ': CIR ' + pc(a.cir));
      if (ok(a.dp) && ok(b.dp) && a.dp > b.dp * 1.3) X('at', 'Chi phí dự phòng tăng', y + ': ' + pc(a.dp, 2) + ' dư nợ, năm trước ' + pc(b.dp, 2));
      if (ok(a.dp) && ok(b.dp) && a.dp < b.dp * .7) T('at', 'Chi phí dự phòng giảm', y + ': ' + pc(a.dp, 2) + ' dư nợ, năm trước ' + pc(b.dp, 2));
      if (a.ldr > 1.05) X('at', 'Cho vay vượt tiền gửi khách hàng', y + ': ' + pc(a.ldr));
      if (ok(a.dbay) && a.dbay > 15) X('at', 'Đòn bẩy cao', y + ': tổng tài sản gấp ' + lan(a.dbay, 1) + ' vốn chủ');
    } else {
      if (a.mg >= 1.5) X('at', 'Dư nợ cho vay gần trần 200% vốn chủ', y + ': ' + pc(a.mg, 0) + ' vốn chủ');
      if (a.fv >= .5) X('at', 'Tài sản tập trung vào tự doanh', y + ': tài sản FVTPL chiếm ' + pc(a.fv, 0) + ' tổng tài sản');
    }
    return out;
  }

  /* ---------- các mục ---------- */
  var bang = function (Y, rows) { var r = rows.filter(function (x) { return x[1].some(ok); }); return r.length ? '<div class="pt-w"><table><thead><tr><th></th>' + Y.map(function (t) { return '<th>' + esc(t) + '</th>'; }).join('') + '</tr></thead><tbody>' + r.map(function (x) { return '<tr' + (x[3] ? ' class="s"' : '') + '><td>' + x[0] + '</td>' + x[1].map(function (v) { return '<td>' + x[2](v) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>' : '<p class="pt-o">Chưa đủ số liệu.</p>'; };
  function mDN(F) {
    var cot = function (s, t) { var A = F.filter(function (x) { return x[0] === s; }); if (!A.length) return ''; /* không có thì không hiện */ return '<div><h4 class="' + (s > 0 ? 'gx' : 'bx') + '">' + t + ' (' + A.length + ')</h4>' + A.map(function (x) { return '<div class="pt-i' + (s < 0 ? ' b' : '') + '"><b>' + esc(x[2]) + '</b><span>' + esc(x[3]) + '</span></div>'; }).join('') + '</div>'; };
    return '<div class="pt-f">' + cot(1, 'Điểm tích cực') + cot(-1, 'Điểm rủi ro cần kiểm tra') + '</div>' + '<p class="pt-o">Điểm rủi ro là chỗ cần đọc kỹ thêm, chưa phải kết luận xấu.</p>';
  }
  function mROE(d) {
    var a = d.r[d.L], f = function (k) { return d.r.map(function (r) { return r[k]; }); }, o = function (t, v, k) { return '<div' + (k ? ' class="k"' : '') + '><small>' + t + '</small><b>' + v + '</b></div>'; };
    var dn = d.k === 'dn', top = dn ? '<div class="pt-d">' + o('Biên lợi nhuận ròng', pc(a.br)) + '<i>×</i>' + o('Vòng quay tài sản', lan(a.vq)) + '<i>×</i>' + o('Đòn bẩy tài chính', lan(a.dbay)) + '<i>=</i>' + o('ROE ' + esc(d.Y[d.L]), pc(a.roe), 1) + '</div>'
      : '<div class="pt-d b2">' + o('Lợi nhuận / tổng tài sản (ROA)', pc(a.roa, 2)) + '<i>×</i>' + o('Đòn bẩy tài chính', lan(a.dbay, 1)) + '<i>=</i>' + o('ROE ' + esc(d.Y[d.L]), pc(a.roe), 1) + '</div>';
    var rows = dn ? [['ROE', f('roe'), pc, 1], ['Biên lợi nhuận ròng', f('br'), pc], ['Vòng quay tài sản', f('vq'), function (v) { return nf(v, 2); }], ['Đòn bẩy tài chính', f('dbay'), function (v) { return nf(v, 2); }], ['ROA', f('roa'), pc]]
      : [['ROE', f('roe'), pc, 1], ['ROA', f('roa'), function (v) { return pc(v, 2); }], ['Đòn bẩy tài chính', f('dbay'), function (v) { return nf(v, 1); }], ['Dự phòng / dư nợ bình quân', f('dp'), function (v) { return pc(v, 2); }]];
    return '<h4 class="pt-h">ROE đến từ đâu?</h4>' + top + bang(d.Y, rows) + '<p class="pt-o">' + (dn ? 'ROE tăng nhờ biên lợi nhuận hoặc vòng quay tài sản thường bền hơn ROE tăng nhờ vay nợ.' : 'ROE tăng nhờ ROA thường bền hơn ROE tăng nhờ đòn bẩy.') + ' ROE, ROA tính trên số dư bình quân đầu và cuối năm; năm đầu dùng số cuối năm.' + (d.k === 'nh' ? ' Nợ xấu, NIM, CASA theo quý có ở trang <a href="/ngan-hang/">Dữ liệu ngành Ngân hàng</a>.' : '') + '</p>';
  }
  function mNO(d) {
    var f = function (k) { return d.r.map(function (r) { return r[k]; }); }, n0 = function (v) { return nf(v); }, l = function (v) { return nf(v, 2); };
    if (d.k === 'ck') return bang(d.Y, [['Dư nợ cho vay / vốn chủ', f('mg'), pc, 1], ['Tài sản FVTPL / tổng tài sản', f('fv'), pc]]) + '<p class="pt-o">Quy định giới hạn dư nợ cho vay ký quỹ ở mức 200% vốn chủ. Thị phần, cơ cấu lợi nhuận theo quý có ở trang <a href="/chung-khoan/">Dữ liệu ngành Chứng khoán</a>.</p>';
    return bang(d.Y, [['Số ngày thu tiền', f('dso'), n0, 1], ['Số ngày tồn kho', f('dio'), n0, 1], ['Khả năng trả lãi vay (lần)', f('lai'), function (v) { return nf(v, 1); }], ['Thanh toán hiện hành (lần)', f('hh'), l]]) +
      '<p class="pt-o">Số ngày thu tiền và tồn kho kéo dài qua các năm nghĩa là vốn bị giữ ở khách hàng và trong kho lâu hơn. Số ngày thu tiền ở đây tính trên toàn bộ phải thu ngắn hạn.</p>';
  }
  function mDG(d, g) {
    if (!g.px || (!g.eps && !g.bv)) return '<p class="pt-o">Chưa đủ số liệu để tính cho mã này.</p>';
    var v = function (k) { return GT[k] == null ? '' : esc(GT[k]); };
    return '<h4 class="pt-h">Thử định giá theo giả định của bạn</h4><div class="pt-in">' +
      '<label>Tăng trưởng lợi nhuận năm tới (%)<input inputmode="decimal" data-g="g" value="' + v('g') + '" placeholder="Bạn tự nhập"><small>EPS 4 quý gần nhất: ' + nf(g.eps) + 'đ</small></label>' +
      '<label>P/E áp dụng (lần)<input inputmode="decimal" data-g="pe" value="' + v('pe') + '" placeholder="Bạn tự nhập"><small>Theo giá hôm nay: ' + nf(g.pe, 1) + (g.hpe ? ' · ' + g.hpe.n + ' quý: ' + nf(g.hpe.min, 1) + ' – ' + nf(g.hpe.max, 1) : '') + '</small></label>' +
      '<label>P/B áp dụng (lần, có thể bỏ trống)<input inputmode="decimal" data-g="pb" value="' + v('pb') + '" placeholder="Bạn tự nhập"><small>Theo giá hôm nay: ' + nf(g.pb, 2) + (g.hpb ? ' · ' + g.hpb.n + ' quý: ' + nf(g.hpb.min, 2) + ' – ' + nf(g.hpb.max, 2) : '') + '</small></label></div>' +
      '<div id="ptKQ" aria-live="polite">' + kqDG(g) + '</div>' +
      '<p class="pt-o">Theo P/E: EPS × (1 + tăng trưởng) × P/E. Theo P/B: giá trị sổ sách mỗi cổ phiếu (' + nf(g.bv) + 'đ) × P/B. Có cả hai thì lấy bình quân. Kết quả hoàn toàn phụ thuộc số bạn nhập, không phải giá mục tiêu hay khuyến nghị của Minh Trí.</p>';
  }
  var so = function (s) { var x = parseFloat(String(s == null ? '' : s).replace(',', '.')); return isFinite(x) ? x : null; };
  function kqDG(g) {
    var t = so(GT.g), pe = so(GT.pe), pb = so(GT.pb), a = g.eps > 0 && t != null && pe > 0 ? g.eps * (1 + t / 100) * pe : null, b = g.bv > 0 && pb > 0 ? g.bv * pb : null;
    if (a == null && b == null) return '<p class="pt-o" style="margin:0">Nhập tăng trưởng và P/E, hoặc nhập P/B, để xem kết quả.</p>';
    var m = a != null && b != null ? (a + b) / 2 : (a != null ? a : b), c = m / g.px - 1;
    return '<div class="pt-k">' + (a != null ? '<div><small>Theo P/E</small><b>' + nf(Math.round(a / 10) * 10) + 'đ</b></div>' : '') + (b != null ? '<div><small>Theo P/B</small><b>' + nf(Math.round(b / 10) * 10) + 'đ</b></div>' : '') + '<div><small>So với giá ' + nf(g.px) + 'đ</small><b class="' + (c >= 0 ? 'up' : 'dn') + '">' + sg(c) + '</b></div></div>';
  }
  function tlTinh(d, g) {
    var L = d.L, B = d.B, x = { tien: at(B.cash, L), dtnh: at(B.sti, L), pt: at(B.recv, L), htk: at(B.inv, L), tscd: at(B.fa, L) }, ta = at(B.ta, L), no = at(B.liab, L); if (ta == null || no == null) return null;
    var s = 0; Object.keys(x).forEach(function (k) { x[k] = x[k] || 0; s += x[k]; }); x.khac = Math.max(0, ta - s);
    var th = 0; Object.keys(x).forEach(function (k) { th += x[k] * TL[k] / 100; });
    var cp = function (v) { return g.sh ? v * 1e9 / g.sh : null; };
    return { x: x, ta: ta, no: no, th: th, con: th - no, cp: cp(th - no), ncav: cp(x.tien + x.dtnh + x.pt + x.htk - no) };
  }
  var tlKQ = function (t, g) { var c = function (v) { return ok(v) ? nf(Math.round(v)) + 'đ' : '–'; }; return '<div><small>Giá trị thanh lý mỗi cổ phiếu</small><b>' + c(t.cp) + '</b></div><div><small>So với giá ' + nf(g.px) + 'đ</small><b>' + (ok(t.cp) && g.px ? pc(t.cp / g.px, 0) : '–') + '</b></div><div><small>Tài sản ngắn hạn chính trừ tổng nợ, mỗi cổ phiếu</small><b>' + c(t.ncav) + '</b></div>'; };
  function mTL(d, g) {
    var t = tlTinh(d, g); if (!t) return '<p class="pt-o">Chưa đủ số liệu bảng cân đối.</p>';
    var N = { tien: 'Tiền và tương đương tiền', dtnh: 'Đầu tư tài chính ngắn hạn', pt: 'Phải thu ngắn hạn', htk: 'Hàng tồn kho', tscd: 'Tài sản cố định', khac: 'Tài sản còn lại' };
    return '<h4 class="pt-h">Nếu bán hết tài sản và trả hết nợ, còn lại bao nhiêu?</h4><div class="pt-k" id="ptTL" aria-live="polite">' + tlKQ(t, g) + '</div><div class="pt-w tl"><table><thead><tr><th>Tỷ đồng, cuối năm ' + esc(d.Y[d.L]) + '</th><th>Sổ sách</th><th>Thu hồi (%)</th><th>Thu về</th></tr></thead><tbody>' +
      Object.keys(N).map(function (k) { return '<tr><td>' + N[k] + '</td><td>' + nf(t.x[k]) + '</td><td><input inputmode="decimal" aria-label="Tỷ lệ thu hồi ' + N[k] + '" data-tl="' + k + '" value="' + TL[k] + '"></td><td data-th="' + k + '">' + nf(t.x[k] * TL[k] / 100) + '</td></tr>'; }).join('') +
      '<tr><td>Trừ tổng nợ phải trả</td><td>' + nf(t.no) + '</td><td></td><td>−' + nf(t.no) + '</td></tr><tr class="s"><td>Còn lại cho cổ đông</td><td>' + nf(t.ta - t.no) + '</td><td></td><td data-th="con">' + nf(t.con) + '</td></tr></tbody></table></div><p class="pt-o">Sửa tỷ lệ thu hồi cho phù hợp từng ngành. Đây là kịch bản xấu nhất, thường thấp hơn nhiều so với giá trị khi doanh nghiệp vẫn hoạt động. Chưa tách phần của cổ đông thiểu số.</p>';
  }

  /* phương pháp đầu tư: tính ở assets/phuong-phap.js; bấm vào thẻ mở bảng nổi ghi từng tiêu chí */
  var VNI = null, PPX = [];
  function mPP(d, g) {
    if (!window.PHUONG_PHAP) return '<p class="pt-o">Chưa tải được phần này, bạn tải lại trang.</p>';
    if (!VNI) { VNI = []; fetch('/data/px/VNINDEX.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { if (j && j.bars) { VNI = j.bars; vePP(); } }).catch(function () {}); }
    PPX = window.PHUONG_PHAP(d, g, P, H, VNI);
    return '<div class="pp">' + PPX.map(function (p, i) { var t = p[3].filter(function (x) { return x[1] === true; }).length, c = p[3].filter(function (x) { return x[1] != null; }).length;
      return '<button type="button" data-pp="' + i + '"><b>' + esc(p[1]) + '</b><span>' + esc(p[2]) + '</span><em>Đạt ' + t + '/' + c + ' tiêu chí</em><i aria-hidden="true">' + p[3].map(function (x) { return '<u class="' + (x[1] === true ? 'd' : x[1] === false ? 'k' : '') + '"></u>'; }).join('') + '</i>' + (function () { var k = p[3].filter(function (x) { return x[1] === false; }); return '<span class="kd">' + (k.length ? 'Chưa đạt: <b>' + esc(k[0][0]) + '</b> (' + esc(k[0][2]) + ')' + (k.length > 1 ? ' và ' + (k.length - 1) + ' tiêu chí khác' : '') : c ? 'Đạt mọi tiêu chí chấm được' : 'Chưa đủ số liệu') + '</span>'; })() + '<small>Xem từng tiêu chí</small></button>'; }).join('') + '</div>' +
      (d.k !== 'dn' ? '<p class="pt-o">Graham, Buffett, Lynch và Piotroski không áp dụng cho ngân hàng, chứng khoán, bảo hiểm vì cấu trúc tài chính khác.</p>' : '') +
      '<p class="pt-o">Mỗi phương pháp nhìn doanh nghiệp theo một cách, nên một mã có thể đạt nhiều ở cách này và ít ở cách khác. Đạt nhiều tiêu chí không có nghĩa là nên mua.</p>';
  }
  function moPP(p) {
    var D0 = { 'true': ['d', 'Đạt'], 'false': ['k', 'Chưa đạt'], 'null': ['', 'Thiếu số liệu'] };
    window.BANG_NOI(p[1] + ' · ' + CODE, '<ul class="pp-l">' + p[3].map(function (x) { var s = D0[String(x[1])]; return '<li><span class="' + s[0] + '">' + s[1] + '</span><div><b>' + esc(x[0]) + '</b><small>' + (x[1] == null ? 'Chưa chấm' : esc(x[2])) + '</small></div></li>'; }).join('') + '</ul><p class="pt-o">' + esc(p[4]) + '</p><p class="pt-o">Chỉ để tham khảo, không phải khuyến nghị mua/bán.</p>');
  }

  /* ---------- hiển thị ----------
     #pttc (tab Tài chính, phần Phân tích): điểm nhấn, hiệu quả vốn, vốn lưu động xếp thẳng xuống
     #ptPP (tab Phương pháp); #ptDG (tab Định giá): hai nút mở bảng nổi Thử định giá, Giá trị thanh lý */
  var DL = null; // { d, g } của lần vẽ gần nhất
  var bao = function () { D.dispatchEvent(new CustomEvent('pttc:ve', { detail: { code: CODE, H: H, g: DL && DL.g } })); }; // cho assets/tai-chinh.js
  function sach() { DL = null; box.innerHTML = ''; if (oPP) oPP.innerHTML = ''; if (oDG) oDG.innerHTML = ''; bao(); }
  function vePP() { // chỉ tính khi tab đang mở (cần tải thêm giá VN-Index)
    if (!oPP || !DL || oPP.parentElement.hidden) return;
    oPP.innerHTML = '<div class="pt-c"><h3>' + esc(CODE) + ' theo từng phương pháp đầu tư</h3><p class="pt-s">Bấm vào từng thẻ để xem tiêu chí nào đạt, chưa đạt.</p>' + mPP(DL.d, DL.g) + '</div>';
  }
  function ve() {
    if (!H) return sach();
    var d = goc(); if (d.n < 2) return sach();
    var g = gia(), F = co(d, g); DL = { d: d, g: g }; bao();
    box.innerHTML = '<div class="pt-c"><h3>Phân tích sâu ' + esc(CODE) + '</h3><p class="pt-s">Theo số liệu năm ' + esc(d.Y[d.L]) + '</p>' + mDN(F) +
      '<div class="pf">' + mROE(d) + '</div>' + (d.k === 'nh' ? '' : '<div class="pf"><h4>' + (d.k === 'dn' ? 'Vốn lưu động và khả năng trả nợ' : 'An toàn tài chính') + '</h4>' + mNO(d) + '</div>') +
      '<p class="pt-u">Cập nhật gần nhất: giá phiên ' + dmy(g.ngay) + (H.fy ? ', báo cáo tài chính ngày ' + dmy(H.fy) : '') + '. Chỉ để tham khảo, không phải khuyến nghị mua/bán.</p></div>';
    if (oDG) oDG.innerHTML = '<div class="pt-2"><button type="button" data-mo="dg"><b>Thử định giá</b><span>Tự nhập tăng trưởng, P/E, P/B để ra mức giá</span></button>' + (d.k === 'dn' ? '<button type="button" data-mo="tl"><b>Giá trị thanh lý</b><span>Bán hết tài sản, trả hết nợ thì còn bao nhiêu</span></button>' : '') + '</div>';
    vePP();
  }
  if (oPP) {
    new MutationObserver(vePP).observe(oPP.parentElement, { attributes: true, attributeFilter: ['hidden'] });
    oPP.addEventListener('click', function (e) { var b = e.target.closest('[data-pp]'); if (!b || !window.BANG_NOI) return; var p = PPX[+b.dataset.pp]; moPP(p); if (window.gc) window.gc('phuong-phap/' + p[0], 'Phương pháp: ' + p[1]); });
  }
  function moDG(k) {
    if (!DL) return;
    // hai mục này thuộc phần cần mã: hết giờ xem thử thì khoa.js hỏi mã trước, nhập đúng mới mở
    if (window.KHOA && window.KHOA.xin && !window.KHOA.xin(function () { moDG(k); })) return;
    window.BANG_NOI((k === 'dg' ? 'Thử định giá · ' : 'Giá trị thanh lý · ') + CODE, '<div class="kh-tt">' + (k === 'dg' ? mDG(DL.d, DL.g) : mTL(DL.d, DL.g)) + '</div>');
    if (window.gc) window.gc('phan-tich/' + k, 'Phân tích: ' + k);
  }
  if (oDG) oDG.addEventListener('click', function (e) { var b = e.target.closest('[data-mo]'); if (b) moDG(b.dataset.mo); });
  D.addEventListener('input', function (e) {
    var t = e.target, bn = t.closest && t.closest('.bn .kh-tt'); if (!bn || !DL) return; var g = DL.g;
    if (t.dataset.g) { GT[t.dataset.g] = t.value; D.getElementById('ptKQ').innerHTML = kqDG(g); }
    if (t.dataset.tl) { TL[t.dataset.tl] = Math.min(100, Math.max(0, so(t.value) || 0)); var x = tlTinh(DL.d, g); D.getElementById('ptTL').innerHTML = tlKQ(x, g); bn.querySelectorAll('[data-th]').forEach(function (c) { var k = c.dataset.th; c.textContent = nf(k === 'con' ? x.con : x.x[k] * TL[k] / 100); }); }
  });
  // giá trong phiên đổi: tính lại (bảng nổi đang mở giữ nguyên số lúc mở)
  D.addEventListener('gia:moi', function (e) { NAY = e.detail; if (P && NAY.code === CODE) ve(); });
  D.addEventListener('hs:load', function (e) {
    var c = e.detail.code; CODE = c; H = e.detail.H; P = null; GT = {}; TL = Object.assign({}, TL0); if (!H) return sach();
    fetch('/data/px/' + c + '.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }).then(function (j) { if (CODE !== c) return; P = j; ve(); });
  });
})();
