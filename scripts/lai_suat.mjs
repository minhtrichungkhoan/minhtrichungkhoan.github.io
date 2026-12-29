// Lãi suất Mỹ – Việt Nam và tỷ giá USD/VND cho trang Dòng tiền.
//   node scripts/lai_suat.mjs         lấy số tự động, ghi data/lai-suat-tu-dong.json (việc so-lieu, thư mục data được giữ giữa các lượt)
//   node scripts/lai_suat.mjs --gop   ghép vào dong-tien/lai-suat.json ngay trước khi đăng web (không lưu vào repo)
// Tự động: lãi suất Fed, lợi suất Mỹ 10 năm (FRED), đấu thầu trái phiếu Kho bạc 10 năm (HNX), giá bán USD (Vietcombank).
// Nhập tay trong dong-tien/lai-suat.json: dieu_hanh.vn, qua_dem, omo (Ngân hàng Nhà nước không cho máy chủ truy cập).
// Nguồn nào lỗi hoặc số bất thường thì giữ số cũ của nguồn đó, không ước đoán.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const F_TAY = path.join(ROOT, 'dong-tien/lai-suat.json'), F_TD = path.join(ROOT, 'data/lai-suat-tu-dong.json');
const doc = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const TAY = doc(F_TAY), CU = doc(F_TD) || {};
const nay = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
const dmy = (d) => d.split('-').reverse().join('/'), thang = (d) => d.slice(5, 7) + '/' + d.slice(0, 4), iso = (t) => t.slice(3) + '-' + t.slice(0, 2);
const trong = (v, a, b) => Number.isFinite(v) && v >= a && v <= b;

async function tai(u) {
  for (let k = 0; ; k++) try {
    const r = await fetch(u, { signal: AbortSignal.timeout(30000) }); if (!r.ok) throw new Error('HTTP ' + r.status); return await r.text();
  } catch (e) { if (k >= 2) throw e; await new Promise((x) => setTimeout(x, 2000 * (k + 1))); }
}
async function fred(id, tu) {
  const L = (await tai(`https://fred.stlouisfed.org/graph/fredgraph.csv?id=${id}&cosd=${tu}`)).trim().split(/\r?\n/).slice(1).map((x) => x.split(',')).map(([d, v]) => [d, v === '' || v === '.' ? NaN : +v]).filter((x) => /^\d{4}-\d\d-\d\d$/.test(x[0]) && trong(x[1], 0, 15));
  if (L.length < 5) throw new Error(id + ' quá ít số'); return L;
}
const cuoiThang = (L) => Object.fromEntries(L.map(([d, v]) => [thang(d), v]));

async function layFed(o) {
  const [T, D] = await Promise.all([fred('DFEDTARU', '2022-12-01'), fred('DFEDTARL', '2022-12-01')]);
  const t = T.at(-1), d = D.at(-1), doi = T.filter((x, i) => i && x[1] !== T[i - 1][1]).at(-1), f = (v) => v.toFixed(2).replace('.', ',');
  if (!trong(t[1] - d[1], 0, 0.5)) throw new Error('khoảng lãi suất Fed bất thường');
  o.fed = { thang: cuoiThang(T), khoang: `${f(d[1])} – ${f(t[1])}%`, ngay: doi ? dmy(doi[0]) : null };
}
async function layMy(o) { const L = await fred('DGS10', `${+nay.slice(0, 4) - 1}-${nay.slice(5, 7)}-01`); o.my = { thang: cuoiThang(L), ngay: dmy(L.at(-1)[0]), phien: L.slice(-40) }; }
async function layVN(o) {
  const h = await tai('https://hnx.vn/ModuleReportBonds/Bond_DauThau/Bond_KetQua_DauThau');
  const chu = (x) => x.replace(/<[^>]+>/g, ' ').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
  const R = [...h.matchAll(/<tr[\s\S]*?<\/tr>/g)].map((r) => [...r[0].matchAll(/<t[hd][\s\S]*?<\/t[hd]>/g)].map((c) => chu(c[0]))).filter((r) => r.length > 15);
  const H = R[0], cot = (re) => { const i = H.findIndex((x) => re.test(x)); if (i < 0) throw new Error('HNX đổi bảng: ' + re); return i; };
  const cT = cot(/^Tên TCPH/i), cK = cot(/^Kỳ hạn/i), cD = cot(/^Ngày TCPH/i), cG = cot(/^GT trúng thầu$/i), cL = cot(/^(LS|Lãi suất|Vùng LS)?.*trúng thầu.*%/i);
  o.vn = { ...(CU.vn || {}) }; let n = 0;
  for (const r of R.slice(1).reverse()) { // cũ trước, mới sau: phiên mới nhất trong tháng được giữ
    if (!/Kho bạc/i.test(r[cT]) || !/^10 Năm$/i.test(r[cK]) || !(+r[cG].replace(/\./g, '') > 0)) continue;
    const d = r[cD].split('/').reverse().join('-'), v = +r[cL].replace(',', '.'); if (!/^\d{4}-\d\d-\d\d$/.test(d) || !trong(v, 1, 12)) continue;
    const m = thang(d); if (!o.vn[m] || o.vn[m][1] <= d) o.vn[m] = [v, d]; n++;
  }
  console.log('HNX: cột lãi suất =', H[cL], '|', n, 'phiên 10 năm trúng thầu');
}
async function layUSD(o) {
  const S = { ...Object.fromEntries(TAY.usd), ...(CU.usd || {}) }, co = Object.keys(S).sort(), het = co.at(-2);
  o.usd = { ...(CU.usd || {}) }; let truoc = S[het];
  for (let t = Date.parse(het) + 864e5, n = 0; n < 45; t += 864e5) {
    const d = new Date(t).toISOString().slice(0, 10); if (d > nay || (d === nay && new Date(Date.now() + 7 * 3600e3).getUTCHours() < 9)) break; // trước 9h ngân hàng chưa niêm yết giá mới
    const w = new Date(t).getUTCDay(); if (!w || w === 6) continue; n++;
    const j = JSON.parse(await tai('https://www.vietcombank.com.vn/api/exchangerates?date=' + d)), v = +(j.Data || []).find((x) => x.currencyCode === 'USD')?.sell;
    if (String(j.Date).slice(0, 10) !== d || !trong(v, 20000, 40000) || Math.abs(v / truoc - 1) > 0.03) { console.log('Vietcombank bỏ qua', d, v); continue; }
    o.usd[d] = truoc = v;
  }
}

