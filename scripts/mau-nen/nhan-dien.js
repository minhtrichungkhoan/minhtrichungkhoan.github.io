// Bộ nhận diện mẫu nến Nhật – dùng chung cho:
//   1) quét lịch sử bằng node (scripts/mau-nen/lich-su.js) để tìm ví dụ thật cho video;
//   2) quét cuối phiên trong trình duyệt tích hợp (scripts/mau-nen/quet-trinh-duyet.js).
// File này KHÔNG dùng import/export để có thể dán thẳng vào trình duyệt.
//
// bars: mảng [ngày, mở, cao, thấp, đóng, khối lượng], cũ → mới.
// Quy tắc lấy từ tài liệu "Tổng hợp các loại nến Nhật và mẫu hình giá"
// (QuyNV, PTKT buổi 2 FPTS, StockCharts ChartSchool).

var MAU_NEN = {
  hammer:        { ten: 'Hammer (búa)',                  huong: 1 },
  inv_hammer:    { ten: 'Inverted Hammer (búa ngược)',   huong: 1 },
  bull_engulf:   { ten: 'Bullish Engulfing',             huong: 1 },
  piercing:      { ten: 'Piercing Pattern',              huong: 1 },
  bull_harami:   { ten: 'Bullish Harami',                huong: 1 },
  morning_star:  { ten: 'Morning Star (sao mai)',        huong: 1 },
  three_white:   { ten: 'Three White Soldiers',          huong: 1 },
  hanging_man:   { ten: 'Hanging Man',                   huong: -1 },
  shooting_star: { ten: 'Shooting Star (sao băng)',      huong: -1 },
  bear_engulf:   { ten: 'Bearish Engulfing',             huong: -1 },
  dark_cloud:    { ten: 'Dark Cloud Cover',              huong: -1 },
  bear_harami:   { ten: 'Bearish Harami',                huong: -1 },
  evening_star:  { ten: 'Evening Star (sao hôm)',        huong: -1 },
  three_black:   { ten: 'Three Black Crows',             huong: -1 }
};

function _tb(arr, a, b) { var s = 0, n = 0; for (var k = Math.max(0, a); k <= b; k++) { s += arr[k]; n++; } return n ? s / n : NaN; }

// Bối cảnh tại phiên i: xu hướng trước đó, hỗ trợ/kháng cự gần, khối lượng.
function boiCanh(bars, i, lui) {
  lui = lui || 0; // xét xu hướng trước phiên (i - lui)
  var c = bars.map(function (b) { return b[4]; }), v = bars.map(function (b) { return b[5]; });
  var j = i - lui - 1; // phiên cuối của nhịp trước mẫu hình
  if (j < 60) return null;
  var ma20 = _tb(c, j - 19, j), ma50 = _tb(c, i - 49, i), ma200 = i >= 199 ? _tb(c, i - 199, i) : NaN;
  var giam = c[j] < ma20 && c[j] < c[j - 5];
  var tang = c[j] > ma20 && c[j] > c[j - 5];
  var lo = Infinity, hi = -Infinity;
  for (var k = i - lui - 60; k < i - lui; k++) { lo = Math.min(lo, bars[k][3]); hi = Math.max(hi, bars[k][2]); }
  var thapNhat = Math.min.apply(null, bars.slice(i - lui, i + 1).map(function (b) { return b[3]; }));
  var caoNhat = Math.max.apply(null, bars.slice(i - lui, i + 1).map(function (b) { return b[2]; }));
  var hoTro = [], khangCu = [];
  if (thapNhat <= lo * 1.03) hoTro.push('đáy 60 phiên');
  if (caoNhat >= hi * 0.97) khangCu.push('đỉnh 60 phiên');
  [['MA50', ma50], ['MA200', ma200]].forEach(function (m) {
    if (!(m[1] > 0)) return;
    if (thapNhat <= m[1] * 1.02 && c[i] >= m[1] * 0.98) hoTro.push(m[0]);
    if (caoNhat >= m[1] * 0.98 && c[i] <= m[1] * 1.02) khangCu.push(m[0]);
  });
  var vtb = _tb(v, i - 20, i - 1);
  return { giam: giam, tang: tang, hoTro: hoTro, khangCu: khangCu, klLan: vtb > 0 ? v[i] / vtb : NaN, ma50: ma50, ma200: ma200 };
}

