// Lấy số liệu kinh doanh 5 quý gần nhất bằng thư viện vnstock-js (npm),
// lưu vào data/fin.json cho trang web đọc. Chạy tự động bằng GitHub Actions.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { khoiNgoai } from './khoi_ngoai.mjs';

// ====== DANH SÁCH MÃ (thêm / bớt tuỳ ý) ======
export const TICKERS = [
  // Ngân hàng
  'VCB', 'BID', 'CTG', 'TCB', 'MBB', 'ACB', 'VPB', 'HDB', 'STB', 'SHB',
  'TPB', 'VIB', 'LPB', 'SSB', 'MSB', 'OCB', 'EIB', 'NAB',
  // Chứng khoán
  'SSI', 'VND', 'HCM', 'VCI', 'FTS', 'SHS', 'MBS', 'VIX',
  // Vốn hoá lớn khác
  'FPT', 'HPG', 'MWG', 'VNM', 'VIC', 'VHM', 'VRE', 'MSN', 'GAS', 'PLX',
  'SAB', 'VJC', 'GVR', 'BCM', 'BVH', 'DGC', 'REE', 'PNJ', 'FRT',
];
const N_Q = 5;
export const GROUP = Object.fromEntries([
  ...['VCB', 'BID', 'CTG', 'TCB', 'MBB', 'ACB', 'VPB', 'HDB', 'STB', 'SHB', 'TPB', 'VIB', 'LPB', 'SSB', 'MSB', 'OCB', 'EIB', 'NAB'].map((t) => [t, 'bank']),
  ...['SSI', 'VND', 'HCM', 'VCI', 'FTS', 'SHS', 'MBS', 'VIX'].map((t) => [t, 'sec']),
]);
const PAUSE_MS = 1500;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- tiện ích chuẩn hoá ----------
export const norm = (s) => String(s)
  .replace(/([a-z])([A-Z])/g, '$1 $2')
  .replace(/đ/g, 'd').replace(/Đ/g, 'D')
  .normalize('NFD').replace(/[̀-ͯ]/g, '')
  .toLowerCase().replace(/[_\-\/]+/g, ' ').replace(/\s+/g, ' ').trim();

export function parsePeriod(x) {
  const s = String(x);
  let m = s.match(/(\d{4})\s*[-_/ ]?\s*q\s*([1-4])/i);
  if (m) return [+m[1], +m[2]];
  m = s.match(/q\s*([1-4])\s*[-_/ ]\s*(\d{2,4})/i);
  if (m) { const y = +m[2]; return [y < 100 ? y + 2000 : y, +m[1]]; }
  return null;
}
const isNum = (v) => v !== null && v !== '' && !Number.isNaN(Number(v)) && typeof v !== 'boolean';

// Tìm mảng bản ghi lớn nhất bên trong kết quả trả về
function findRecords(obj, depth = 0) {
  if (!obj || depth > 4) return null;
  if (Array.isArray(obj)) {
    if (obj.length && typeof obj[0] === 'object' && !Array.isArray(obj[0])) return obj;
    return null;
  }
  if (typeof obj === 'object') {
    let best = null;
    for (const v of Object.values(obj)) {
      const r = findRecords(v, depth + 1);
      if (r && (!best || r.length > best.length)) best = r;
    }
    return best;
  }
  return null;
}

// Đưa về dạng: Map "năm-quý" -> {tênkhoảnmục: giá trị}
// Bản 2.0: rows có thể là [{period/year/quarter, values:{...}}] hoặc [{name, values:[...]}] + mảng kỳ riêng
function flatten(raw) {
  // Dạng vnstock-js 2.0: {fields:[{field,titleVi,titleEn}], rows:[{period:'2026-Q3', values:{isb27: ...}}]}
  if (raw && Array.isArray(raw.rows) && raw.rows.length && raw.rows[0] && typeof raw.rows[0].values === 'object' && !Array.isArray(raw.rows[0].values)) {
    const names = {};
    for (const f of raw.fields || []) {
      if (!f || !f.field) continue;
      names[f.field] = [f.titleVi, f.titleEn].filter(Boolean);
    }
    return raw.rows.map((r) => {
      const v = r.values || {};
      const row = {};
      for (const [k, val] of Object.entries(v)) {
        const ns = names[k];
        if (ns && ns.length) { for (const n of ns) if (!(n in row)) row[n] = val; }
        else row[k] = val;
      }
      // kỳ báo cáo: "2026-Q3"; với chỉ số có thể là "2018-Qundefined" -> lấy quý trong values
      let per = String(r.period || '');
      const y = (per.match(/(\d{4})/) || [])[1] || v.year || v.yearReport;
      const q = (per.match(/Q([1-4])/i) || [])[1] || v.quarter || v.lengthReport;
      row.period = y && q >= 1 && q <= 4 ? `${y}-Q${q}` : per;
      return row;
    });
  }
  const recs = findRecords(raw);
  if (!recs || !recs.length) return raw;
  const r0 = recs[0];
  if (r0 && r0.values && typeof r0.values === 'object' && !Array.isArray(r0.values)) {
    return recs.map((r) => ({ ...r, ...r.values, values: undefined }));
  }
  if (r0 && Array.isArray(r0.values)) {
    // tìm mảng nhãn kỳ cùng độ dài
    const n = r0.values.length;
    let periods = null;
    const scan = (o, d = 0) => {
      if (!o || d > 3 || periods) return;
      if (Array.isArray(o) && o.length === n && o.every((x) => typeof x !== 'object' || x === null || parsePeriod(JSON.stringify(x)))) {
        if (o.filter((x) => parsePeriod(typeof x === 'object' ? JSON.stringify(x) : x)).length >= Math.min(2, n)) periods = o;
        return;
      }
      if (typeof o === 'object') for (const v of Object.values(o)) scan(v, d + 1);
    };
    scan(raw);
    if (periods) {
      const nameK = Object.keys(r0).find((k) => k !== 'values' && typeof r0[k] === 'string') || 'name';
      return periods.map((p, i) => {
        const row = { period: typeof p === 'object' ? JSON.stringify(p) : p };
        for (const r of recs) row[String(r[nameK])] = r.values[i];
        return row;
      });
    }
  }
  return raw;
}

export function toPeriodMap(raw0) {
  const raw = flatten(raw0);
  const recs = findRecords(raw);
  const out = new Map();
  if (!recs) return out;
  const keys = Object.keys(recs[0]);
  const nk = Object.fromEntries(keys.map((k) => [norm(k), k]));
  const yk = nk['year report'] || nk['yearreport'] || nk['year'] || nk['nam'];
  const qk = nk['length report'] || nk['lengthreport'] || nk['quarter'] || nk['quy'] || nk['ky'];
  const pk = keys.find((k) => recs.slice(0, 6).filter((r) => parsePeriod(r[k])).length >= Math.min(3, recs.length));
  if (yk && qk) {
    for (const r of recs) { const q = +r[qk]; if (q >= 1 && q <= 4) out.set(`${+r[yk]}-${q}`, r); }
    return out;
  }
  if (pk) {
    for (const r of recs) { const p = parsePeriod(r[pk]); if (p) out.set(`${p[0]}-${p[1]}`, r); }
    return out;
  }
  // Kỳ báo cáo nằm ở tên trường -> mỗi bản ghi là một khoản mục
  const pkeys = keys.filter((k) => parsePeriod(k));
  if (pkeys.length) {
    const nameK = keys.find((k) => !pkeys.includes(k) && typeof recs[0][k] === 'string') || keys[0];
    for (const pkey of pkeys) {
      const p = parsePeriod(pkey); const row = {};
      for (const r of recs) row[String(r[nameK])] = r[pkey];
      out.set(`${p[0]}-${p[1]}`, row);
    }
  }
  return out;
}

