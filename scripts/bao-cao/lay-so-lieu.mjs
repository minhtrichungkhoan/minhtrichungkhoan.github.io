// Lấy TOÀN BỘ số liệu bản tin cuối phiên từ VNDirect, chạy thẳng trên đám mây (không cần trình duyệt/máy tính).
// Dùng: NODE_USE_ENV_PROXY=1 node scripts/bao-cao/lay-so-lieu.mjs <YYYY-MM-DD> <thư mục ra>
// Cần mở quyền mạng cho api-finfo.vndirect.com.vn (claude.ai > Settings > Capabilities).
// Ra: data.json (đủ khoá cho charts.py, kèm "sectors" và bổ sung) và nen.json (giá 260 phiên các mã có mẫu nến).
// In ra bản tóm tắt gọn; không cần đọc data.json vào chat.
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
import { fileURLToPath } from 'url';
const [D, OUT] = process.argv.slice(2);
if (!/^\d{4}-\d\d-\d\d$/.test(D || '') || !OUT) { console.error('Dùng: node lay-so-lieu.mjs YYYY-MM-DD thu_muc_ra'); process.exit(2); }
const HERE = path.dirname(fileURLToPath(import.meta.url));
const A = 'https://api-finfo.vndirect.com.vn/v4/';
async function j(u) {
  let loi;
  for (let k = 0; k < 4; k++) {
    try {
      const r = await fetch(A + u, { signal: AbortSignal.timeout(40000) });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return (await r.json()).data;
    } catch (e) { loi = e; await new Promise(s => setTimeout(s, 1500 * (k + 1))); }
  }
  // VNDirect không vào được: tự chuyển sang nguồn dự phòng 2 (du-phong.mjs, cùng tệp ra, cùng mã thoát 0/3/4)
  console.error(`VNDirect lỗi (${loi.cause?.message || loi.message}) → chuyển sang nguồn dự phòng 2`);
  const r = spawnSync(process.execPath, [path.join(HERE, 'du-phong.mjs'), D, OUT], { stdio: 'inherit' });
  if (r.status !== 0 && r.status !== 3 && r.status !== 4) { console.error('Nguồn dự phòng 2 cũng lỗi → làm theo "NGUỒN DỰ PHÒNG 3 (SSI)" trong scripts/bao-cao/README.md'); process.exit(5); }
  process.exit(r.status);
}
const r2 = (x, n = 2) => +(+x).toFixed(n), ty = x => r2(x / 1e9, 1), sum = a => a.reduce((s, x) => s + x, 0);
const canhBao = [], chuaChot = [];
// Cổ phiếu niêm yết HNX: phiên cuối 23/12/2026, nghỉ 24–25/12, từ 28/12/2026 giao dịch trên HOSE → từ 24/12 không bắt buộc có số HNX.
const HNX_TUY_CHON = D >= '2026-12-24';
if (D >= '2026-12-28' && D <= '2027-01-26') canhBao.push('Từ 28/12/2026 HOSE gồm cả các mã chuyển từ HNX: thanh khoản, độ rộng HOSE và mức so với TB20 chưa cùng phạm vi với các phiên trước, khi so sánh phải nói rõ');

