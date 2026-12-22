/* Giá trong phiên lấy thẳng từ bảng giá VPS (cho phép trình duyệt gọi), ghép lên số liệu máy chủ data/live.json.
   Dùng chung cho live.js và ung-dung/livestream/app.js. Không đọc được VPS thì giữ nguyên số máy chủ.
   GIA_VPS.chiSo(j)        → j với các chỉ số mới nhất của hôm nay
   GIA_VPS.ma(j, [mã,…])   → ghép thêm nến hôm nay cho các mã (bỏ trống = mọi mã trong j.st) */
(function (W) {
  'use strict';
  var API = 'https://bgapidatafeed.vps.com.vn/', B = 1e3, DUONG = {}, NHO = {};
  // 02 = HNX-Index: cổ phiếu HNX ngừng giao dịch trên HNX sau 23/12/2026, từ đó bảng giá giữ số cũ nên không lấy nữa
  var IDX = { '10': 'VNINDEX', '11': 'VN30', '02': 'HNX', '03': 'UPCOM' }, HET_HNX = '2026-12-24';
  var vn = function () { return new Date(Date.now() + 7 * 3600e3); };
  var ngay = function () { return vn().toISOString().slice(0, 10); };
  var gio = function () { return vn().toISOString().slice(11, 19); };
  var J = function (p) { return fetch(API + p, { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; }); };
  var r2 = function (v) { return Math.round(v * 100) / 100; };
  // chỉ gọi VPS từ 9h00 ngày thường, và khi máy chủ chưa chốt phiên hôm nay (sau 15h05)
  function can(j) {
    var w = vn().getUTCDay(), t = gio(), d = ngay(); if (w < 1 || w > 5 || t < '09:00:00') return false;
    var u = j && j.updated ? new Date((j.updated + 7 * 3600) * 1000).toISOString() : '', v = j && j.idx && j.idx.VNINDEX;
    return !(v && v.d === d && u.slice(0, 10) === d && u.slice(11, 16) >= '15:06');
  }
  // bảng giá không ghi ngày: ngày nghỉ vẫn giữ phiên trước, nhận ra nhờ giờ ở tương lai hoặc điểm số trùng phiên trước
  function homNay(x, cu) {
    var c = +x.cIndex; if (!(c > 0) || !(+x.value > 0) || !x.time || x.time < '09:00:00') return false;
    if (x.time > new Date(Date.now() + 7 * 3600e3 + 12e4).toISOString().slice(11, 19)) return false;
    return !(cu && cu.d < ngay() && Math.abs(c - cu.c) < 0.006);
  }
  function chiSo(j) {
    if (!can(j)) return Promise.resolve(j);
    return J('getlistindexdetail/10,11,02,03').then(function (L) {
      var d = ngay(), o = j && j.idx || {}, m = {}; (L || []).forEach(function (x) { m[x.mc] = x; });
      if (!m['10'] || !homNay(m['10'], o.VNINDEX)) return j;
      var idx = Object.assign({}, o);
      Object.keys(IDX).forEach(function (k) {
        var x = m[k], n = IDX[k]; if (!x || !(+x.cIndex > 0) || !(+x.value > 0) || (n === 'HNX' && d >= HET_HNX)) return;
        var c = r2(+x.cIndex), p = r2(+x.oIndex), a = DUONG[n] = DUONG[n] && DUONG[n].d === d ? DUONG[n] : { d: d, s: o[n] && o[n].d === d && o[n].sp && o[n].sp.length ? o[n].sp.slice() : [p] };
        if (a.s[a.s.length - 1] !== c) a.s.push(c);
        idx[n] = { d: d, t: Math.floor(Date.now() / 1000), c: c, p: p, sp: a.s.slice() };
      });
      return Object.assign({}, j, { idx: idx, updated: Math.floor(Date.now() / 1000), vps: d });
    });
  }
  function ma(j, codes) {
    if (!j || j.vps !== ngay()) return Promise.resolve(j);
    codes = (codes || Object.keys(j.st || {})).filter(function (s) { return /^[A-Z0-9]{3}$/.test(s); });
    var luc = Date.now(), can = codes.filter(function (s) { return !NHO[s] || luc - NHO[s].luc > 2e4; }), viec = [];
    for (var i = 0; i < can.length; i += 150) viec.push(J('getliststockdata/' + can.slice(i, i + 150).join(',')));
    return Promise.all(viec).then(function (A) {
      A.forEach(function (L) { (L || []).forEach(function (x) { if (x && x.sym) NHO[x.sym] = { luc: luc, x: x }; }); });
      var st = Object.assign({}, j.st), d = j.vps;
      codes.forEach(function (s) {
        var x = NHO[s] && NHO[s].x; if (!x || !(+x.lastPrice > 0) || !(+x.lot > 0)) return;
        var g = function (v) { return Math.round((+v || +x.lastPrice) * B); }, bar = [d, g(x.openPrice), g(x.highPrice), g(x.lowPrice), g(x.lastPrice), +x.lot * 10];
        st[s] = (st[s] || []).filter(function (b) { return b[0] < d; }).concat([bar]).slice(-3);
      });
      return Object.assign({}, j, { st: st });
    });
  }
  W.GIA_VPS = { chiSo: chiSo, ma: ma };
})(window);