if (process.argv.includes('--gop')) {
  const A = CU, x = TAY; let co = 0;
  if (A.fed) {
    const T = Object.keys(A.fed.thang).filter((t) => iso(t) >= '2023-01').sort((a, b) => (iso(a) < iso(b) ? -1 : 1)), V = Object.fromEntries(x.dieu_hanh.thang.map((t, i) => [t, x.dieu_hanh.vn[i]])); let v = null;
    x.dieu_hanh = { ...x.dieu_hanh, thang: T, fed: T.map((t) => A.fed.thang[t]), vn: T.map((t) => (v = V[t] ?? v)), fed_khoang: A.fed.khoang, fed_ngay: A.fed.ngay || x.dieu_hanh.fed_ngay }; co++;
  }
  const my = Object.fromEntries(x.tp10.thang.map((t, i) => [t, x.tp10.my[i]])), vn = Object.fromEntries(x.tp10.thang.map((t, i) => [t, x.tp10.vn[i]]));
  if (A.my) { Object.assign(my, A.my.thang); x.tp10.my_ngay = A.my.ngay; if (A.my.phien) x.my10 = A.my.phien; co++; }
  if (A.vn && Object.keys(A.vn).length) { let d = ''; for (const [t, [v, n]] of Object.entries(A.vn)) { vn[t] = v; if (n > d) d = n; } if (d >= x.tp10.vn_ngay.split('/').reverse().join('-')) x.tp10.vn_ngay = dmy(d); co++; }
  const T = [...new Set([...Object.keys(my), ...Object.keys(vn)])].sort((a, b) => (iso(a) < iso(b) ? -1 : 1)).slice(-13);
  x.tp10 = { ...x.tp10, thang: T, my: T.map((t) => my[t] ?? null), vn: T.map((t) => vn[t] ?? null) };
  if (A.usd && Object.keys(A.usd).length) { x.usd = Object.entries({ ...Object.fromEntries(x.usd), ...A.usd }).sort((a, b) => (a[0] < b[0] ? -1 : 1)).slice(-262); co++; }
  if (co && A.luc) x.cap_nhat = dmy(A.luc);
  fs.writeFileSync(F_TAY, JSON.stringify(x)); console.log(`lãi suất: ghép ${co}/4 nguồn, cập nhật ${x.cap_nhat}, USD ${x.usd.at(-1)}`);
} else {
  const o = { ...CU }; let ok = 0;
  for (const [ten, f] of [['Fed', layFed], ['Mỹ 10 năm', layMy], ['HNX', layVN], ['Vietcombank', layUSD]]) {
    const p = { ...o }; try { await f(p); Object.assign(o, p); ok++; } catch (e) { console.log('Lỗi', ten, '- giữ số cũ:', e.message); }
  }
  if (ok) { o.luc = nay; fs.mkdirSync(path.dirname(F_TD), { recursive: true }); fs.writeFileSync(F_TD, JSON.stringify(o)); }
  console.log(`lãi suất: ${ok}/4 nguồn`, JSON.stringify({ fed: o.fed?.khoang, tu: o.fed?.ngay, my: o.my?.ngay, vn: o.vn, usd: o.usd }));
}
