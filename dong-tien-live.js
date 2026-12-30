/* Mục Dòng tiền: số liệu trong phiên (realtime) từ bảng giá VPS
   API bgapidatafeed.vps.com.vn cho phép trình duyệt gọi thẳng, nên trang tự lấy giá, khối lượng, khối ngoại của mọi mã
   rồi tính lại ngay trên máy người xem:
   1) Bản đồ 20 ngành: thêm/thay phiên hôm nay bằng giá khớp gần nhất
   2) Dòng tiền ngành: giá trị giao dịch, so với TB 20 phiên, % giá, top mã của phiên hôm nay
   3) Khối ngoại: phiên hôm nay tạm tính (mua, bán, ròng, theo sàn, top mua/bán ròng)
   Trong giờ giao dịch (9h00–15h00, thứ 2–6): các mã thuộc 20 ngành lấy lại mỗi 5 giây trên máy tính, 15 giây trên điện thoại (trang chủ 60 giây), toàn bộ các mã mỗi 2 phút (đỡ tốn dữ liệu di động).
   Trước 14h46 so sánh GIÁ TRỊ với giá trị mức thường có ở CÙNG THỜI ĐIỂM (soGT trong assets/dong-tien.js), không so phiên dở dang với cả ngày.
   Khi số liệu cuối phiên trên máy chủ (data/*.json) đã chốt phiên hôm nay thì trang dùng số máy chủ. */
