// Quét "Mẫu nến đáng chú ý" cuối phiên – chạy trong trình duyệt tích hợp (browser_repl).
// CÁCH DÙNG: dán NGUYÊN VĂN nội dung scripts/mau-nen/nhan-dien.js, rồi nối tiếp nội dung file này,
// thành MỘT script browser_repl. Kết quả in ra là một dòng JSON bắt đầu bằng "KET_QUA_MAU_NEN=".
// Nguồn giá: VNDirect api-finfo (giá điều chỉnh adOpen/adHigh/adLow/adClose, khối lượng khớp lệnh nmVolume).
// Danh sách mã: 45 mã theo dõi trên web (giữ khớp với TICKERS trong scripts/update_data.mjs).

var MA_QUET = ['VCB', 'BID', 'CTG', 'TCB', 'MBB', 'ACB', 'VPB', 'HDB', 'STB', 'SHB', 'TPB', 'VIB', 'LPB', 'SSB', 'MSB', 'OCB', 'EIB', 'NAB',
  'SSI', 'VND', 'HCM', 'VCI', 'FTS', 'SHS', 'MBS', 'VIX', 'FPT', 'HPG', 'MWG', 'VNM', 'VIC', 'VHM', 'VRE', 'MSN', 'GAS', 'PLX',
  'SAB', 'VJC', 'GVR', 'BCM', 'BVH', 'DGC', 'REE', 'PNJ', 'FRT'];

var tabNen = await browser.tabs.create('https://api-finfo.vndirect.com.vn/v4/stock_prices?q=code:FPT&size=1');
var tuNgay = new Date(Date.now() - 420 * 864e5).toISOString().slice(0, 10);
var duLieuNen = await tabNen.page.evaluate(async ({ ds, tuNgay }) => {
  const out = {};
  for (let k = 0; k < ds.length; k += 5) {
    const nhom = ds.slice(k, k + 5);
    const r = await fetch(`/v4/stock_prices?sort=date&q=code:${nhom.join(',')}~date:gte:${tuNgay}&size=2000`);
    const j = await r.json();
    for (const x of j.data) (out[x.code] = out[x.code] || []).push([x.date, x.adOpen, x.adHigh, x.adLow, x.adClose, x.nmVolume]);
  }
  for (const c in out) out[c].sort((a, b) => a[0].localeCompare(b[0]));
  return out;
}, { ds: MA_QUET, tuNgay: tuNgay });

var TEN_VUNG_NEN = { 'đáy 60 phiên': 'vùng đáy 60 phiên', 'đỉnh 60 phiên': 'vùng đỉnh 60 phiên', 'MA50': 'đường MA50', 'MA200': 'đường MA200' };
var soVN = function (x, d) { return x.toFixed(d).replace('.', ','); };
var ngayPhien = null, tatCa = [], thieu = [];
for (var s of MA_QUET) {
  var b = duLieuNen[s];
  if (!b || b.length < 210) { thieu.push(s); continue; }
  var i = b.length - 1; ngayPhien = ngayPhien && ngayPhien > b[i][0] ? ngayPhien : b[i][0];
  for (var mau of nhanDienMauNen(b, i)) {
    var cy = dangChuY(mau, b, i);
    var vung = cy.vung.map(function (v) { return TEN_VUNG_NEN[v]; }).join(', ');
    tatCa.push({ ma: s, ngay: b[i][0], mau: mau.ten, huong: mau.huong > 0 ? 'tăng' : 'giảm', vung: vung, klLan: +cy.klLan.toFixed(2), dong: b[i][4], chuY: cy.chuY,
      dong_ban_tin: [s, (mau.huong > 0 ? '++' : '--') + mau.ten + (mau.huong > 0 ? '++' : '--') + (vung ? ' tại ' + vung : '') + ' · KL **' + soVN(cy.klLan, 1) + ' lần** TB20 · chờ phiên sau xác nhận'] });
  }
}
var chuY = tatCa.filter(function (x) { return x.chuY && x.ngay === ngayPhien; }).sort(function (a, b) { return b.klLan - a.klLan; }).slice(0, 5);
console.log('KET_QUA_MAU_NEN=' + JSON.stringify({ ngay: ngayPhien, so_ma: MA_QUET.length - thieu.length, thieu: thieu,
  so_mau: tatCa.filter(function (x) { return x.ngay === ngayPhien; }).length, chu_y: chuY,
  khac: tatCa.filter(function (x) { return !x.chuY && x.ngay === ngayPhien; }).map(function (x) { return x.ma + ' ' + x.mau; }) }));
await tabNen.close();