export function findKey(rows, prefer, avoid = []) {
  const keys = new Set(); for (const r of rows) Object.keys(r).forEach((k) => keys.add(k));
  const cands = [...keys].map((k) => [k, norm(k)]);
  for (const key of prefer) {
    let best = null;
    for (const [k, nk] of cands) {
      const base = nk.replace(/\(.*?\)/g, '').trim();
      if (nk.includes(key) && !avoid.some((a) => nk.includes(a))) {
        const score = (base === key ? 0 : 1) * 1000 + base.length;
        if (!best || score < best[0]) best = [score, k];
      }
    }
    if (best) return best[1];
  }
  return null;
}

function scaleFor(key, vals) {
  const nk = norm(key || '');
  if (/\(ty|ty dong|billion/.test(nk)) return 1;
  if (/trieu|million/.test(nk)) return 1e-3;
  if (/\(dong\)|vnd/.test(nk)) return 1e-9;
  const m = Math.max(0, ...vals.filter(isNum).map((v) => Math.abs(Number(v))));
  if (m > 1e8) return 1e-9;
  return 1;
}
const pick = (map, key, ids) => {
  if (!key) return ids.map(() => null);
  const raw = ids.map((i) => map.get(i)?.[key]);
  const sc = scaleFor(key, raw);
  return raw.map((v) => (isNum(v) ? Math.round(Number(v) * sc * 10) / 10 : null));
};

const REV = ['doanh thu thuan', 'net revenue', 'net sales', 'cong doanh thu hoat dong', 'doanh thu hoat dong', 'total operating revenue', 'doanh thu ban hang va cung cap dich vu', 'revenue', 'doanh thu', 'sales'];
const BANK_REV = ['tong thu nhap hoat dong', 'total operating income', 'toi', 'thu nhap lai thuan', 'net interest income'];
const NP = ['loi nhuan sau thue cua co dong cong ty me', 'co dong cua cong ty me', 'cong ty me', 'attributable to parent',
  'attribute to parent', 'parent company', 'share holder income', 'loi nhuan sau thue', 'loi nhuan ke toan sau thue', 'net profit', 'profit after tax', 'net income', 'sau thue'];
const LIAB = ['tong no phai tra', 'no phai tra', 'total liabilities', 'liabilities', 'liability'];
const EQ = ['von chu so huu', 'owners equity', 'owner equity', 'owner s equity', 'total equity', 'equity'];

export function build(incRaw, bsRaw) {
  const inc = toPeriodMap(incRaw), bs = toPeriodMap(bsRaw);
  if (inc.size < 2) throw new Error('không đọc được kỳ báo cáo trong kết quả kinh doanh');
  const ids = [...inc.keys()].sort((a, b) => { const [ya, qa] = a.split('-').map(Number), [yb, qb] = b.split('-').map(Number); return ya - yb || qa - qb; }).slice(-N_Q);
  const incRows = ids.map((i) => inc.get(i)), bsRows = [...bs.values()];
  let revK = findKey(incRows, REV, ['gia von', 'giam tru', 'tai chinh', 'chi phi', 'cost', 'deduction', 'financial', 'growth', 'yoy']);
  let revLabel = 'Doanh thu thuần';
  const bankK = findKey(incRows, BANK_REV, ['growth', 'yoy']);
  if (bankK && !revK) { revK = bankK; revLabel = /tong thu nhap|total operating|toi/.test(norm(bankK)) ? 'Tổng thu nhập hoạt động' : 'Thu nhập lãi thuần'; }
  const npK = findKey(incRows, NP, ['truoc thue', 'before tax', 'chi phi thue', 'tax expense', 'khong kiem soat', 'thieu so', 'minority', 'growth', 'yoy', 'margin']);
  const liabK = findKey(bsRows, LIAB, ['ngan han', 'dai han', 'khac', 'short', 'long', 'va von', 'nguon von', 'and equity', 'other']);
  const eqK = findKey(bsRows, EQ, ['tong cong nguon von', 'no phai tra va', 'liabilities and', 'khac', 'other', 'minority', 'growth', 'return']);
  const rev = pick(inc, revK, ids), np = pick(inc, npK, ids);
  if (rev.every((v) => v == null) && np.every((v) => v == null)) throw new Error('không tìm thấy trường doanh thu / lợi nhuận');
  const last = ids[ids.length - 1]; const y0 = `${+last.split('-')[0] - 1}-4`;
  return {
    q: ids.map((i) => { const [y, q] = i.split('-'); return `Q${q}/${y.slice(2)}`; }),
    rev, np,
    liab: pick(bs, liabK, [last])[0], liab0: pick(bs, liabK, [y0])[0], eq: pick(bs, eqK, [last])[0],
    revLabel, src: 'BCTC quý, nguồn VietCap qua vnstock-js',
    _keys: { rev: revK, np: npK, liab: liabK, eq: eqK },
  };
}



// ---------- giá & chỉ số định giá ----------
export function toBars(raw) {
  const recs = findRecords(raw) || [];
  if (!recs.length) return [];
  const ks = Object.keys(recs[0]); const nk = Object.fromEntries(ks.map((k) => [norm(k), k]));
  const g = (...names) => names.map((n) => nk[n]).find(Boolean);
  const tK = g('time', 'date', 'trading date', 't'), oK = g('open', 'o'), hK = g('high', 'h'), lK = g('low', 'l'), cK = g('close', 'c', 'price'), vK = g('volume', 'v', 'vol');
  if (!tK || !cK) return [];
  const toNum = (x) => (isNum(x) ? Math.round(Number(x) * 100) / 100 : null);
  return recs.map((r) => {
    let t = r[tK]; if (typeof t === 'number') t = new Date(t > 1e12 ? t : t * 1000).toISOString().slice(0, 10);
    t = String(t).slice(0, 10);
    const c = toNum(r[cK]);
    return [t, toNum(r[oK]) ?? c, toNum(r[hK]) ?? c, toNum(r[lK]) ?? c, c, toNum(r[vK]) ?? 0];
  }).filter((b) => b[4] != null).sort((a, b) => (a[0] < b[0] ? -1 : 1));
}

const RATIO_KEYS = {
  pe: ['pe', 'p e', 'price to earning', 'price to earnings'],
  pb: ['pb', 'p b', 'price to book'],
  roe: ['roe', 'return on equity'], roa: ['roa', 'return on assets'],
  eps: ['eps', 'earning per share', 'earnings per share'], bvps: ['bvps', 'book value per share'],
  cap: ['market cap', 'market capitalization', 'von hoa'], sh: ['number of shares mkt cap'],
  gm: ['gross margin', 'gross profit margin', 'bien loi nhuan gop'], nm: ['net margin', 'net profit margin', 'bien loi nhuan rong'],
  de: ['debt to equity', 'de', 'd e', 'liabilities to equity'], dy: ['dividend yield'],
};
// Nguồn trả vốn hoá, P/E, P/B của quý mới nhất theo giá LÚC LẤY SỐ (không phải giá cuối quý). Giá đó = vốn hoá / số cổ phiếu.
// Quy về giá px: lợi nhuận, vốn chủ và số cổ phiếu giữ nguyên, chỉ giá thay đổi.
export function theoGia(r, px) {
  const o = { ...r }; if (!(o.sh > 0) || !(o.cap > 0) || !(px > 0)) return o;
  const k = px / (o.cap / o.sh); for (const f of ['pe', 'pb']) if (o[f] != null) o[f] *= k; o.cap = o.sh * px; return o;
}
export function ratiosLatest(raw) {
  let row = null, label = null;
  const map = toPeriodMap(raw);
  if (map.size) {
    const id = [...map.keys()].sort((a, b) => { const [ya, qa] = a.split('-').map(Number), [yb, qb] = b.split('-').map(Number); return ya - yb || qa - qb; }).pop();
    row = map.get(id); const [y, q] = id.split('-'); label = `Q${q}/${y.slice(2)}`;
  } else {
    const recs = findRecords(flatten(raw)); row = recs ? recs[recs.length - 1] : (raw && typeof raw === 'object' ? raw : null);
  }
  if (!row) return null;
  const pickKey = (r, prefs) => { const ks = Object.keys(r).map((k) => [k, norm(k)]); for (const p of prefs) { const h = ks.find(([, nk]) => nk === p) || ks.find(([, nk]) => nk.startsWith(p + ' ') && !/growth|yoy|change/.test(nk)); if (h) return h[0]; } return null; };
  const keys = Object.keys(row).map((k) => [k, norm(k)]);
  const out = { q: label };
  if (map.size) {
    const ids = [...map.keys()].sort((a, b) => { const [ya, qa] = a.split('-').map(Number), [yb, qb] = b.split('-').map(Number); return ya - yb || qa - qb; }).slice(-20);
    const hist = { q: ids.map((i) => { const [y, q] = i.split('-'); return `Q${q}/${y.slice(2)}`; }) };
    for (const name of ['pe', 'pb', 'roe', 'roa', 'nm', 'gm', 'de', 'eps']) {
      const vals = ids.map((i) => { const r = map.get(i); const k = pickKey(r, RATIO_KEYS[name]); return k && isNum(r[k]) ? Number(r[k]) : null; });
      if (vals.some((v) => v != null)) hist[name] = vals;
    }
    out.hist = hist;
  }
  for (const [name, prefs] of Object.entries(RATIO_KEYS)) {
    let hit = null;
    for (const p of prefs) { hit = keys.find(([, nk]) => nk === p) || keys.find(([, nk]) => nk.startsWith(p + ' ') && !/growth|yoy|change/.test(nk)); if (hit) break; }
    if (hit && isNum(row[hit[0]])) out[name] = Number(row[hit[0]]);
  }
  return out;
}

// ---------- điều phối: toàn bộ mã, giá đầy đủ, BCTC xoay vòng ----------
const argv = process.argv.slice(2);
const MODE = (argv.find((a) => a.startsWith('--mode=')) || '--mode=daily').split('=')[1]; // daily | full | none | ratio (chỉ lấy lại P/E, P/B, vốn hoá, số cổ phiếu)
const ONLY = argv.filter((a) => !a.startsWith('--'));
const WORKERS = 3, CALL_GAP = 350, TIME_BUDGET_MS = 4.5 * 3600e3, ROTATE_DAYS = 7;
const T0 = Date.now();
const clip = (o) => { try { const s = JSON.stringify(o, null, 1); return s.length > 4000 ? s.slice(0, 4000) + '…' : JSON.parse(s); } catch { return String(o).slice(0, 2000); } };


async function retry(fn, tries = 3) {
  let err;
  for (let i = 0; i < tries; i++) {
    try { const r = await fn(); await sleep(CALL_GAP); return r; } catch (e) { err = e; await sleep(1500 * (i + 1) * (/rate|429/i.test(String(e.message)) ? 4 : 1)); }
  }
  throw err;
}
async function pool(items, n, fn) {
  let i = 0; const run = async () => { while (i < items.length) { const k = i++; await fn(items[k], k); } };
  await Promise.all(Array.from({ length: n }, run));
}

// Giữ nến ngày cho 3 năm gần nhất, gộp nến tuần cho giai đoạn cũ hơn (giảm dung lượng)
// chỉ báo phân tích kỹ thuật cho bộ lọc cổ phiếu (tính trên giá đóng cửa ngày)
// trả về [giá, %so MA20, %so MA50, %so MA200, RSI14, MACD-signal, tín hiệu MACD (1 cắt lên / -1 cắt xuống trong 3 phiên), KL/TB20, %cách đỉnh 52 tuần, vượt đỉnh 20 phiên (1/0), %20 phiên, GTGD TB20 (tỷ), ngày, cắt MA50, cắt MA200]
export function taOf(bars) {
  const b = (bars || []).filter((x) => x && x[4] > 0); if (b.length < 60) return null;
  const cl = b.map((x) => x[4]), n = cl.length, L = cl[n - 1];
  const sma = (k) => (n >= k ? cl.slice(-k).reduce((a, v) => a + v, 0) / k : null);
  const pct = (m) => (m ? Math.round((L / m - 1) * 1000) / 10 : null);
  let g = 0, l = 0; for (let i = 1; i <= 14; i++) { const d = cl[i] - cl[i - 1]; if (d > 0) g += d; else l -= d; } g /= 14; l /= 14;
  for (let i = 15; i < n; i++) { const d = cl[i] - cl[i - 1]; g = (g * 13 + Math.max(d, 0)) / 14; l = (l * 13 + Math.max(-d, 0)) / 14; }
  const rsi = l === 0 ? 100 : 100 - 100 / (1 + g / l);
  const ema = (arr, k) => { const a = 2 / (k + 1); const o = []; let e = arr[0]; for (const v of arr) { e = v * a + e * (1 - a); o.push(e); } return o; };
  const e12 = ema(cl, 12), e26 = ema(cl, 26), mac = cl.map((_, i) => e12[i] - e26[i]), sig = ema(mac, 9), hist = mac.map((v, i) => v - sig[i]);
  let x = 0; for (let i = n - 3; i < n; i++) { if (hist[i - 1] <= 0 && hist[i] > 0) x = 1; else if (hist[i - 1] >= 0 && hist[i] < 0) x = -1; }
  const vol = b.map((r) => r[5] || 0), v20 = vol.slice(-21, -1).reduce((a, v) => a + v, 0) / 20;
  const hi = Math.max(...b.slice(-250).map((r) => r[2] || r[4]));
  const prev20 = Math.max(...cl.slice(-21, -1));
  const val20 = b.slice(-20).reduce((a, r) => a + r[4] * (r[5] || 0), 0) / 20 / 1e9;
  // giá cắt MA trong phiên cuối: 1 cắt lên, -1 cắt xuống, 0 không
  const xma = (k) => { if (n < k + 1) return 0; const m1 = cl.slice(-k).reduce((a, v) => a + v, 0) / k, m0 = cl.slice(-k - 1, -1).reduce((a, v) => a + v, 0) / k; const p = cl[n - 2]; return p <= m0 && L > m1 ? 1 : p >= m0 && L < m1 ? -1 : 0; };
  const r1 = (v) => (v == null || !Number.isFinite(v) ? null : Math.round(v * 10) / 10);
  return [Math.round(L), pct(sma(20)), pct(sma(50)), pct(sma(200)), r1(rsi), r1((mac[n - 1] - sig[n - 1]) / L * 1000), x,
    v20 > 0 ? Math.round(vol[n - 1] / v20 * 100) / 100 : null, r1((L / hi - 1) * 100), L > prev20 ? 1 : 0,
    n > 21 ? r1((L / cl[n - 21] - 1) * 100) : null, r1(val20), b[n - 1][0], xma(50), xma(200)];
}

export function compactBars(bars) {
  if (bars.length < 800) return bars;
  const cut = bars.length - 780, old = bars.slice(0, cut), recent = bars.slice(cut), wk = [];
  const weekKey = (t) => { const d = new Date(t + 'T00:00:00Z'); const day = (d.getUTCDay() + 6) % 7; d.setUTCDate(d.getUTCDate() - day); return d.toISOString().slice(0, 10); };
  for (const b of old) {
    const k = weekKey(b[0]); const w = wk.at(-1);
    if (w && w._k === k) { w[2] = Math.max(w[2], b[2]); w[3] = Math.min(w[3], b[3]); w[4] = b[4]; w[5] += b[5]; }
    else { const nb = [b[0], b[1], b[2], b[3], b[4], b[5]]; nb._k = k; wk.push(nb); }
  }
  return [...wk.map((w) => [w[0], w[1], w[2], w[3], w[4], w[5]]), ...recent];
}

// Lấy bù lịch sử cũ hơn mốc hiện có (thư viện thường chỉ trả ~5 năm cho 'max'): gọi lùi dần theo {from,to}
let DEEP_LEFT = 0;
async function deepBack(get, bars, debug, tag) {
  const out = [...bars];
  for (let i = 0; i < 6 && out.length; i++) {
    const first = out[0][0];
    const d = new Date(first + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - 1); const to = d.toISOString().slice(0, 10);
    if (to < '2000-01-01') break;
    let r = [];
    try { r = toBars(await retry(() => get({ from: '2000-01-01', to, interval: '1w' }))); }
    catch { try { r = toBars(await retry(() => get({ from: '2000-01-01', to }))); } catch (e) { if (debug && !debug.deepErr) debug.deepErr = tag + ': ' + String(e.message || e).slice(0, 150); out.err = 1; break; } }
    r = r.filter((b) => b[0] < first);
    if (!r.length) break;
    out.unshift(...r); out.sort((x, y) => (x[0] < y[0] ? -1 : 1));
  }
  return out;
}
const mergeBars = (oldB, newB) => { const m = new Map(oldB.map((b) => [b[0], b])); for (const b of newB) m.set(b[0], b); return [...m.values()].sort((x, y) => (x[0] < y[0] ? -1 : 1)); };

// Giá cũ và giá mới của cùng ngày lệch quá 1% ở phần lớn các phiên chung (bỏ 2 phiên cuối): nguồn đã điều chỉnh giá
export const lechGia = (oldB, newB) => { const m = new Map((oldB || []).slice(0, -2).map((b) => [b[0], b[4]])); let n = 0, k = 0; for (const b of newB || []) { const o = m.get(b[0]); if (!(o > 0) || !(b[4] > 0)) continue; n++; if (Math.abs(b[4] / o - 1) > 0.01) k++; } return n >= 3 && k > n / 3; };
// Trong 250 phiên gần nhất có phiên giảm quá 17% (vượt biên độ cả 2 sàn): nhiều khả năng giá chưa điều chỉnh đều
export const nhayGia = (bars) => { const b = (bars || []).slice(-250); for (let i = 1; i < b.length; i++) if (b[i - 1][4] > 0 && b[i][4] / b[i - 1][4] < 0.83) return true; return false; };

// Danh sách mã của các sàn + tên + ngành
async function universe(vn, debug) {
  const out = {};
  for (const ex of ['HOSE', 'HNX', 'UPCOM']) {
    try {
      const raw = await retry(() => vn.symbols({ exchange: ex }));
      const recs = findRecords(raw) || (Array.isArray(raw) ? raw.map((x) => (typeof x === 'string' ? { symbol: x } : x)) : []);
      if (ex === 'HOSE') debug.symbolsSample = clip(recs.slice(0, 3));
      const ks = recs.length ? Object.keys(recs[0]) : [];
      const nk = Object.fromEntries(ks.map((k) => [norm(k), k]));
      const codeK = nk.symbol || nk.ticker || nk.code || nk['ma'] || ks[0];
      const nameK = nk['organ name'] || nk['company name'] || nk.name || nk['organ short name'] || nk['short name'] || ks.find((k) => /name|ten/i.test(k));
      const indK = ks.find((k) => /industry|icb|sector|nganh/i.test(norm(k)) && typeof recs[0][k] === 'string');
      const typeK = ks.find((k) => /^(type|kind|loai|security type|product grp id)$/i.test(norm(k)));
      for (const r of recs) {
        const c = String(r[codeK] || '').toUpperCase();
        if (!/^[A-Z0-9]{3}$/.test(c)) continue;
        if (typeK && r[typeK] && /(cw|warrant|bond|fund|etf|chung quyen|trai phieu)/i.test(norm(r[typeK])) && !/stock|co phieu/i.test(norm(r[typeK]))) continue;
        out[c] = { n: nameK ? r[nameK] : undefined, ex: ex === 'HNX' ? 'HOSE' : ex, ind: indK ? r[indK] : undefined }; // từ 28/12/2026 cổ phiếu HNX giao dịch trên HOSE
      }
    } catch (e) { debug['symbolsErr_' + ex] = String(e.message || e); }
  }
  return out;
}

async function fptsIndices(vn, root, errors, debug, updated) {
  const readJ = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };
    // 2c) chỉ số các sàn + chỉ số ngành HOSE (nguồn FPTS marketstream), lưu lịch sử để tính % thay đổi
    try {
      const fIdx = path.join(root, 'indices.json');
      const ij = readJ(fIdx, {}) || {}; ij.hist ||= {};
      const toISO = (d) => { const m = String(d || '').match(/^(\d{2})-(\d{2})-(\d{4})$/); return m ? `${m[3]}-${m[2]}-${m[1]}` : String(d || '').slice(0, 10); };
      const got = {};
      for (const ex of ['ho', 'ha']) {
        try {
          const r = await retry(async () => { const res = await fetch(`https://marketstream.fpts.com.vn/market/last_index?exchange=${ex}`, { headers: { 'user-agent': 'Mozilla/5.0', accept: 'application/json' } }); if (!res.ok) throw new Error('HTTP ' + res.status); return res.json(); });
          const row = r?.Data?.[0]; if (!row) continue;
          const d = toISO(row.TradingDate);
          for (const [k, v] of Object.entries(row)) if (k !== 'TradingDate' && isNum(v)) { (ij.hist[d] ||= {})[k] = Number(v); got[k] = 1; }
        } catch (e) { errors['fptsIdx_' + ex] = String(e.message || e).slice(0, 200); }
      }
      debug.fptsIdx = Object.keys(got).length;
      // lần đầu: thử lấy lịch sử ngắn từ VietCap để có ngay % thay đổi
      const dates0 = Object.keys(ij.hist).sort();
      if (Object.keys(got).length) {
        for (const k of Object.keys(got)) { if (dates0.filter((d) => ij.hist[d][k] != null).length >= 2) continue;
          try {
            const VI = { VNIndex: 'VNINDEX', VN30: 'VN30', VN100: 'VN100', HNXIndex: 'HNXIndex', HNX30: 'HNX30', HNXUpcomIndex: 'HNXUpcomIndex' }; if (!vn || !VI[k]) continue; const bars = toBars(await vn.index(VI[k]).history('1mo'));
            for (const b of bars.slice(-25)) if (!ij.hist[b[0]]?.[k]) (ij.hist[b[0]] ||= {})[k] = b[4];
          } catch {}
        }
      }
      const keep = Object.keys(ij.hist).sort().slice(-400);
      ij.hist = Object.fromEntries(keep.map((d) => [d, ij.hist[d]]));
      ij.updated = updated;
      if (keep.length) fs.writeFileSync(fIdx, JSON.stringify(ij));
    } catch (e) { errors.fptsIdx = String(e.message || e).slice(0, 200); }

}