(function () {
  'use strict';
  var DT = window.PG === 'dong-tien'; if (!DT && window.PG !== 'home') return; // trang khác không cần, đỡ tốn dữ liệu của khách
  var API = 'https://bgapidatafeed.vps.com.vn/';
  var DD = window.matchMedia && matchMedia('(hover: none) and (pointer: coarse)').matches; // điện thoại, máy tính bảng: lấy thưa hơn để đỡ tốn 4G
  var REFRESH = DT ? (DD ? 15000 : 5000) : 60000, FULL = 120000, BATCH = 150, B = 1e9;
  var EX = { STO: 'HOSE', STX: 'HNX', UPX: 'UPCOM' };

  var vnNow = function () { return new Date(Date.now() + 7 * 3600e3); };
  var today = function () { return vnNow().toISOString().slice(0, 10); };
  var mins = function () { var d = vnNow(); return d.getUTCHours() * 60 + d.getUTCMinutes(); };
  var weekday = function () { var w = vnNow().getUTCDay(); return w >= 1 && w <= 5; };
  var inSession = function () { var m = mins(); return weekday() && m >= 540 && m <= 900; }; // 9h00 – 15h00
  var dmy = function (d) { return d.split('-').reverse().join('/'); };
  var J = function (u) { return fetch(u, { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); };
  var r1 = function (v) { return Math.round(v * 10) / 10; }, r2 = function (v) { return Math.round(v * 100) / 100; };
  // số liệu máy chủ đã chốt phiên d chưa: tệp tạo sau 15h00 của ngày d (hoặc ngày sau)
  var final = function (upd, d) { upd = String(upd || ''); return upd.slice(0, 10) > d || (upd.slice(0, 10) === d && upd.slice(11, 16) >= '15:00'); };

  var BASE = { sf: null, sm: null, kn: null, codes: null, nganh: null }, NHO = {}, BGMA = null, fullAt = 0, timer = null, busy = false;

  function setNote(on, html) {
    var el = document.getElementById('dtLive'); if (!el) return;
    el.hidden = false; el.classList.toggle('on', !!on); el.innerHTML = '<i></i><span>' + html + '</span>';
  }
  function baseNote() {
    var d = (BASE.sf && BASE.sf.date) || (BASE.sm && BASE.sm.days && BASE.sm.days.at(-1));
    if (d) setNote(false, 'Cập nhật gần nhất: phiên <b>' + dmy(d) + '</b>');
  }

  function loadBase() {
    return Promise.all([J('/data/sectors.json'), J('/data/sector-map.json'), J('/data/khoi-ngoai.json'), J('/data/live.json')]).then(function (a) {
      BASE.sf = a[0]; BASE.sm = a[1]; BASE.kn = a[2];
      var set = {};
      if (a[3] && a[3].st) Object.keys(a[3].st).forEach(function (s) { if (/^[A-Z0-9]{3}$/.test(s)) set[s] = 1; });
      if (BASE.sf && BASE.sf.mem) Object.keys(BASE.sf.mem).forEach(function (s) { set[s] = 1; });
      if (BASE.sm && BASE.sm.sectors) BASE.sm.sectors.forEach(function (x) { x.s.forEach(function (r) { set[r[0]] = 1; }); });
      BASE.codes = Object.keys(set).sort();
      var ng = {}; if (BASE.sm && BASE.sm.sectors) BASE.sm.sectors.forEach(function (x) { x.s.forEach(function (r) { ng[r[0]] = 1; }); }); BASE.nganh = Object.keys(ng).sort();
    });
  }

  function fetchVps(chiNganh) {
    var full = !chiNganh && Date.now() - fullAt > FULL, C = (full ? BASE.codes : BASE.nganh) || [], jobs = [];
    for (var i = 0; i < C.length; i += BATCH) jobs.push(fetch(API + 'getliststockdata/' + C.slice(i, i + BATCH).join(','), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; }));
    jobs.push(fetch(API + 'getlistindexdetail/10,02,03', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; }));
    return Promise.all(jobs).then(function (a) {
      var idx = a.pop(), st = NHO;
      if (full && a.every(function (L) { return L && L.length; })) fullAt = Date.now();
      a.forEach(function (L) { (L || []).forEach(function (x) {
        if (!x || !x.sym) return;
        var lot = +x.lot || 0, ref = +x.r || 0, last = +x.lastPrice || 0, avg = +x.avePrice || 0;
        st[x.sym] = {
          ex: EX[x.marketId] || null,
          p: (last || ref) * 1000,              // giá khớp gần nhất (đồng); chưa khớp thì lấy giá tham chiếu
          ref: ref * 1000,
          traded: last > 0 && lot > 0,
          val: lot * 10 * (avg || last) * 1000, // giá trị khớp lệnh (đồng): khối lượng (lô 10 cp) × giá bình quân
          fb: (+x.fBValue || 0) * 1000, fs: (+x.fSValue || 0) * 1000 // khối ngoại mua/bán (đồng)
        };
      }); });
      var ix = {}; (idx || []).forEach(function (x) { ix[x.mc] = { c: +x.cIndex, t: x.time }; });
      return { st: st, ix: ix };
    });
  }

  /* VPS có phải số liệu phiên hôm nay không (tránh ngày nghỉ lễ: bảng giá vẫn giữ phiên trước) */
  function isToday(L) {
    if (!weekday() || mins() < 540) return false;
    var n = 0; for (var k in L.st) if (L.st[k].traded) n++;
    if (n < 30) return false;
    var sm = BASE.sm, vni = L.ix['10'] && L.ix['10'].c;
    if (sm && sm.days && sm.days.at(-1) < today() && vni && Math.abs(vni - sm.vni.at(-1)) < 0.006) return false;
    return true;
  }

  /* 1) bản đồ ngành */
  function liveSM(L, d) {
    var s = BASE.sm; if (!s || !s.days || !s.days.length) return null;
    var same = s.days.at(-1) === d;
    var push = function (a, v) { a = a.slice(); if (same) a[a.length - 1] = v; else { a.push(v); a.shift(); } return a; };
    var vni = L.ix['10'] && L.ix['10'].c;
    return {
      updated: s.updated, live: true, days: push(s.days, d), vni: push(s.vni, vni || s.vni.at(-1)),
      sectors: s.sectors.map(function (x) {
        return { n: x.n, s: x.s.map(function (r) { var q = L.st[r[0]], cl = r[5]; var v = q && q.p ? Math.round(q.p) : cl.at(-1); return [r[0], r[1], r[2], r[3], r[4], push(cl, v)]; }) };
      })
    };
  }

  // giá trị khớp hôm nay (tỷ đồng) của đúng các mã dùng tính phiên trước; thiếu quá 3% số mã thì không so
  function congGT(L) { return function (ma) { var v = 0, co = 0; ma.forEach(function (s) { var q = L.st[s]; if (q) { co++; v += q.val; } }); return co >= ma.length * .97 ? v / B : null; }; }

  /* 2) dòng tiền ngành: cùng cách tính với scripts/update_data.mjs */
  function liveSF(L, d) {
    var b = BASE.sf, sm = BASE.sm; if (!b || !b.sectors || !sm) return null;
    var same = b.date === d, H = same ? b.dates.slice(0, -1) : b.dates.slice();
    var dates = H.slice(-20).concat([d]);
    var smSame = sm.days.at(-1) === d, LL = sm.days.length - 1;
    var back = function (cl, k) { var i = smSame ? LL - k : LL + 1 - k; return i >= 0 ? cl[i] : null; };
    var mem = b.mem || {};
    var tron = mins() >= 886, sg = !tron && window.DT_NHIP ? window.DT_NHIP.soGT(d, H[H.length - 1], mins() + vnNow().getUTCSeconds() / 60, congGT(L)) : {}, nh = sg.tb == null ? null : sg.tb; // sau 14h46 mới so được với cả phiên
    var total = 0; for (var c in L.st) total += L.st[c].val;
    var tots = b.tots ? (same ? b.tots.slice(0, -1) : b.tots.slice()) : null;
    var avgAll = tots && tots.length >= 20 ? tots.slice(-20).reduce(function (x, y) { return x + y; }, 0) / 20 : b.avg;
    var old = {}; b.sectors.forEach(function (x) { old[x.name] = x; });
    var out = sm.sectors.map(function (sec) {
      var o = old[sec.n]; if (!o) return null;
      var hs = (o.spark || []).slice(); if (same) hs.pop();
      var S = { v: 0, n: 0, w: 0, r1: 0, w5: 0, r5: 0, w20: 0, r20: 0, wY: 0, rY: 0, f: 0, top: [] };
      sec.s.forEach(function (r) {
        var q = L.st[r[0]]; if (!q || !q.p) return;
        var m = mem[r[0]], w = Math.max(m ? m[0] * B : q.val, 1);
        S.n++; S.v += q.val; S.f += q.fb - q.fs;
        var ret1 = q.ref ? q.p / q.ref - 1 : null;
        if (ret1 != null) { S.r1 += ret1 * w; S.w += w; }
        var c5 = back(r[5], 5), c20 = back(r[5], 20);
        if (c5) { S.r5 += (q.p / c5 - 1) * w; S.w5 += w; }
        if (c20) { S.r20 += (q.p / c20 - 1) * w; S.w20 += w; }
        if (m && m[1]) { S.rY += (q.p / m[1] - 1) * w; S.wY += w; }
        S.top.push({ s: r[0], v: r1(q.val / B), c: ret1 != null ? r2(ret1 * 100) : null });
      });
      if (!S.n) return null;
      var h20 = hs.slice(-20), avg = h20.length ? h20.reduce(function (x, y) { return x + y; }, 0) / h20.length : null;
      var c1 = S.w ? S.r1 / S.w * 100 : null;
      // từ đầu năm: dùng giá cuối năm trước của từng mã nếu máy chủ có; nếu chưa có thì nối % phiên hôm nay vào số của phiên trước
      var cY = S.wY ? S.rY / S.wY * 100 : (!same && o.cY != null && c1 != null ? ((1 + o.cY / 100) * (1 + c1 / 100) - 1) * 100 : null);
      return {
        name: sec.n, n: S.n, v: S.v / B, avg: avg, ratio: !avg ? null : tron ? (S.v / B) / avg : (nh != null && total && avgAll ? (S.v / total) / (avg / avgAll) * nh : null), share: total ? S.v / total * 100 : 0,
        c1: c1, c5: S.w5 ? S.r5 / S.w5 * 100 : null, c20: S.w20 ? S.r20 / S.w20 * 100 : null, cY: cY,
        f1: S.f / B, f5: o.f5, f20: o.f20, fY: o.fY,
        spark: hs.slice(-20).concat([Math.round(S.v / B)]),
        top: S.top.sort(function (x, y) { return y.v - x.v; }).slice(0, 5)
      };
    }).filter(Boolean).sort(function (x, y) { return y.v - x.v; });
    if (!out.length) return null;
    return { updated: b.updated, live: true, date: d, dates: dates, total: total / B, avg: avgAll, truoc: tots && tots.length ? tots[tots.length - 1] : null, cung: !tron, nhip: nh, nhipT: sg.truoc == null ? null : sg.truoc, sys: b.sys, hasForeign: true, mkt: b.mkt, sectors: out };
  }

  /* 3) khối ngoại phiên hôm nay (tạm tính) */
  function liveKN(L, d) {
    var k = BASE.kn; if (!k || !k.per || !k.days) return null;
    var buy = 0, sell = 0, ex = [0, 0, 0], rows = [];
    for (var s in L.st) {
      var q = L.st[s]; if (!q.fb && !q.fs) continue;
      var net = (q.fb - q.fs) / B; buy += q.fb / B; sell += q.fs / B;
      var i = q.ex === 'HOSE' ? 0 : q.ex === 'HNX' ? 1 : q.ex === 'UPCOM' ? 2 : -1; if (i >= 0) ex[i] += net;
      rows.push([s, q.ex || '', r2(net), r1(q.fb / B), r1(q.fs / B)]);
    }
    if (!rows.length) return null;
    var nk = JSON.parse(JSON.stringify(k));
    var row = [d, r1(buy), r1(sell), r1(buy - sell), r1(ex[0]), r1(ex[1]), r1(ex[2])];
    if (nk.days.at(-1)[0] === d) nk.days[nk.days.length - 1] = row; else nk.days.push(row);
    nk.last = d;
    nk.per[1] = {
      n: 1, have: 1, miss: [], from: d, to: d, buy: r1(buy), sell: r1(sell), net: r1(buy - sell), ex: ex.map(r1), tay: [], live: true,
      top: {
        buy: rows.filter(function (x) { return x[2] > 0; }).sort(function (a, b) { return b[2] - a[2]; }).slice(0, 10),
        sell: rows.filter(function (x) { return x[2] < 0; }).sort(function (a, b) { return a[2] - b[2]; }).slice(0, 10)
      }
    };
    return nk;
  }

  function tick() {
    if (busy || document.hidden) return; busy = true;
    var d = today();
    var need = function (x, dd) { return !x || dd < d || !final(x.updated, d); };
    var want = (BASE.sf && need(BASE.sf, BASE.sf.date)) || (BASE.sm && need(BASE.sm, BASE.sm.days.at(-1))) || (BASE.kn && need(BASE.kn, BASE.kn.date));
    if (!want || !weekday() || mins() < 540) { busy = false; baseNote(); return; }
    Promise.all([fetchVps(), window.DT_NHIP ? window.DT_NHIP.lay() : null]).then(function (r) {
      var L = r[0];
      if (!isToday(L)) { baseNote(); return; }
      BGMA = { d: d, t: Date.now(), st: L.st };
      var t = (L.ix['10'] && L.ix['10'].t) || '';
      var sm = BASE.sm && need(BASE.sm, BASE.sm.days.at(-1)) ? liveSM(L, d) : null;
      if (sm && window.smApi && window.smApi.set) window.smApi.set(sm);
      if (sm) BASE.smLive = sm;
      var sf = BASE.sf && need(BASE.sf, BASE.sf.date) ? liveSF(L, d) : null;
      if (sf && window.sfApi && window.sfApi.set) window.sfApi.set(sf);
      var kn = BASE.kn && need(BASE.kn, BASE.kn.date) ? liveKN(L, d) : null;
      if (kn && window.knApi && window.knApi.set) window.knApi.set(kn);
      if (sf && window.knApi && window.knApi.nganh) window.knApi.nganh(sf);
      var at = vnNow().toISOString().slice(11, 16);
      setNote(inSession(), 'Cập nhật gần nhất: <b>' + at + ' ' + dmy(d) + '</b>');
    }).catch(function () { baseNote(); }).then(function () { busy = false; });
  }

  /* Khối ngoại theo ngành sau phiên: bảng giá còn giữ số của phiên vừa đóng; chỉ dùng khi điểm VN-Index khớp phiên đó */
  window.DT_KN_NGANH = function () {
    var b = BASE.sf, sm = BASE.sm; if (!b || !sm || b.hasForeign && b.sectors.some(function (x) { return x.f1; }) || b.date !== sm.days.at(-1) || inSession()) return;
    fetchVps(true).then(function (L) {
      var v = L.ix['10'] && L.ix['10'].c; if (!v || Math.abs(v - sm.vni.at(-1)) > 0.006) return;
      var f = {}; sm.sectors.forEach(function (x) { f[x.n] = x.s.reduce(function (a, r) { var q = L.st[r[0]]; return a + (q ? q.fb - q.fs : 0); }, 0) / B; });
      if (window.knApi && window.knApi.nganh) window.knApi.nganh(Object.assign({}, b, { hasForeign: true, sectors: b.sectors.map(function (x) { return Object.assign({}, x, { f1: f[x.name] }); }) }));
    });
  };

  /* số từng mã (giá trị khớp, khối ngoại mua/bán, đơn vị đồng) của phiên d; không chắc đúng phiên d thì trả null */
  window.DT_LAY_MA = function (d) {
    var ok = function (L) {
      var n = 0; for (var k in L.st) if (L.st[k].traded) n++; if (n < 30) return null;
      if (d === today() && isToday(L)) return L.st;
      var sm = BASE.sm, v = L.ix['10'] && L.ix['10'].c; return sm && sm.days.at(-1) === d && v && Math.abs(v - sm.vni.at(-1)) <= 0.006 ? L.st : null;
    };
    if (!BASE.nganh) return Promise.resolve(null);
    if (BGMA && BGMA.d === d && Date.now() - BGMA.t < (inSession() ? 4000 : 600000)) return Promise.resolve(BGMA.st);
    return fetchVps(true).then(function (L) { var st = ok(L); if (st) BGMA = { d: d, t: Date.now(), st: st }; return st; });
  };

  function start() {
    loadBase().then(function () {
      baseNote(); tick();
      timer = setInterval(function () { if (inSession()) tick(); }, REFRESH);
      document.addEventListener('visibilitychange', function () { if (!document.hidden && inSession()) tick(); });
    });
  }
  // chờ các khối của trang tải xong số liệu gốc rồi mới đè số trong phiên lên
  var n = 0, wait = setInterval(function () {
    n++;
    if ((window.sfApi && window.smApi && window.smApi.get && window.smApi.get() && window.knApi) || n > 40) { clearInterval(wait); start(); }
  }, 250);
})();
