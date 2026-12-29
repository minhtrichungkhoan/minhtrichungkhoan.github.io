/* Giá trong phiên: nền là data/live.json (GitHub Actions lấy từ DNSE), trong phiên ghép giá mới nhất từ bảng giá VPS (assets/vps.js)
   1) Dải "Thị trường trực tiếp": VN-Index, VN30, UPCoM-Index, HĐTL VN30F1M
   2) Mục tra cứu mã: cập nhật nến phiên hôm nay, giá, % thay đổi, khối lượng
   3) Danh mục theo dõi (ngôi sao): giá + % trực tiếp
   Trong giờ giao dịch trang tự lấy lại mỗi 60 giây.
   Nếu chưa có data/live.json, trang giữ nguyên số liệu cuối ngày như trước. */
(function () {
  'use strict';
  var REFRESH = 60000;
  var IDX = [
    ['VNINDEX', 'VN-Index', 'index'],
    ['VN30', 'VN30', 'index'],
    ['UPCOM', 'UPCoM-Index', 'index'],
    ['VN30F1M', 'HĐTL VN30F1M', 'derivative']
  ];
  var D = document;

  /* ---------- thời gian theo giờ Việt Nam ---------- */
  var nowS = function () { return Math.floor(Date.now() / 1000); };
  var vn = function (sec) { return new Date((sec + 7 * 3600) * 1000); }; // đọc bằng getUTC*
  var vnDate = function (sec) { return vn(sec).toISOString().slice(0, 10); };
  var vnHM = function (sec) { var d = vn(sec); return ('0' + d.getUTCHours()).slice(-2) + ':' + ('0' + d.getUTCMinutes()).slice(-2); };
  var dmy = function (iso) { return iso.slice(8, 10) + '/' + iso.slice(5, 7); };
  var inSession = function () {
    var d = vn(nowS()), wd = d.getUTCDay(), m = d.getUTCHours() * 60 + d.getUTCMinutes();
    return wd >= 1 && wd <= 5 && m >= 535 && m <= 905; // 8h55 – 15h05
  };

  /* ---------- đọc data/live.json (máy chủ GitHub lấy từ DNSE trong phiên) ---------- */
  var LIVE = null, liveP = null, liveAt = 0;
  function loadLive(force) {
    if (liveP && !force && Date.now() - liveAt < 15000) return liveP;
    liveAt = Date.now();
    liveP = fetch('/data/live.json?t=' + Math.floor(Date.now() / 30000), { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (j) { return window.GIA_VPS ? window.GIA_VPS.chiSo(j) : j; })
      .then(function (j) { if (j && j.updated) LIVE = j; return LIVE; })
      .catch(function (e) { console.warn('[live] live.json', e && e.message); return LIVE; });
    return liveP;
  }
  /* nến ngày của một mã: [{d,o,h,l,c,v}] (giá đồng) */
  function daily(code) {
    return loadLive().then(function (j) { return window.GIA_VPS ? window.GIA_VPS.ma(j, [code]) : j; }).then(function (j) {
      var a = j && j.st && j.st[code];
      return (a || []).map(function (b) { return { d: b[0], o: b[1], h: b[2], l: b[3], c: b[4], v: b[5] }; });
    });
  }

  /* giá mới nhất của nhiều mã: { MÃ: giá } (dùng cho bảng xếp hạng, bộ lọc) */
  window.GIA_NAY = function (codes) {
    return loadLive().then(function (j) { return window.GIA_VPS ? window.GIA_VPS.ma(j, codes) : j; }).then(function (j) {
      var o = {}; codes.forEach(function (c) { var a = j && j.st && j.st[c]; if (a && a.length) o[c] = a[a.length - 1][4]; }); return o;
    });
  };

  var fmtI = function (v) { return v == null ? '–' : v.toLocaleString('vi-VN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
  var fmtP0 = function (v) { return v == null ? '–' : Math.round(v).toLocaleString('vi-VN'); };
  var fmtV = function (v) {
    if (v == null) return '–';
    var a = Math.abs(v);
    return a >= 1e6 ? (v / 1e6).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + ' triệu' : fmtP0(v);
  };
  var sign = function (x) { return x > 0 ? 'up' : x < 0 ? 'dn' : 'fl'; };

  /* ---------- CSS ---------- */
  var css = D.createElement('style');
  css.textContent =
    '.lv-wrap{padding:var(--s-32) 0 0}' +
    '.lv-h{display:flex;align-items:center;gap:var(--s-12);flex-wrap:wrap;margin-bottom:var(--s-12)}' +
    '.lv-h h2{font-size:var(--fs-18);font-weight:800;margin:0;letter-spacing:.2px}' +
    '.lv-st{font-size:var(--fs-12);color:var(--muted);display:inline-flex;align-items:center;gap:var(--s-8)}' +
    '.lv-dot{width:8px;height:8px;border-radius:50%;background:#CBD5E1;display:inline-block}' +
    '.lv-st.on .lv-dot{background:#34D399;box-shadow:0 0 0 0 rgba(52,211,153,.6);animation:lvP 1.6s infinite}' +
    '@keyframes lvP{70%{box-shadow:0 0 0 7px rgba(52,211,153,0)}100%{box-shadow:0 0 0 0 rgba(52,211,153,0)}}' +
    '.lv-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:var(--s-12)}' +
    '.lv-c.card{padding:var(--s-16) var(--s-16) 10px;border-radius:var(--r-16);min-width:0}' +
    '.lv-c small{display:block;color:var(--muted);font-size:var(--fs-12);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.lv-c b{display:block;font-size:var(--fs-20);font-weight:800;margin:3px 0 1px;color:var(--gold2);font-variant-numeric:tabular-nums}' +
    '.lv-c .lv-ch{font-size:var(--fs-14);font-weight:600;font-variant-numeric:tabular-nums}' +
    '.lv-c svg{display:block;width:100%;height:38px;margin-top:6px}' +
    '.lv-src{font-size:var(--fs-12);color:var(--muted);opacity:.8;margin-top:8px}' +
    '.lv-tag{font-size:var(--fs-12);font-weight:600;color:var(--mt-tang);margin-left:6px;white-space:nowrap}' +
    '.lv-tag.off{color:var(--muted)}' +
    
    '@media(max-width:600px){.lv-g{grid-template-columns:repeat(2,minmax(0,1fr))}.lv-c b{font-size:var(--fs-18)}}';
  D.head.appendChild(css);

  /* ---------- 1) Dải chỉ số trực tiếp ---------- */
  var box = D.createElement('section');
  box.className = 'lv-wrap';
  box.id = 'truc-tiep';
  box.hidden = true;
  box.innerHTML = '<div class="wrap"><div class="lv-h"><h2 id="lvH">Thị trường</h2><span class="lv-st" id="lvSt"><i class="lv-dot"></i><span id="lvStT">Đang tải…</span></span></div>' +
    '<div class="lv-g" id="lvG">' + IDX.map(function (x) {
      return '<div class="lv-c card" id="lv-' + x[0] + '" hidden><small>' + x[1] + '</small><b>–</b><span class="lv-ch"></span><svg viewBox="0 0 200 38" preserveAspectRatio="none"></svg></div>';
    }).join('') + '</div></div>';
  var anchor = D.getElementById('tong-quan') || D.getElementById('nhan-dinh') || D.getElementById('tin-noi-bat');
  if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(box, anchor);

  function sparkSvg(svg, pts, ref, up) {
    if (!pts.length) { svg.innerHTML = ''; return; }
    var vals = pts.concat(ref != null ? [ref] : []);
    var mn = Math.min.apply(null, vals), mx = Math.max.apply(null, vals), W = 200, H = 38;
    var y = function (v) { return (H - 3 - (mx > mn ? (v - mn) / (mx - mn) : 0.5) * (H - 6)).toFixed(1); };
    var n = Math.max(pts.length - 1, 1);
    var line = pts.map(function (v, i) { return (i / n * W).toFixed(1) + ',' + y(v); }).join(' ');
    var c = up > 0 ? '#34D399' : up < 0 ? '#F87171' : '#FDE68A';
    svg.innerHTML = (ref != null ? '<line x1="0" x2="' + W + '" y1="' + y(ref) + '" y2="' + y(ref) + '" stroke="rgba(241,245,249,.25)" stroke-dasharray="3 3" vector-effect="non-scaling-stroke"/>' : '') +
      '<polyline points="' + line + '" fill="none" stroke="' + c + '" stroke-width="1.8" vector-effect="non-scaling-stroke"/>';
  }

  function renderIndices(j) {
    var any = false;
    IDX.forEach(function (x) {
      var o = j && j.idx && j.idx[x[0]], el = D.getElementById('lv-' + x[0]), vni = j && j.idx && j.idx.VNINDEX;
      if (o && vni && o.d < vni.d) o = null; // chỉ số không còn số mới (ngày cũ hơn VN-Index) thì ẩn
      if (!o || !el) { if (el) el.hidden = true; return; }
      var ch = o.p != null ? o.c - o.p : null, chp = o.p ? ch / o.p * 100 : null;
      el.querySelector('small').textContent = x[1] + ' · ' + dmy(o.d);
      el.querySelector('b').textContent = fmtI(o.c);
      var s = el.querySelector('.lv-ch');
      s.className = 'lv-ch ' + sign(ch);
      s.textContent = ch == null ? '' : (ch > 0 ? '▲ +' : ch < 0 ? '▼ ' : '■ ') + fmtI(ch) + ' (' + (chp > 0 ? '+' : '') + chp.toFixed(2).replace('.', ',') + '%)';
      sparkSvg(el.querySelector('svg'), o.sp || [], o.p, ch);
      el.hidden = false; any = true;
    });
    return any;
  }
  function loadIndices(force) {
    return loadLive(force).then(function (j) {
      if (!j || !renderIndices(j)) return;
      box.hidden = false;
      var on = inSession() && Object.keys(j.idx).some(function (k) { return j.idx[k].d === vnDate(nowS()); });
      D.getElementById('lvSt').className = 'lv-st' + (on ? ' on' : '');
      var vd = j.idx.VNINDEX && j.idx.VNINDEX.d;
      D.getElementById('lvH').textContent = on || !vd ? 'Thị trường trong phiên' : 'Thị trường phiên ' + dmy(vd);
      D.getElementById('lvStT').textContent = !on && vd ? (vd === vnDate(nowS()) && vnHM(nowS()) < '15:00' ? 'Đang nghỉ giữa phiên' : 'Đã đóng cửa') : (on ? 'Trong phiên · cập nhật lúc ' : 'Cập nhật lúc ') + vnHM(j.updated) + ' ' + dmy(vnDate(j.updated));
    });
  }

  /* ---------- 2) Tra cứu mã: cập nhật nến hôm nay ---------- */
  var qi = D.getElementById('qinfo');
  var LV = function () { return window.LV; };
  function patchStock(first) {
    var code = window.curCode;
    if (!qi || !code || !LV()) return Promise.resolve();
    var curBars = LV().bars;
    var pxEl = qi.querySelector('.px');
    if (!pxEl || !curBars.length) return Promise.resolve();
    return daily(code).then(function (a) {
      if (!a.length || window.curCode !== code || LV().bars !== curBars || !curBars.length) return;
      var lastSaved = curBars[curBars.length - 1][0], changed = false;
      a.forEach(function (b) {
        if (b.d < lastSaved) return;
        var bar = [b.d, b.o, b.h, b.l, b.c, b.v];
        var i = curBars.length - 1;
        if (curBars[i][0] === b.d) curBars[i] = bar; else if (b.d > curBars[i][0]) curBars.push(bar);
        changed = true;
      });
      if (!changed) return;
      var L = curBars[curBars.length - 1], P = curBars[curBars.length - 2] || L;
      var chp = P ? (L[4] / P[4] - 1) * 100 : 0;
      if (first) { try { LV().draw(); } catch (e) {} }
      else { try { LV().cs.update({ time: L[0], open: L[1], high: L[2], low: L[3], close: L[4] }); LV().vs.update({ time: L[0], value: L[5], color: L[4] >= L[1] ? 'rgba(52,211,153,.35)' : 'rgba(248,113,113,.35)' }); } catch (e) {} }
      var on = inSession() && L[0] === vnDate(nowS());
      var pc = LV().pct(chp);
      pxEl.innerHTML = fmtP0(L[4]) + pc + '<span class="lv-tag' + (on ? '' : ' off') + '">' + (on ? '● Trong phiên · ' + vnHM(LIVE.updated) : 'Đóng cửa ' + dmy(L[0])) + '</span>';
      pxEl.setAttribute('data-lv', code);
      D.dispatchEvent(new CustomEvent('gia:moi', { detail: { code: code, gia: L[4], ngay: L[0] } })); // P/E, P/B tính theo giá này
      var kv = qi.querySelector('.kv b');
      if (kv) kv.textContent = fmtP0(L[5]);
      var sm = qi.querySelector('.sym small');
      if (sm) sm.textContent = sm.textContent.replace(/\d{4}-\d{2}-\d{2}$/, L[0]);
    }).catch(function (e) { console.warn('[live] ' + code, e && e.message); });
  }
  if (qi && window.MutationObserver) {
    new MutationObserver(function () {
      var p = qi.querySelector('.px');
      if (p && !p.hasAttribute('data-lv')) { p.setAttribute('data-lv', ''); setTimeout(function () { patchStock(true); }, 50); }
    }).observe(qi, { childList: true });
    if (qi.querySelector('.px')) patchStock(true);
  }

  /* ---------- 3) Danh mục theo dõi ---------- */
  var wl = D.getElementById('wl');
  var wlBusy = false;
  function patchWatch() {
    if (!wl || wl.hidden || wlBusy) return Promise.resolve();
    var els = [].slice.call(wl.querySelectorAll('em[id^="wl-"]'));
    if (!els.length) return Promise.resolve();
    wlBusy = true;
    return loadLive().then(function (j) { return window.GIA_VPS && window.GIA_VPS.ma(j, els.map(function (el) { return el.id.slice(3); })); }).then(function () { return Promise.all(els.map(function (el) {
      var c = el.id.slice(3);
      return daily(c).then(function (a) {
        if (a.length < 2) return;
        var L = a[a.length - 1], P = a[a.length - 2], ch = (L.c / P.c - 1) * 100;
        el.className = ch > 0 ? 'up' : ch < 0 ? 'dn' : 'fl';
        el.textContent = fmtP0(L.c) + ' ' + (ch > 0 ? '+' : '') + ch.toFixed(1) + '%';
        el.setAttribute('data-lv', '1');
      }).catch(function () {});
    })); }).then(function () { wlBusy = false; }, function () { wlBusy = false; });
  }
  if (wl && window.MutationObserver) {
    new MutationObserver(function () { if (wl.querySelector('em[id^="wl-"]:not([data-lv])')) setTimeout(patchWatch, 400); })
      .observe(wl, { childList: true });
    setTimeout(patchWatch, 800);
  }

  /* ---------- chạy & tự làm mới trong giờ giao dịch ---------- */
  loadIndices();
  setInterval(function () {
    if (D.hidden || !inSession()) return;
    loadIndices(true).then(function () { patchStock(false); patchWatch(); });
  }, REFRESH);
  D.addEventListener('visibilitychange', function () {
    if (!D.hidden && inSession()) { loadIndices(true).then(function () { patchStock(false); patchWatch(); }); }
  });
})();
