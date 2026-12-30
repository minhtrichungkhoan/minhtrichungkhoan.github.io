/* Hồ sơ & phân tích sâu cho trang Tra cứu cổ phiếu.
   Đọc /data/hs/<MÃ>.json (tạo bằng scripts/hs_data.mjs, nguồn VietCap qua vnstock-js).
   Tự cập nhật khi người xem đổi mã (theo dõi #askCode). */
(function () {
  'use strict';
  var D = document, box = D.getElementById('hs');
  if (!box || (window.PG && window.PG !== 'tra-cuu')) return;
  var CODE = '', H = null, PXC = null;
  /* hai khung: hồ sơ (#hs) và báo cáo 8 năm (#hsTC, ở tab Tài chính); mỗi khung nhớ mục đang mở riêng */
  var K2 = [{ el: box, m: ['sk', 'tq', 'kn'], t: 'sk', h: 'Hồ sơ doanh nghiệp ' }, { el: D.getElementById('hsTC'), m: ['kq', 'cc', 'dt'], t: 'kq', h: 'Báo cáo tài chính 8 năm ' }].filter(function (k) { return k.el; }), RONG = D.querySelector('#thi-truong .term');

  /* ---------- tiện ích ---------- */
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var nf = function (x, d) { return x.toLocaleString('vi-VN', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); };
  var ty = function (x) { if (x == null || !isFinite(x)) return '–'; var a = Math.abs(x); return a >= 1000 ? nf(x, 0) : a >= 100 ? nf(x, 0) : nf(x, 1); }; // tỷ đồng
  var pc = function (x, d) { return x == null || !isFinite(x) ? '–' : nf(x * 100, d == null ? 1 : d) + '%'; };
  var sg = function (x, d) { return x == null || !isFinite(x) ? '–' : (x > 0 ? '+' : '') + nf(x * 100, d == null ? 1 : d) + '%'; };
  var cl = function (x) { return x == null ? '' : x > 0 ? 'up' : x < 0 ? 'dn' : ''; };
  var dmy = function (s) { return s && s.length >= 10 ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : (s || ''); };
  var last = function (a) { if (!a) return null; for (var i = a.length - 1; i >= 0; i--) if (a[i] != null) return a[i]; return null; };
  var at = function (a, i) { return a && a[i] != null ? a[i] : null; };
  var add = function () { var s = 0, ok = false; for (var i = 0; i < arguments.length; i++) { var x = arguments[i]; if (x != null && isFinite(x)) { s += x; ok = true; } } return ok ? s : null; };
  var div = function (a, b) { return a == null || b == null || !b ? null : a / b; };
  var gr = function (a, b) { return a == null || b == null || b <= 0 ? null : a / b - 1; };
  function cagr(arr, n) { if (!arr) return null; var e = arr.length - 1, s = e - n; if (s < 0) return null; var a = arr[s], b = arr[e]; if (a == null || b == null || a <= 0 || b <= 0) return null; return Math.pow(b / a, 1 / n) - 1; }

  /* điện thoại: các mục xếp dọc, bấm mục nào mở mục đó */
  var NHO = window.matchMedia('(max-width:840px)'), QALL = false;
  if (NHO.addEventListener) NHO.addEventListener('change', function () { if (H) render(); });

  /* ---------- CSS ---------- */
  var css = D.createElement('style');
  css.textContent = [
    '#hs{margin-top:var(--s-24)}',
    '.hs-c{background:var(--card);border:1px solid var(--line);border-radius:var(--r-24);padding:var(--s-24) var(--s-24)}',
    '.hs-h{display:flex;align-items:baseline;gap:var(--s-12);flex-wrap:wrap;margin-bottom:6px}.hs-h h3{font-size:var(--fs-20);font-weight:800;margin:0}.hs-h small{color:var(--muted);font-size:var(--fs-12)}',
    '.hs-q{display:flex;flex-wrap:wrap;gap:var(--s-8);margin:var(--s-12) 0 var(--s-16)}',
    '.hs-q span{font-size:var(--fs-14);line-height:1.4;padding:7px var(--s-12);border-radius:var(--r-12);background:rgba(15,23,42,0.04);border:1px solid var(--line)}',
    '.hs-q span.g{border-color:rgba(52,211,153,.45);background:rgba(52,211,153,.08)}.hs-q span.b{border-color:rgba(248,113,113,.45);background:rgba(248,113,113,.08)}.hs-q span.n{border-color:rgba(34,211,238,.4);background:rgba(34,211,238,.07)}',
    '.hs-t{display:flex;gap:var(--s-8);flex-wrap:wrap;margin-bottom:var(--s-16);border-bottom:1px solid var(--line);padding-bottom:var(--s-12)}',
    '.hs-t button{font:inherit;font-size:var(--fs-14);font-weight:600;border:1px solid var(--line);background:transparent;color:var(--ink);padding:7px var(--s-16);border-radius:var(--r-tron);cursor:pointer}',
    '.hs-t button:hover{border-color:#22D3EE}.hs-t button[aria-pressed="true"]{background:linear-gradient(120deg,#22D3EE,#A78BFA);border-color:transparent;color:#0B1220}',
    '.hs-t.hs-acc{display:block;padding:0;border:0;margin:0}.hs-acc>button{display:flex;justify-content:space-between;align-items:center;width:100%;min-height:52px;border:0;border-top:1px solid var(--line);border-radius:0;padding:var(--s-12) 4px;font-size:var(--fs-16);font-weight:700;text-align:left;scroll-margin-top:64px}.hs-acc>button i{font-style:normal;font-size:var(--fs-24);font-weight:500;color:#0E7490;line-height:1}.hs-acc>button[aria-expanded="true"]{color:#0E7490}.hs-acc .hs-b{padding:2px 0 var(--s-16)}',
    '.hs-g2{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:var(--s-16)}',
    '.hs-sub{font-size:var(--fs-14);font-weight:700;color:#0E7490;text-transform:uppercase;letter-spacing:.6px;margin:4px 0 8px}',
    '.hs-txt{font-size:var(--fs-14);line-height:1.7;color:var(--ink);white-space:pre-line}',
    '.hs-kv{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:var(--s-12);margin:var(--s-12) 0}',
    '.hs-kv div{background:rgba(15,23,42,0.035);border:1px solid var(--line);border-radius:var(--r-12);padding:10px var(--s-12)}.hs-kv small{display:block;color:var(--muted);font-size:var(--fs-12)}.hs-kv b{font-size:var(--fs-16);font-weight:800;color:var(--gold2)}',
    '.hs-tw{overflow-x:auto;border:1px solid var(--line);border-radius:var(--r-16)}',
    'table.hs-tb{width:100%;border-collapse:collapse;font-size:var(--fs-14);font-variant-numeric:tabular-nums}',
    '.hs-tb th,.hs-tb td{padding:8px 10px;text-align:right;white-space:nowrap;border-bottom:1px solid rgba(15,23,42,0.048)}',
    '.hs-tb th{color:var(--muted);font-weight:600;font-size:var(--fs-12);background:rgba(15,23,42,0.03)}',
    '.hs-tb td:first-child,.hs-tb th:first-child{text-align:left;position:sticky;left:0;background:var(--card);white-space:normal;min-width:150px}',
    '.hs-tb th:first-child{background:#E2E8F0}.hs-tb tr.hsb td{font-weight:700;color:var(--ink)}.hs-tb tr.sm td{font-size:var(--fs-12);color:var(--muted)}',
    '.hs-tb td.wrap{white-space:normal;text-align:left;min-width:220px}',
    '.hs-ch{margin:6px 0 var(--s-16)}.hs-ch svg{display:block;width:100%;height:auto}',
    '.hs-lg{display:flex;flex-wrap:wrap;gap:var(--s-12);font-size:var(--fs-12);color:var(--muted);margin:4px 0 10px}.hs-lg i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:5px;vertical-align:-1px}',
    '.hs-ev{display:flex;flex-direction:column;gap:var(--s-2)}',
    '.hs-ev div{display:grid;grid-template-columns:92px 150px minmax(0,1fr);gap:var(--s-12);padding:8px 0;border-bottom:1px solid rgba(15,23,42,0.048);font-size:var(--fs-14);align-items:baseline}',
    '.hs-ev em{font-style:normal;font-size:var(--fs-12);padding:2px 8px;border-radius:var(--r-tron);background:rgba(167,139,250,.16);color:#7C3AED;justify-self:start}',
    '.hs-ev em.cd{background:rgba(52,211,153,.15);color:var(--mt-tang)}.hs-ev em.nb{background:rgba(251,191,36,.14);color:#B45309}',
    '.hs-ev .soon{color:#B45309;font-weight:700}','.hs-ev.nw div{grid-template-columns:92px minmax(0,1fr)!important}.hs-ev.nw div span{grid-column:auto!important}',
    '.hs-note{font-size:var(--fs-12);color:var(--muted);margin-top:10px;line-height:1.5}',
    '.hs-more{font:inherit;font-size:var(--fs-14);border:0;background:none;color:#0E7490;cursor:pointer;padding:4px 0}',
    '.old{color:var(--muted);font-size:var(--fs-12)}',
    '@media(max-width:840px){.hs-g2{grid-template-columns:1fr}.hs-kv{grid-template-columns:repeat(2,minmax(0,1fr))}.hs-c{padding:var(--s-16) var(--s-16)}.hs-ev div{grid-template-columns:84px minmax(0,1fr)}.hs-ev div em{grid-column:2}.hs-ev div span{grid-column:1/-1}.hs-ev div span:first-child{grid-column:1}}'
  ].join('\n');
  D.head.appendChild(css);

  /* ---------- biểu đồ cột (SVG) ---------- */
  function bars(labels, series, opt) {
    opt = opt || {};
    var W = Math.max(330, Math.min(1100, (RONG && RONG.clientWidth || 700) - 44)), Hh = Math.round((opt.h || 200) * (W < 500 ? 1.15 : .9)), pl = 8, pr = 8, pt = 18, pb = 22, n = labels.length;
    var vals = []; series.forEach(function (s) { s.v.forEach(function (x) { if (x != null) vals.push(x); }); });
    if (opt.stack) { vals = []; for (var i = 0; i < n; i++) { var p = 0, m = 0; series.forEach(function (s) { var x = s.v[i] || 0; if (x > 0) p += x; else m += x; }); vals.push(p, m); } }
    if (!vals.length) return '';
    var mx = Math.max(0, Math.max.apply(null, vals)), mn = Math.min(0, Math.min.apply(null, vals));
    if (mx === mn) mx = mn + 1;
    var y = function (v) { return pt + (mx - v) / (mx - mn) * (Hh - pt - pb); };
    var gw = (W - pl - pr) / n, out = '';
    out += '<line x1="0" x2="' + W + '" y1="' + y(0).toFixed(1) + '" y2="' + y(0).toFixed(1) + '" stroke="rgba(15,23,42,.18)"/>';
    for (var k = 0; k < n; k++) {
      var gx = pl + k * gw;
      if (opt.stack) {
        var up = 0, dn = 0, bw = gw * .56, bx = gx + (gw - bw) / 2;
        series.forEach(function (s) { var x = s.v[k]; if (!x) return; var a = x > 0 ? up : dn, b = a + x; if (x > 0) up = b; else dn = b;
          out += '<rect x="' + bx.toFixed(1) + '" y="' + Math.min(y(a), y(b)).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + Math.max(.5, Math.abs(y(a) - y(b))).toFixed(1) + '" fill="' + s.c + '"><title>' + esc(labels[k] + ' · ' + s.n + ': ' + ty(x) + ' tỷ') + '</title></rect>'; });
      } else {
        var m = series.length, w = gw * .72 / m;
        series.forEach(function (s, j) { var x = s.v[k]; if (x == null) return; var bx2 = gx + gw * .14 + j * w;
          out += '<rect x="' + bx2.toFixed(1) + '" y="' + Math.min(y(0), y(x)).toFixed(1) + '" width="' + (w - 2).toFixed(1) + '" height="' + Math.max(1, Math.abs(y(0) - y(x))).toFixed(1) + '" rx="2" fill="' + (x < 0 ? '#F87171' : s.c) + '"><title>' + esc(labels[k] + ' · ' + s.n + ': ' + (opt.fmt ? opt.fmt(x) : ty(x))) + '</title></rect>';
          if (opt.val && k === n - 1) out += '<text x="' + (bx2 + w / 2).toFixed(1) + '" y="' + (Math.min(y(0), y(x)) - 4).toFixed(1) + '" text-anchor="middle" font-size="10.5" fill="#334155">' + (opt.fmt ? opt.fmt(x) : ty(x)) + '</text>'; });
      }
      out += '<text x="' + (gx + gw / 2).toFixed(1) + '" y="' + (Hh - 5) + '" text-anchor="middle" font-size="11" fill="#55657D">' + esc(labels[k]) + '</text>';
    }
    return '<div class="hs-ch"><svg viewBox="0 0 ' + W + ' ' + Hh + '" preserveAspectRatio="xMidYMid meet">' + out + '</svg></div>';
  }
  var legend = function (series) { return '<div class="hs-lg">' + series.map(function (s) { return '<span><i style="background:' + s.c + '"></i>' + esc(s.n) + '</span>'; }).join('') + '</div>'; };
  function table(head, rows) {
    return '<div class="hs-tw"><table class="hs-tb"><thead><tr>' + head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      rows.map(function (r) { return '<tr' + (r.c ? ' class="' + r.c + '"' : '') + '><td>' + esc(r.n) + '</td>' + r.v.map(function (x) { return '<td' + (r.cls ? ' class="' + r.cls(x) + '"' : '') + '>' + (r.f ? r.f(x) : ty(x)) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
  }

  /* báo cho pttc.js (khối Phân tích tài chính) */
  var bao = function () { D.dispatchEvent(new CustomEvent('hs:load', { detail: { code: CODE, H: H } })); };
  /* ---------- tải dữ liệu ---------- */
  function load(code) {
    if (!code || code === CODE) return;
    CODE = code; H = null; QALL = false; K2.forEach(function (k) { k.t = k.m[0]; });
    K2.forEach(function (k) { k.el.innerHTML = '<div class="hs-c"><div class="hs-h"><h3>' + k.h + esc(code) + '</h3><small>Đang tải…</small></div></div>'; });
    fetch('/data/hs/' + code + '.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) {
      if (CODE !== code) return; H = j; render(); bao();
      if (window.TT_GHI && H.f && H.f.n >= 20 && H.f.d20 != null) window.TT_GHI(code, 'kn', { v: (H.f.d20 >= 0 ? 'Mua ròng ' : 'Bán ròng ') + ty(Math.abs(H.f.d20)) + ' tỷ', s: '5 phiên: ' + (H.f.d5 > 0 ? '+' : H.f.d5 < 0 ? '−' : '') + ty(Math.abs(H.f.d5)) + ' tỷ, đến ' + dmy(H.f.last).slice(0, 5), c: cl(H.f.d20) });
    }).catch(function () {
      if (CODE !== code) return; H = null; bao();
      K2.forEach(function (k) { k.el.innerHTML = '<div class="hs-c"><div class="hs-h"><h3>' + k.h + esc(code) + '</h3></div><p class="hs-note">Mã này chưa có số liệu ở mục này. Hiện có cho khoảng 500 mã thanh khoản cao nhất; bạn vẫn xem được đồ thị, định giá và kết quả kinh doanh theo quý.</p></div>'; });
    });
  }

  /* ---------- tính các chỉ tiêu ---------- */
  function derive() {
    var y = H.y || {}, I = y.is || {}, B = y.bs || {}, C = y.cf || {}, k = H.k || 'dn';
    var yrs = I.y || B.y || [];
    var eq = B.eq || (B.ta && B.liab ? B.ta.map(function (t, i) { return t != null && B.liab[i] != null ? t - B.liab[i] : null; }) : null);
    var npat = I.parent || I.npat, top = k === 'nh' ? I.toi : I.rev;
    return { k: k, yrs: yrs, I: I, B: B, C: C, eq: eq, npat: npat, top: top };
  }
  function quick(d) {
    var out = [], I = d.I, n = d.yrs.length, L = n - 1;
    var topName = d.k === 'nh' ? 'Tổng thu nhập hoạt động' : 'Doanh thu';
    // tăng trưởng
    if (d.top && n >= 2) { var g = gr(d.top[L], d.top[L - 1]); if (g != null) out.push([topName + ' ' + d.yrs[L] + ' ' + sg(g) + ' so năm trước', g >= 0 ? 'g' : 'b']); }
    if (d.npat && n >= 2) { var g2 = gr(d.npat[L], d.npat[L - 1]); if (g2 != null) out.push(['LNST cổ đông mẹ ' + d.yrs[L] + ' ' + sg(g2), g2 >= 0 ? 'g' : 'b']); }
    var c5 = cagr(d.npat, Math.min(5, n - 1)); if (c5 != null && n >= 4) out.push(['LNST tăng bình quân ' + sg(c5) + '/năm (' + d.yrs[L - Math.min(5, n - 1)] + '–' + d.yrs[L] + ')', c5 >= 0 ? 'g' : 'b']);
    // năm tăng liên tiếp
    if (d.top) { var s = 0; for (var i = L; i > 0; i--) { if (d.top[i] != null && d.top[i - 1] != null && d.top[i] > d.top[i - 1]) s++; else break; } if (s >= 3) out.push([topName + ' tăng ' + s + ' năm liên tiếp', 'g']); }
    // ROE năm gần nhất
    if (d.npat && d.eq && n >= 2) { var roe = div(d.npat[L], add(d.eq[L], d.eq[L - 1]) / 2); if (roe != null) out.push(['ROE ' + d.yrs[L] + ': ' + pc(roe), roe >= .15 ? 'g' : roe < .08 ? 'b' : '']); }
    if (d.k === 'dn') {
      var C = d.C, B = d.B;
      // chất lượng lợi nhuận: CFO 3 năm / LNST 3 năm
      if (C.cfo && I.npat && n >= 3) { var cf3 = add(C.cfo[L], C.cfo[L - 1], C.cfo[L - 2]), np3 = add(I.npat[L], I.npat[L - 1], I.npat[L - 2]); var r = div(cf3, np3);
        if (r != null && np3 > 0) out.push(['Dòng tiền kinh doanh 3 năm bằng ' + nf(r * 100, 0) + '% lợi nhuận', r >= .8 ? 'g' : r < .5 ? 'b' : '']); }
      var debt = add(at(B.std, L), at(B.ltd, L)), de = div(debt, at(d.eq, L));
      if (de != null) out.push(['Nợ vay / VCSH: ' + nf(de, 2) + ' lần', de <= .5 ? 'g' : de > 1.5 ? 'b' : '']);
      var cash = add(at(B.cash, L), at(B.sti, L)); if (debt != null && cash != null && cash > debt) out.push(['Tiền và đầu tư ngắn hạn lớn hơn nợ vay', 'g']);
      // lợi nhuận cốt lõi
      var core = add(at(I.gp, L), at(I.sell, L), at(I.admin, L)), pbt = at(I.pbt, L);
      if (core != null && pbt && pbt > 0) { var sh = core / pbt; if (sh < .7) out.push(['Chỉ ' + nf(Math.max(sh, 0) * 100, 0) + '% LNTT ' + d.yrs[L] + ' đến từ hoạt động kinh doanh chính', 'b']); else out.push([nf(Math.min(sh, 1.5) * 100, 0) + '% LNTT ' + d.yrs[L] + ' đến từ hoạt động kinh doanh chính', 'g']); }
    }
    if (H.f && H.f.n >= 20) out.push(['Khối ngoại ' + (H.f.d20 >= 0 ? 'mua' : 'bán') + ' ròng ' + nf(Math.abs(H.f.d20), 1) + ' tỷ trong 20 phiên', H.f.d20 >= 0 ? 'g' : 'b']);
    // sự kiện sắp tới
    var today = new Date().toISOString().slice(0, 10);
    (H.ev || []).filter(function (e) { return e[1] && e[1] >= today; }).slice(0, 2).forEach(function (e) { out.push(['Sắp tới ' + dmy(e[1]) + ': ' + e[3], 'n']); });
    return out;
  }

  /* ---------- các tab ---------- */
  var TABS = function (k) {
    return [['tq', 'Tổng quan doanh nghiệp'], ['kq', 'Kết quả kinh doanh'], ['cc', k === 'dn' ? 'Lợi nhuận đến từ đâu' : 'Cơ cấu thu nhập'], ['dt', k === 'dn' ? 'Dòng tiền & nợ vay' : 'Quy mô & đòn bẩy'], ['sk', 'Tin và lịch cổ tức'], ['kn', 'Khối ngoại']];
  };
  function tabTQ(d) {
    var p = H.p || {}, n = d.yrs.length, L = n - 1;
    var txt = p.txt || 'Chưa có mô tả hoạt động.';
    var short = txt.length > 700 ? txt.slice(0, 700).replace(/\s\S*$/, '') + '…' : null;
    var kv = '<div class="hs-kv">' +
      '<div><small>Ngành</small><b style="font-size:var(--fs-14)">' + esc(p.ind || '–') + (p.sub ? ' · ' + esc(p.sub) : '') + '</b></div>' +
      '<div><small>Số cổ phiếu lưu hành</small><b>' + (p.sh ? nf(p.sh / 1e6, 1) + ' triệu' : '–') + '</b></div></div>';
    var own = (H.own || []).map(function (o) { var oldY = o[2] && +o[2].slice(0, 4) < new Date().getFullYear() - 1; return '<tr><td>' + esc(o[0]) + '</td><td>' + pc(o[1], 2) + '</td><td' + (oldY ? ' class="old"' : '') + '>' + dmy(o[2]) + '</td></tr>'; }).join('');
    var off = (H.off || []).map(function (o) { return '<tr><td>' + esc(o[0]) + '</td><td class="wrap">' + esc(o[1]) + '</td><td>' + (o[2] ? pc(o[2], 2) : '–') + '</td></tr>'; }).join('');
    return '<div class="hs-g2"><div><div class="hs-sub">Hoạt động kinh doanh & sản phẩm chính</div><div class="hs-txt" id="hsTxt">' + esc(short || txt) + '</div>' +
      (short ? '<button type="button" class="hs-more" id="hsMore">Xem đầy đủ ▾</button>' : '') + kv +
      '</div>' +
      '<div><div class="hs-sub">Cổ đông lớn</div>' + (own ? '<div class="hs-tw"><table class="hs-tb"><thead><tr><th>Cổ đông</th><th>Tỷ lệ</th><th>Cập nhật</th></tr></thead><tbody>' + own + '</tbody></table></div><p class="hs-note">Ngày cập nhật màu nhạt: số liệu đã cũ, tỷ lệ thực tế có thể đã thay đổi.</p>' : '<p class="hs-note">Chưa có dữ liệu.</p>') +
      '<div class="hs-sub" style="margin-top:var(--s-16)">Ban lãnh đạo</div>' + (off ? '<div class="hs-tw"><table class="hs-tb"><thead><tr><th>Họ tên</th><th>Chức vụ</th><th>Sở hữu</th></tr></thead><tbody>' + off + '</tbody></table></div>' : '<p class="hs-note">Chưa có dữ liệu.</p>') + '</div></div>';
  }
  function tabKQ(d) {
    var I = d.I, y = d.yrs, k = d.k, rows = [], ser;
    if (!y.length) return '<p class="hs-note">Chưa có báo cáo tài chính năm.</p>';
    var yoy = function (a) { return a ? a.map(function (x, i) { return i ? gr(x, a[i - 1]) : null; }) : null; };
    if (k === 'nh') {
      ser = [{ n: 'Tổng thu nhập hoạt động', c: '#0E7490', v: I.toi || [] }, { n: 'LNST cổ đông mẹ', c: '#B45309', v: d.npat || [] }];
      rows = [{ n: 'Thu nhập lãi thuần', v: I.nii }, { n: 'Tổng thu nhập hoạt động (TOI)', v: I.toi, c: 'hsb' }, { n: '  tăng trưởng', v: yoy(I.toi), f: sg, cls: cl, c: 'sm' }, { n: 'Chi phí hoạt động', v: I.opex },
        { n: 'CIR (chi phí / thu nhập)', v: (I.toi || []).map(function (t, i) { return div(-at(I.opex, i), t); }), f: pc, c: 'sm' }, { n: 'Chi phí dự phòng', v: I.prov }, { n: 'Lợi nhuận trước thuế', v: I.pbt, c: 'hsb' }, { n: 'LNST cổ đông mẹ', v: d.npat, c: 'hsb' }, { n: '  tăng trưởng', v: yoy(d.npat), f: sg, cls: cl, c: 'sm' }, { n: 'EPS (đồng)', v: I.eps, f: function (x) { return x == null ? '–' : nf(x, 0); } }];
    } else if (k === 'ck') {
      ser = [{ n: 'Doanh thu hoạt động', c: '#0E7490', v: I.rev || [] }, { n: 'LNST cổ đông mẹ', c: '#B45309', v: d.npat || [] }];
      rows = [{ n: 'Doanh thu hoạt động', v: I.rev, c: 'hsb' }, { n: '  tăng trưởng', v: yoy(I.rev), f: sg, cls: cl, c: 'sm' }, { n: 'Chi phí hoạt động', v: I.opc }, { n: 'Lợi nhuận trước thuế', v: I.pbt, c: 'hsb' },
        { n: 'Biên LNTT', v: (I.rev || []).map(function (r, i) { return div(at(I.pbt, i), r); }), f: pc, c: 'sm' }, { n: 'LNST cổ đông mẹ', v: d.npat, c: 'hsb' }, { n: '  tăng trưởng', v: yoy(d.npat), f: sg, cls: cl, c: 'sm' }, { n: 'EPS (đồng)', v: I.eps, f: function (x) { return x == null ? '–' : nf(x, 0); } }];
    } else {
      ser = [{ n: 'Doanh thu thuần', c: '#0E7490', v: I.rev || [] }, { n: 'Lợi nhuận gộp', c: '#A78BFA', v: I.gp || [] }, { n: 'LNST cổ đông mẹ', c: '#B45309', v: d.npat || [] }];
      rows = [{ n: 'Doanh thu thuần', v: I.rev, c: 'hsb' }, { n: '  tăng trưởng', v: yoy(I.rev), f: sg, cls: cl, c: 'sm' }, { n: 'Lợi nhuận gộp', v: I.gp },
        { n: 'Biên lợi nhuận gộp', v: (I.rev || []).map(function (r, i) { return div(at(I.gp, i), r); }), f: pc, c: 'sm' }, { n: 'Chi phí bán hàng + QLDN', v: (I.rev || []).map(function (_, i) { return add(at(I.sell, i), at(I.admin, i)); }) },
        { n: 'Chi phí lãi vay', v: I.int }, { n: 'Lợi nhuận trước thuế', v: I.pbt, c: 'hsb' }, { n: 'LNST cổ đông mẹ', v: d.npat, c: 'hsb' }, { n: '  tăng trưởng', v: yoy(d.npat), f: sg, cls: cl, c: 'sm' },
        { n: 'Biên lợi nhuận ròng', v: (I.rev || []).map(function (r, i) { return div(at(d.npat, i), r); }), f: pc, c: 'sm' }, { n: 'EPS (đồng)', v: I.eps, f: function (x) { return x == null ? '–' : nf(x, 0); } }];
    }
    var n = y.length, c3 = cagr(d.top, Math.min(3, n - 1)), c5 = cagr(d.npat, Math.min(5, n - 1));
    return legend(ser) + bars(y, ser, { h: 210 }) +
      '<div class="hs-q" style="margin-top:0">' + (c3 != null ? '<span>' + (k === 'nh' ? 'TOI' : 'Doanh thu') + ' tăng bình quân <b>' + sg(c3) + '/năm</b> trong ' + Math.min(3, n - 1) + ' năm</span>' : '') + (c5 != null ? '<span>LNST tăng bình quân <b>' + sg(c5) + '/năm</b> trong ' + Math.min(5, n - 1) + ' năm</span>' : '') + '</div>' +
      table(['Tỷ đồng'].concat(y), rows.filter(function (r) { return r.v && r.v.some(function (x) { return x != null; }); }));
  }
  function tabCC(d) {
    var I = d.I, y = d.yrs, k = d.k, L = y.length - 1, ser, tot, note;
    if (!y.length) return '<p class="hs-note">Chưa có báo cáo tài chính năm.</p>';
    if (k === 'nh') {
      ser = [{ n: 'Lãi thuần từ cho vay (thu nhập lãi)', c: '#0E7490', v: I.nii || [] }, { n: 'Dịch vụ', c: '#A78BFA', v: I.fee || [] }, { n: 'Ngoại hối & vàng', c: '#B45309', v: I.fx || [] },
        { n: 'Chứng khoán kinh doanh & đầu tư', c: '#059669', v: y.map(function (_, i) { return add(at(I.tsec, i), at(I.isec, i)); }) }, { n: 'Hoạt động khác', c: '#F472B6', v: I.oth || [] }, { n: 'Cổ tức nhận được', c: '#2563EB', v: I.dinc || [] }];
      tot = I.toi; note = 'Tổng thu nhập hoạt động (TOI) của ngân hàng theo nguồn, lấy từ báo cáo kết quả kinh doanh.';
    } else if (k === 'ck') {
      ser = [{ n: 'Tự doanh (FVTPL)', c: '#0E7490', v: I.fvtpl || [] }, { n: 'Cho vay margin & ứng trước', c: '#B45309', v: I.lend || [] }, { n: 'Môi giới', c: '#A78BFA', v: I.brok || [] },
        { n: 'Đầu tư nắm giữ đến đáo hạn (HTM)', c: '#059669', v: I.htm || [] }, { n: 'Tài sản sẵn sàng để bán (AFS)', c: '#2563EB', v: I.afs || [] },
        { n: 'Bảo lãnh, tư vấn, lưu ký', c: '#F472B6', v: y.map(function (_, i) { return add(at(I.uw, i), at(I.adv, i), at(I.adv2, i), at(I.cust, i)); }) }, { n: 'Khác', c: '#94A3B8', v: I.oth || [] }];
      tot = I.rev; note = 'Doanh thu hoạt động theo nghiệp vụ, lấy từ báo cáo kết quả kinh doanh (chưa trừ chi phí từng nghiệp vụ).';
    } else {
      ser = [{ n: 'LN từ bán hàng (LN gộp − chi phí bán hàng, QLDN)', c: '#0E7490', v: y.map(function (_, i) { return add(at(I.gp, i), at(I.sell, i), at(I.admin, i)); }) },
        { n: 'Hoạt động tài chính ròng (thu − chi)', c: '#A78BFA', v: y.map(function (_, i) { return add(at(I.finrev, i), at(I.fincost, i)); }) },
        { n: 'Công ty liên doanh, liên kết', c: '#B45309', v: I.assoc || [] }, { n: 'Thu nhập khác ròng', c: '#F472B6', v: I.oth || [] }];
      tot = I.pbt; note = 'Lợi nhuận trước thuế tách theo nguồn: hoạt động bán hàng chính, tài chính (lãi tiền gửi, tỷ giá, chi phí lãi vay…), công ty liên kết và thu nhập khác. Nếu phần "bán hàng" chiếm thấp, lợi nhuận phụ thuộc nhiều vào khoản không thường xuyên.';
    }
    ser = ser.filter(function (s) { return s.v.some(function (x) { return x; }); });
    var rows = ser.map(function (s) { return { n: s.n, v: s.v }; });
    rows.push({ n: k === 'dn' ? 'Lợi nhuận trước thuế' : k === 'nh' ? 'Tổng thu nhập hoạt động' : 'Doanh thu hoạt động', v: tot, c: 'hsb' });
    var share = ser.map(function (s) { return { n: s.n + ' (tỷ trọng)', v: s.v.map(function (x, i) { var t = at(tot, i); return t && t > 0 ? div(x, t) : null; }), f: pc, c: 'sm' }; });
    // năm gần nhất: thứ tự tỷ trọng
    var lastY = ser.map(function (s) { return { n: s.n, c: s.c, v: at(s.v, L), p: at(tot, L) > 0 ? div(at(s.v, L), at(tot, L)) : null }; }).filter(function (x) { return x.v; }).sort(function (a, b) { return b.v - a.v; });
    var big = '<div class="hs-sub">Năm ' + esc(y[L]) + '</div><div class="hs-q" style="margin-top:0">' + lastY.map(function (x) { return '<span><i style="display:inline-block;width:9px;height:9px;border-radius:2px;background:' + x.c + ';margin-right:6px"></i>' + esc(x.n) + ': <b>' + ty(x.v) + ' tỷ</b>' + (x.p != null ? ' (' + pc(x.p, 0) + ')' : '') + '</span>'; }).join('') + '</div>';
    return big + legend(ser) + bars(y, ser, { stack: true, h: 220 }) + table(['Tỷ đồng'].concat(y), rows.concat(share)) + '<p class="hs-note">' + note + '</p>';
  }
  function tabDT(d) {
    var y = d.yrs, B = d.B, C = d.C, I = d.I, k = d.k;
    if (!y.length) return '<p class="hs-note">Chưa có báo cáo tài chính năm.</p>';
    if (k !== 'dn') {
      var rows = [{ n: 'Tổng tài sản', v: B.ta, c: 'hsb' }, { n: 'Vốn chủ sở hữu', v: d.eq, c: 'hsb' }, { n: 'Đòn bẩy (Tổng TS / VCSH)', v: (B.ta || []).map(function (t, i) { return div(t, at(d.eq, i)); }), f: function (x) { return x == null ? '–' : nf(x, 1) + ' lần'; }, c: 'sm' }];
      if (k === 'nh') rows.splice(1, 0, { n: 'Cho vay khách hàng', v: B.loan }, { n: 'Tiền gửi khách hàng', v: B.dep }, { n: 'Cho vay / tiền gửi', v: (B.loan || []).map(function (l, i) { return div(l, at(B.dep, i)); }), f: pc, c: 'sm' });
      if (k === 'ck') rows.splice(1, 0, { n: 'Dư nợ cho vay (margin, ứng trước)', v: B.loan_ck }, { n: 'Tài sản FVTPL', v: B.fvtpl_a });
      var ser = [{ n: 'Tổng tài sản', c: '#0E7490', v: B.ta || [] }, { n: 'Vốn chủ sở hữu', c: '#B45309', v: d.eq || [] }];
      return legend(ser) + bars(y, ser, { h: 200 }) + table(['Tỷ đồng'].concat(y), rows.filter(function (r) { return r.v && r.v.some(function (x) { return x != null; }); }));
    }
    var fcf = (C.cfo || []).map(function (x, i) { return add(x, at(C.capex, i)); });
    var debt = y.map(function (_, i) { return add(at(B.std, i), at(B.ltd, i)); });
    var netd = y.map(function (_, i) { var dd = debt[i], c = add(at(B.cash, i), at(B.sti, i)); return dd == null && c == null ? null : (dd || 0) - (c || 0); });
    var ser2 = [{ n: 'Dòng tiền kinh doanh (CFO)', c: '#0E7490', v: C.cfo || [] }, { n: 'Lợi nhuận sau thuế', c: '#B45309', v: I.npat || [] }, { n: 'Dòng tiền tự do (CFO − đầu tư TSCĐ)', c: '#A78BFA', v: fcf }];
    var rows2 = [{ n: 'Dòng tiền kinh doanh (CFO)', v: C.cfo, c: 'hsb' }, { n: 'Lợi nhuận sau thuế', v: I.npat }, { n: 'CFO / LNST', v: (C.cfo || []).map(function (x, i) { var p = at(I.npat, i); return p > 0 ? div(x, p) : null; }), f: pc, c: 'sm' },
      { n: 'Chi đầu tư TSCĐ (capex)', v: C.capex }, { n: 'Dòng tiền tự do', v: fcf, c: 'hsb', cls: cl }, { n: 'Cổ tức đã trả', v: C.div },
      { n: 'Tiền & đầu tư ngắn hạn', v: y.map(function (_, i) { return add(at(B.cash, i), at(B.sti, i)); }) }, { n: 'Nợ vay ngắn + dài hạn', v: debt, c: 'hsb' }, { n: 'Nợ vay ròng (âm là tiền nhiều hơn nợ)', v: netd, cls: function (x) { return x == null ? '' : x > 0 ? 'dn' : 'up'; } },
      { n: 'Vốn chủ sở hữu', v: d.eq }, { n: 'Nợ vay / VCSH', v: debt.map(function (x, i) { return div(x, at(d.eq, i)); }), f: function (x) { return x == null ? '–' : nf(x, 2) + ' lần'; }, c: 'sm' },
      { n: 'Phải thu', v: B.recv }, { n: 'Hàng tồn kho', v: B.inv }];
    return legend(ser2) + bars(y, ser2, { h: 210 }) + table(['Tỷ đồng'].concat(y), rows2.filter(function (r) { return r.v && r.v.some(function (x) { return x != null; }); })) +
      '<p class="hs-note">CFO thấp hơn nhiều so với lợi nhuận trong nhiều năm liền có thể là dấu hiệu lợi nhuận chưa thu được bằng tiền (phải thu, tồn kho tăng). Dòng tiền tự do âm thường gặp ở doanh nghiệp đang đầu tư mở rộng.</p>';
  }
  function tabSK() {
    var today = new Date().toISOString().slice(0, 10);
    var E = H.ev || [], quyen = E.filter(function (e) { return e[1] && /cổ tức|phát hành|đại hội|ĐHĐCĐ|quyền|thưởng/i.test(e[2] + e[3]) && !/CBCNV|ESOP|riêng lẻ/i.test(e[3]); }), khac = E.filter(function (e) { return quyen.indexOf(e) < 0; });
    // lịch quyền: ngày sắp tới lên đầu (gần nhất trước), sau đó tới các lần đã qua
    var toi = quyen.filter(function (e) { return e[1] >= today; }).sort(function (a, b) { return a[1] < b[1] ? -1 : 1; }), qua = quyen.filter(function (e) { return e[1] < today; }).sort(function (a, b) { return a[1] < b[1] ? 1 : -1; });
    var dq = function (e) { var t = e[2] || '', gon = String(e[3]).replace(/^(Trả cổ tức bằng tiền mặt|Phát hành cổ phiếu) - /i, '').replace(/([\d,.]+) VND/, function (m, x) { return x.replace(/,/g, '.') + ' đồng mỗi cổ phiếu'; }).replace(/(\d+)\.(\d+)%/, function (m, a, b) { return a + (+b ? ',' + b : '') + '%'; }).replace(/^Trả Cổ tức bằng Cổ phiếu tỉ lệ|^Cổ phiếu thưởng tỉ lệ/i, 'Tỷ lệ').replace(/^(Đợt \d) (\d{4}) - /, '$1 năm $2: ').replace(/^(Cả năm \d{4}) - /, '$1: '); return '<div><span>' + dmy(e[1]) + '</span><em class="' + (/cổ tức/i.test(t + e[3]) ? 'cd' : '') + '">' + esc(/tiền mặt/i.test(t) ? 'Cổ tức tiền' : /thưởng/i.test(e[3]) ? 'Cổ phiếu thưởng' : /cổ tức bằng cổ phiếu/i.test(e[3]) ? 'Cổ tức cổ phiếu' : /đại hội|ĐHĐCĐ/i.test(t + e[3]) ? 'Đại hội cổ đông' : t || 'Quyền') + '</em><span>' + (e[1] >= today ? '<b class="soon">Sắp tới. </b>' : '') + esc(gon) + '</span></div>'; };
    var dk = function (e) { var t = e[2] || ''; return '<div><span>' + dmy(e[0]) + '</span><em class="' + (/nội bộ/i.test(t) ? 'nb' : '') + '">' + esc(/nội bộ/i.test(t) ? 'Nội bộ' : t || 'Sự kiện') + '</em><span>' + esc(e[3]) + '</span></div>'; };
    var nw = (H.news || []).map(function (n) { return '<div><span>' + dmy(n[0]) + '</span><span>' + (n[2] ? '<a href="' + esc(n[2]) + '" target="_blank" rel="noopener">' + esc(n[1]) + ' ↗</a>' : esc(n[1])) + '</span></div>'; }), tr = '<p class="hs-note">Chưa có dữ liệu.</p>';
    return '<div class="hs-g2"><div><div class="hs-sub">Tin mới</div><div class="hs-ev nw">' + (nw.join('') || tr) + '</div></div>' +
      '<div><div class="hs-sub">Lịch cổ tức và quyền</div>' + (toi.length ? '' : '<p class="hs-note" style="margin:0 0 6px">Chưa có đợt nào sắp tới. Các đợt gần đây:</p>') + '<div class="hs-ev">' + (toi.concat(qua).slice(0, Math.max(5, toi.length)).map(dq).join('') || tr) + '</div><p class="hs-note">Ngày ghi ở đầu là ngày giao dịch không hưởng quyền: mua từ ngày này sẽ không được nhận quyền.</p>' +
      (khac.length ? '<div class="hs-sub" style="margin-top:var(--s-16)">Giao dịch nội bộ và sự kiện khác</div><div class="hs-ev">' + khac.slice(0, 5).map(dk).join('') + '</div>' : '') + '</div></div>';
  }
  function tabKN() {
    var f = H.f;
    if (!f || !f.ser || !f.ser.length) return '<p class="hs-note">Chưa có dữ liệu giao dịch khối ngoại.</p>';
    var s = [{ n: 'Mua/bán ròng (tỷ đồng)', c: '#059669', v: f.ser.map(function (x) { return x[1]; }) }];
    var kv = '<div class="hs-kv">' + [['5 phiên', f.d5], ['20 phiên', f.d20], ['60 phiên', f.d60]].map(function (x) { return '<div><small>Ròng ' + x[0] + '</small><b class="' + cl(x[1]) + '" style="color:inherit">' + (x[1] > 0 ? '+' : '') + nf(x[1], 1) + ' tỷ</b></div>'; }).join('') + '</div>';
    return kv + bars(f.ser.map(function (x) { return x[0].slice(8, 10) + '/' + x[0].slice(5, 7); }), s, { h: 190, fmt: function (x) { return nf(x, 1) + ' tỷ'; } }) +
      '<p class="hs-note">Giá trị mua trừ bán của nhà đầu tư nước ngoài, 20 phiên gần nhất (đến ' + dmy(f.last) + '). Dữ liệu ghi nhận từ năm 2026' + (f.n < 60 ? ', nên số 60 phiên chỉ tính trên ' + f.n + ' phiên có dữ liệu' : '') + '.</p>';
  }

  // mở thẳng một mục từ hàng tóm tắt đầu trang
  window.HS_MO = function (t) { var k = K2[0]; if (!H || k.m.indexOf(t) < 0) return; k.t = t; ve(k, derive()); };
  function render() { if (H) { var d = derive(); K2.forEach(function (k) { ve(k, d); }); } }
  function ve(k, d) {
    var hs = k.el === box, MB = NHO.matches, tabs = TABS(d.k).filter(function (t) { return k.m.indexOf(t[0]) >= 0; }).sort(function (a, b) { return k.m.indexOf(a[0]) - k.m.indexOf(b[0]); });
    var q = hs ? quick(d).filter(function (x) { return x[1] === 'n'; }) : []; // ở đây chỉ giữ sự kiện sắp tới; nhận xét số liệu nằm ở pttc.js
    if (!MB && !k.t) k.t = k.m[0];
    var T = k.t, body = !T ? '' : '<div class="hs-b">' + (T === 'tq' ? tabTQ(d) : T === 'kq' ? tabKQ(d) : T === 'cc' ? tabCC(d) : T === 'dt' ? tabDT(d) : T === 'sk' ? tabSK() : tabKN()) + '</div>';
    k.el.innerHTML = '<div class="hs-c"><div class="hs-h"><h3>' + k.h + esc(CODE) + '</h3><small>' + (hs ? '' : 'BCTC năm hợp nhất · đơn vị tỷ đồng · ') + 'cập nhật ' + dmy(H.upd) + '</small></div>' +
      (q.length ? '<div class="hs-q">' + (MB && !QALL ? q.slice(0, 4) : q).map(function (x) { return '<span class="' + x[1] + '">' + esc(x[0]) + '</span>'; }).join('') + (MB && !QALL && q.length > 4 ? '<button type="button" class="hs-more" id="hsQ">Xem thêm ' + (q.length - 4) + ' nhận xét ▾</button>' : '') + '</div>' : '') +
      (MB
        ? '<div class="hs-t hs-acc">' + tabs.map(function (t) { var on = T === t[0]; return '<button type="button" data-t="' + t[0] + '" aria-expanded="' + on + '">' + esc(t[1]) + '<i aria-hidden="true">' + (on ? '−' : '+') + '</i></button>' + (on ? body : ''); }).join('') + '</div>'
        : '<div class="hs-t">' + tabs.map(function (t) { return '<button type="button" data-t="' + t[0] + '" aria-pressed="' + (T === t[0]) + '">' + esc(t[1]) + '</button>'; }).join('') + '</div>' + body) + '</div>';
    k.el.querySelector('.hs-t').onclick = function (e) { var b = e.target.closest('button'); if (!b || !b.dataset.t) return; var t = b.dataset.t; k.t = MB && T === t ? '' : t; ve(k, d); if (MB && k.t) { var o = k.el.querySelector('[data-t="' + t + '"]'); if (o && o.getBoundingClientRect().top < 70) o.scrollIntoView({ block: 'start' }); } };
    var qb = hs && D.getElementById('hsQ'); if (qb) qb.onclick = function () { QALL = true; ve(k, d); };
    var m = hs && D.getElementById('hsMore');
    if (m) m.onclick = function () { if (window.BANG_NOI) { window.BANG_NOI('Hoạt động kinh doanh ' + CODE, '<p>' + esc((H.p && H.p.txt) || '') + '</p>'); return; } D.getElementById('hsTxt').textContent = (H.p && H.p.txt) || ''; m.remove(); };
  }

  /* ---------- theo dõi mã đang xem ---------- */
  var ask = D.getElementById('askCode');
  var readPx = function () { var el = D.querySelector('#qinfo .px'); if (!el) return null; var m = el.textContent.match(/^[\d.]+/); return m ? +m[0].replace(/\./g, '') : null; };
  var sync = function () { var c = ask && ask.textContent.trim(); if (c && /^[A-Z0-9]{3}$/.test(c)) load(c); var p = readPx(); if (p && p !== PXC) { PXC = p; } };
  if (ask && window.MutationObserver) {
    new MutationObserver(sync).observe(ask, { childList: true, characterData: true, subtree: true });
    var qi = D.getElementById('qinfo'); if (qi) new MutationObserver(sync).observe(qi, { childList: true, subtree: true });
  }
  sync();
})();