// 1. Chỉ số, thanh khoản 5 phút, khối ngoại theo sàn, P/E (giống vnd-fetch.js)
const prev = (await j(`trading_calendars?q=holiday:false~date:lt:${D}&sort=date:desc&size=1&fields=date`))[0].date;
const idx = {};
for (const c of ['VNINDEX', 'HNX', 'UPCOM']) {
  const x = (await j(`index_intraday_histories?sort=time:desc&q=code:${c}~tradingDate:${D}&size=1`))[0]
    || (await j(`index_intraday_latest?sort=time:desc&q=code:${c}~tradingDate:${D}&size=1`))[0];
  if (c === 'HNX' && HNX_TUY_CHON && !(x?.accumulatedVal > 0)) { canhBao.push('Không có giao dịch cổ phiếu trên HNX: bỏ dòng HNX-Index và độ rộng HNX khỏi ảnh, bản tin; không dùng lại số cũ'); continue; }
  if (!x) { console.error(`DUNG: chưa có số liệu ${c} ngày ${D} (ngày nghỉ hoặc nguồn chưa cập nhật)`); process.exit(3); }
  const p = (await j(`vnmarket_prices?q=code:${c}~date:lt:${D}&sort=date:desc&size=1&fields=close,date`))[0];
  idx[c] = { last: x.last, prevClose: p?.close, chg: r2(x.last - p.close), pct: r2((x.last / p.close - 1) * 100), high: x.high, low: x.low, up: x.advance, ref: x.noChange, dn: x.decline, vol: x.accumulatedVol, val: r2(x.accumulatedVal), ptVal: r2(x.accumulatedPtVal), time: x.time };
  const batBuoc = !(c === 'HNX' && HNX_TUY_CHON);
  if (batBuoc && x.time < '14:45') chuaChot.push(`${c} mới có số tới ${x.time}`);
  // Điểm chốt chính thức (UPCoM tính lại sau 15:00 nên khác số trong phiên)
  const q = (await j(`vnmarket_prices?q=code:${c}~date:${D}&size=1`))[0];
  if (q?.close && q.time >= '15:00') Object.assign(idx[c], { last: q.close, chg: r2(q.close - p.close), pct: r2((q.close / p.close - 1) * 100) });
  else if (batBuoc) chuaChot.push(`${c} chưa có điểm chốt chính thức`);
}
const chuoi = async d => {
  const s = await j(`index_intraday_histories?sort=time:asc&q=code:VNINDEX~tradingDate:${d}&fields=tradingDate_Time,accumulatedVal,last&size=100000`), kl = {}, diem = {};
  for (const x of s) { const t = x.tradingDate_Time.slice(11, 14) + String(Math.floor(+x.tradingDate_Time.slice(14, 16) / 5) * 5).padStart(2, '0'); kl[t] = Math.round(x.accumulatedVal); diem[t] = x.last; }
  return { kl, diem };
};
const nay = await chuoi(D), truoc = await chuoi(prev);
const liq = { today: nay.kl, prev: truoc.kl };
const fr = (await j(`foreigns?q=code:HNX,VNINDEX,UPCOM~tradingDate:lte:${D}&sort=tradingDate:desc&size=60&fields=code,tradingDate,buyVal,sellVal,netVal,netVol`))
  .map(x => [x.code, x.tradingDate.slice(5), r2(x.buyVal / 1e9), r2(x.sellVal / 1e9), r2(x.netVal / 1e9), r2(x.netVol / 1e6)]);
const pe0 = await j(`ratios?q=ratioCode:PRICE_TO_EARNINGS~code:VNINDEX&sort=reportDate:desc&size=260&fields=value,reportDate`), pv = pe0.map(x => x.value);
const pe = { last: pe0[0].reportDate, val: r2(pv[0]), min1Y: r2(Math.min(...pv)), max1Y: r2(Math.max(...pv)), minDate: pe0[pv.indexOf(Math.min(...pv))].reportDate };
const lichSu = await j(`vnmarket_prices?q=code:VNINDEX~date:lt:${D}&sort=date:desc&size=260`);
const kl20 = sum(lichSu.slice(0, 20).map(x => x.nmVolume || 0)) / 20;
const soVoiTB20 = kl20 > 0 ? Math.round(idx.VNINDEX.vol / kl20 * 100) : null;
let lienTiep = 0; { const dau = Math.sign(idx.VNINDEX.chg); let c = idx.VNINDEX.last; for (const x of lichSu) { if (Math.sign(c - x.close) !== dau) break; lienTiep++; c = x.close; } }
const dongThapHon = lichSu.find(x => x.close < idx.VNINDEX.last)?.date, dongCaoHon = lichSu.find(x => x.close > idx.VNINDEX.last)?.date;