// ---------- bản đồ 20 ngành (nhóm theo cách gọi quen thuộc của nhà đầu tư Việt Nam) ----------
const SECTOR_MAP = [
  ['Ngân hàng', 'VCB BID CTG TCB MBB VPB ACB HDB STB SHB VIB TPB LPB MSB OCB EIB SSB NAB BAB ABB VAB BVB KLB SGB PGB NVB'],
  ['Chứng khoán', 'SSI VND VCI HCM SHS MBS VIX FTS BSI CTS VDS ORS AGR TVS BVS APS EVS DSC TCI SBS IVS PSI HBS'],
  ['Bất động sản', 'VHM VIC VRE NVL PDR DXG DIG KDH NLG NTL CEO HDC TCH HDG SCR QCG CRE HQC LDG DXS AGG TDH ITC NBB VPI SJS HPX IJC KHG TIG HAR DRH'],
  ['BĐS KCN', 'KBC IDC SZC BCM VGC PHR SIP LHG D2D TIP NTC SZL ITA'],
  ['Xây dựng', 'CTD HBC VCG CII FCN LCG HHV C4G HUT DPG HTN VNE SCG CTI TV2 PVX'],
  ['VLXD', 'HT1 BCC KSB VLB DHA BMP NTP PLC CVT VCS PTB'],
  ['Thép', 'HPG HSG NKG TLH POM SMC VGS TVN'],
  ['Dầu khí', 'GAS PLX PVD PVS BSR OIL PVC PVB PVO'],
  ['Điện nước', 'POW NT2 REE PC1 GEG GEX QTP PPC HND VSH SBA BWE TDM CHP TBC PGV GEE'],
  ['Hàng không', 'VJC HVN ACV SCS AST NCT SAS SGN'],
  ['Cảng biển', 'GMD HAH VSC PHP SGP VOS VTO PVT TCL STG CDN DVP SKG VTP'],
  ['Công nghệ VT', 'FPT CMG ELC ITD VGI CTR FOX SGT ICT ONE TTN HPT'],
  ['Bán lẻ', 'MWG PNJ FRT DGW PET HAX'],
  ['Tiêu dùng', 'VNM SAB MSN MCH KDC QNS SBT LSS BHN MML'],
  ['Nông nghiệp - Cao su', 'DBC HAG BAF PAN DPR GVR TRC HNG LTG'],
  ['Hóa chất - Phân bón', 'DGC DCM DPM CSV LAS BFC DDV VAF SFG'],
  ['Thủy sản', 'VHC ANV IDI FMC MPC CMX ACL ABT'],
  ['Dệt may', 'TCM MSH STK TNG GIL VGT ADS'],
  ['Dược', 'DHG IMP DBD DCL AMV TRA DVN DMC JVC OPC'],
  ['Bảo hiểm', 'BVH BMI MIG PVI PGI BIC VNR PTI ABI'],
].map(([n, c]) => [n, c.split(/\s+/)]);

