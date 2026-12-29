/* Bổ sung cho trang Dữ liệu ngành (Ngân hàng, Chứng khoán):
   1) ô "Tìm mã" trên thanh đầu trang: tô sáng mã trong các bảng, nút xem riêng mã đó
   2) biểu đồ so sánh tự thêm cho các bảng chưa có biểu đồ */
(function () {
  'use strict';
  var D = document, BANK = !!D.getElementById('sel-scope');
  var CUR = '';
  var PAL = ['#22D3EE', '#6FB3FF', '#34D399', '#F87171', '#A98AF0', '#E8894A'];

  /* ---------- kiểu số: VN (1.234,5) hay EN (1,234.5) ---------- */
  var EN = null;
  function detect() {
    var t = (D.getElementById('content') || D.body).innerText || '';
    var en = (t.match(/\d,\d{3}\.\d/g) || []).length + (t.match(/\d\.\d{1,2}%/g) || []).length;
    var vi = (t.match(/\d\.\d{3},\d/g) || []).length + (t.match(/\d,\d{1,2}%/g) || []).length;
    EN = en > vi;
  }
  function num(s) {
    s = String(s || '').replace(/\s| /g, '').replace(/[−–]/g, '-').replace(/[%x×]|pp$/gi, '');
    if (!s || s === '-' || !/\d/.test(s)) return null;
    if (/[^0-9.,+\-]/.test(s)) return null;
    if (EN) s = s.replace(/,/g, '');
    else {
      if (/^[+\-]?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s) || /,/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
    }
    var v = parseFloat(s);
    return isFinite(v) ? v : null;
  }
  function fmt(v, unit) {
    if (v == null) return '–';
    var a = Math.abs(v), d = a >= 100 ? 0 : a >= 10 ? 1 : 2;
    var s = v.toLocaleString(EN ? 'en-US' : 'vi-VN', { maximumFractionDigits: d, minimumFractionDigits: 0 });
    return s + (unit || '');
  }
  function lbl(td) {
    var t = (td.innerText || td.textContent || '').trim().split(/\s+/)[0] || '';
    return t.replace(/[^\wÀ-ỹ\/&.-]/g, '');
  }
  function rowName(r) {
    for (var i = 0; i < Math.min(2, r.cells.length); i++) {
      var ts = (r.cells[i].innerText || r.cells[i].textContent || '').trim().split(/[\s·(),]+/);
      for (var j = 0; j < ts.length; j++) if (/^[A-Z][A-Z0-9]{2,4}$/.test(ts[j])) return ts[j];
      if (i === 0 && !/^\d+\.?$/.test(ts[0] || '')) break;
    }
    var full = (r.cells[0].innerText || r.cells[0].textContent || '').trim().replace(/\s+/g, ' ').replace(/^[\d.]+[\s.\-+]*(?=[^\d\s])/, '');
    return full.length > 34 ? full.slice(0, 32) + '…' : full;
  }
  function isTick(t) { return /^[A-Z][A-Z0-9]{2}$/.test(t); }
  function isTime(t) { return /^(19|20)\d\d(\s*(YTD|9T|6T|LK.*|Q[1-4]))?$/i.test(t) || /^Q[1-4][\/ ]?(\d\d|\d{4})$/i.test(t) || /^\d{4}(Q[1-4]|\/Q[1-4])$/i.test(t) || /^(Q[1-4]|9T|6T|FY)[\/ ]?\d{2,4}$/i.test(t); }

  /* ---------- đọc bảng ---------- */
  function readTable(tb) {
    var hr = tb.tHead && tb.tHead.rows.length ? tb.tHead.rows[tb.tHead.rows.length - 1] : tb.rows[0];
    if (!hr) return null;
    var heads = [].map.call(hr.cells, function (c) { return (c.innerText || c.textContent || '').trim().replace(/\s+/g, ' '); });
    var body = [].filter.call(tb.tBodies.length ? tb.tBodies[0].rows : [].slice.call(tb.rows, 1), function (r) { return r.cells.length === heads.length && r.offsetParent !== null; });
    if (body.length < 2 || heads.length < 2) return null;
    var rows = body.map(function (r) {
      return { el: r, name: rowName(r), full: (r.cells[0].innerText || '').trim().replace(/\s+/g, ' '), v: [].map.call(r.cells, function (c) { return num((c.innerText || c.textContent || '').trim()); }) };
    });
    return { heads: heads, rows: rows };
  }

  /* ---------- vẽ: thanh ngang ---------- */
  function bars(box, items, unit) {
    var all = items.length, more = box._more;
    if (!more && all > 10) items = items.slice(0, 10).concat(items.slice(10).filter(function (x) { return CUR && x.name.toUpperCase() === CUR; }));
    var mx = 0, mn = 0;
    items.forEach(function (x) { if (x.v != null) { mx = Math.max(mx, x.v); mn = Math.min(mn, x.v); } });
    var span = (mx - mn) || 1, z = -mn / span * 100;
    box.innerHTML = items.map(function (x) {
      var hit = CUR && x.name.toUpperCase() === CUR;
      var w = x.v == null ? 0 : Math.abs(x.v) / span * 100, l = x.v != null && x.v < 0 ? z - w : z;
      return '<div class="mt-b' + (hit ? ' hit' : '') + '"><span title="' + esc(x.full || x.name) + '">' + esc(x.name) + '</span><div class="mt-t">' +
        (mn < 0 ? '<u style="left:' + z + '%"></u>' : '') +
        '<i style="left:' + l + '%;width:' + Math.max(w, x.v ? .6 : 0) + '%;background:' + (x.v < 0 ? 'var(--mt-neg)' : hit ? 'var(--mt-cyan)' : 'var(--mt-bar)') + '"></i></div><b class="' + (x.v < 0 ? 'neg' : '') + '">' + fmt(x.v, unit) + '</b></div>';
    }).join('') + (all > 10 ? '<button type="button" class="mt-more">' + (more ? 'Thu gọn' : 'Xem đủ ' + all + ' dòng') + '</button>' : '');
    var mb = box.querySelector('.mt-more');
    if (mb) mb.onclick = function () { box._more = !box._more; if (box._redraw) box._redraw(); };
  }
  /* ---------- vẽ: đường (theo thời gian) ---------- */
  function lines(box, labels, ser, unit) {
    var W = Math.max(280, Math.round(box.clientWidth || 600)), H = W < 520 ? 190 : 210, pl = 56, pr = 12, pt = 10, pb = 24;
    var all = [];
    ser.forEach(function (s) { s.v.forEach(function (v) { if (v != null) all.push(v); }); });
    if (!all.length || labels.length < 2) { box.innerHTML = '<p class="mt-n">Chọn ít nhất một mã bên trên để so sánh.</p>'; return; }
    var mn = Math.min.apply(0, all.concat(0)), mx = Math.max.apply(0, all.concat(0));
    if (mx === mn) mx += 1;
    var raw = (mx - mn) / 4, mag = Math.pow(10, Math.floor(Math.log10(raw))), st = [1, 2, 2.5, 5, 10].map(function (k) { return k * mag; }).filter(function (k) { return k >= raw; })[0];
    mn = Math.floor(mn / st) * st; mx = Math.ceil(mx / st) * st;
    var n = labels.length, X = function (i) { return pl + i / (n - 1) * (W - pl - pr); }, Y = function (v) { return pt + (mx - v) / (mx - mn) * (H - pt - pb); };
    var g = '';
    for (var v = mn; v <= mx + st / 2; v += st) {
      var y = Y(v).toFixed(1);
      g += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y + '" y2="' + y + '" stroke="var(--mt-ln)"' + (Math.abs(v) < st / 2 ? ' stroke-width="1.6"' : '') + '/><text x="' + (pl - 6) + '" y="' + (+y + 4) + '" text-anchor="end" style="fill:var(--mt-mu);font-size:var(--fs-12)">' + fmt(v, unit) + '</text>';
    }
    labels.forEach(function (t, i) { g += '<text x="' + X(i).toFixed(1) + '" y="' + (H - 6) + '" text-anchor="' + (i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle') + '" style="fill:var(--mt-mu);font-size:var(--fs-12)">' + esc(t) + '</text>'; });
    var ln = ser.map(function (s) {
      var d = '', pen = false, dots = '';
      s.v.forEach(function (v, i) { if (v == null) { pen = false; return; } d += (pen ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1); pen = true; dots += '<circle cx="' + X(i).toFixed(1) + '" cy="' + Y(v).toFixed(1) + '" r="3" fill="' + s.c + '"/>'; });
      return '<path d="' + d + '" fill="none" stroke="' + s.c + '" stroke-width="' + (s.hit ? 3 : 2) + '" stroke-linejoin="round"/>' + dots;
    }).join('');
    box.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" height="' + H + '" role="img" aria-label="Biểu đồ so sánh">' + g + ln +
      '<line class="mt-x" y1="' + pt + '" y2="' + (H - pb) + '" stroke="var(--mt-ac)" visibility="hidden"/><rect x="' + pl + '" y="0" width="' + (W - pl - pr) + '" height="' + H + '" fill="transparent"/></svg><div class="mt-tip" hidden></div>';
    var sv = box.querySelector('svg'), tip = box.querySelector('.mt-tip'), vx = box.querySelector('.mt-x');
    function mv(e) {
      var r = sv.getBoundingClientRect(), px = (e.clientX - r.left) * W / r.width;
      var i = Math.max(0, Math.min(n - 1, Math.round((px - pl) / (W - pl - pr) * (n - 1)))), x = X(i);
      vx.setAttribute('x1', x); vx.setAttribute('x2', x); vx.setAttribute('visibility', 'visible');
      tip.innerHTML = '<b>' + esc(labels[i]) + '</b>' + ser.map(function (s) { return { s: s, v: s.v[i] }; }).filter(function (z) { return z.v != null; }).sort(function (a, b) { return b.v - a.v; })
        .map(function (z) { return '<div><i style="background:' + z.s.c + '"></i>' + esc(z.s.n) + ': <strong>' + fmt(z.v, unit) + '</strong></div>'; }).join('');
      tip.hidden = false;
      var tw = tip.offsetWidth, cx = x * r.width / W;
      tip.style.left = Math.max(0, Math.min(r.width - tw, cx > r.width / 2 ? cx - tw - 12 : cx + 12)) + 'px';
    }
    sv.addEventListener('pointermove', mv); sv.addEventListener('pointerdown', mv);
    sv.addEventListener('pointerleave', function () { tip.hidden = true; vx.setAttribute('visibility', 'hidden'); });
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function unitOf(h) { return /%/.test(h) ? '%' : ''; }

  /* ---------- gắn biểu đồ vào một bảng ---------- */
  function enhance(tb) {
    if (tb.dataset.mt) return;
    tb.dataset.mt = '1';
    var card = tb.closest('.card, .panel, section, .box') || tb.parentElement;
    /* bảng nằm cạnh biểu đồ có sẵn thì bỏ qua */
    var host = tb.parentElement, CH = 'svg, canvas, .bars, .bar-list, .hbar, .bar, .trk';
    for (var k = 0; k < 3 && host && host !== D.body; k++) {
      var ex = [].filter.call(host.querySelectorAll(CH), function (x) { return !tb.contains(x) && !x.closest('.mt-card') && x.offsetParent !== null; });
      if (ex.some(function (x) { return x.tagName === 'svg' || x.tagName === 'CANVAS'; }) || ex.length >= 5) return;
      host = host.parentElement;
    }
    var T = readTable(tb);
    if (!T) return;
    var heads = T.heads, rows = T.rows;
    var timeCols = heads.map(function (h, i) { return i > 0 && isTime(h) ? i : -1; }).filter(function (i) { return i > 0; });
    var tickCols = heads.map(function (h, i) { return i > 0 && isTick(h) ? i : -1; }).filter(function (i) { return i > 0; });
    var names = rows.map(function (r) { return r.name; });
    var uniq = names.filter(function (x, i) { return names.indexOf(x) === i; }).length;
    var rowTick = rows.filter(function (r) { return isTick(r.name); }).length >= rows.length * 0.6;
    var numCols0 = heads.map(function (h, i) { return i > 0 && rows.filter(function (r) { return r.v[i] != null; }).length >= rows.length * 0.6 ? i : -1; }).filter(function (i) { return i > 0; });
    var mode = timeCols.length >= 3 ? 'time' : (tickCols.length >= 4 && (!rowTick || numCols0.length < 2)) ? 'tick' : 'col';
    var bt = tb.tBodies.length ? tb.tBodies[0].innerText : '', nNum = (bt.match(/\d(?=[\s%x]|$)/gm) || []).length, nPct = (bt.match(/\d%/g) || []).length;
    var pctTbl = nPct > 0 && nPct >= (bt.match(/-?\d[\d.,]*%?/g) || []).length * 0.7;
    if (mode === 'col' && uniq < rows.length * 0.8) return;
    rows.forEach(function (r, i) { r.key = String(i); }); /* nhãn trùng lặp nhiều (VD: danh mục tự doanh) */
    var numCols = heads.map(function (h, i) { return i > 0 && rows.filter(function (r) { return r.v[i] != null; }).length >= rows.length * 0.6 ? i : -1; }).filter(function (i) { return i > 0; });
    if (mode === 'col' && !numCols.length) return;
    if (mode === 'tick') { rows = rows.filter(function (r) { return tickCols.some(function (i) { return r.v[i] != null; }); }); if (!rows.length) return; }

    var wrap = D.createElement('div');
    wrap.className = 'mt-card';
    var title = mode === 'time' ? 'Biểu đồ so sánh theo thời gian' : 'Biểu đồ so sánh';
    wrap.innerHTML = '<div class="mt-h"><b>' + title + '</b><span class="mt-ctl"></span><button type="button" class="mt-hide">Ẩn biểu đồ</button></div><div class="mt-ks"></div><div class="mt-c"></div>';
    var anchor = tb, a2 = tb.parentElement;
    for (var q = 0; q < 3 && a2 && a2 !== D.body; q++) { var cs = getComputedStyle(a2); if (/auto|scroll/.test(cs.overflowY + cs.overflowX) || /wrap/.test(a2.className)) anchor = a2; a2 = a2.parentElement; if (anchor !== tb) break; }
    anchor.before(wrap);
    var ctl = wrap.querySelector('.mt-ctl'), ks = wrap.querySelector('.mt-ks'), cbox = wrap.querySelector('.mt-c');
    var hidden = false;
    wrap.querySelector('.mt-hide').onclick = function () { hidden = !hidden; cbox.hidden = ks.hidden = ctl.hidden = hidden; this.textContent = hidden ? 'Hiện biểu đồ' : 'Ẩn biểu đồ'; };

    var sel = null, col = null, sortDesc = true;
    function draw() {
      if (mode === 'col') {
        var h = heads[col];
        var it = rows.map(function (r) { return { name: r.name, full: r.full, v: r.v[col] }; }).filter(function (x) { return x.v != null; });
        it.sort(function (a, b) { return sortDesc ? b.v - a.v : a.v - b.v; });
        bars(cbox, it, unitOf(h) || (pctTbl && it.every(function (x) { return Math.abs(x.v) < 1000; }) && /%/.test([].map.call(tb.tBodies[0].rows, function (r) { return r.cells[col] ? r.cells[col].innerText : ''; }).join('')) ? '%' : ''));
      } else if (mode === 'tick') {
        var r = rows[col], h2 = r.full;
        bars(cbox, tickCols.map(function (i) { return { name: heads[i], v: r.v[i] }; }).filter(function (x) { return x.v != null; }).sort(function (a, b) { return b.v - a.v; }), unitOf(h2));
      } else {
        var lastV = function (r) { for (var j = timeCols.length - 1; j >= 0; j--) if (r.v[timeCols[j]] != null) return r.v[timeCols[j]]; return null; };
        if (!sel) sel = rows.filter(function (r) { return lastV(r) != null; }).sort(function (a, b) { return lastV(b) - lastV(a); }).slice(0, 3).map(function (r) { return r.key; });
        var curRow = CUR ? rows.filter(function (r) { return r.name === CUR; })[0] : null;
        if (curRow && sel.indexOf(curRow.key) < 0) { sel.push(curRow.key); if (sel.length > 6) sel.shift(); }
        ks.innerHTML = rows.map(function (r) { var k = sel.indexOf(r.key); return '<button type="button" class="mt-k" data-k="' + r.key + '" aria-pressed="' + (k >= 0) + '"><i style="background:' + (k >= 0 ? PAL[k % PAL.length] : 'var(--mt-ln)') + '"></i>' + esc(r.name) + '</button>'; }).join('');
        var ser = sel.map(function (key, k) { var r = rows[+key]; return r ? { n: r.name, c: PAL[k % PAL.length], hit: r.name === CUR, v: timeCols.map(function (i) { return r.v[i]; }) } : null; }).filter(Boolean);
        lines(cbox, timeCols.map(function (i) { return heads[i]; }), ser, pctTbl ? '%' : '');
      }
    }
    if (mode === 'col') {
      var hi = tb.querySelector('th.on, th.sorted, th[aria-sort], th.act');
      var hiIdx = hi ? [].indexOf.call(hi.parentElement.cells, hi) : -1;
      col = numCols.indexOf(hiIdx) >= 0 ? hiIdx : numCols[0];
      ctl.innerHTML = '<label>Chỉ tiêu <select>' + numCols.map(function (i) { return '<option value="' + i + '"' + (i === col ? ' selected' : '') + '>' + esc(heads[i]) + '</option>'; }).join('') + '</select></label><button type="button" class="mt-s">Cao → thấp</button>';
      ctl.querySelector('select').onchange = function () { col = +this.value; draw(); };
      ctl.querySelector('.mt-s').onclick = function () { sortDesc = !sortDesc; this.textContent = sortDesc ? 'Cao → thấp' : 'Thấp → cao'; draw(); };
    } else if (mode === 'tick') {
      col = 0;
      ctl.innerHTML = '<label>Chỉ tiêu <select>' + rows.map(function (r, i) { return '<option value="' + i + '">' + esc(r.full) + '</option>'; }).join('') + '</select></label>';
      ctl.querySelector('select').onchange = function () { col = +this.value; draw(); };
    } else {
      ctl.innerHTML = '<small>Bấm mã bên dưới để thêm/bỏ (tối đa 6)</small>';
      ks.onclick = function (e) { var b = e.target.closest('.mt-k'); if (!b) return; var k = b.dataset.k, i = sel.indexOf(k); if (i >= 0) sel.splice(i, 1); else { sel.push(k); if (sel.length > 6) sel.shift(); } draw(); };
    }
    if (mode !== 'time') ks.remove();
    wrap._draw = draw; wrap._tb = tb; cbox._redraw = draw;
    draw();
    if ('ResizeObserver' in window && mode === 'time') { var w0 = 0; new ResizeObserver(function () { var w = cbox.clientWidth; if (w && Math.abs(w - w0) > 4) { w0 = w; draw(); } }).observe(cbox); }
  }

  /* ---------- quét bảng mới khi chuyển trang ---------- */
  var tmr = null;
  function scan() {
    clearTimeout(tmr);
    tmr = setTimeout(function () {
      if (EN === null) detect();
      var c = D.getElementById('content') || D.body;
      [].forEach.call(D.querySelectorAll('.mt-card'), function (w) { if (!w._tb || !w._tb.isConnected) w.remove(); });
      [].forEach.call(c.querySelectorAll('table:not([data-mt])'), function (tb) { if (tb.offsetParent !== null && !tb.closest('.mt-card')) try { enhance(tb); } catch (e) { } });
      if (CUR) mark(false);
    }, 250);
  }

  /* ---------- ô tìm mã ---------- */
  function mark(scroll) {
    var c = D.getElementById('content') || D.body, first = null, n = 0;
    [].forEach.call(c.querySelectorAll('tr.mt-hl'), function (r) { r.classList.remove('mt-hl'); });
    if (!CUR) return 0;
    [].forEach.call(c.querySelectorAll('tbody tr, table tr'), function (r) {
      if (r.offsetParent === null) return;
      var cells = [].slice.call(r.cells, 0, 3);
      if (r.cells.length && (rowName(r) === CUR || cells.some(function (td) { return lbl(td).toUpperCase() === CUR; }))) { r.classList.add('mt-hl'); n++; if (!first) first = r; }
    });
    [].forEach.call(c.querySelectorAll('.mt-card'), function (w) { if (w._draw) w._draw(); });
    if (scroll && first) first.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return n;
  }
  function addSearch() {
    var tbtn = D.getElementById('btn-theme');
    if (!tbtn || D.getElementById('mt-f')) return;
    var f = D.createElement('form');
    f.id = 'mt-f'; f.setAttribute('role', 'search'); f.autocomplete = 'off';
    f.innerHTML = '<input id="mt-q" maxlength="10" placeholder="Tìm mã, VD: ' + (BANK ? 'VCB' : 'SSI') + '" aria-label="Tìm mã trong bảng"><button type="submit">Tìm mã</button>';
    tbtn.parentElement.insertBefore(f, tbtn);
    var res = D.createElement('div');
    res.id = 'mt-r'; res.hidden = true;
    var top = tbtn.closest('header, .topbar, .bar') || tbtn.parentElement;
    top.after(res);
    f.onsubmit = function (e) {
      e.preventDefault();
      CUR = (D.getElementById('mt-q').value || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
      D.getElementById('mt-q').blur();
      if (!CUR) { mark(false); res.hidden = true; return; }
      var n = mark(true), act = '';
      if (BANK) {
        var ss = D.getElementById('sel-scope'), op = ss && [].filter.call(ss.options, function (o) { return o.value.toUpperCase() === CUR || (o.textContent || '').trim().toUpperCase().split(/[\s(·-]/)[0] === CUR; })[0];
        if (op) act += '<button type="button" data-a="scope" data-v="' + esc(op.value) + '">Xem riêng ' + CUR + ' (tất cả các trang)</button>';
        if (ss && ss.value && ss.selectedIndex > 0) act += '<button type="button" data-a="all">Về toàn ngành</button>';
      } else {
        var s1 = D.getElementById('sel');
        var has = s1 ? [].some.call(s1.options, function (o) { return o.value.toUpperCase() === CUR || (o.textContent || '').trim().toUpperCase() === CUR; }) : true;
        if (has) act += '<button type="button" data-a="one">Xem chi tiết ' + CUR + ' (mục Từng mã)</button>';
      }
      res.innerHTML = '<span>' + (n ? 'Đã tô sáng <b>' + CUR + '</b> ở ' + n + ' dòng trong trang này.' : 'Trang này chưa có <b>' + CUR + '</b>. Thử chuyển sang mục khác' + (act ? ' hoặc bấm nút bên cạnh.' : '.')) + '</span>' + act + '<button type="button" data-a="x" aria-label="Xoá tìm kiếm">✕</button>';
      res.hidden = false;
    };
    res.onclick = function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.a === 'x') { CUR = ''; D.getElementById('mt-q').value = ''; mark(false); res.hidden = true; return; }
      if (b.dataset.a === 'scope' || b.dataset.a === 'all') {
        var ss = D.getElementById('sel-scope'); ss.value = b.dataset.a === 'all' ? ss.options[0].value : b.dataset.v; ss.dispatchEvent(new Event('change', { bubbles: true }));
        setTimeout(function () { mark(true); }, 500); res.hidden = true; return;
      }
      if (b.dataset.a === 'one') {
        var it = [].filter.call(D.querySelectorAll('#views a, #views button, #views [data-v], #views li'), function (x) { return /Từng mã/i.test(x.textContent); })[0];
        if (it) it.click();
        setTimeout(function () {
          var s1 = D.getElementById('sel'); if (!s1) return;
          var op = [].filter.call(s1.options, function (o) { return o.value.toUpperCase() === CUR || (o.textContent || '').trim().toUpperCase() === CUR; })[0];
          if (op) { s1.value = op.value; s1.dispatchEvent(new Event('change', { bubbles: true })); }
          var c = D.getElementById('content'); if (c) c.scrollTop = 0;
        }, 200);
        res.hidden = true;
      }
    };
  }

  var css = D.createElement('style');
  css.textContent =
    ':root{--mt-mu:var(--mu,var(--muted,#9FAAC2));--mt-ln:var(--ln,var(--line,#2E2A2F));--mt-ac:var(--ac,var(--accent,#22D3EE));--mt-ac2:var(--ac2,var(--accent-soft,#163447));--mt-sf:var(--sf,var(--panel,#141215));--mt-p2:var(--p2,var(--panel-2,#18161A));--mt-neg:var(--neg,var(--bad,#F87171));--mt-bar:var(--bar,var(--accent,#22D3EE));--mt-cyan:#D97706}' +
    '#mt-f{display:flex;gap:var(--s-8);margin-left:auto;margin-right:6px}' +
    '#mt-f input{width:110px;background:var(--mt-sf);border:1px solid var(--mt-ac);color:var(--ink);border-radius:var(--r-8);padding:5px 10px;font:600 var(--fs-14) var(--f-ui,inherit);text-transform:uppercase;min-height:32px}' +
    '#mt-f input::placeholder{text-transform:none;font-weight:400;color:var(--mt-mu)}' +
    '#mt-f button{background:var(--mt-ac);color:var(--on-ac,#0B1220);border:0;border-radius:var(--r-8);padding:5px var(--s-12);font:700 var(--fs-14) var(--f-ui,inherit);cursor:pointer;min-height:32px;white-space:nowrap}' +
    '[data-theme="dark"] #mt-f button{color:#0B1220}' +
    '#mt-r{display:flex;flex-wrap:wrap;align-items:center;gap:var(--s-8);padding:8px var(--s-16);background:var(--mt-ac2);border-bottom:1px solid var(--mt-ln);font:var(--fs-14) var(--f-ui,inherit);color:var(--ink)}#mt-r[hidden]{display:none}' +
    '#mt-r span{flex:1 1 240px}#mt-r button{background:transparent;border:1px solid var(--mt-ac);color:var(--ink);border-radius:var(--r-8);padding:4px 10px;font:600 var(--fs-12) var(--f-ui,inherit);cursor:pointer;min-height:30px}' +
    'tr.mt-hl>td{background:var(--mt-ac2)!important;box-shadow:inset 0 1px 0 var(--mt-ac),inset 0 -1px 0 var(--mt-ac)}tr.mt-hl>td:first-child{box-shadow:inset 3px 0 0 var(--mt-ac),inset 0 1px 0 var(--mt-ac),inset 0 -1px 0 var(--mt-ac);font-weight:700}' +
    '.mt-card{background:var(--mt-sf);border:1px solid var(--mt-ln);border-top:2px solid var(--mt-ac);border-radius:3px;padding:8px var(--s-12) 10px;margin:0 0 10px;font:var(--fs-12) var(--f-ui,inherit);color:var(--ink)}' +
    '.mt-h{display:flex;flex-wrap:wrap;align-items:center;gap:var(--s-8) var(--s-12);margin-bottom:8px}.mt-h>b{font:700 var(--fs-12) var(--f-ui,inherit);letter-spacing:.06em;text-transform:uppercase;color:var(--mt-ac)}' +
    '.mt-ctl{display:flex;flex-wrap:wrap;gap:var(--s-8);align-items:center;flex:1}.mt-ctl small{color:var(--mt-mu)}.mt-ctl label{color:var(--mt-mu)}.mt-ctl select{margin-left:4px;background:var(--mt-p2);color:var(--ink);border:1px solid var(--mt-ln);border-radius:var(--r-8);padding:3px 6px;font:inherit;max-width:260px}' +
    '.mt-ctl button,.mt-hide{background:transparent;border:1px solid var(--mt-ln);color:var(--mt-mu);border-radius:var(--r-8);padding:3px 9px;font:inherit;cursor:pointer}.mt-hide{margin-left:auto}' +
    '.mt-b{display:grid;grid-template-columns:minmax(44px,max-content) minmax(0,1fr) 78px;gap:var(--s-12);align-items:center;padding:1px 0;line-height:1.35}.mt-more{display:block;margin:6px auto 0;background:transparent;border:1px solid var(--mt-ln);color:var(--mt-ac);border-radius:var(--r-8);padding:3px var(--s-12);font:600 var(--fs-12) var(--f-ui,inherit);cursor:pointer}.mt-b span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:140px;font-weight:600}' +
    '.mt-b b{text-align:right;font-weight:500;font-family:var(--f-mono,inherit)}.mt-b b.neg{color:var(--mt-neg)}.mt-b.hit span,.mt-b.hit b{color:var(--mt-cyan);font-weight:800}' +
    '.mt-t{position:relative;height:10px}.mt-t i{position:absolute;top:0;bottom:0;border-radius:2px}.mt-t u{position:absolute;top:-2px;bottom:-2px;width:1px;background:var(--mt-mu)}' +
    '.mt-ks{display:flex;flex-wrap:wrap;gap:var(--s-4);margin-bottom:8px}.mt-k{display:inline-flex;align-items:center;gap:var(--s-4);background:transparent;border:1px solid var(--mt-ln);color:var(--mt-mu);border-radius:var(--r-tron);padding:2px 9px;font:600 var(--fs-12) var(--f-ui,inherit);cursor:pointer;min-height:26px}' +
    '.mt-k i{width:8px;height:8px;border-radius:50%}.mt-card .mt-k[aria-pressed="true"]{color:var(--ink);border-color:var(--mt-mu);background:var(--mt-p2)}' +
    '.mt-c{position:relative}.mt-c svg{display:block;width:100%;overflow:visible}.mt-card .mt-c svg text{fill:var(--mt-mu)!important;font-size:var(--fs-12)!important;opacity:1!important}.mt-n{color:var(--mt-mu);text-align:center;padding:var(--s-24) 0}' +
    '.mt-tip{position:absolute;top:4px;pointer-events:none;background:var(--mt-sf);border:1px solid var(--mt-ac);border-radius:var(--r-8);padding:6px 9px;line-height:1.5;white-space:nowrap;z-index:5;box-shadow:0 4px 14px rgba(0,0,0,.3)}.mt-tip b{color:var(--mt-ac)}.mt-tip i{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:5px}' +
    '@media(max-width:600px){#mt-f input{width:96px}#mt-f{margin-left:0}.mt-b{grid-template-columns:minmax(40px,max-content) minmax(0,1fr) 64px;gap:var(--s-8)}}';
  D.head.appendChild(css);

  function start() {
    addSearch();
    scan();
    new MutationObserver(function (ms) {
      if (ms.some(function (m) { return [].some.call(m.addedNodes, function (n) { return n.nodeType === 1 && !(n.closest && n.closest('.mt-card,#mt-r,#mt-f')) && (n.tagName === 'TABLE' || (n.querySelector && n.querySelector('table'))); }); })) scan();
    }).observe(D.getElementById('content') || D.body, { childList: true, subtree: true });
    D.addEventListener('click', function (e) { if (e.target.closest('th, .seg button, nav, #views')) scan(); }, true);
  }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', start); else start();
})();