// 2. Giá cả ba sàn, khối ngoại từng mã (thay FireAnt)
const gia = {}, ngoai = {}, doRong = {};
for (const f of ['HOSE', 'HNX', 'UPCOM']) {
  const g = (await j(`stock_prices?q=floor:${f}~date:${D}&size=2000`)).filter(x => x.type === 'STOCK' || x.type === 'IFC' || x.type === 'ETF');
  for (const x of g) gia[x.code] = x;
  { const k = g.filter(x => x.type === 'STOCK' && x.nmVolume > 0), c = { HOSE: 'VNINDEX', HNX: 'HNX', UPCOM: 'UPCOM' }[f];  // gồm cả mã trần/sàn
    if (idx[c]) Object.assign(idx[c], { up: k.filter(x => x.change > 0).length, ref: k.filter(x => x.change === 0).length, dn: k.filter(x => x.change < 0).length }); }
  if (f === 'HOSE') doRong.san = g.filter(x => x.type === 'STOCK' && x.nmVolume > 0 && x.close === x.floorPrice).map(x => x.code), doRong.tran = g.filter(x => x.type === 'STOCK' && x.nmVolume > 0 && x.close === x.ceilingPrice).map(x => x.code);
  if (f === 'HOSE') for (const x of await j(`foreigns?q=floor:HOSE~tradingDate:${D}&size=2000`)) if (/^[A-Z0-9]{3}$/.test(x.code)) ngoai[x.code] = x;
}
const ng = Object.values(ngoai).sort((a, b) => b.netVal - a.netVal);
{ const san = fr.find(x => x[0] === 'VNINDEX' && x[1] === D.slice(5)), ma = ty(sum(ng.map(x => x.netVal)));
  if (!san || !ng.some(x => x.netVal)) chuaChot.push('khối ngoại chưa có số');
  else if (Math.abs(san[4] - ma) > Math.max(20, Math.abs(san[4]) * 0.1)) canhBao.push(`Khối ngoại HOSE theo sàn ${san[4]} khác tổng từng mã ${ma} tỷ`); }
const muaRong = ng.slice(0, 5).map(x => [x.code, ty(x.netVal)]), banRong = ng.slice(-5).reverse().map(x => [x.code, ty(x.netVal)]);
const hose = Object.values(gia).filter(x => x.floor === 'HOSE' && x.type === 'STOCK');

// 3. Vốn hoá phiên trước → tác động VN-Index (HOSE) và % từng ngành ICB cấp 2 (ba sàn, bình quân theo vốn hoá)
const von = {}, coPhieu = Object.values(gia).filter(x => x.type === 'STOCK');
for (let k = 0; k < coPhieu.length; k += 60) {
  const ds = coPhieu.slice(k, k + 60).map(x => x.code).join(',');
  const tu = new Date(Date.parse(prev) - 6 * 864e5).toISOString().slice(0, 10);
  for (const x of await j(`ratios?q=ratioCode:MARKETCAP~code:${ds}~reportDate:gte:${tu}~reportDate:lte:${prev}&sort=reportDate:desc&size=2000&fields=code,value,reportDate`)) von[x.code] ??= x.value;
}
const tong = sum(hose.map(x => von[x.code] || 0));
const tacDong = hose.filter(x => von[x.code]).map(x => [x.code, r2(von[x.code] * x.pctChange / 100 / tong * idx.VNINDEX.prevClose)]).sort((a, b) => b[1] - a[1]);
const tongTD = r2(sum(tacDong.map(x => x[1])));
if (Math.abs(tongTD - idx.VNINDEX.chg) > Math.max(1.5, Math.abs(idx.VNINDEX.chg) * 0.12)) canhBao.push(`Tổng tác động từng mã ${tongTD} lệch so với VN-Index ${idx.VNINDEX.chg}`);
const TEN = { 'Xây dựng & Vật liệu': 'Xây dựng & VL', 'Hàng hóa và dịch vụ công nghiệp': 'Hàng & DV CN', 'Ôtô & linh kiện phụ tùng': 'Ôtô & phụ tùng', 'Thực phẩm & Đồ uống': 'Thực phẩm & ĐU', 'Đồ dùng cá nhân và đồ gia dụng': 'Hàng gia dụng', 'Dịch vụ bán lẻ': 'Bán lẻ', 'Phương tiện truyền thông': 'Truyền thông', 'Du lịch & Giải trí': 'Du lịch & GT', 'Dịch vụ tiện ích': 'Tiện ích', 'Dịch vụ tài chính': 'Dịch vụ TC' };
const sectors = [];
for (const n of await j('industry_classification?q=industryLevel:2&size=50')) {
  const m = n.codeList.split(',').filter(c => gia[c] && von[c]);
  if (m.length) sectors.push([TEN[n.vietnameseName.trim()] || n.vietnameseName.trim(), r2(sum(m.map(c => von[c] * gia[c].pctChange)) / sum(m.map(c => von[c]))), m.length]);
}
sectors.sort((a, b) => b[1] - a[1]);

