/* Trang Dòng tiền, phần hiển thị chính (#dtX): 3 số chính, 4 phần Ngành / Khối ngoại / Thanh khoản / Vĩ mô.
   Điện thoại, máy tính bảng dọc: xem từng phần qua tab ghim dưới menu. Máy tính: hiện cả 4 phần.
   Không tự tính số riêng: lấy từ window.smApi (% giá), sfApi (giá trị giao dịch), knApi (khối ngoại), DT_X (assets/dong-tien.js), DT_LAY_MA (dong-tien-live.js).
   Thiếu số thì ẩn hoặc ghi "–", không ước đoán. Bảng chi tiết vẫn mở bằng bảng nổi (DT_X.mo). */
(function () {
  'use strict';
  if (window.PG !== 'dong-tien') return;
  var D = document, $ = function (i) { return D.getElementById(i); }, box = $('dtX'); if (!box) return;
  var RONG = window.matchMedia('(min-width:1057px)');
  var so = function (v, d) { d = d || 0; return Math.abs(v).toLocaleString('vi-VN', { minimumFractionDigits: d, maximumFractionDigits: d }); };
  var tron = function (v, d) { var m = Math.pow(10, d || 0); return Math.round(v * m) / m; };
  var sg = function (v, d) { var r = tron(v, d); return (r > 0 ? '+' : r < 0 ? '−' : '') + so(r, d); };
  var cl = function (v, d) { var r = tron(v, d); return r > 0 ? 'up' : r < 0 ? 'dn' : ''; };
  var dmy = function (d) { return String(d).split('-').reverse().join('/'); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]; }); };
  var tb = function (a) { a = a.filter(function (v) { return v != null; }); return a.length ? a.reduce(function (x, y) { return x + y; }, 0) / a.length : null; };
  var dem = function (k, t) { if (window.gc) window.gc('dong-tien/' + k, 'Dòng tiền: ' + t); };
  var KY = [[1, 'Hôm nay'], [5, '5 phiên'], [20, '20 phiên'], [60, '60'], [120, '120']];
  var LOC = [['vao', 'Hút tiền'], ['toi', '★ Mã của tôi'], ['ra', 'Vắng tiền'], ['tang', 'Tăng giá'], ['giam', 'Giảm giá']];
  var TAB = [['nganh', 'Ngành'], ['khoi-ngoai', 'Khối ngoại'], ['thanh-khoan', 'Thanh khoản'], ['vi-mo', 'Vĩ mô']];
  var st = { tab: 'nganh', ky: 1, kn: 1, loc: 'vao', mo: '', tim: '', du: false }, BG = null, BGd = null;
  var sao = function () { try { return JSON.parse(localStorage.getItem('wl') || '[]'); } catch (e) { return []; } };

  /* ghi nội dung; giữ nút đang được chọn bằng bàn phím khi số tự cập nhật */
  function ghi(el, h) {
    if (!el || el._h === h) return; var a = D.activeElement, k = a && el.contains(a) ? a.getAttribute('data-k') : null;
    el._h = h; el.innerHTML = h; if (k) { var b = el.querySelector('[data-k="' + k + '"]'); if (b) b.focus({ preventScroll: true }); }
  }
  // chỉ gọi là "Hôm nay" khi số đúng là của hôm nay (cuối tuần, trước giờ mở cửa thì là "1 phiên")
  function ky(d) { KY[0][1] = d === new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10) ? 'Hôm nay' : '1 phiên'; return KY; }
  function nut(el, L, k) { ghi(el, L.map(function (x) { return '<button type="button" data-k="' + x[0] + '" aria-pressed="' + (st[k] === x[0]) + '"' + (typeof x[0] === 'number' && x[0] > 1 ? ' aria-label="' + x[0] + ' phiên"' : '') + '>' + x[1] + '</button>'; }).join('')); }

  /* tiền vào so với mức thường có. 1 phiên: tỷ số của sfApi (trong phiên là cùng thời điểm). 5 phiên: TB 5 phiên so với các phiên trước đó.
     20 phiên: TB 10 phiên gần nhất so với 10 phiên trước đó. Phiên đang giao dịch chưa đủ ngày nên không tính vào 5, 20 phiên. 60, 120: không có số. */
  function tien(x, s) {
    if (!x) return null; if (st.ky === 1) return x.ratio == null ? null : (x.ratio - 1) * 100; if (st.ky > 20) return null;
    var a = (x.spark || []).slice(); if (s.cung) a.pop(); var n = st.ky === 5 ? 5 : 10, g = tb(a.slice(-n)), t = tb(a.slice(0, -n).slice(st.ky === 5 ? -15 : -10));
    return a.length >= n + 10 && t ? (g / t - 1) * 100 : null;
  }
  var CHU = function (s) { return st.ky === 1 ? (s.cung ? 'Tiền: giá trị giao dịch so với mức thường có ở cùng thời điểm.' : 'Tiền: giá trị giao dịch phiên ' + dmy(s.date) + ' so với TB 20 phiên.') : st.ky <= 20 ? (st.ky === 5 ? 'Tiền: TB 5 phiên gần nhất so với các phiên trước đó' : 'Tiền: TB 10 phiên gần nhất so với 10 phiên trước đó') + (s.cung ? ', chưa tính phiên đang giao dịch.' : '.') : 'Khoảng này chỉ có % giá, xếp theo mức tăng giảm.'; };

  function dsNganh() {
    var M = window.smApi && window.smApi.get(), s = window.sfApi && window.sfApi.get(); if (!M || !s) return null;
    var F = {}; s.sectors.forEach(function (x) { F[x.name] = x; });
    // ngành giao dịch dưới 1% toàn thị trường (TB các phiên): tỷ lệ tiền dễ phóng đại vì một phiên đột biến, nên xếp sau
    var T = 0, B = {}; s.sectors.forEach(function (x) { T += B[x.name] = x.avg || x.v || 0; });
    var L = M.sectors.map(function (x) { var g = window.smApi.ser(x.n, st.ky), f = F[x.n]; return g ? { n: x.n, c: g.ret, r: tien(f, s), st: g.st, f: f, be: B[x.n] < T / 100, up: g.up, cnt: g.cnt } : null; }).filter(Boolean);
    return { L: L, s: s, co: L.some(function (x) { return x.r != null; }) };
  }
  function bangMa(x, s) {
    var T = {}; (x.f && x.f.top || []).forEach(function (t) { T[t.s] = t.v; }); var W = sao(), coN = false, M = W.concat(st.tim);
    var L = x.st.map(function (m) { var q = BG && BGd === s.date ? BG[m.c] : null, f = q ? (q.fb - q.fs) / 1e9 : null; if (f != null) coN = true; return { s: m.c, v: q ? q.val / 1e9 : T[m.c] == null ? null : T[m.c], f: f, c: m.ret }; });
    L.sort(function (a, b) { return (b.v == null ? -1 : b.v) - (a.v == null ? -1 : a.v) || b.c - a.c; });
    var H = L.filter(function (m, i) { return i < 6 || M.indexOf(m.s) >= 0; });
    return '<div class="dx-ma' + (coN ? '' : ' kn0') + '"><div class="hd"><span></span><span>Mã</span><span>GTGD, tỷ</span>' + (coN ? '<span>Ngoại, tỷ</span>' : '') + '<span>Giá</span></div>' + H.map(function (m) {
      var on = W.indexOf(m.s) >= 0; return '<div' + (m.s === st.tim ? ' class="tm"' : '') + '><button type="button" data-k="s-' + m.s + '" data-sao="' + m.s + '" aria-pressed="' + on + '" aria-label="Theo dõi ' + m.s + '">' + (on ? '★' : '☆') + '</button><a href="/tra-cuu/?ma=' + m.s + '">' + m.s + '</a><span>' + (m.v == null ? '–' : so(m.v, m.v < 10 ? 1 : 0)) + '</span>' + (coN ? '<span class="' + (m.f == null ? '' : cl(m.f, 1)) + '">' + (m.f == null ? '–' : sg(m.f, 1)) + '</span>' : '') + '<span class="' + cl(m.c, 1) + '">' + sg(m.c, 1) + '%</span></div>';
    }).join('') + '<button type="button" class="dx-ct" data-k="d-' + esc(x.n) + '" data-ct="' + esc(x.n) + '">Biểu đồ và đủ ' + x.cnt + ' mã →</button></div>';
  }
  function veNganh() {
    var s0 = window.sfApi && window.sfApi.get(); nut($('dxKy'), ky(s0 && s0.date), 'ky'); nut($('dxLoc'), LOC, 'loc');
    var R = dsNganh(); if (!R) return; var L = R.L.slice(), W = sao(), l = st.loc;
    var gia = function (a, b) { return b.c - a.c; }, tr = function (d) { return function (a, b) { if (a.be !== b.be) return a.be - b.be; if (a.r == null || b.r == null) return (a.r == null) - (b.r == null) || gia(a, b); return (b.r - a.r) * d; }; };
    L.sort(l === 'tang' ? gia : l === 'giam' ? function (a, b) { return a.c - b.c; } : !R.co ? (l === 'ra' ? function (a, b) { return a.c - b.c; } : gia) : tr(l === 'ra' ? -1 : 1));
    if (l === 'toi') L = L.filter(function (x) { return x.st.some(function (m) { return W.indexOf(m.c) >= 0; }); });
    var t = st.tim && R.L.filter(function (x) { return x.st.some(function (m) { return m.c === st.tim; }); })[0]; if (t) L = [t];
    var n = L.length, S = st.du || t || RONG.matches ? L : L.slice(0, 7), mx = Math.max.apply(null, R.L.map(function (x) { return Math.abs(R.co ? x.be ? 0 : x.r || 0 : x.c); }).concat(R.co ? 60 : 1));
    var tk = st.tim ? '<b>' + st.tim + '</b> ' + (t ? 'thuộc ngành ' + esc(t.n) + '. ' : 'không nằm trong 20 ngành của bảng này. ') + '<button type="button" data-k="ss" data-ss="' + st.tim + '">So sánh với ngành và VN-Index →</button>' : l === 'toi' && !n ? 'Chưa có mã nào. Chạm vào một ngành rồi bấm ☆ cạnh mã để theo dõi.' : CHU(R.s) + (R.co && (l === 'vao' || l === 'ra') && R.L.some(function (x) { return x.be; }) ? ' Ngành giao dịch dưới 1% thị trường xếp cuối.' : '') + ' Chạm vào ngành để xem từng mã.';
    ghi($('dxGt'), tk);
    ghi($('dxDs'), S.map(function (x) {
      var mo = !!t || st.mo === x.n, v = R.co ? x.r : x.c, w = v == null ? 0 : Math.min(50, Math.abs(v) / mx * 50), mau = v == null ? '' : R.co ? (v >= 0 ? 'm' : 'i') : v >= 0 ? 't' : 'g';
      return '<button type="button" class="dx-h" data-k="n-' + esc(x.n) + '" data-n="' + esc(x.n) + '" aria-expanded="' + mo + '"><b>' + esc(x.n) + '<i aria-hidden="true">' + (mo ? '▴' : '▾') + '</i></b><span class="' + cl(x.c, 1) + '">' + sg(x.c, 1) + '%</span><span class="th" aria-hidden="true">' + (mau ? '<i class="' + mau + '" style="' + (v >= 0 ? 'left' : 'right') + ':50%;width:' + Math.max(1, w).toFixed(1) + '%"></i>' : '') + '</span><small>' + (R.co ? x.r == null ? '–' : 'Tiền ' + sg(x.r) + '%' : x.up + '/' + x.cnt + ' tăng') + '</small></button>' + (mo ? bangMa(x, R.s) : '');
    }).join(''));
    var b = $('dxThem'); b.hidden = !!t || RONG.matches || n <= 7; b.textContent = st.du ? 'Thu gọn' : 'Xem đủ ' + n + ' ngành';
  }
  function veNgoai() {
    var k = window.knApi && window.knApi.get(); nut($('dxKn'), ky(k && k.per[1] && k.per[1].to).slice(0, 3), 'kn'); var P = k && k.per[st.kn], el = $('p-khoi-ngoai'); if (!P || P.net == null) { if (!k) el.hidden = true; return; } el.hidden = false;
    var A = k.days.slice(-20), ab = A.filter(function (d) { return d[3] != null; }).map(function (d) { return Math.abs(d[3]); }), mx = Math.max.apply(null, ab.concat(1));
    var hang = function (x) { return '<div><a href="/tra-cuu/?ma=' + esc(x[0]) + '">' + esc(x[0]) + '</a><span class="' + cl(x[2], 1) + '">' + sg(x[2], Math.abs(x[2]) < 10 ? 1 : 0) + '</span></div>'; }, ds = function (L) { return L && L.length ? L.slice(0, 5).map(hang).join('') : '<p>Chưa có số liệu.</p>'; };
    var thieu = (P.miss || []).length;
    ghi($('dxNg'), '<p class="dx-l ' + cl(P.net) + '">' + sg(P.net) + '<i>tỷ đồng</i></p><p class="dx-p">' + (P.net >= 0 ? 'Mua ròng ' : 'Bán ròng ') + (st.kn === 1 ? 'phiên ' + dmy(P.to) + (P.live ? ', tạm tính' : '') : st.kn + ' phiên, từ ' + dmy(P.from) + ' đến ' + dmy(P.to)) + (thieu ? '. Thiếu số ' + thieu + ' phiên, không tính vào tổng' : '') + '.</p>' +
      '<svg class="dx-c" viewBox="0 0 ' + A.length * 10 + ' 100" preserveAspectRatio="none" role="img" aria-label="Khối ngoại mua, bán ròng từng phiên">' + A.map(function (d, i) { if (d[3] == null) return ''; var h = Math.max(.8, Math.abs(d[3]) / mx * 48); return '<rect x="' + (i * 10 + 1.5) + '" width="7" y="' + (d[3] >= 0 ? 50 - h : 50).toFixed(1) + '" height="' + h.toFixed(1) + '" fill="' + (d[3] >= 0 ? '#10B981' : '#EF4444') + '" opacity="' + (d[0] >= P.from && d[0] <= P.to ? 1 : .35) + '"/>'; }).join('') + '</svg>' +
      '<div class="dx-t"><span>' + dmy(A[0][0]) + '</span><span>' + dmy(A[A.length - 1][0]) + '</span></div><div class="dx-2"><div><h3>Mua ròng nhiều</h3>' + ds(P.top.buy) + '</div><div><h3>Bán ròng nhiều</h3>' + ds(P.top.sell) + '</div></div>');
  }
  var X = function () { return window.DT_X || null; };
  function veTK() {
    var s = window.sfApi && window.sfApi.get(), x = X(), t = s && window.TK_SO ? window.TK_SO(s) : {}; if (!s) return;
    var c = x && x.duongGT(s.date), pc = function (r, chu) { if (r == null) return ''; var p = Math.round((r - 1) * 100); return '<span><b class="' + cl(p) + '">' + sg(p) + '%</b> so với ' + chu + '</span>'; };
    var h = '<p class="dx-l">' + so(s.total) + '<i>tỷ đồng</i></p><p class="dx-p">' + (pc(t.tb, s.cung ? 'mức thường có' : 'TB 20 phiên') + pc(t.truoc, 'phiên trước') || 'Phiên ' + dmy(s.date)) + (s.cung && t.tb != null ? '<span>Tính ở cùng thời điểm.</span>' : '') + '</p>';
    if (c && c.nay && c.nay.filter(function (v) { return v != null; }).length > 1) {
      var mx = Math.max.apply(null, c.nay.concat(c.tb || []).filter(function (v) { return v != null; })), n = c.M.length - 1, dg = function (V, m, w, g) { return '<polyline fill="none" stroke="' + m + '" stroke-width="' + w + '"' + (g ? ' stroke-dasharray="5 5"' : '') + ' vector-effect="non-scaling-stroke" stroke-linejoin="round" points="' + V.map(function (v, i) { return v == null ? '' : (i / n * 100).toFixed(1) + ',' + (98 - v / mx * 94).toFixed(1); }).join(' ') + '"/>'; };
      h += '<svg class="dx-c" viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="Giá trị khớp lệnh cộng dồn trong phiên so với mức thường có">' + (c.tb ? dg(c.tb, '#64748B', 2, 1) : '') + dg(c.nay, '#0E7490', 3) + '</svg><div class="dx-t"><span>' + c.M[0] + '</span><span>' + c.M[n] + '</span></div><p class="dx-g">Nét liền: phiên ' + dmy(s.date) + (c.tb ? '. Nét đứt: TB ' + c.so + ' phiên trước' : '') + '.</p>';
    }
    ghi($('dxTk'), h);
  }
  function veVM() {
    var x = X(), v = x && x.vm(); $('p-vi-mo').hidden = !v || !v.length; if (!v) return;
    ghi($('dxVm'), v.map(function (r, i) { return '<button type="button" data-k="v' + i + '" data-mo="' + r[2] + '"><span>' + r[0] + '</span><b>' + r[1] + '</b><i aria-hidden="true">›</i></button>'; }).join(''));
  }
  function veBa() {
    var M = window.smApi && window.smApi.get(), s = window.sfApi && window.sfApi.get(), k = window.knApi && window.knApi.get(), L = [], v = M && M.vni;
    if (v && v.length > 1) { var a = v[v.length - 1], p = (a / v[v.length - 2] - 1) * 100; L.push(['nganh', 'VN-Index', so(a, 2), sg(p, 2) + '%', cl(p, 2)]); }
    if (s) { var t = window.TK_SO ? window.TK_SO(s).tb : null, q = t == null ? null : Math.round((t - 1) * 100); L.push(['thanh-khoan', 'Thanh khoản', so(s.total) + '<i> tỷ</i>', q == null ? dmy(s.date) : q ? (q > 0 ? 'cao hơn ' : 'thấp hơn ') + so(q) + '%' : 'ngang mức thường', q ? cl(q) : '']); }
    if (k && k.per[1] && k.per[1].net != null) { var n = k.per[1].net; L.push(['khoi-ngoai', 'Khối ngoại', sg(n) + '<i> tỷ</i>', n >= 0 ? 'mua ròng' : 'bán ròng', cl(n)]); }
    ghi($('dxBa'), L.map(function (r) { return '<button type="button" data-k="' + r[0] + '"><small>' + r[1] + '</small><b>' + r[2] + '</b><em class="' + r[4] + '">' + r[3] + '</em></button>'; }).join(''));
  }
  function moTab() { nut($('dxTab'), TAB, 'tab'); TAB.forEach(function (t) { $('p-' + t[0]).classList.toggle('on', t[0] === st.tab); }); }
  function ve() { if (!(window.smApi && window.smApi.get()) && !(window.sfApi && window.sfApi.get())) return; box.hidden = false; moTab(); veBa(); veNganh(); veNgoai(); veTK(); veVM(); }
  // số từng mã (giá trị giao dịch, khối ngoại): chỉ tải khi khách mở một ngành
  var dang = false;
  function layMa() { var s = window.sfApi && window.sfApi.get(); if (!window.DT_LAY_MA || dang || !s) return; dang = true; window.DT_LAY_MA(s.date).then(function (r) { dang = false; if (r) { BG = r; BGd = s.date; veNganh(); } }, function () { dang = false; }); }

  function chon(k, dich) {
    st.tab = k; moTab(); dem('tab-' + k, 'xem ' + k); try { history.replaceState(null, '', location.pathname + (k === 'nganh' ? '' : '#' + k)); } catch (e) {}
    // thanh tab đang ghim nên đo từ đáy hàng 3 số chính
    var y = RONG.matches ? $('p-' + k).getBoundingClientRect().top : $('dxBa').getBoundingClientRect().bottom; if (dich || y < 58) window.scrollBy({ top: y - (RONG.matches ? 78 : 58), behavior: 'auto' });
  }
  // dùng cho đường dẫn #khoi-ngoai, #thanh-khoan, #nganh (assets/dong-tien.js gọi)
  window.DT_TAB = function (k) { if (!TAB.some(function (t) { return t[0] === k; })) return false; ve(); chon(k, true); return true; };
  $('dxTab').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) chon(b.dataset.k); });
  $('dxBa').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) chon(b.dataset.k, RONG.matches && b.dataset.k !== 'nganh'); });
  $('dxKy').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; st.ky = +b.dataset.k; if (st.ky <= 20) st.kn = st.ky; var c = D.querySelector('#smSeg [data-w="' + st.ky + '"]'); if (c) c.click(); veNganh(); veNgoai(); dem('ky-' + st.ky, 'xem ' + st.ky + ' phiên'); });
  $('dxKn').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { st.kn = +b.dataset.k; veNgoai(); } });
  $('dxLoc').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; st.loc = b.dataset.k; st.mo = st.tim = $('dxTim').value = ''; st.du = false; veNganh(); dem('loc-' + st.loc, 'lọc ' + st.loc); });
  $('dxThem').addEventListener('click', function () { st.du = !st.du; veNganh(); if (!st.du) $('p-nganh').scrollIntoView({ block: 'start' }); });
  $('dxTim').addEventListener('input', function () { var v = this.value.trim().toUpperCase().replace(/[^A-Z0-9]/g, ''); st.tim = v.length === 3 ? v : ''; veNganh(); if (st.tim) layMa(); });
  $('dxForm').addEventListener('submit', function (e) { e.preventDefault(); $('dxTim').blur(); });
  $('dxGt').addEventListener('click', function (e) { var b = e.target.closest('[data-ss]'); if (!b) return; $('dtCode').value = b.dataset.ss; $('dtForm').requestSubmit(); dem('so-sanh-ma', 'so sánh mã'); });
  $('dxDs').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.sao) { if (window.wlToggle) window.wlToggle(b.dataset.sao); veNganh(); return; }
    if (b.dataset.ct) { window.smApi.open(b.dataset.ct, ''); return; }
    if (b.dataset.n) { if (st.tim) { st.tim = $('dxTim').value = ''; st.mo = ''; } else st.mo = st.mo === b.dataset.n ? '' : b.dataset.n; veNganh(); if (st.mo) { layMa(); dem('mo-nganh', 'mở một ngành'); } }
  });
  box.addEventListener('click', function (e) {
    var b = e.target.closest('[data-mo]'); if (!b || !X()) return; var k = b.dataset.mo;
    if (k === 'khoi-ngoai') { var c = D.querySelector('#knSeg [data-n="' + st.kn + '"]'); if (c) c.click(); } X().mo(k, true);
  });
  ['sf-ready', 'kn-ready', 'sm-ready', 'dt-moi', 'dt-x'].forEach(function (e) { D.addEventListener(e, function () { ve(); if (e === 'dt-moi' && (st.mo || st.tim)) layMa(); }); });
  if (RONG.addEventListener) RONG.addEventListener('change', ve);
  window.addEventListener('storage', function (e) { if (e.key === 'wl') veNganh(); });
  ve();
})();
