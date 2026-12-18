// Lấy giá trong phiên từ API DNSE (services.entrade.com.vn/chart-api/v2/ohlcs)
// và lưu vào data/live.json cho trang web đọc (live.js).
// Trình duyệt không gọi thẳng được API DNSE (bị chặn CORS) nên máy chủ GitHub lấy hộ.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { TICKERS } from './update_data.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const API = 'https://services.entrade.com.vn/chart-api/v2/ohlcs/';
const VN30 = ['ACB', 'BCM', 'BID', 'BVH', 'CTG', 'FPT', 'GAS', 'GVR', 'HDB', 'HPG', 'KDH', 'LPB', 'MBB', 'MSN', 'MWG', 'NVL', 'PDR', 'PLX', 'PNJ', 'POW', 'SAB', 'SHB', 'SSB', 'SSI', 'STB', 'TCB', 'TPB', 'VCB', 'VHM', 'VIB', 'VIC', 'VJC', 'VNM', 'VPB', 'VRE'];
const IDX = [['VNINDEX', 'index'], ['VN30', 'index'], ['HNX', 'index'], ['UPCOM', 'index'], ['VN30F1M', 'derivative']];

let extra = [];
try { extra = fs.readdirSync(path.join(ROOT, 'data/px')).map((f) => f.replace(/\.json$/, '')).filter((s) => /^[A-Z0-9]{3}$/.test(s)); } catch {}
// các mã có báo cáo CTCK (mục Khuyến nghị CTCK) — lấy luôn giá đóng cửa ghi ra ctck/gia.json
let CTCK = [];
try { CTCK = JSON.parse(fs.readFileSync(path.join(ROOT, 'ctck/index.json'), 'utf8')).ma || []; } catch {}
CTCK = (Array.isArray(CTCK) ? CTCK : Object.keys(CTCK)).filter((s) => /^[A-Z0-9]{3}$/.test(s));
const STOCKS = [...new Set([...TICKERS, ...VN30, ...extra, ...CTCK])].sort();

const now = () => Math.floor(Date.now() / 1000);
const vnDate = (s) => new Date((s + 7 * 3600) * 1000).toISOString().slice(0, 10);
const r2 = (v) => Math.round(v * 100) / 100;

async function get(kind, sym, res, from) {
  const url = `${API}${kind}?from=${from}&to=${now() + 60}&symbol=${sym}&resolution=${res}`;
  for (let k = 0; k < 3; k++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' }, signal: AbortSignal.timeout(15000) });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const j = await r.json();
      if (!j || !Array.isArray(j.t)) return [];
      return j.t.map((t, i) => ({ t, o: +j.o[i], h: +j.h[i], l: +j.l[i], c: +j.c[i], v: +(j.v?.[i] || 0) })).filter((b) => Number.isFinite(b.c));
    } catch (e) {
      if (k === 2) throw e;
      await new Promise((r) => setTimeout(r, 800 * (k + 1)));
    }
  }
}

async function pool(items, n, fn) {
  const out = []; let i = 0;
  await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const x = items[i++]; out.push(await fn(x)); } }));
  return out;
}

const out = { updated: now(), src: 'DNSE', idx: {}, st: {}, err: {} };

for (const [sym, kind] of IDX) {
  try {
    const [dd, mm] = await Promise.all([get(kind, sym, '1D', now() - 20 * 86400), get(kind, sym, '1', now() - 6 * 86400)]);
    if (!dd.length && !mm.length) { out.err[sym] = 'trống'; continue; }
    const day = mm.length ? vnDate(mm.at(-1).t) : vnDate(dd.at(-1).t);
    const today = mm.filter((b) => vnDate(b.t) === day);
    const prevs = dd.filter((b) => vnDate(b.t) < day);
    // đường trong phiên: lấy mỗi 5 phút một điểm cho gọn
    const sp = today.filter((_, i) => i % 5 === 0 || i === today.length - 1).map((b) => r2(b.c));
    out.idx[sym] = {
      d: day,
      t: today.length ? today.at(-1).t : dd.at(-1).t,
      c: r2(today.length ? today.at(-1).c : dd.at(-1).c),
      p: prevs.length ? r2(prevs.at(-1).c) : null,
      sp,
    };
  } catch (e) { out.err[sym] = String(e.message || e); }
}

await pool(STOCKS, 6, async (s) => {
  try {
    const dd = await get('stock', s, '1D', now() - 12 * 86400);
    if (dd.length) out.st[s] = dd.slice(-3).map((b) => [vnDate(b.t), Math.round(b.o * 1000), Math.round(b.h * 1000), Math.round(b.l * 1000), Math.round(b.c * 1000), b.v]);
  } catch (e) { out.err[s] = String(e.message || e); }
});

const nIdx = Object.keys(out.idx).length, nSt = Object.keys(out.st).length;
console.log(`live: ${nIdx} chỉ số, ${nSt}/${STOCKS.length} mã, lỗi ${Object.keys(out.err).length}`);
for (const [k, v] of Object.entries(out.idx)) console.log(k, v.d, v.c, 'tham chiếu', v.p, 'điểm', v.sp.length);
if (Object.keys(out.err).length) console.log('lỗi:', JSON.stringify(out.err).slice(0, 500));
if (!nIdx && !nSt) { console.log('Không lấy được gì, giữ live.json cũ'); process.exit(0); }
fs.mkdirSync(path.join(ROOT, 'data'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'data/live.json'), JSON.stringify(out));

// Giá đóng cửa cho mục Khuyến nghị CTCK: trước 15h00 giờ VN chỉ dùng phiên đã đóng (bỏ nến đang chạy hôm nay)
if (CTCK.length) {
  const vnNow = new Date(Date.now() + 7 * 3600 * 1000);
  const homNay = vnNow.toISOString().slice(0, 10);
  const daDong = vnNow.getUTCHours() >= 15;
  const best = {};
  for (const s of CTCK) {
    const bars = (out.st[s] || []).filter((b) => daDong || b[0] < homNay);
    if (bars.length && bars.at(-1)[4] > 0) best[s] = bars.at(-1);
  }
  const ngays = Object.values(best).map((b) => b[0]).sort();
  if (ngays.length) {
    const ngay = ngays.at(-1);
    const gia = {};
    for (const [s, b] of Object.entries(best).sort()) if (b[0] === ngay) gia[s] = b[4];
    const thieu = CTCK.filter((s) => !gia[s]);
    console.log(`ctck/gia.json: ngày ${ngay}, ${Object.keys(gia).length}/${CTCK.length} mã, thiếu: ${thieu.join(' ')}`);
    if (Object.keys(gia).length >= CTCK.length * 0.8) {
      fs.writeFileSync(path.join(ROOT, 'ctck/gia.json'), JSON.stringify({ ngay, nguon: 'DNSE', gia }));
    } else console.log('ctck/gia.json: thiếu quá nhiều mã, giữ file cũ');
  }
}
