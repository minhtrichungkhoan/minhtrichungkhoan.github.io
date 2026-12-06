/* Tổng quan & tra cứu — trang Dữ liệu ngành.
   Đọc data/nganh/<ngành>.json (tạo bằng scripts/nganh/build_nganh.mjs).
   - Số liệu toàn ngành
   - Hồ sơ một mã: từng chỉ tiêu, xếp hạng, so với trung vị hoặc một mã khác
   - Bảng so sánh tất cả các mã theo nhóm chỉ tiêu, bấm cột để sắp xếp */
(function () {
  'use strict';
  var D = document, root = D.getElementById('ov');
  if (!root) return;
  var SRC = root.getAttribute('data-src');
  var J = null, P = 'ytd', TAB = null, GRP = '', SORT = null, ASC = false, CODE = null, VS = '';
  var BANK = false, DIV = 1, UNIT = 'tỷ';

  var nf = function (x, d) { return x.toLocaleString('vi-VN', { minimumFractionDigits: d, maximumFractionDigits: d }); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  function fv(m, x, long) {
    if (x == null || !isFinite(x)) return '–';
    if (m.fmt === 'bn') { var v = x / DIV, a = Math.abs(v); return nf(v, a >= 100 ? 0 : a >= 10 ? 1 : DIV > 1 ? 1 : 0) + (long ? ' ' + UNIT : ''); }
    if (m.fmt === 'pct1') return nf(x * 100, 1) + '%';
    if (m.fmt === 'pct2') return nf(x * 100, 2) + '%';
    if (m.fmt === 'x') return nf(x, Math.abs(x) >= 10 ? 1 : 2) + 'x';
    if (m.fmt === 'vnd') return nf(x, 0);
    return nf(x, 1);
  }
  function fchg(m, c) { // thay đổi so cùng kỳ
    if (c == null || !isFinite(c)) return '';
    var s = c > 0 ? '+' : '';
    if (m.kind === 'item' || m.fmt === 'x' || m.fmt === 'vnd') return s + nf(c * 100, 1) + '%';
    if (m.kind === 'growth') return '';
    return s + nf(c * 100, 2) + ' điểm %';
  }
  var cls = function (x, dir) { if (x == null || !dir) return 'nt'; return x * dir > 0 ? 'up' : x * dir < 0 ? 'dn' : 'nt'; };
  var per = function () { return J.periods[P]; };
  var cos = function () { return J.cos.filter(function (c) { return !GRP || c.g === GRP; }); };
  var val = function (id, k) { var a = per().v[id] && per().v[id][k]; return a ? a[0] : null; };
  var chg = function (id, k) { var a = per().v[id] && per().v[id][k]; return a ? a[1] : null; };
  var mOf = function (k) { return J.metrics.filter(function (m) { return m.k === k; })[0]; };
  var gname = function (g) { var x = J.groups.filter(function (a) { return a[0] === g; })[0]; return x ? x[1] : g; };
  var color = function (id) { return (J.color && J.color[id]) || '#22D3EE'; };
  function median(a) { a = a.filter(function (x) { return x != null && isFinite(x); }).sort(function (x, y) { return x - y; }); var n = a.length; if (!n) return null; return n % 2 ? a[n >> 1] : (a[n / 2 - 1] + a[n / 2]) / 2; }
  function stats(k, list) {
    var vs = (list || J.cos).map(function (c) { return { id: c.id, v: val(c.id, k) }; }).filter(function (x) { return x.v != null && isFinite(x.v); });
    var m = mOf(k), dir = m.dir || 1;
    var s = vs.slice().sort(function (a, b) { return (b.v - a.v) * dir; });
    var mn = Math.min.apply(null, vs.map(function (x) { return x.v; })), mx = Math.max.apply(null, vs.map(function (x) { return x.v; }));
    return { sorted: s, n: s.length, med: median(vs.map(function (x) { return x.v; })), min: mn, max: mx };
  }
  function rankOf(id, st) { for (var i = 0; i < st.sorted.length; i++) if (st.sorted[i].id === id) return i + 1; return null; }
  function pos(v, st) { // vị trí trên thanh, theo thứ hạng (0 = kém nhất, 1 = tốt nhất)
    if (v == null || st.n < 2) return null;
    var below = 0; st.sorted.forEach(function (x) { if (x.v < v) below++; });
    var p = below / (st.n - 1);
    return p;
  }

  /* ---------- khung ---------- */
  root.innerHTML = '<div class="ov"><div class="empty">Đang tải số liệu…</div></div>';
  fetch(SRC, { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (j) {
    J = j; BANK = /Ngân hàng/.test(j.name);
    if (BANK) { DIV = 1000; UNIT = 'nghìn tỷ'; }
    P = j.periods.ytd ? 'ytd' : 'q';
    TAB = j.tabs[0][0];
    var q = new URLSearchParams(location.search).get('ma');
    if (q && j.cos.some(function (c) { return c.id === q.toUpperCase(); })) CODE = q.toUpperCase();
    build();
    // định giá theo giá gần nhất (tệp giá DNSE trên web, cập nhật 15 phút/lần trong phiên)
    if (j.lv) fetch('/data/live.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (L) { if (L && L.st) { applyLive(L); render(); } }).catch(function () {});
  }).catch(function () { root.innerHTML = '<div class="ov"><div class="empty">Không tải được số liệu. Vui lòng tải lại trang.</div></div>'; });

  function build() {
    var pseg = Object.keys(J.periods).length > 1
      ? '<div class="seg" id="ovP">' + [['ytd', 'Lũy kế ' + J.periods.ytd.label.replace(/ lũy kế đến /, ' đến ')], ['q', 'Quý ' + J.periods.q.short]].map(function (x) { return '<button type="button" data-p="' + x[0] + '" aria-pressed="' + (P === x[0]) + '">' + esc(x[1]) + '</button>'; }).join('') + '</div>' : '';
    root.firstChild.innerHTML =
      '<div class="ov-top"><h1>' + esc(J.name) + ': tổng quan và tra cứu mã<small id="ovSub"></small></h1>' +
      '<div class="ov-ctl">' + pseg + '<form class="srch" id="ovF" autocomplete="off"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg><input id="ovQ" placeholder="Tra mã, VD: ' + J.cos[0].id + '" aria-label="Tra mã" maxlength="6"><div class="sg" id="ovS" hidden></div></form></div></div>' +
      '<h2 class="ov-sec">Toàn ngành</h2><div class="kpis" id="ovK"></div>' +
      '<div class="card2 pf" id="ovPf" hidden></div>' +
      '<div class="cmp-h"><h2>So sánh các ' + (BANK ? 'ngân hàng' : 'công ty chứng khoán') + '</h2><div class="flt" id="ovG"></div></div>' +
      '<div class="tabs" id="ovT"></div><div class="tw"><table class="cmpt" id="ovTb"></table></div>' +
      '<p class="note" id="ovN"></p>';
    var pb = D.getElementById('ovP');
    if (pb) pb.onclick = function (e) { var b = e.target.closest('button'); if (!b) return; P = b.dataset.p; [].forEach.call(pb.children, function (x) { x.setAttribute('aria-pressed', x === b); }); render(); };
    D.getElementById('ovG').innerHTML = [['', 'Tất cả (' + J.cos.length + ')']].concat(J.groups.map(function (g) { return [g[0], g[1] + ' (' + J.cos.filter(function (c) { return c.g === g[0]; }).length + ')']; }))
      .map(function (g) { return '<button type="button" data-g="' + esc(g[0]) + '" aria-pressed="' + (GRP === g[0]) + '">' + esc(g[1]) + '</button>'; }).join('');
    D.getElementById('ovG').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; GRP = b.dataset.g; [].forEach.call(this.children, function (x) { x.setAttribute('aria-pressed', x === b); }); table(); };
    D.getElementById('ovT').innerHTML = J.tabs.map(function (t) { return '<button type="button" data-t="' + t[0] + '" aria-pressed="' + (TAB === t[0]) + '">' + esc(t[1]) + '</button>'; }).join('');
    D.getElementById('ovT').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; TAB = b.dataset.t; SORT = null; [].forEach.call(this.children, function (x) { x.setAttribute('aria-pressed', x === b); }); table(); };
    search();
    render();
  }
  var LIVE_AT = '';
  function applyLive(L) {
    var cS = 0, tS = 0, bS = 0, cT = 0, cB = 0, dMax = '';
    var vals = {};
    J.cos.forEach(function (c) {
      var a = L.st[c.id], lv = J.lv[c.id] || {};
      if (!a || !a.length) return;
      var b = a[a.length - 1], px = b[4], cap = px && lv.sh ? px * lv.sh / 1e9 : null;
      if (b[0] > dMax) dMax = b[0];
      vals[c.id] = { px: px, capL: cap, peL: cap && lv.ttm > 0 ? cap / lv.ttm : null, pbL: cap && lv.bv > 0 ? cap / lv.bv : null };
      if (cap) { cS += cap; if (lv.ttm != null) { cT += cap; tS += lv.ttm; } if (lv.bv) { cB += cap; bS += lv.bv; } }
    });
    Object.keys(J.periods).forEach(function (p) {
      var P = J.periods[p];
      Object.keys(vals).forEach(function (id) { if (!P.v[id]) P.v[id] = {}; ['px', 'capL', 'peL', 'pbL'].forEach(function (k) { P.v[id][k] = [vals[id][k], null]; }); });
      P.ind.px = [null, null]; P.ind.capL = [cS || null, null]; P.ind.peL = [tS > 0 ? cT / tS : null, null]; P.ind.pbL = [bS > 0 ? cB / bS : null, null];
    });
    var u = L.updated ? new Date((L.updated + 7 * 3600) * 1000).toISOString() : '';
    LIVE_AT = dMax ? dMax.split('-').reverse().join('/') + (u && u.slice(0, 10) === dMax ? ' lúc ' + u.slice(11, 16) : '') : '';
  }
  function render() {
    D.getElementById('ovSub').textContent = 'Kỳ số liệu: ' + per().label + ' · đơn vị ' + (BANK ? 'nghìn tỷ đồng' : 'tỷ đồng') + ' (trừ tỷ lệ)';
    kpis(); profile(); table();
    D.getElementById('ovN').textContent = per().basis + '. Bấm tên cột để sắp xếp, bấm một dòng để xem hồ sơ mã đó.' +
      (J.lvNote ? ' Định giá theo giá ' + (LIVE_AT ? 'ngày ' + LIVE_AT : 'gần nhất') + ' (cập nhật 15 phút/lần trong giờ giao dịch); ' + J.lvNote + '.' : '');
  }

  /* ---------- số liệu toàn ngành ---------- */
  function kpis() {
    D.getElementById('ovK').innerHTML = J.kpi.map(function (k) {
      var m = mOf(k), a = per().ind[k] || [null, null], c = a[1];
      var v = fv(m, a[0]), u = '';
      if (m.fmt === 'bn') u = '<u>' + UNIT + '</u>';
      var cc = c == null ? '' : '<em class="' + cls(c, m.kind === 'item' ? 1 : m.dir) + '">' + fchg(m, c) + ' so cùng kỳ</em>';
      return '<div class="kp"><small>' + esc(m.label) + '</small><b>' + v + u + '</b>' + cc + '</div>';
    }).join('');
  }

  /* ---------- tra mã ---------- */
  function search() {
    var inp = D.getElementById('ovQ'), box = D.getElementById('ovS'), cur = -1, items = [];
    function show() {
      var q = inp.value.trim().toUpperCase();
      items = J.cos.filter(function (c) { return !q || c.id.indexOf(q) === 0; });
      if (!items.length) { box.hidden = true; return; }
      cur = -1;
      box.innerHTML = items.map(function (c) { return '<button type="button" data-c="' + c.id + '"><i class="dot" style="background:' + color(c.id) + '"></i><b>' + c.id + '</b><span>' + esc(gname(c.g)) + '</span></button>'; }).join('');
      box.hidden = false;
    }
    inp.addEventListener('input', show); inp.addEventListener('focus', show);
    inp.addEventListener('keydown', function (e) {
      if (box.hidden) return; var bs = box.children;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); cur = (cur + (e.key === 'ArrowDown' ? 1 : -1) + bs.length) % bs.length; [].forEach.call(bs, function (x, i) { x.classList.toggle('on', i === cur); }); bs[cur].scrollIntoView({ block: 'nearest' }); }
      else if (e.key === 'Escape') box.hidden = true;
    });
    box.addEventListener('mousedown', function (e) { e.preventDefault(); });
    box.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) pick(b.dataset.c); });
    D.getElementById('ovF').addEventListener('submit', function (e) {
      e.preventDefault();
      var q = inp.value.trim().toUpperCase(), hit = cur >= 0 && items[cur] ? items[cur].id : (J.cos.filter(function (c) { return c.id === q; })[0] || items[0] || {}).id;
      if (hit) pick(hit);
    });
    D.addEventListener('click', function (e) { if (!e.target.closest('.srch')) box.hidden = true; });
    function pick(id) { inp.value = ''; box.hidden = true; inp.blur(); select(id, true); }
  }
  function select(id, scroll) {
    CODE = id; if (VS === id) VS = '';
    try { history.replaceState(null, '', location.pathname + (id ? '?ma=' + id : '') + location.hash); } catch (e) {}
    profile(); table();
    if (scroll && id) D.getElementById('ovPf').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* ---------- hồ sơ mã ---------- */
  function spark(arr, labels) {
    var pts = arr.map(function (v, i) { return { v: v, i: i }; }).filter(function (p) { return p.v != null; });
    if (pts.length < 2) return '';
    var W = 520, H = 90, pad = 18, mn = Math.min(0, Math.min.apply(null, pts.map(function (p) { return p.v; }))), mx = Math.max.apply(null, pts.map(function (p) { return p.v; }));
    var bw = (W - 10) / arr.length;
    var y = function (v) { return (H - pad) - (mx > mn ? (v - mn) / (mx - mn) : .5) * (H - pad - 14); };
    var y0 = y(0);
    var bars = pts.map(function (p) {
      var x = 5 + p.i * bw + bw * .18, w = bw * .64, yy = y(p.v), last = p.i === arr.length - 1;
      return '<rect x="' + x.toFixed(1) + '" y="' + Math.min(yy, y0).toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + Math.max(1, Math.abs(y0 - yy)).toFixed(1) + '" rx="3" fill="' + (p.v < 0 ? '#F87171' : last ? '#FBBF24' : 'rgba(34,211,238,.55)') + '"><title>' + labels[p.i] + ': ' + nf(p.v, 0) + ' tỷ</title></rect>' +
        (last || p.i === 0 ? '<text x="' + (x + w / 2).toFixed(1) + '" y="' + (Math.min(yy, y0) - 4).toFixed(1) + '" text-anchor="middle" font-size="11" fill="#C3CCDD">' + nf(p.v, 0) + '</text>' : '');
    }).join('');
    var lab = labels.map(function (l, i) { return '<text x="' + (5 + i * bw + bw / 2).toFixed(1) + '" y="' + (H - 3) + '" text-anchor="middle" font-size="10.5" fill="#8592AD">' + l + '</text>'; }).join('');
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;max-width:' + W + 'px;height:auto;display:block" role="img" aria-label="' + esc(J.spark.title) + '">' + bars + lab + '</svg>';
  }
  function profile() {
    var el = D.getElementById('ovPf');
    if (!CODE) { el.hidden = true; return; }
    var c = J.cos.filter(function (x) { return x.id === CODE; })[0]; if (!c) { el.hidden = true; return; }
    var all = J.cos, n = all.length;
    var head = function (k) { var m = mOf(k); return m ? m : null; };
    // tóm tắt một câu
    var sumK = BANK ? ['pbt', 'roe', 'nim', 'npl'] : ['pbt', 'roe', 'no'];
    var sum = sumK.map(function (k) {
      var m = head(k), st = stats(k, all), r = rankOf(CODE, st);
      return esc(m.label.replace(/ \(.*\)/, '')) + ' <b>' + fv(m, val(CODE, k), true) + '</b>' + (r ? ' (thứ ' + r + '/' + st.n + ')' : '');
    }).join(' · ');
    var opts = '<option value="">Trung vị ngành</option>' + all.filter(function (x) { return x.id !== CODE; }).map(function (x) { return '<option value="' + x.id + '"' + (VS === x.id ? ' selected' : '') + '>' + x.id + '</option>'; }).join('');
    var sp = J.spark.v[CODE] || [];
    var html = '<div class="pf-h"><div class="pf-code"><i class="dot" style="background:' + color(CODE) + '"></i>' + CODE + '</div><div class="pf-g">' + esc(gname(c.g)) + ' · ' + esc(per().label) + '</div>' +
      '<div class="pf-x">So sánh với <select id="ovVs" aria-label="So sánh với">' + opts + '</select><button type="button" class="cl" id="ovCl">Đóng ✕</button></div></div>' +
      '<div class="pf-sum">' + sum + '</div>' +
      (sp.length ? '<div class="pf-sp"><div class="spk">' + spark(sp, J.spark.labels) + '</div><small>' + esc(J.spark.title) + '</small></div>' : '') +
      '<div class="pf-grid">' + J.tabs.map(function (t) {
        var ms = J.metrics.filter(function (m) { return m.tab === t[0]; });
        return '<div class="pg"><h3>' + esc(t[1]) + '</h3>' + ms.map(function (m) {
          var v = val(CODE, m.k), st = stats(m.k, all), r = rankOf(CODE, st);
          var ref = VS ? val(VS, m.k) : st.med;
          var ch = chg(CODE, m.k), chs = fchg(m, ch);
          var dir = m.dir, fl = function (x) { return x == null ? null : dir < 0 ? 1 - x : x; };
          var p = fl(pos(v, st)), po = fl(pos(ref, st));
          var track = p == null ? '' : '<div class="trk' + (dir ? '' : ' n') + '">' + (VS ? '' : '<s></s>') + (VS && po != null ? '<i class="o" style="left:' + (po * 100).toFixed(1) + '%"></i>' : '') + '<i style="left:' + (p * 100).toFixed(1) + '%"></i></div>';
          var cmpCls = v == null || ref == null || !dir ? '' : (v - ref) * dir > 0 ? 'up' : (v - ref) * dir < 0 ? 'dn' : '';
          return '<div class="pr"><span class="l" title="' + esc(m.label + (m.desc ? ' — ' + m.desc : '')) + '">' + esc(m.label) + '</span>' +
            '<span class="v ' + cmpCls + '">' + fv(m, v) + '</span><span class="c" title="' + (VS ? 'Giá trị của ' + VS : 'Trung vị ngành') + '">' + (VS ? VS + ' ' : 'TV ') + fv(m, ref) + '</span>' +
            '<div class="rk">' + track + '<em>' + (r ? 'hạng ' + r + '/' + st.n : '') + (chs ? ' · ' + chs : '') + '</em></div></div>';
        }).join('') + '</div>';
      }).join('') + '</div>' +
      '<div class="lg2"><span><i class="dot" style="background:#FBBF24"></i>' + CODE + '</span>' + (VS ? '<span><i class="dot" style="background:#6FB3FF"></i>' + VS + '</span>' : '<span><i style="display:inline-block;width:2px;height:10px;background:rgba(241,245,249,.6)"></i>Giữa thanh: trung vị ngành</span>') +
      '<span>Thanh màu: bên phải (xanh) là tốt hơn, bên trái (đỏ) là kém hơn; thanh xám là chỉ tiêu quy mô, không xếp tốt/xấu</span><span>Hạng: 1 là tốt nhất (hoặc lớn nhất với chỉ tiêu quy mô)</span><span>% sau hạng: thay đổi so với cùng kỳ năm trước</span></div>';
    el.innerHTML = html; el.hidden = false;
    D.getElementById('ovVs').onchange = function () { VS = this.value; profile(); };
    D.getElementById('ovCl').onclick = function () { select(null); };
  }

  /* ---------- bảng so sánh ---------- */
  function table() {
    var ms = J.metrics.filter(function (m) { return m.tab === TAB; });
    var list = cos();
    if (!SORT || !ms.some(function (m) { return m.k === SORT; })) { SORT = ms[0].k; ASC = ms[0].dir < 0; }
    var rows = list.map(function (c) { return { c: c, v: val(c.id, SORT) }; });
    rows.sort(function (a, b) { if (a.v == null) return 1; if (b.v == null) return -1; return ASC ? a.v - b.v : b.v - a.v; });
    var sts = {}; ms.forEach(function (m) { sts[m.k] = stats(m.k, list); });
    var th = '<thead><tr><th>Mã</th>' + ms.map(function (m) { return '<th data-k="' + m.k + '" class="' + (SORT === m.k ? 's' + (ASC ? ' asc' : '') : '') + '" title="' + esc(m.desc || m.label) + '">' + esc(m.label) + (m.fmt === 'bn' ? '<br><small style="font-weight:500;color:#8592AD">' + UNIT + '</small>' : '') + '</th>'; }).join('') + '</tr></thead>';
    var cell = function (m, v, isAgg) {
      var s = fv(m, v);
      if (isAgg || v == null) return '<td>' + s + '</td>';
      var st = sts[m.k];
      if (m.fmt === 'bn') {
        var mx = Math.max(Math.abs(st.max), Math.abs(st.min)) || 1;
        return '<td><span class="cl2">' + s + '<span class="br' + (v < 0 ? ' ng' : '') + '" style="width:' + Math.max(2, Math.abs(v) / mx * 100).toFixed(0) + '%"></span></span></td>';
      }
      if (m.dir && st.n > 2) {
        var p = pos(v, st), g = (m.dir > 0 ? p : 1 - p) - .5, a = Math.min(.32, Math.abs(g) * .6);
        var bg = g > 0 ? 'rgba(52,211,153,' + a.toFixed(2) + ')' : 'rgba(248,113,113,' + a.toFixed(2) + ')';
        return '<td><span class="hg" style="background:' + bg + '">' + s + '</span></td>';
      }
      return '<td>' + s + '</td>';
    };
    var agg = '<tr class="agg"><td>Toàn ngành</td>' + ms.map(function (m) { var a = per().ind[m.k]; return cell(m, a ? a[0] : null, true); }).join('') + '</tr>' +
      '<tr class="agg m"><td>Trung vị' + (GRP ? ' nhóm' : '') + '</td>' + ms.map(function (m) { return cell(m, sts[m.k].med, true); }).join('') + '</tr>';
    var body = rows.map(function (r, i) {
      return '<tr data-c="' + r.c.id + '"' + (r.c.id === CODE ? ' class="sel"' : '') + '><td><span class="rn">' + (r.v == null ? '' : i + 1) + '</span>' + r.c.id + '<small>' + esc(gname(r.c.g)) + '</small></td>' + ms.map(function (m) { return cell(m, val(r.c.id, m.k)); }).join('') + '</tr>';
    }).join('');
    var tb = D.getElementById('ovTb');
    tb.innerHTML = th + '<tbody>' + agg + body + '</tbody>';
    tb.querySelector('thead').onclick = function (e) { var h = e.target.closest('th[data-k]'); if (!h) return; if (SORT === h.dataset.k) ASC = !ASC; else { SORT = h.dataset.k; ASC = mOf(SORT).dir < 0; } table(); };
    tb.querySelector('tbody').onclick = function (e) { var r = e.target.closest('tr[data-c]'); if (r) select(r.dataset.c === CODE ? CODE : r.dataset.c, true); };
  }
})();
