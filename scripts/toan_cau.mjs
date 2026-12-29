// Dòng tiền và chỉ số toàn cầu cho trang Dòng tiền -> data/toan-cau.json (thư mục data được giữ giữa các lượt, nên mỗi lượt chỉ lấy phần mới).
// Chỉ số: S&P 500, Nikkei 225 (FRED), KOSPI (Ngân hàng Trung ương Hàn Quốc), Thượng Hải (SSE), VN-Index (data/px).
// Dòng tiền: Mỹ = nước ngoài mua ròng cổ phiếu Mỹ theo tháng (Bộ Tài chính Mỹ, TIC); Nhật = theo tuần (Bộ Tài chính Nhật);
//   Hàn Quốc = theo ngày; Trung Quốc = tiền từ đại lục mua ròng cổ phiếu Hồng Kông theo ngày (HKEX, chiều vào đại lục đã ngừng công bố số ròng).
// Nguồn lỗi hoặc số bất thường thì giữ số cũ của nguồn đó, không ước đoán.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), F = path.join(ROOT, 'data/toan-cau.json');
const doc = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const o = doc(F) || {}; o.cs ||= {}; o.dt ||= {}; o.tg ||= {};
const ISO = (t) => new Date(t).toISOString().slice(0, 10), nay = ISO(Date.now() + 7 * 3600e3), lui = (d, n) => ISO(Date.parse(d) - n * 864e5);
const TU = lui(nay, 400), cho = (ms) => new Promise((r) => setTimeout(r, ms)), so = (x) => +String(x).replace(/[,\s"]/g, '');
const ghep = (cu, moi) => Object.entries({ ...Object.fromEntries(cu || []), ...Object.fromEntries(moi) }).filter((x) => x[0] >= TU).sort((a, b) => (a[0] < b[0] ? -1 : 1));
const kiem = (L, a, b, ten) => { if (!L.length) throw new Error(ten + ': trống'); const x = L.find((y) => !(y[1] >= a && y[1] <= b)); if (x) throw new Error(`${ten}: số bất thường ${x}`); return L; };
async function tai(u, bo404) {
  for (let k = 0; ; k++) try {
    const r = await fetch(u, { signal: AbortSignal.timeout(40000) }); if (bo404 && r.status === 404) return null; if (!r.ok) throw new Error('HTTP ' + r.status); return Buffer.from(await r.arrayBuffer());
  } catch (e) { if (k >= 2) throw e; await cho(2000 * (k + 1)); }
}
const chu = async (u, bo) => { const b = await tai(u, bo); return b && b.toString('utf8'); };
const fred = async (id, tu) => (await chu(`https://fred.stlouisfed.org/graph/fredgraph.csv?id=${id}&cosd=${tu}`)).trim().split(/\r?\n/).slice(1).map((x) => x.split(',')).filter((x) => x[1] && x[1] !== '.').map(([d, v]) => [d, +v]);
const tuDo = (L, du = 12) => (L?.length ? lui(L.at(-1)[0], du) : TU); // lấy lại vài ngày cuối phòng khi nguồn sửa số
// ECOS cho lấy tối đa 10 dòng mỗi lần: chia theo từng đoạn 13 ngày (tối đa 10 ngày làm việc)
async function ecos(ma, tu) {
  const L = [];
  for (let a = tu; a <= nay; a = lui(a, -13)) {
    const j = JSON.parse(await chu(`https://ecos.bok.or.kr/api/StatisticSearch/sample/json/kr/1/10/802Y001/D/${a.replace(/-/g, '')}/${lui(a, -12).replace(/-/g, '')}/${ma}`));
    for (const r of j.StatisticSearch?.row || []) L.push([r.TIME.replace(/(\d{4})(\d\d)(\d\d)/, '$1-$2-$3'), +r.DATA_VALUE]);
    if (!j.StatisticSearch && j.RESULT?.CODE !== 'INFO-200') throw new Error('ECOS ' + JSON.stringify(j).slice(0, 120)); // INFO-200 = đoạn không có số
    await cho(250);
  }
  return L;
}
const VIEC = {
  'S&P 500': async () => { o.cs.my = ghep(o.cs.my, kiem(await fred('SP500', tuDo(o.cs.my)), 1000, 50000, 'S&P 500')); },
  'Nikkei': async () => { o.cs.nhat = ghep(o.cs.nhat, kiem(await fred('NIKKEI225', tuDo(o.cs.nhat)), 5000, 300000, 'Nikkei')); },
  'KOSPI': async () => { o.cs.han = ghep(o.cs.han, kiem(await ecos('0001000', tuDo(o.cs.han)), 500, 50000, 'KOSPI')); },
  'Thượng Hải': async () => {
    const j = JSON.parse(await chu(`https://yunhq.sse.com.cn:32042/v1/sh1/dayk/000001?begin=${o.cs.trung?.length ? -15 : -280}&end=-1&select=date,close`));
    o.cs.trung = ghep(o.cs.trung, kiem(j.kline.map(([d, c]) => [String(d).replace(/(\d{4})(\d\d)(\d\d)/, '$1-$2-$3'), Math.round(c * 100) / 100]), 1000, 20000, 'Thượng Hải'));
  },
  'VN-Index': async () => { const b = doc(path.join(ROOT, 'data/px/VNINDEX.json'))?.bars; o.cs.vn = ghep([], kiem((b || []).filter((x) => x[0] >= TU).map((x) => [x[0], x[4]]), 300, 10000, 'VN-Index')); },
  'Tỷ giá': async () => { for (const [k, id, a, b] of [['jpy', 'DEXJPUS', 60, 300], ['krw', 'DEXKOUS', 600, 3000], ['hkd', 'DEXHKUS', 7, 8.5]]) o.tg[k] = kiem(await fred(id, lui(nay, 30)), a, b, id).at(-1); },
  'Nhật': async () => { // 億円; cột 14 = cổ phiếu, chiều nước ngoài đầu tư vào Nhật, số ròng
    const t = new TextDecoder('shift_jis').decode(await tai('https://www.mof.go.jp/policy/international_policy/reference/itn_transactions_in_securities/week.csv')), L = [];
    for (const d of t.split(/\r?\n/)) {
      const n = d.normalize('NFKC'), m = n.match(/^"?(\d{4})\.\s*(\d+)\.\s*(\d+)\s*[~〜]\s*(\d+)\.\s*(\d+)/); if (!m) continue;
      const c = [...d.matchAll(/("([^"]*)"|[^,]*)(,|$)/g)].map((x) => so(x[2] ?? x[1])), y = +m[1] + (+m[4] < +m[2] ? 1 : 0);
      if (Math.abs(c[12] - c[13] - c[14]) > 2) throw new Error('Nhật: cột không khớp ' + d.slice(0, 80));
      L.push([`${y}-${m[4].padStart(2, '0')}-${m[5].padStart(2, '0')}`, c[14]]);
    }
    o.dt.nhat = ghep([], kiem(L.filter((x) => x[0] >= TU), -1e5, 1e5, 'Nhật'));
  },
  'Hàn Quốc': async () => { o.dt.han = ghep(o.dt.han, kiem(await ecos('0030000', o.dt.han?.length ? tuDo(o.dt.han) : lui(nay, 190)), -2e5, 2e5, 'Hàn Quốc')); },
  'Hồng Kông': async () => { // triệu HKD, cộng hai chiều qua Thượng Hải và Thâm Quyến
    const L = [], co = new Set((o.dt.hk || []).map((x) => x[0]));
    for (let d = o.dt.hk?.length ? lui(o.dt.hk.at(-1)[0], 7) : lui(nay, 100); d <= nay; d = lui(d, -1)) {
      const w = new Date(d).getUTCDay(); if (!w || w === 6 || co.has(d)) continue;
      const t = await chu(`https://www.hkex.com.hk/eng/csm/DailyStat/data_tab_daily_${d.replace(/-/g, '')}e.js`, true); await cho(150); if (!t || !/^\s*tabData\s*=/.test(t)) continue; // ngày nghỉ: không có tệp số liệu
      const S = JSON.parse(t.replace(/^\s*tabData\s*=\s*/, '').replace(/;\s*$/, '')).filter((x) => /Southbound/.test(x.market) && x.date === d && x.tradingDay);
      if (S.length !== 2) continue;
      const v = S.map((x) => { const b = x.content.find((y) => y.style === 1).table, h = b.schema[0], g = (n) => so(b.tr[h.indexOf(n)].td[0][0]); return g('Buy Turnover') - g('Sell Turnover'); });
      L.push([d, Math.round((v[0] + v[1]) * 100) / 100]);
    }
    if (!L.length && !co.size) throw new Error('không đọc được ngày nào');
    if (L.length) o.dt.hk = ghep(o.dt.hk, kiem(L, -1e5, 1e5, 'Hồng Kông'));
  },
  'Mỹ': async () => { // triệu USD theo tháng
    const t = (await chu('https://ticdata.treasury.gov/resource-center/data-chart-center/tic/Documents/slt_table1.txt')).split(/\r?\n/).map((x) => x.split('\t')), h = t.find((x) => x[0] === 'country'), i = h.indexOf('for_lt_eqty_net');
    const L = t.filter((x) => x[1] === '99996' && /^\d{4}-\d\d$/.test(x[2])).map((x) => [x[2], so(x[i])]).sort((a, b) => (a[0] < b[0] ? -1 : 1)).slice(-13);
    o.dt.my = kiem(L, -5e5, 5e5, 'Mỹ');
  },
};
let ok = 0; const loi = [];
for (const [ten, f] of Object.entries(VIEC)) try { await f(); ok++; } catch (e) { loi.push(ten + ': ' + e.message); }
o.luc = nay; fs.mkdirSync(path.dirname(F), { recursive: true }); fs.writeFileSync(F, JSON.stringify(o));
console.log(`toàn cầu: ${ok}/${Object.keys(VIEC).length} nguồn`, loi.join(' | '));
for (const [k, g] of [['cs', o.cs], ['dt', o.dt]]) for (const [n, L] of Object.entries(g)) console.log(k, n, L.length, 'số,', L[0]?.join(' '), '→', L.slice(-3).map((x) => x.join(' ')).join('; '));
console.log(JSON.stringify(o.tg));
