/* Giá trực tiếp từ API DNSE (services.entrade.com.vn/chart-api/v2/ohlcs)
   1) Dải "Thị trường trực tiếp": VN-Index, VN30, HNX-Index, UPCoM-Index, HĐTL VN30F1M
   2) Mục tra cứu mã: cập nhật nến phiên hôm nay, giá, % thay đổi, khối lượng
   3) Danh mục theo dõi (ngôi sao): giá + % trực tiếp
   Trong giờ giao dịch (thứ 2–6, 9h00–15h00) tự làm mới mỗi 20 giây.
   Nếu API không trả lời, trang giữ nguyên số liệu cuối ngày như trước. */
(function () {
  'use strict';
  var API = 'https://services.entrade.com.vn/chart-api/v2/ohlcs/';
  var REFRESH = 20000;
  var IDX = [
    ['VNINDEX', 'VN-Index', 'index'],
    ['VN30', 'VN30', 'index'],
    ['HNX', 'HNX-Index', 'index'],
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

  /* ---------- gọi API ---------- */
  function get(kind, sym, res, from) {
    var url = API + kind + '?from=' + from + '&to=' + (nowS() + 60) + '&symbol=' + encodeURIComponent(sym) + '&resolution=' + res;
    return fetch(url, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (j) {
        if (!j || !Array.isArray(j.t) || !j.t.length) return [];
        var out = [];
        for (var i = 0; i < j.t.length; i++) {
          if (j.c[i] == null) continue;
          out.push({ t: j.t[i], o: +j.o[i], h: +j.h[i], l: +j.l[i], c: +j.c[i], v: +(j.v && j.v[i] || 0) });
        }
        return out;
      });
  }
  /* nến ngày: gộp theo ngày VN, trả [{d,o,h,l,c,v}] */
  function daily(kind, sym, days) {
    return get(kind, sym, '1D', nowS() - (days || 20) * 86400).then(function (a) {
      return a.map(function (b) { return { d: vnDate(b.t), o: b.o, h: b.h, l: b.l, c: b.c, v: b.v, t: b.t }; });
    });
  }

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
    '.lv-wrap{padding:28px 0 0}' +
    '.lv-h{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px}' +
    '.lv-h h2{font-size:18px;font-weight:800;margin:0;letter-spacing:.2px}' +
    '.lv-st{font-size:12.5px;color:var(--muted);display:inline-flex;align-items:center;gap:6px}' +
    '.lv-dot{width:8px;height:8px;border-radius:50%;background:#7a7480;display:inline-block}' +
    '.lv-st.on .lv-dot{background:#7fd1a0;box-shadow:0 0 0 0 rgba(127,209,160,.6);animation:lvP 1.6s infinite}' +
    '@keyframes lvP{70%{box-shadow:0 0 0 7px rgba(127,209,160,0)}100%{box-shadow:0 0 0 0 rgba(127,209,160,0)}}' +
    '.lv-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px}' +
    '.lv-c.card{padding:14px 16px 10px;border-radius:16px;min-width:0}' +
    '.lv-c small{display:block;color:var(--muted);font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.lv-c b{display:block;font-size:21px;font-weight:800;margin:3px 0 1px;color:var(--gold2);font-variant-numeric:tabular-nums}' +
    '.lv-c .lv-ch{font-size:13px;font-weight:600;font-variant-numeric:tabular-nums}' +
    '.lv-c svg{display:block;width:100%;height:38px;margin-top:6px}' +
    '.lv-src{font-size:11.5px;color:var(--muted);opacity:.8;margin-top:8px}' +
    '.lv-tag{font-size:11.5px;font-weight:600;color:#7fd1a0;margin-left:6px;white-space:nowrap}' +
    '.lv-tag.off{color:var(--muted)}' +
    
    '@media(max-width:600px){.lv-g{grid-template-columns:repeat(2,minmax(0,1fr))}.lv-c b{font-size:18px}}';
  D.head.appendChild(css);

  /* ---------- 1) Dải chỉ số trực tiếp ---------- */
  var box = D.createElement('section');
  box.className = 'lv-wrap';
  box.id = 'truc-tiep';
  box.hidden = true;
  box.innerHTML = '<div class="wrap"><div class="lv-h"><h2>Thị trường trực tiếp</h2><span class="lv-st" id="lvSt"><i class="lv-dot"></i><span id="lvStT">Đang tải…</span></span></div>' +
    '<div class="lv-g" id="lvG">' + IDX.map(function (x) {
      return '<div class="lv-c card" id="lv-' + x[0] + '" hidden><small>' + x[1] + '</small><b>–</b><span class="lv-ch"></span><svg viewBox="0 0 200 38" preserveAspectRatio="none"></svg></div>';
    }).join('') + '</div><div class="lv-src">Nguồn dữ liệu: DNSE. Giá có thể trễ vài giây so với bảng điện.</div></div>';
  var anchor = D.getElementById('nhan-dinh') || D.getElementById('tin-noi-bat');
  if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(box, anchor);

  function sparkSvg(svg, pts, ref, up) {
    if (!pts.length) { svg.innerHTML = ''; return; }
    var vals = pts.concat(ref != null ? [ref] : []);
    var mn = Math.min.apply(null, vals), mx = Math.max.apply(null, vals), W = 200, H = 38;
    var y = function (v) { return (H - 3 - (mx > mn ? (v - mn) / (mx - mn) : 0.5) * (H - 6)).toFixed(1); };
    var n = Math.max(pts.length - 1, 1);
    var line = pts.map(function (v, i) { return (i / n * W).toFixed(1) + ',' + y(v); }).join(' ');
    var c = up > 0 ? '#7fd1a0' : up < 0 ? '#ef8a7a' : '#e9cd8a';
    svg.innerHTML = (ref != null ? '<line x1="0" x2="' + W + '" y1="' + y(ref) + '" y2="' + y(ref) + '" stroke="rgba(243,239,232,.25)" stroke-dasharray="3 3" vector-effect="non-scaling-stroke"/>' : '') +
      '<polyline points="' + line + '" fill="none" stroke="' + c + '" stroke-width="1.8" vector-effect="non-scaling-stroke"/>';
  }

  var lastStamp = 0;
  function loadIndex(x) {
    var sym = x[0], kind = x[2];
    return Promise.all([daily(kind, sym, 20), get(kind, sym, '1', nowS() - 6 * 86400)]).then(function (r) {
      var dd = r[0], mm = r[1];
      if (!dd.length && !mm.length) return false;
      var lastDay = mm.length ? vnDate(mm[mm.length - 1].t) : dd[dd.length - 1].d;
      var today = mm.filter(function (b) { return vnDate(b.t) === lastDay; });
      var prevs = dd.filter(function (b) { return b.d < lastDay; });
      var prev = prevs.length ? prevs[prevs.length - 1].c : null;
      var last = today.length ? today[today.length - 1].c : dd[dd.length - 1].c;
      var t = today.length ? today[today.length - 1].t : dd[dd.length - 1].t;
      if (t > lastStamp) lastStamp = t;
      var ch = prev != null ? last - prev : null, chp = prev ? ch / prev * 100 : null;
      var el = D.getElementById('lv-' + sym);
      el.querySelector('small').textContent = x[1] + ' · ' + dmy(lastDay);
      el.querySelector('b').textContent = fmtI(last);
      var s = el.querySelector('.lv-ch');
      s.className = 'lv-ch ' + sign(ch);
      s.textContent = ch == null ? '' : (ch > 0 ? '▲ +' : ch < 0 ? '▼ ' : '■ ') + fmtI(ch) + ' (' + (chp > 0 ? '+' : '') + chp.toFixed(2).replace('.', ',') + '%)';
      sparkSvg(el.querySelector('svg'), today.map(function (b) { return b.c; }), prev, ch);
      el.hidden = false;
      return true;
    }).catch(function (e) { console.warn('[live] ' + sym, e && e.message); return false; });
  }
  function loadIndices() {
    return Promise.all(IDX.map(loadIndex)).then(function (ok) {
      if (ok.some(Boolean)) {
        box.hidden = false;
        var on = inSession();
        D.getElementById('lvSt').className = 'lv-st' + (on ? ' on' : '');
        D.getElementById('lvStT').textContent = on ? 'Đang giao dịch · cập nhật ' + vnHM(nowS()) : 'Ngoài giờ giao dịch · giá đóng cửa ' + (lastStamp ? dmy(vnDate(lastStamp)) : '');
      }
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
    return daily('stock', code, 15).then(function (a) {
      if (!a.length || window.curCode !== code || LV().bars !== curBars || !curBars.length) return;
      var lastSaved = curBars[curBars.length - 1][0], changed = false;
      a.forEach(function (b) {
        if (b.d < lastSaved) return;
        var bar = [b.d, b.o * 1000, b.h * 1000, b.l * 1000, b.c * 1000, b.v];
        var i = curBars.length - 1;
        if (curBars[i][0] === b.d) curBars[i] = bar; else if (b.d > curBars[i][0]) curBars.push(bar);
        changed = true;
      });
      if (!changed) return;
      var L = curBars[curBars.length - 1], P = curBars[curBars.length - 2] || L;
      var chp = P ? (L[4] / P[4] - 1) * 100 : 0;
      if (first) { try { LV().draw(); } catch (e) {} }
      else { try { LV().cs.update({ time: L[0], open: L[1], high: L[2], low: L[3], close: L[4] }); LV().vs.update({ time: L[0], value: L[5], color: L[4] >= L[1] ? 'rgba(127,209,160,.35)' : 'rgba(239,138,122,.35)' }); } catch (e) {} }
      var on = inSession() && L[0] === vnDate(nowS());
      var pc = LV().pct(chp);
      pxEl.innerHTML = fmtP0(L[4]) + pc + '<span class="lv-tag' + (on ? '' : ' off') + '">' + (on ? '● Trực tiếp ' + vnHM(nowS()) : 'Đóng cửa ' + dmy(L[0])) + '</span>';
      pxEl.setAttribute('data-lv', code);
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
    return Promise.all(els.map(function (el) {
      var c = el.id.slice(3);
      return daily('stock', c, 15).then(function (a) {
        if (a.length < 2) return;
        var L = a[a.length - 1], P = a[a.length - 2], ch = (L.c / P.c - 1) * 100;
        el.className = ch > 0 ? 'up' : ch < 0 ? 'dn' : 'fl';
        el.textContent = fmtP0(L.c * 1000) + ' ' + (ch > 0 ? '+' : '') + ch.toFixed(1) + '%';
        el.setAttribute('data-lv', '1');
      }).catch(function () {});
    })).then(function () { wlBusy = false; }, function () { wlBusy = false; });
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
    loadIndices();
    patchStock(false);
    patchWatch();
  }, REFRESH);
  D.addEventListener('visibilitychange', function () {
    if (!D.hidden && inSession()) { loadIndices(); patchStock(false); patchWatch(); }
  });
})();
