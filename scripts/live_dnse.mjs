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
const STOCKS = [...new Set([...TICKERS, ...VN30, ...extra])].sort();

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