// 4. Cổ phiếu nổi bật HOSE (khớp ≥ 10 tỷ) và lịch quyền 10 ngày tới
const noi = hose.filter(x => x.nmValue >= 10e9).sort((a, b) => b.pctChange - a.pctChange);
const gon = x => [x.code, r2(x.pctChange), x.close, ty(x.nmValue)];
const den = new Date(Date.parse(D) + 10 * 864e5).toISOString().slice(0, 10);
let lich = [];
try {
  lich = (await j(`events?q=effectiveDate:gt:${D}~effectiveDate:lte:${den}~locale:VN&sort=effectiveDate:asc&size=500`))
    .filter(x => /^[A-Z0-9]{3}$/.test(x.code) && /DIVIDEND|STOCKDIV|KINDDIV|RIGHT|BONUS/i.test(x.type) && !/meeting/i.test(x.type) && gia[x.code])
    .map(x => [x.effectiveDate, x.code, gia[x.code].floor, String(x.note || x.typeDesc || '').slice(0, 90), gia[x.code].nmValue])
    .sort((a, b) => a[0].localeCompare(b[0]) || b[4] - a[4]);
} catch (e) { canhBao.push('Lịch quyền: ' + e.message); }

// 5. Mẫu nến rổ VN100: dùng nguyên thuật toán scripts/mau-nen/ (danh sách VN100 lấy trong quet-trinh-duyet.js)
const MN = path.join(HERE, '..', 'mau-nen');
const nd = fs.readFileSync(path.join(MN, 'nhan-dien.js'), 'utf8');
const { nhanDienMauNen, dangChuY } = new Function(nd + '\nreturn {nhanDienMauNen,dangChuY};')();
const ro = [...fs.readFileSync(path.join(MN, 'quet-trinh-duyet.js'), 'utf8').match(/VN100_DU_PHONG = \[([\s\S]*?)\]/)[1].matchAll(/'([A-Z0-9]{3})'/g)].map(x => x[1]);
const tuNgay = new Date(Date.parse(D) - 420 * 864e5).toISOString().slice(0, 10), nen = {};
for (let k = 0; k < ro.length; k += 5)
  for (const x of await j(`stock_prices?sort=date&q=code:${ro.slice(k, k + 5).join(',')}~date:gte:${tuNgay}~date:lte:${D}&size=2000`))
    (nen[x.code] ??= []).push([x.date, x.adOpen, x.adHigh, x.adLow, x.adClose, x.nmVolume]);