async function main() {
  const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data');
  const pxDir = path.join(root, 'px');
  fs.mkdirSync(pxDir, { recursive: true });
  const debug = { node: process.version, time: new Date().toISOString(), mode: MODE };
  const readJ = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };
  let summary = readJ(path.join(root, 'summary.json'), {}); summary.items ||= {}; summary.idx ||= {}; delete summary.idx.HNXINDEX;
  let symbols = readJ(path.join(root, 'symbols.json'), {});
  const errors = {};
  let knSym = null;
  const updated = new Date(Date.now() + 7 * 3600e3).toISOString().replace('T', ' ').slice(0, 16);

  if (MODE !== 'none') {
    const { vn } = await import('vnstock-js');
    // 1) danh sách mã
    const uni = await universe(vn, debug);
    if (Object.keys(uni).length > 300) symbols = uni;
    for (const t of TICKERS) symbols[t] ||= { ex: 'HOSE' };
    fs.writeFileSync(path.join(root, 'symbols.json'), JSON.stringify(symbols));
    let codes = ONLY.length ? ONLY : Object.keys(symbols).sort();
    DEEP_LEFT = MODE === 'full' || ONLY.length ? 1e9 : 600;
    debug.universe = codes.length;

    // 2) chỉ số thị trường
    for (const ix of MODE === 'ratio' ? [] : ['VNINDEX', 'VN30', 'UPCOMINDEX']) {
      try {
        const f = path.join(pxDir, ix + '.json'); const old = readJ(f, null);
        const fresh = old?.bars?.length > 50;
        const raw = await retry(() => vn.index(ix).history(fresh ? '1mo' : 'max')).catch(() => retry(() => vn.index(ix).history('5y')));
        let bars = toBars(raw); if (fresh) bars = mergeBars(old.bars, bars);
        let deep = old?.deep; if (bars.length && !deep) { bars = await deepBack((o) => vn.index(ix).history(o), bars, debug, ix); deep = bars.err ? 0 : 1; }
        bars = compactBars(bars);
        if (bars.length) {
          fs.writeFileSync(f, JSON.stringify({ s: ix, bars, deep }));
          const L = bars.at(-1), P = bars.at(-2) || L;
          summary.idx[ix] = { c: L[4], chp: P[4] ? (L[4] / P[4] - 1) * 100 : 0, t: L[0], spark: bars.slice(-60).map((b) => b[4]) };
        }
      } catch (e) { errors[ix] = String(e.message || e).slice(0, 200); }
    }

    // 2b) khối ngoại: bảng giá cuối phiên + bản ghi lịch sử -> data/khoi-ngoai.json (xem scripts/khoi_ngoai.mjs)
    if (MODE !== 'ratio') try { knSym = await khoiNgoai(vn, root, errors, debug, updated); } catch (e) { errors.khoiNgoai = String(e.message || e).slice(0, 200); }

    if (MODE !== 'ratio') await fptsIndices(vn, root, errors, debug, updated);

    // 3) giá + BCTC
    const day = Math.floor(Date.now() / 86400e3);
    const core = new Set(TICKERS);
    let finCount = 0, pxCount = 0, ratCount = 0, ratMiss = 0; // ratMiss: số mã rỗng liên tiếp; quá 60 thì coi như nguồn đang chặn, dừng lấy
    await pool(codes, WORKERS, async (t, k) => {
      if (Date.now() - T0 > TIME_BUDGET_MS) { errors[t] = 'hết thời gian, để lần sau'; return; }
      const f = path.join(pxDir, t + '.json'); const old = readJ(f, {}) || {};
      const rec = { ...old, s: t, n: symbols[t]?.n || old.n, ex: symbols[t]?.ex || (old.ex === 'HNX' ? 'HOSE' : old.ex), ind: symbols[t]?.ind || old.ind, g: GROUP[t] || old.g || 'other' };
      const st = vn.stock(t);
      if (MODE !== 'ratio') try {
        // nguồn điều chỉnh lại giá quá khứ sau chia tách, cổ tức: nếu số cũ lệch số mới, hoặc có cú nhảy quá biên độ, thì lấy lại toàn bộ thay vì ghép
        const nhay = nhayGia(old.bars) && !(old.sua && Date.now() - Date.parse(old.sua) < 30 * 864e5);
        let fresh = !nhay && old.bars?.length > 50 && (Date.now() - new Date(old.bars.at(-1)[0]).getTime()) < 25 * 86400e3;
        let raw; try { raw = await retry(() => st.history(fresh ? '1mo' : 'max')); } catch { raw = await retry(() => st.history('5y')); }
        if (k < 2) debug[t + '_hist'] = clip(Array.isArray(raw) ? raw.slice(-2) : raw);
        let bars = toBars(raw), moi = nhay;
        if (fresh && lechGia(old.bars, bars)) { moi = true; fresh = false; raw = await retry(() => st.history('max')); bars = toBars(raw); }
        if (moi) { if (bars.length < 50) throw new Error('lấy lại giá sau điều chỉnh không đủ số phiên, giữ số cũ'); rec.sua = new Date().toISOString().slice(0, 10); old.deep = 0; delete rec.deep; debug.suaGia = (debug.suaGia || 0) + 1; }
        if (fresh) bars = mergeBars(old.bars, bars);
        if (bars.length && !old.deep && (DEEP_LEFT-- > 0) && Date.now() - T0 < TIME_BUDGET_MS) { const n0 = bars.length; bars = await deepBack((o) => st.history(o), bars, debug, t); if (!bars.err) rec.deep = 1; if (k < 3) debug[t + '_deep'] = { before: n0, after: bars.length, first: bars[0]?.[0] }; }
        if (bars.length) { rec.bars = compactBars(bars); pxCount++; }
      } catch (e) { errors[t] = 'giá: ' + String(e.message || e).slice(0, 150); }
      // BCTC: mã cốt lõi mỗi ngày, các mã khác xoay vòng 7 ngày (hoặc tất cả khi --mode=full)
      const doFin = MODE !== 'ratio' && (MODE === 'full' || ONLY.length || core.has(t) || (k % ROTATE_DAYS) === (day % ROTATE_DAYS) || !old.fin);
      if (doFin && Date.now() - T0 < TIME_BUDGET_MS) {
        try {
          const inc = await retry(() => st.financials('income', { period: 'quarter' }));
          const bs = await retry(() => st.financials('balance', { period: 'quarter' }));
          rec.fin = build(inc, bs); finCount++;
        } catch (e) { errors[t] = ((errors[t] || '') + ' bctc: ' + String(e.message || e)).slice(0, 300); }
      }
      // P/E, P/B, số cổ phiếu: lấy mỗi ngày cho mọi mã (một lượt gọi) để số cổ phiếu kịp cập nhật sau chia, phát hành
      // Thư viện nuốt lỗi và trả bảng RỖNG khi nguồn chặn: rỗng thì thử lại, vẫn rỗng thì GIỮ SỐ CŨ (không ghi đè)
      if (Date.now() - T0 < TIME_BUDGET_MS && ratMiss < 60) try {
        const rat = await retry(async () => { const x = ratiosLatest(await st.financials('ratios', { period: 'quarter' })); if (!(x?.cap > 0) || x.pe == null) throw new Error('P/E, P/B rỗng'); return x; }, ratMiss > 10 ? 1 : 3);
        rec.ratios = rat; ratCount++; ratMiss = 0;
      } catch { ratMiss++; }
      if (rec.bars?.length) {
        fs.writeFileSync(f, JSON.stringify(rec));
        if (core.has(t)) { const L = rec.bars.at(-1), P = rec.bars.at(-2) || L; summary.items[t] = { c: L[4], chp: P[4] ? (L[4] / P[4] - 1) * 100 : 0, v: L[5], t: L[0] }; }
      }
      if (k % 100 === 0) console.log(`[${k}/${codes.length}] ${t} · ${Math.round((Date.now() - T0) / 60000)} phút`);
    });
    debug.pxCount = pxCount; debug.finCount = finCount; debug.ratCount = ratCount; debug.ratMiss = ratMiss;
  }

  if (MODE === 'none') await fptsIndices(null, root, errors, debug, updated);

  // 3b) lưu trữ nhận định hằng ngày (đọc nhan-dinh.txt ở thư mục gốc)
  try {
    const txt = fs.readFileSync(path.join(root, '..', 'nhan-dinh.txt'), 'utf8');
    let date = '', title = '', codes = [], li = [];
    for (let line of txt.split(/\r?\n/)) { line = line.trim(); if (!line || line.startsWith('#')) continue;
      const m = line.match(/^([^:]{2,12}):\s*(.*)$/); const key = m ? norm(m[1]) : '';
      if (key === 'ngay') date = m[2].trim(); else if (key === 'tieu de') title = m[2].trim(); else if (key === 'ma chu y') codes = m[2].toUpperCase().split(/[^A-Z0-9]+/).filter((c) => c.length === 3);
      else { const x = line.replace(/^[-•*+]\s*/, ''); if (x) li.push(x); } }
    if (title || li.length) {
      const fA = path.join(root, 'nhan-dinh-cu.json'); const A = readJ(fA, { items: [] }) || { items: [] }; A.items ||= [];
      const key = date || updated.slice(0, 10);
      A.items = A.items.filter((x) => x.d !== key); A.items.unshift({ d: key, t: title, li, codes, at: updated });
      const dk = (s) => { const m = String(s).match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/); return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : String(s); };
      A.items.sort((a, b) => (dk(a.d) < dk(b.d) ? 1 : -1)); A.items = A.items.slice(0, 200);
      fs.writeFileSync(fA, JSON.stringify(A)); debug.nhanDinh = A.items.length;
    }
  } catch (e) { debug.nhanDinhErr = String(e.message || e).slice(0, 150); }

  // 4) trung vị theo ngành + file tổng hợp số liệu quý
  const med = (a) => { const b = a.filter((x) => x != null && Number.isFinite(x)).sort((x, y) => x - y); if (!b.length) return null; const m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };
  const grp = {}, finAll = {}, rank = {}, taAll = {};
  const SM_CODES = new Set(SECTOR_MAP.flatMap(([, c]) => c)), SM_DATA = {};
  for (const fn of fs.readdirSync(pxDir)) {
    const d = readJ(path.join(pxDir, fn), null); if (!d || !d.s) continue;
    if (d.fin) finAll[d.s] = d.fin;
    if (d.s.length === 3 && d.bars?.length) { try { const t = taOf(d.bars); if (t) taAll[d.s] = t; } catch {} }
    if (!d.ratios) continue;
    const nmOf = (f) => { if (!f?.rev || !f?.np) return null; const n = f.np.slice(-4), v = f.rev.slice(-4); if (n.length < 4 || n.some((x) => x == null) || v.some((x) => x == null)) return null; const sv = v.reduce((a, b) => a + b, 0); return sv > 0 ? n.reduce((a, b) => a + b, 0) / sv : null; };
    const rr = theoGia(d.ratios, d.bars?.at(-1)?.[4]); if (rr.nm == null) rr.nm = nmOf(d.fin);
    for (const g of new Set([d.g || 'other', d.ind].filter(Boolean))) (grp[g] ||= []).push(rr);
    if (SM_CODES.has(d.s) && d.bars?.length) {
      SM_DATA[d.s] = { cap: rr.cap || null, bars: d.bars, fin: d.fin };
    }
    // bảng xếp hạng trong ngành: P/E, P/B, vốn hoá tính theo giá đóng cửa mới nhất (cột gia) để trang nhân tiếp theo giá trong phiên
    const rk = d.ind || (d.g !== 'other' ? d.g : null);
    if (rk && d.s.length === 3) {
      const r4 = (v) => (v == null || !Number.isFinite(Number(v)) ? null : Math.round(Number(v) * 1e4) / 1e4);
      (rank[rk] ||= []).push([d.s, r4(rr.pe), r4(rr.pb), r4(rr.roe), r4(rr.nm), rr.cap ? Math.round(rr.cap / 1e9) : null, rr.sh && rr.cap ? d.bars?.at(-1)?.[4] ?? null : null]);
    }
  }
  // bản đồ 20 ngành: 121 phiên giá đóng cửa gần nhất của từng mã (canh theo ngày của VN-Index), vốn hoá, LNST quý so với cùng kỳ
  try {
    const vni = readJ(path.join(pxDir, 'VNINDEX.json'), null);
    const days = (vni?.bars || []).slice(-121).map((b) => b[0]);
    if (days.length > 20) {
      const vclose = (vni.bars || []).slice(-121).map((b) => b[4]);
      const out = [];
      for (const [name, codes] of SECTOR_MAP) {
        const rows = [];
        for (const c of codes) {
          const x = SM_DATA[c]; if (!x?.bars?.length) continue;
          const mp = new Map(x.bars.map((b) => [b[0], b[4]]));
          let last = null; const cl = days.map((d) => { if (mp.has(d)) last = mp.get(d); return last; });
          const first = cl.findIndex((v) => v != null); if (first < 0) continue; for (let i = 0; i < first; i++) cl[i] = cl[first];
          const np = x.fin?.np || [], q = x.fin?.q || [];
          let yoy = null; if (np.length >= 5 && np.at(-1) != null && np.at(-5) != null && np.at(-5) > 0) yoy = Math.round((np.at(-1) / np.at(-5) - 1) * 1000) / 10;
          const sgn = np.length >= 5 && np.at(-5) != null && np.at(-1) != null ? (np.at(-5) <= 0 && np.at(-1) > 0 ? 'lai' : np.at(-5) > 0 && np.at(-1) <= 0 ? 'lo' : np.at(-5) <= 0 && np.at(-1) <= 0 ? 'lolo' : null) : null;
          rows.push([c, x.cap ? Math.round(x.cap / 1e9) : null, yoy, sgn, q.at(-1) || null, cl.map((v) => (v == null ? null : Math.round(v)))]);
        }
        if (rows.length) out.push({ n: name, s: rows });
      }
      fs.writeFileSync(path.join(root, 'sector-map.json'), JSON.stringify({ updated, days, vni: vclose, sectors: out }));
      debug.sectorMap = out.map((x) => x.n + ':' + x.s.length).join(', ');
    }
  } catch (e) { errors.sectorMap = String(e.message || e).slice(0, 200); }
  // lịch sự kiện cho bảng tin livestream: gom sự kiện (cổ tức, phát hành, ĐHCĐ...) có ngày GDKHQ từ 3 ngày trước đến 30 ngày tới, đọc từ hồ sơ doanh nghiệp data/hs
  try {
    const hsDir = path.join(root, 'hs');
    if (fs.existsSync(hsDir)) {
      const vnNow = new Date(Date.now() + 7 * 3600e3), dstr = (t) => new Date(t).toISOString().slice(0, 10);
      const lo = dstr(vnNow.getTime() - 3 * 864e5), hi = dstr(vnNow.getTime() + 30 * 864e5), seen = new Set(), ev = [];
      for (const fn of fs.readdirSync(hsDir)) {
        if (!/^[A-Z0-9]{3}\.json$/.test(fn)) continue; const d = readJ(path.join(hsDir, fn), null); const s = fn.slice(0, 3);
        for (const e of d?.ev || []) { const x = String(e[1] || '').slice(0, 10); if (!/^\d{4}-\d\d-\d\d$/.test(x) || x < lo || x > hi) continue; const k = s + x + e[2]; if (seen.has(k)) continue; seen.add(k); ev.push([s, x, e[2] || '', e[3] || '', String(e[0] || '').slice(0, 10)]); }
      }
      ev.sort((a, b) => (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : a[0] < b[0] ? -1 : 1));
      fs.writeFileSync(path.join(root, 'lich-su-kien.json'), JSON.stringify({ updated, from: lo, to: hi, cols: ['s', 'gdkhq', 'loai', 'tieu_de', 'ngay_cong_bo'], items: ev }));
      debug.lichSuKien = ev.length;
    }
  } catch (e) { errors.lichSuKien = String(e.message || e).slice(0, 200); }
  fs.writeFileSync(path.join(root, 'ta.json'), JSON.stringify({ updated, cols: ['c', 'ma20', 'ma50', 'ma200', 'rsi', 'macd', 'mx', 'vr', 'hi52', 'bo20', 'r20', 'val20', 'd', 'x50', 'x200'], rows: taAll }));
  debug.taCount = Object.keys(taAll).length;
  fs.writeFileSync(path.join(root, 'rank.json'), JSON.stringify({ updated, cols: ['s', 'pe', 'pb', 'roe', 'nm', 'cap', 'gia'], groups: rank }));
  // dòng tiền theo ngành: giá trị giao dịch (giá đóng cửa × khối lượng), biến động giá, khối ngoại ròng
  if (MODE !== 'ratio') try {
    // lấy 21 phiên gần nhất: các ngày xuất hiện ở đa số mã cốt lõi (tránh lệch ngày giữa chỉ số và cổ phiếu)
    const cnt = new Map(); let seen = 0;
    for (const t of TICKERS) { const d = readJ(path.join(pxDir, t + '.json'), null); if (!d?.bars?.length) continue; seen++; for (const b of d.bars.slice(-30)) cnt.set(b[0], (cnt.get(b[0]) || 0) + 1); }
    const dates = [...cnt.entries()].filter(([, c]) => c >= Math.max(1, seen / 2)).map(([t]) => t).sort().slice(-21);
    if (dates.length >= 6) {
      const D = dates.length - 1, sec = {}; let frFromMin = null;
      // dùng chung 20 ngành của bản đồ ngành; tổng toàn thị trường tính trên mọi mã
      const SECOF = new Map(SECTOR_MAP.flatMap(([n, cs]) => cs.map((c) => [c, n])));
      const ALL = Array(dates.length).fill(0), MEM = {}; // MEM: dữ liệu từng mã để trang tính lại số trong phiên (dong-tien-live.js)
      for (const fn of fs.readdirSync(pxDir)) {
        const d = readJ(path.join(pxDir, fn), null);
        if (!d || !d.s || !d.bars || d.s.length !== 3) continue;
        const ind = SECOF.get(d.s);
        const bm = new Map(d.bars.slice(-40).map((b) => [b[0], b]));
        const val = dates.map((t) => { const b = bm.get(t); return b ? b[4] * b[5] : 0; });
        const cl = dates.map((t) => bm.get(t)?.[4] ?? null);
        if (!cl[D]) continue;
        const avg = val.slice(0, D).reduce((x, y) => x + y, 0) / D;
        if (avg <= 0 && val[D] <= 0) continue;
        val.forEach((v, i) => (ALL[i] += v));
        if (!ind) continue;
        const ret = (k) => (cl[D - k] ? cl[D] / cl[D - k] - 1 : null);
        const fm = knSym?.[d.s] ? new Map([...knSym[d.s]].map(([t, v]) => [t, v * 1e6])) : new Map((d.fr || []).map((x) => [x[0], x[1]])); // khối ngoại ròng (đồng)
        const S = (sec[ind] ||= { name: ind, n: 0, val: Array(dates.length).fill(0), w: 0, r1: 0, r5: 0, r20: 0, w5: 0, w20: 0, f1: 0, f5: 0, f20: 0, rY: 0, wY: 0, fY: 0, top: [] });
        S.n++; val.forEach((v, i) => (S.val[i] += v));
        const w = Math.max(avg, 1);
        if (ret(1) != null) { S.r1 += ret(1) * w; S.w += w; }
        if (ret(5) != null) { S.r5 += ret(5) * w; S.w5 += w; }
        if (ret(20) != null) { S.r20 += ret(20) * w; S.w20 += w; }
        S.f1 += fm.get(dates[D]) || 0;
        S.f5 += dates.slice(-5).reduce((x, t) => x + (fm.get(t) || 0), 0);
        S.f20 += dates.reduce((x, t) => x + (fm.get(t) || 0), 0);
        const yS = dates[D].slice(0, 4) + '-01-01';
        const prevY = [...d.bars].reverse().find((b) => b[0] < yS);
        if (prevY && prevY[4]) { S.rY += (cl[D] / prevY[4] - 1) * w; S.wY += w; }
        MEM[d.s] = [Math.round(avg / 1e5) / 1e4, prevY?.[4] ?? null]; // [GTGD TB 20 phiên (tỷ), giá cuối năm trước]
        S.top.push({ s: d.s, v: val[D], c: ret(1) != null ? ret(1) * 100 : null });
      }
      const B = 1e9, tot = ALL[D] || 1, totAvg = ALL.slice(0, D).reduce((x, y) => x + y, 0) / D;
      const out = Object.values(sec).filter((S) => S.n >= 1).map((S) => {
        const avg = S.val.slice(0, D).reduce((x, y) => x + y, 0) / D;
        return {
          name: S.name, n: S.n, v: S.val[D] / B, avg: avg / B, ratio: avg ? S.val[D] / avg : null, share: (S.val[D] / tot) * 100,
          c1: S.w ? (S.r1 / S.w) * 100 : null, c5: S.w5 ? (S.r5 / S.w5) * 100 : null, c20: S.w20 ? (S.r20 / S.w20) * 100 : null,
          f1: S.f1 / B, f5: S.f5 / B, f20: S.f20 / B, cY: S.wY ? (S.rY / S.wY) * 100 : null, fY: S.fY / B, spark: S.val.map((v) => Math.round(v / B)),
          top: S.top.sort((a, b) => b.v - a.v).slice(0, 5).map((x) => ({ s: x.s, v: Math.round(x.v / B * 10) / 10, c: x.c != null ? Math.round(x.c * 100) / 100 : null })),
        };
      }).sort((a, b) => b.v - a.v);
      fs.writeFileSync(path.join(root, 'sectors.json'), JSON.stringify({ updated, date: dates[D], dates, total: tot / B, avg: totAvg / B, sys: 20, hasForeign: !!knSym, tots: ALL.map((v) => Math.round(v / B)), mem: MEM, mkt: (() => {
        const fj = readJ(path.join(root, 'foreign.json'), null); if (!fj?.rows?.length) return null;
        const r = fj.rows, sum = (k) => r.slice(-k).reduce((a, x) => a + x[1], 0) / B;
        return { date: r.at(-1)[0], from: fj.from, f1: r.at(-1)[1] / B, f5: sum(5), f20: sum(20), fY: sum(r.length), spark: r.slice(-20).map((x) => Math.round(x[1] / B)) };
      })(), sectors: out }));
      debug.sectors = out.length;
    }
  } catch (e) { debug.sectorErr = String(e.stack || e).slice(0, 500); }
  summary.groups = Object.fromEntries(Object.entries(grp).filter(([, rs]) => rs.length >= 3).map(([g, rs]) => [g, { n: rs.length, pe: med(rs.map((r) => r.pe).filter((v) => v > 0 && v < 200)), pb: med(rs.map((r) => r.pb).filter((v) => v > 0)), roe: med(rs.map((r) => r.roe)), nm: med(rs.map((r) => r.nm).filter((v) => v != null && v > -1 && v < 1.5)) }]));
  summary.updated = updated;
  fs.writeFileSync(path.join(root, 'summary.json'), JSON.stringify(summary));
  fs.writeFileSync(path.join(root, 'fin.json'), JSON.stringify({ updated, tickers: Object.fromEntries(TICKERS.filter((t) => finAll[t]).map((t) => [t, finAll[t]])), errors: Object.fromEntries(Object.entries(errors).slice(0, 300)) }));
  debug.errorCount = Object.keys(errors).length; debug.errorsSample = Object.fromEntries(Object.entries(errors).slice(0, 40));
  debug.minutes = Math.round((Date.now() - T0) / 60000);
  fs.writeFileSync(path.join(root, 'debug.json'), JSON.stringify(debug, null, 1));
  console.log(`Xong sau ${debug.minutes} phút · lỗi: ${debug.errorCount}`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) main();