// Trả về danh sách mẫu nến KẾT THÚC tại phiên i.
function nhanDienMauNen(bars, i) {
  if (i < 62) return [];
  var o = function (k) { return bars[k][1]; }, h = function (k) { return bars[k][2]; }, l = function (k) { return bars[k][3]; }, c = function (k) { return bars[k][4]; };
  var than = function (k) { return Math.abs(c(k) - o(k)); }, bien = function (k) { return h(k) - l(k); };
  var tren = function (k) { return h(k) - Math.max(o(k), c(k)); }, duoi = function (k) { return Math.min(o(k), c(k)) - l(k); };
  var xanh = function (k) { return c(k) > o(k); }, do_ = function (k) { return c(k) < o(k); };
  var thanTB = 0; for (var k = i - 20; k < i; k++) thanTB += than(k); thanTB /= 20;
  var bienTB = 0; for (var k2 = i - 20; k2 < i; k2++) bienTB += bien(k2); bienTB /= 20;
  var dai = function (k) { return than(k) >= thanTB; };
  var kq = [], b1 = boiCanh(bars, i, 0), b2 = boiCanh(bars, i, 1), b3 = boiCanh(bars, i, 2);
  if (!b1 || !b2 || !b3) return [];
  var them = function (ma, bc, soNen) { kq.push({ ma: ma, ten: MAU_NEN[ma].ten, huong: MAU_NEN[ma].huong, soNen: soNen, boiCanh: bc }); };

  // Nến đơn: Hammer / Hanging Man / Inverted Hammer / Shooting Star
  var t = than(i), r = bien(i);
  if (r > 0 && r >= 0.8 * bienTB && t > 0 && t <= 0.35 * r) {
    if (duoi(i) >= 2 * t && tren(i) <= 0.3 * t + 0.05 * r) { if (b1.giam) them('hammer', b1, 1); if (b1.tang) them('hanging_man', b1, 1); }
    if (tren(i) >= 2 * t && duoi(i) <= 0.3 * t + 0.05 * r) { if (b1.giam) them('inv_hammer', b1, 1); if (b1.tang) them('shooting_star', b1, 1); }
  }
  // Hai nến
  var p = i - 1;
  if (b2.giam && do_(p) && xanh(i) && o(i) <= c(p) && c(i) >= o(p) && than(i) > than(p) && dai(i)) them('bull_engulf', b2, 2);
  if (b2.tang && xanh(p) && do_(i) && o(i) >= c(p) && c(i) <= o(p) && than(i) > than(p) && dai(i)) them('bear_engulf', b2, 2);
  if (b2.giam && do_(p) && dai(p) && xanh(i) && o(i) <= c(p) && c(i) > (o(p) + c(p)) / 2 && c(i) < o(p)) them('piercing', b2, 2);
  if (b2.tang && xanh(p) && dai(p) && do_(i) && o(i) >= c(p) && c(i) < (o(p) + c(p)) / 2 && c(i) > o(p)) them('dark_cloud', b2, 2);
  if (b2.giam && do_(p) && than(p) >= 1.3 * thanTB && than(i) <= 0.4 * than(p) && Math.max(o(i), c(i)) <= o(p) && Math.min(o(i), c(i)) >= c(p)) them('bull_harami', b2, 2);
  if (b2.tang && xanh(p) && than(p) >= 1.3 * thanTB && than(i) <= 0.4 * than(p) && Math.max(o(i), c(i)) <= c(p) && Math.min(o(i), c(i)) >= o(p)) them('bear_harami', b2, 2);
  // Ba nến
  var a = i - 2, m = i - 1;
  if (b3.giam && do_(a) && dai(a) && than(m) <= 0.35 * than(a) && Math.max(o(m), c(m)) <= c(a) && xanh(i) && c(i) > (o(a) + c(a)) / 2) them('morning_star', b3, 3);
  if (b3.tang && xanh(a) && dai(a) && than(m) <= 0.35 * than(a) && Math.min(o(m), c(m)) >= c(a) && do_(i) && c(i) < (o(a) + c(a)) / 2) them('evening_star', b3, 3);
  var ba = [a, m, i];
  if (b3.giam && ba.every(function (k) { return xanh(k) && than(k) >= 0.6 * thanTB && tren(k) <= 0.35 * than(k); }) && c(m) > c(a) && c(i) > c(m) && o(m) >= o(a) && o(m) <= c(a) && o(i) >= o(m) && o(i) <= c(m)) them('three_white', b3, 3);
  if (b3.tang && ba.every(function (k) { return do_(k) && than(k) >= 0.6 * thanTB && duoi(k) <= 0.35 * than(k); }) && c(m) < c(a) && c(i) < c(m) && o(m) <= o(a) && o(m) >= c(a) && o(i) <= o(m) && o(i) >= c(m)) them('three_black', b3, 3);
  return kq;
}

// Một mẫu "đáng chú ý" khi: đúng vùng (hỗ trợ cho mẫu tăng, kháng cự cho mẫu giảm) VÀ khối lượng ≥ 1,2 lần TB20.
function dangChuY(mau, bars, i) {
  var bc = boiCanh(bars, i, 0);
  var vung = mau.huong > 0 ? mau.boiCanh.hoTro : mau.boiCanh.khangCu;
  return { vung: vung, klLan: bc.klLan, chuY: vung.length > 0 && bc.klLan >= 1.2 };
}