const VUNG = { 'đáy 60 phiên': 'vùng đáy 60 phiên', 'đỉnh 60 phiên': 'vùng đỉnh 60 phiên', MA50: 'đường MA50', MA200: 'đường MA200' };
const tatCa = [], thieu = [];
for (const s of ro) {
  const b = nen[s]?.sort((a, c) => a[0].localeCompare(c[0]));
  if (!b || b.length < 210 || b.at(-1)[0] !== D) { thieu.push(s); continue; }
  const i = b.length - 1;
  for (const m of nhanDienMauNen(b, i)) {
    const cy = dangChuY(m, b, i), vung = cy.vung.map(v => VUNG[v]).join(', '), h = m.huong > 0 ? '++' : '--';
    tatCa.push({ ma: s, mau: m.ten, huong: m.huong > 0 ? 'tăng' : 'giảm', vung, klLan: r2(cy.klLan), dong: b[i][4], chuY: cy.chuY,
      dong_ban_tin: [s, `${h}${m.ten}${h}${vung ? ' tại ' + vung : ''} · KL **${cy.klLan.toFixed(1).replace('.', ',')} lần** TB20 · chờ phiên sau xác nhận`] });
  }
}
const chuY = tatCa.filter(x => x.chuY).sort((a, b) => b.klLan - a.klLan).slice(0, 5);
const mauNen = { ngay: D, ro: 'VN100 (danh sách trong script)', so_ma: ro.length - thieu.length, thieu, so_mau: tatCa.length, chu_y: chuY, khac: tatCa.filter(x => !x.chuY).map(x => x.ma + ' ' + x.mau) };
if (thieu.length > 5) canhBao.push(`Quét nến thiếu ${thieu.length} mã`);

fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'nen.json'), JSON.stringify(Object.fromEntries([...new Set(chuY.map(x => x.ma))].map(s => [s, nen[s].slice(-260).map(b => [b[0].slice(2), b[1], b[2], b[3], b[4], Math.round(b[5] / 1000)])]))));
const tkSang = Object.entries(liq.today).filter(([t]) => t <= '11:30').at(-1), tkSangTr = Object.entries(liq.prev).filter(([t]) => t <= '11:30').at(-1);
const vnRong = fr.filter(x => x[0] === 'VNINDEX').slice(0, 20);
const tomTat = { phien: D, phien_truoc: prev, idx, lien_tiep: lienTiep, dong_thap_hon_gan_nhat: dongThapHon, dong_cao_hon_gan_nhat: dongCaoHon, kl_so_TB20_pct: soVoiTB20,
  khop_phien_truoc: Object.values(liq.prev).at(-1), khop_sang: tkSang, khop_sang_truoc: tkSangTr, pe,
  san: doRong.san, tran: doRong.tran, ngoai_san: fr.filter(x => x[1] === D.slice(5)), ngoai_20p: { ban_rong: vnRong.filter(x => x[4] < 0).length, tong: r2(sum(vnRong.map(x => x[4])), 0) }, mua_rong: muaRong, ban_rong: banRong,
  keo: tacDong.slice(0, 5), ghi: tacDong.slice(-5).reverse(), nganh: sectors.map(x => x.slice(0, 2)),
  tang: noi.slice(0, 8).map(gon), giam: noi.slice(-8).reverse().map(gon), khop_lon: [...hose].sort((a, b) => b.nmValue - a.nmValue).slice(0, 5).map(gon),
  thoa_thuan: [...hose].sort((a, b) => b.ptValue - a.ptValue).slice(0, 5).map(x => [x.code, ty(x.ptValue)]), lich_quyen: lich.slice(0, 25).map(x => x.slice(0, 4)), mau_nen: mauNen, chua_chot: chuaChot, canh_bao: canhBao };
fs.writeFileSync(path.join(OUT, 'data.json'), JSON.stringify({ D, prev, idx, liq, fr, pe, sectors: sectors.map(x => x.slice(0, 2)), chart: Object.entries(nay.diem), tom_tat: tomTat }));
console.log(JSON.stringify(tomTat));
// Mã thoát 4 = số chưa chốt: chờ vài phút rồi chạy lại.
if (chuaChot.length) process.exitCode = 4;
