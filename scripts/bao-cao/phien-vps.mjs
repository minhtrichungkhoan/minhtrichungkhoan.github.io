// NGUỒN DỰ PHÒNG 2 cho Bản tin cuối phiên: ghép số từ bảng giá VPS (trang web đang dùng sẵn) + DNSE (đường trong phiên) + số liệu của web.
// Chạy trên GitHub Actions mỗi lần đăng web, ghi data/phien.json → https://minhtrichungkhoan.com.vn/data/phien.json
// Khoá giống data.json của lay-so-lieu.mjs (D, prev, idx, liq, fr, pe, sectors, chart, tom_tat) + "nen". Chỗ nào nguồn không có thì để null, KHÔNG đoán.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), DATA = path.join(HERE, '..', '..', 'data');
const rj = (f, d = null) => { try { return JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8')); } catch { return d; } };
const vn = new Date(Date.now() + 7 * 3600e3), D = vn.toISOString().slice(0, 10), GIO = vn.toISOString().slice(11, 16);
const dung = (m) => { console.log('phien.json: bỏ qua,', m); process.exit(0); };
if ([0, 6].includes(vn.getUTCDay()) || GIO < '09:20') dung('ngoài giờ có số phiên hôm nay');
const lay = async (u) => { let e; for (let k = 0; k < 3; k++) { try { const r = await fetch(u, { signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error('HTTP ' + r.status); return await r.json(); } catch (x) { e = x; await new Promise((s) => setTimeout(s, 1500 * (k + 1))); } } throw e; };
const V = 'https://bgapidatafeed.vps.com.vn/', r2 = (x, n = 2) => +(+x).toFixed(n), sum = (a) => a.reduce((s, x) => s + x, 0);
const canhBao = [], chuaChot = [];

// 1. Chỉ số
const vni = rj('px/VNINDEX.json')?.bars || []; if (!vni.length) dung('thiếu lịch sử VN-Index');
const cu = vni.filter((b) => b[0] < D), prev = cu.at(-1)[0];
const idx = {};
for (const x of await lay(V + 'getlistindexdetail/10,02,03')) {
  const c = { 10: 'VNINDEX', '02': 'HNX', '03': 'UPCOM' }[x.mc]; if (!c) continue;
  if (!(+x.value > 0)) { if (c === 'VNINDEX') dung('bảng giá chưa có giao dịch'); canhBao.push(`${c} không có giao dịch: bỏ khỏi ảnh và bản tin`); continue; }
  idx[c] = { last: r2(x.cIndex), prevClose: r2(x.oIndex), chg: r2(x.cIndex - x.oIndex), pct: r2((x.cIndex / x.oIndex - 1) * 100), high: null, low: null, vol: +x.vol, val: r2(x.value / 1e3), ptVal: null, time: String(x.time).slice(0, 5) };
  if (idx[c].time < '14:45') chuaChot.push(`${c} mới có số tới ${idx[c].time}`);
}
// ngày nghỉ: bảng giá giữ nguyên phiên trước
if (!idx.VNINDEX || idx.VNINDEX.time > GIO || Math.abs(idx.VNINDEX.last - cu.at(-1)[4]) < 0.006) dung('bảng giá vẫn là phiên trước (ngày nghỉ?)');
let chart = [], liq = {};
try {
  const t0 = Date.parse(D) / 1000, k = await lay(`https://services.entrade.com.vn/chart-api/v2/ohlcs/index?from=${t0}&to=${Math.floor(Date.now() / 1000) + 60}&symbol=VNINDEX&resolution=1`), diem = {}, kl = {}; let lk = 0; const T = Math.max(sum(k.v || []), idx.VNINDEX.vol);
  (k.t || []).forEach((t, i) => { const h = new Date((t + 7 * 3600) * 1000).toISOString(); if (h.slice(0, 10) !== D) return; const m = h.slice(11, 14) + String(Math.floor(+h.slice(14, 16) / 5) * 5).padStart(2, '0'); lk += k.v[i]; diem[m] = r2(k.c[i]); kl[m] = Math.round(lk / T * idx.VNINDEX.val); });
  if (k.h?.length) Object.assign(idx.VNINDEX, { high: r2(Math.max(...k.h, idx.VNINDEX.last)), low: r2(Math.min(...k.l, idx.VNINDEX.last)) });
  chart = Object.entries(diem); liq = kl;
  const cuoi = chart.at(-1)?.[0] || '00:00', phut = (h) => +h.slice(0, 2) * 60 + +h.slice(3, 5);
  if (phut(idx.VNINDEX.time) - phut(cuoi) > 12) (idx.VNINDEX.time >= '14:45' ? chuaChot : canhBao).push(`đường VN-Index trong phiên mới có tới ${cuoi}`);
} catch (e) { canhBao.push('Không có đường VN-Index trong phiên (DNSE): ' + e.message); }

// 2. Từng mã
const ma = Object.keys(rj('symbols.json', {})).filter((s) => /^[A-Z0-9]{3}$/.test(s)), G = {};
for (let k = 0; k < ma.length; k += 150) for (const x of await lay(V + 'getliststockdata/' + ma.slice(k, k + 150).join(','))) {
  if (x.sType && x.sType !== 'S') continue; const l = +x.lastPrice, r = +x.r, lot = +x.lot || 0; if (!(r > 0)) continue;
  const f = { STO: 'HOSE', STX: 'HNX', UPX: 'UPCOM' }[x.marketId]; if (!f) continue;
  G[x.sym] = { s: x.sym, f, r: r * 1000, p: (l || r) * 1000, o: +x.openPrice * 1000, h: +x.highPrice * 1000, l: +x.lowPrice * 1000, kl: lot * 10, gt: lot * 10 * (+x.avePrice || l) * 1000, tran: +x.c * 1000, san: +x.f * 1000, n: ((+x.fBValue || 0) - (+x.fSValue || 0)) / 1e6, m: (+x.fBValue || 0) / 1e6, b: (+x.fSValue || 0) / 1e6, q: l > 0 && lot > 0 };
}
const all = Object.values(G), co = all.filter((x) => x.q), hose = co.filter((x) => x.f === 'HOSE'), pc = (x) => (x.p / x.r - 1) * 100;
if (hose.length < 150) dung(`chỉ có ${hose.length} mã HOSE`);
for (const [f, c] of [['HOSE', 'VNINDEX'], ['HNX', 'HNX'], ['UPCOM', 'UPCOM']]) if (idx[c]) { const k = co.filter((x) => x.f === f); Object.assign(idx[c], { up: k.filter((x) => x.p > x.r).length, ref: k.filter((x) => x.p === x.r).length, dn: k.filter((x) => x.p < x.r).length }); }

// 3. Khối ngoại: hôm nay từ bảng giá, các phiên trước từ data/khoi-ngoai.json
const kn = rj('khoi-ngoai.json'), md = D.slice(5), sanN = (f) => { const k = all.filter((x) => x.f === f); return [r2(sum(k.map((x) => x.m))), r2(sum(k.map((x) => x.b))), r2(sum(k.map((x) => x.n)))]; };
const fr = [['VNINDEX', md, ...sanN('HOSE'), null], ['HNX', md, ...sanN('HNX'), null], ['UPCOM', md, ...sanN('UPCOM'), null]];
for (const x of (kn?.days || []).filter((x) => x[0] < D && x[4] != null).slice(-19).reverse()) fr.push(['VNINDEX', x[0].slice(5), null, null, x[4], null]);
const hai = fr.filter((x) => x[0] === 'VNINDEX').slice(0, 20), ng = all.filter((x) => x.f === 'HOSE' && x.n).sort((a, b) => b.n - a.n);

// 4. Tác động VN-Index và ngành (vốn hoá = số cổ phiếu trong rank.json × giá tham chiếu)
const NG = { 'Hàng cá nhân': 'Hàng gia dụng', 'Hàng gia dụng': 'Hàng gia dụng', 'Hàng hóa giải trí': 'Hàng gia dụng', 'Thuốc lá': 'Hàng gia dụng', 'Hóa chất': 'Hóa chất', 'Khai khoáng': 'Tài nguyên cơ bản', 'Kim loại': 'Tài nguyên cơ bản', 'Lâm nghiệp và Giấy': 'Tài nguyên cơ bản', 'Sản xuất thực phẩm': 'Thực phẩm & ĐU', 'Bia và đồ uống': 'Thực phẩm & ĐU', 'Dịch vụ tài chính': 'Dịch vụ TC', 'Bất động sản': 'Bất động sản', 'Ngân hàng': 'Ngân hàng', 'Viễn thông di động': 'Viễn thông', 'Viễn thông cố định': 'Viễn thông', 'Bảo hiểm phi nhân thọ': 'Bảo hiểm', 'Bảo hiểm nhân thọ': 'Bảo hiểm', 'Tư vấn & Hỗ trợ Kinh doanh': 'Hàng & DV CN', 'Vận tải': 'Hàng & DV CN', 'Điện tử & Thiết bị điện': 'Hàng & DV CN', 'Hàng công nghiệp': 'Hàng & DV CN', 'Công nghiệp nặng': 'Hàng & DV CN', 'Xây dựng và Vật liệu': 'Xây dựng & VL', 'Truyền thông': 'Truyền thông', 'Phân phối thực phẩm & dược phẩm': 'Bán lẻ', 'Bán lẻ': 'Bán lẻ', 'Dược phẩm': 'Y tế', 'Thiết bị và Dịch vụ Y tế': 'Y tế', 'Nước & Khí đốt': 'Tiện ích', 'Sản xuất & Phân phối Điện': 'Tiện ích', 'Du lịch & Giải trí': 'Du lịch & GT', 'Thiết bị và Phần cứng': 'Công nghệ', 'Phần mềm & Dịch vụ Máy tính': 'Công nghệ', 'Sản xuất Dầu khí': 'Dầu khí', 'Thiết bị, Dịch vụ và Phân phối Dầu khí': 'Dầu khí', 'Ô tô và phụ tùng': 'Ôtô & phụ tùng' };
const von = {}, nganh = {};
for (const [g, rows] of Object.entries(rj('rank.json')?.groups || {})) for (const r of rows) { const x = G[r[0]]; if (!x || !(r[5] > 0) || !(r[6] > 0)) continue; von[r[0]] = r[5] / r[6] * x.r; if (NG[g]) (nganh[NG[g]] ??= []).push(x); }
const hoseAll = all.filter((x) => x.f === 'HOSE' && von[x.s]), tong = sum(hoseAll.map((x) => von[x.s]));
const td = hoseAll.map((x) => [x.s, r2(von[x.s] * (x.p / x.r - 1) / tong * idx.VNINDEX.prevClose)]).sort((a, b) => b[1] - a[1]), tongTD = r2(sum(td.map((x) => x[1])));
if (Math.abs(tongTD - idx.VNINDEX.chg) > Math.max(1.5, Math.abs(idx.VNINDEX.chg) * 0.12)) canhBao.push(`Tổng tác động từng mã ${tongTD} lệch so với VN-Index ${idx.VNINDEX.chg}`);
const sectors = Object.entries(nganh).map(([n, a]) => [n, r2(sum(a.map((x) => von[x.s] * pc(x))) / sum(a.map((x) => von[x.s])))]).sort((a, b) => b[1] - a[1]);

// 5. Mẫu nến VN100: lịch sử data/px + nến hôm nay (ngày không hưởng quyền thì điều chỉnh nến cũ theo giá tham chiếu)
const MN = path.join(HERE, '..', 'mau-nen'), { nhanDienMauNen, dangChuY } = new Function(fs.readFileSync(path.join(MN, 'nhan-dien.js'), 'utf8') + '\nreturn {nhanDienMauNen,dangChuY};')();
const ro = [...fs.readFileSync(path.join(MN, 'quet-trinh-duyet.js'), 'utf8').match(/VN100_DU_PHONG = \[([\s\S]*?)\]/)[1].matchAll(/'([A-Z0-9]{3})'/g)].map((x) => x[1]);
const VUNG = { 'đáy 60 phiên': 'vùng đáy 60 phiên', 'đỉnh 60 phiên': 'vùng đỉnh 60 phiên', MA50: 'đường MA50', MA200: 'đường MA200' }, tatCa = [], thieu = [], N = {};
for (const s of ro) {
  const x = G[s]; let b = (rj(`px/${s}.json`)?.bars || []).filter((q) => q[0] < D).slice(-300);
  if (!x?.q || b.length < 210 || b.at(-1)[0] !== prev) { thieu.push(s); continue; }
  const k = x.r / b.at(-1)[4]; if (Math.abs(k - 1) > 0.002) b = b.map((q) => [q[0], q[1] * k, q[2] * k, q[3] * k, q[4] * k, q[5]]);
  b.push([D, x.o || x.p, x.h || x.p, x.l || x.p, x.p, x.kl]); N[s] = b; const i = b.length - 1;
  for (const m of nhanDienMauNen(b, i)) { const cy = dangChuY(m, b, i), vung = cy.vung.map((v) => VUNG[v]).join(', '), h = m.huong > 0 ? '++' : '--';
    tatCa.push({ ma: s, mau: m.ten, huong: m.huong > 0 ? 'tăng' : 'giảm', vung, klLan: r2(cy.klLan), dong: r2(b[i][4] / 1000), chuY: cy.chuY, dong_ban_tin: [s, `${h}${m.ten}${h}${vung ? ' tại ' + vung : ''} · KL **${cy.klLan.toFixed(1).replace('.', ',')} lần** TB20 · chờ phiên sau xác nhận`] }); }
}
const chuY = tatCa.filter((x) => x.chuY).sort((a, b) => b.klLan - a.klLan).slice(0, 5); if (thieu.length > 5) canhBao.push(`Quét nến thiếu ${thieu.length} mã`);
const nen = Object.fromEntries([...new Set(chuY.map((x) => x.ma))].map((s) => [s, N[s].slice(-260).map((b) => [b[0].slice(2), ...b.slice(1, 5).map((v) => r2(v / 1000)), Math.round(b[5] / 1000)])]));

// 6. Tóm tắt cùng khoá với lay-so-lieu.mjs
const ls = [...cu].reverse(); let lt = 0; { const d = Math.sign(idx.VNINDEX.chg); let c = idx.VNINDEX.last; for (const x of ls) { if (Math.sign(c - x[4]) !== d) break; lt++; c = x[4]; } }
const gon = (x) => [x.s, r2(pc(x)), x.p, r2(x.gt / 1e9, 1)], noi = hose.filter((x) => x.gt >= 10e9).sort((a, b) => pc(b) - pc(a)), den = new Date(Date.parse(D) + 10 * 864e5).toISOString().slice(0, 10);
const tom_tat = { nguon: 'du-phong-web', phien: D, phien_truoc: prev, idx, lien_tiep: lt, dong_thap_hon_gan_nhat: ls.find((x) => x[4] < idx.VNINDEX.last)?.[0], dong_cao_hon_gan_nhat: ls.find((x) => x[4] > idx.VNINDEX.last)?.[0], kl_so_TB20_pct: null, khop_phien_truoc: null, pe: null,
  san: hose.filter((x) => x.p === x.san).map((x) => x.s), tran: hose.filter((x) => x.p === x.tran).map((x) => x.s), ngoai_san: fr.slice(0, 3), ngoai_20p: { ban_rong: hai.filter((x) => x[4] < 0).length, so_phien: hai.length, tong: r2(sum(hai.map((x) => x[4])), 0) }, mua_rong: ng.slice(0, 5).map((x) => [x.s, r2(x.n, 1)]), ban_rong: ng.slice(-5).reverse().map((x) => [x.s, r2(x.n, 1)]),
  keo: td.slice(0, 5), ghi: td.slice(-5).reverse(), nganh: sectors, tang: noi.slice(0, 8).map(gon), giam: noi.slice(-8).reverse().map(gon), khop_lon: [...hose].sort((a, b) => b.gt - a.gt).slice(0, 5).map(gon), thoa_thuan: null,
  lich_quyen: (rj('lich-su-kien.json')?.items || []).filter((e) => e[1] > D && e[1] <= den).slice(0, 25).map((e) => [e[1], e[0], G[e[0]]?.f || '', String(e[3]).slice(0, 90)]),
  mau_nen: { ngay: D, ro: 'VN100 (danh sách trong script)', so_ma: ro.length - thieu.length, thieu, so_mau: tatCa.length, chu_y: chuY, khac: tatCa.filter((x) => !x.chuY).map((x) => `${x.ma} ${x.mau} (${x.huong}${x.vung ? ', ' + x.vung : ''}, KL ${x.klLan} lần TB20)`) }, chua_chot: chuaChot, canh_bao: canhBao };
fs.writeFileSync(path.join(DATA, 'phien.json'), JSON.stringify({ D, prev, luc: GIO, idx, liq: { today: liq, prev: {} }, fr, pe: null, sectors, chart, tom_tat, nen,
  he_so: r2(tong / idx.VNINDEX.prevClose, 4), so_cp: Object.fromEntries(hoseAll.sort((a, b) => von[b.s] - von[a.s]).slice(0, 40).map((x) => [x.s, Math.round(von[x.s] * 1e9 / x.r)])) }));
if (process.argv.includes('--log')) console.log('PHIEN_B64 ' + zlib.gzipSync(fs.readFileSync(path.join(DATA, 'phien.json'))).toString('base64'));
console.log('phien.json:', JSON.stringify(tom_tat));
