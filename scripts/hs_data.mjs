// Hồ sơ doanh nghiệp cho trang Tra cứu cổ phiếu: data/hs/<MÃ>.json
// Gồm: mô tả hoạt động, ngành, cổ đông lớn, ban lãnh đạo, sự kiện (cổ tức, phát hành, ĐHCĐ,
// giao dịch nội bộ), tin tức, BCTC năm 8 năm (KQKD, cân đối, lưu chuyển tiền tệ), khối ngoại.
// Nguồn: VietCap qua thư viện vnstock-js.
// Chạy:  node scripts/hs_data.mjs          (xoay vòng: mỗi ngày khoảng 1/7 số mã + mã cốt lõi + mã chưa có)
//        node scripts/hs_data.mjs --all    (lấy tất cả)
//        node scripts/hs_data.mjs FPT VCB  (chỉ các mã này)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient, RateLimitError } from 'vnstock-js';
import { TICKERS } from './update_data.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const PX = path.join(ROOT, 'data', 'px'), OUT = path.join(ROOT, 'data', 'hs');
fs.mkdirSync(OUT, { recursive: true });
const ARGS = process.argv.slice(2), ALL = ARGS.includes('--all'), ONLY = ARGS.filter((a) => /^[A-Z0-9]{3}$/.test(a));
const WORKERS = +(process.env.HS_WORKERS || 2), PAUSE = +(process.env.HS_PAUSE || 600), BUDGET = +(process.env.HS_MIN || 70) * 60e3, T0 = Date.now(), ROTATE = 7, FIN_DAYS = 30;
// Mã nào chậm/lỗi thì bỏ qua, chạy mã kế tiếp (không chờ lâu): mỗi yêu cầu tối đa 12 giây,
// thư viện không tự chờ-thử lại (trước đây gặp giới hạn truy cập nó ngủ 30–60 giây mỗi lần),
// mỗi mã tối đa 45 giây. Các mã bị bỏ qua được thử lại một lượt ở cuối nếu còn thời gian.
const REQ_MS = +(process.env.HS_REQ_MS || 12e3), MA_MS = +(process.env.HS_MA_MS || 45e3), NGHI_MS = 20e3;
const vn = createClient({ timeout: REQ_MS, retries: 0 });
setTimeout(() => { console.log('hết thời gian cho phép, dừng'); process.exit(0); }, BUDGET + 90e3).unref();
let nghiDen = 0; // bị giới hạn truy cập thì cả nhóm nghỉ ngắn rồi chạy tiếp
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const isLimit = (e) => e instanceof RateLimitError || e?.code === 'RATE_LIMIT';
async function retry(fn, n = 2) { for (let i = 0; ; i++) { try { return await fn(); } catch (e) { if (isLimit(e)) { nghiDen = Date.now() + NGHI_MS; throw e; } if (i >= n - 1) throw e; await sleep(1000); } } }
const hanGio = (p, ms, t) => Promise.race([p, new Promise((_, j) => setTimeout(() => j(new Error(`${t} quá ${ms / 1000}s, bỏ qua`)), ms).unref())]);
const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/\s+/g, ' ').trim();
const r1 = (x) => (x == null || !Number.isFinite(x) ? null : Math.round(x / 1e8) / 10); // đồng -> tỷ, 1 số lẻ

// ----- khoản mục theo loại doanh nghiệp -----
const MAP = {
  dn: {
    is: { rev: 'isa3', gp: 'isa5', finrev: 'isa6', fincost: 'isa7', int: 'isa8', assoc: 'isa102', sell: 'isa9', admin: 'isa10', op: 'isa11', oth: 'isa14', pbt: 'isa16', npat: 'isa20', parent: 'isa22', eps: 'isa23' },
    bs: { ta: 'bsa53', cash: 'bsa2', sti: 'bsa5', recv: 'bsa8', inv: 'bsa15', fa: 'bsa29', liab: 'bsa54', std: 'bsa56', ltd: 'bsa71', eq: 'bsa78' },
    cf: { cfo: 'cfa18', capex: 'cfa19', cfi: 'cfa26', cff: 'cfa34', div: 'cfa32', dep: 'cfa2' },
  },
  nh: {
    is: { nii: 'isb27', fee: 'isb30', fx: 'isb31', tsec: 'isb32', isec: 'isb33', oth: 'isb36', dinc: 'isb37', toi: 'isb38', opex: 'isb39', ppop: 'isb40', prov: 'isb41', pbt: 'isa16', npat: 'isa20', parent: 'isa22', eps: 'isa23' },
    bs: { ta: 'bsa53', loan: 'bsb104', dep: 'bsb113', liab: 'bsa54' },
    cf: { cfo: 'cfa18' },
  },
  ck: {
    is: { rev: 'isa1', fvtpl: 'iss115', htm: 'iss119', lend: 'iss120', afs: 'iss121', brok: 'iss42', uw: 'iss44', adv: 'iss46', adv2: 'iss123', cust: 'iss47', oth: 'iss50', opc: 'isa4', pbt: 'isa16', npat: 'isa20', parent: 'isa22', eps: 'isa23' },
    bs: { ta: 'bsa53', liab: 'bsa54' },
    cf: { cfo: 'cfa18' },
  },
};
// khoản mục tìm theo tên (mã khác nhau giữa các loại báo cáo)
const BY_TITLE = {
  bs: { ca: /^([a-z]\. ?)?tai san ngan han$/, cl: /^([ivx0-9]+\. ?)?no ngan han$/, eq: /^([a-z]\. )?von chu so huu\b/, loan_ck: /^cac khoan cho vay$/, fvtpl_a: /fvtpl\)?$/ },
};
function pick(stmt, map, extra) {
  if (!stmt || !stmt.rows?.length) return null;
  const rows = stmt.rows.slice(-8), out = { y: rows.map((r) => r.period) };
  const codes = { ...map };
  if (extra) for (const [k, re] of Object.entries(extra)) {
    if (codes[k] && stmt.fields.some((f) => f.field === codes[k])) continue;
    const f = stmt.fields.find((x) => x.level <= 2 && re.test(norm(x.titleVi)));
    if (f) codes[k] = f.field;
  }
  for (const [k, code] of Object.entries(codes)) {
    if (!stmt.fields.some((f) => f.field === code)) continue;
    const v = rows.map((r) => (r.values[code] == null ? null : (k === 'eps' ? Math.round(r.values[code]) : r1(r.values[code]))));
    if (v.some((x) => x != null && x !== 0)) out[k] = v;
  }
  return out;
}
/* 8 quý gần nhất, cùng khoản mục với số năm: rec.q = { is, bs, cf }, kỳ ghi 'Q3/26' (giống data/px/<MÃ>.json).
   Dòng tiền quý của một số mã là số cộng dồn từ đầu năm: đối chiếu với số cả năm, nếu quý 4 bằng cả năm thì tách ra từng quý;
   không đối chiếu được mà tổng 4 quý lệch xa số năm thì bỏ dòng tiền quý, không đăng số sai. */
const nhanQ = (p) => { const m = String(p).match(/^(\d{4})-?Q([1-4])$/); return m ? `Q${m[2]}/${m[1].slice(2)}` : null; };
function pickQ(stmt, map, extra) {
  const rows = (stmt?.rows || []).filter((r) => nhanQ(r.period)).sort((a, b) => (a.period < b.period ? -1 : 1));
  const o = rows.length >= 5 ? pick({ ...stmt, rows }, map, extra) : null; if (o) o.y = o.y.map(nhanQ); return o;
}
function tachDongTien(q, y) {
  if (!q?.cfo || !y?.cfo) return q || null;
  let kieu = null;
  for (let i = 0; i + 3 < q.y.length; i++) {
    if (!q.y[i].startsWith('Q1/')) continue; const nam = y.cfo[y.y.indexOf('20' + q.y[i].slice(3))], v = q.cfo.slice(i, i + 4); if (nam == null || v.some((x) => x == null)) continue;
    const gan = (a) => Math.abs(a - nam) <= Math.max(5, Math.abs(nam) * 0.05); kieu = gan(v[0] + v[1] + v[2] + v[3]) ? 'roi' : gan(v[3]) ? 'don' : 'lech';
  }
  if (kieu === 'lech') return null; if (kieu !== 'don') return q;
  const out = { y: q.y }; for (const k of Object.keys(q)) if (k !== 'y') out[k] = q[k].map((x, i) => (q.y[i].startsWith('Q1/') ? x : i && x != null && q[k][i - 1] != null ? r2(x - q[k][i - 1]) : null));
  return out;
}
const r2 = (x) => Math.round(x * 10) / 10;
const kindOf = (inc) => { const f = new Set((inc?.fields || []).map((x) => x.field)); return f.has('isb27') ? 'nh' : f.has('iss42') || f.has('iss115') ? 'ck' : 'dn'; };

async function one(t) {
  const st = vn.stock(t), rec = { s: t, upd: new Date().toISOString().slice(0, 10) };
  let old = null; try { old = JSON.parse(fs.readFileSync(path.join(OUT, t + '.json'), 'utf8')); } catch {}
  // doanh nghiệp thiếu tài sản / nợ ngắn hạn (số lấy trước 22/12/2026): lấy lại sớm, nhưng không quá 3 ngày một lần
  const tuoi = old?.fy ? Date.now() - new Date(old.fy).getTime() : Infinity, thieu = old?.k === 'dn' && !(old.y?.bs?.ca && old.y?.bs?.cl);
  const finFresh = old?.y?.is && tuoi < (thieu ? 3 : FIN_DAYS) * 864e5;
  const errs = [];
  const g = async (k, f) => { try { return await retry(f); } catch (e) { errs.push(k + ': ' + String(e.message || e).slice(0, 80)); return null; } };
  const c = await g('company', () => st.company());
  if (c) rec.p = { ind: c.industry || '', sub: c.subIndustry || '', txt: (c.profile || '').trim(), sh: c.issuedShares || null };
  const sh = await g('shareholders', () => st.shareholders());
  if (sh?.length) rec.own = sh.filter((x) => x.percentage > 0).sort((a, b) => b.percentage - a.percentage).slice(0, 10).map((x) => [x.name, +x.percentage.toFixed(4), x.updatedAt || '']);
  const of = await g('officers', () => st.officers());
  if (of?.length) rec.off = of.slice(0, 8).map((x) => [x.name, x.position || '', x.ownership ? +x.ownership.toFixed(4) : 0]);
  const ev = await g('events', () => st.events());
  if (ev?.length) rec.ev = ev.filter((e, i) => i < 20 || (i < 200 && e.exRightDate && !/nội bộ/i.test(e.eventTypeName || ''))).slice(0, 32).map((e) => [String(e.publishedAt || '').slice(0, 10), String(e.exRightDate || '').slice(0, 10), e.eventTypeName || '', e.title || '']);
  const nw = await g('news', () => st.news());
  if (nw?.length) rec.news = nw.slice(0, 8).map((n) => [String(n.publishedAt || '').slice(0, 10), n.title || '', n.sourceUrl || '']);
  if (finFresh) { rec.k = old.k; rec.y = old.y; rec.fy = old.fy; }
  else {
    const inc = await g('income', () => st.financials('income', { period: 'year' }));
    const kind = kindOf(inc); rec.k = kind;
    const bal = await g('balance', () => st.financials('balance', { period: 'year' }));
    const cf = await g('cashflow', () => st.financials('cashflow', { period: 'year' }));
    const M = MAP[kind];
    rec.y = { is: pick(inc, M.is), bs: pick(bal, M.bs, BY_TITLE.bs), cf: pick(cf, M.cf) };
    if (rec.y.is) rec.fy = rec.upd; else if (old?.y) { rec.y = old.y; rec.k = old.k; rec.fy = old.fy; }
  }
  // số quý: lấy lại khi có quý mới hơn (so với KQKD quý ở data/px) hoặc đã quá FIN_DAYS ngày
  let qPx = null; try { qPx = JSON.parse(fs.readFileSync(path.join(PX, t + '.json'), 'utf8')).fin?.q?.at(-1) || null; } catch {}
  const qMoi = old?.q?.is && Date.now() - new Date(old.fq || 0).getTime() < FIN_DAYS * 864e5 && (!qPx || old.q.is.y.at(-1) === qPx);
  if (qMoi) { rec.q = old.q; rec.fq = old.fq; }
  else {
    const o = { period: 'quarter' }, inc = await g('income-q', () => st.financials('income', o)), kind = rec.k || kindOf(inc), M = MAP[kind], is = pickQ(inc, M.is);
    if (is) {
      const bs = pickQ(await g('balance-q', () => st.financials('balance', o)), M.bs, BY_TITLE.bs), cf = pickQ(await g('cashflow-q', () => st.financials('cashflow', o)), M.cf);
      rec.k = kind; rec.q = { is, bs, cf: tachDongTien(cf, rec.y?.cf) }; if (bs) rec.fq = rec.upd;
    } else if (old?.q) { rec.q = old.q; rec.fq = old.fq; }
  }
  // giữ phần cũ nếu lần này lỗi
  if (old) for (const k of ['p', 'own', 'off', 'ev', 'news', 'f']) if (!rec[k] && old[k]) rec[k] = old[k];
  const fr = await g('foreign', () => st.foreign('3mo'));
  if (fr?.length) {
    const s = (n) => +(fr.slice(-n).reduce((a, d) => a + (d.netValue || 0), 0) / 1e9).toFixed(1);
    rec.f = { n: fr.length, last: fr.at(-1).date, d5: s(5), d20: s(20), d60: s(60), ser: fr.slice(-20).map((d) => [d.date, +((d.netValue || 0) / 1e9).toFixed(2)]) };
  }
  if (errs.length) rec.err = errs;
  return rec;
}

const universe = fs.existsSync(PX) ? fs.readdirSync(PX).map((f) => f.replace(/\.json$/, '')).filter((s) => /^[A-Z0-9]{3}$/.test(s)).sort() : [];
const core = new Set(TICKERS);
const day = Math.floor(Date.now() / 864e5);
const liq = {}; for (const t of universe) { try { const b = JSON.parse(fs.readFileSync(path.join(PX, t + '.json'), 'utf8')).bars || []; liq[t] = b.slice(-20).reduce((a, x) => a + (x[4] || 0) * (x[5] || 0), 0); } catch { liq[t] = 0; } }
const has = (t) => fs.existsSync(path.join(OUT, t + '.json'));
let codes = ONLY.length ? ONLY : universe.filter((t, i) => ALL || core.has(t) || i % ROTATE === day % ROTATE || !has(t));
// chỉ giữ các mã thanh khoản cao (mã ít giao dịch gần như không ai tra cứu, bỏ để tiết kiệm thời gian)
const TOP = +(process.env.HS_TOP || 500);
const keep = new Set([...universe].sort((a, b) => liq[b] - liq[a]).slice(0, TOP).concat([...core]));
if (!ONLY.length) codes = codes.filter((t) => keep.has(t));
codes.sort((a, b) => (core.has(b) - core.has(a)) || (has(a) - has(b)) || (liq[b] - liq[a]));
console.log(`hồ sơ: ${codes.length}/${universe.length} mã`);
let ok = 0, bad = 0, skip = 0;
const boQua = [];
async function chay(ds, luot) {
  let i = 0;
  await Promise.all(Array.from({ length: WORKERS }, async () => {
    while (i < ds.length) {
      if (Date.now() - T0 > BUDGET) return;
      if (nghiDen > Date.now()) await sleep(nghiDen - Date.now());
      const t = ds[i++], t1 = Date.now();
      try {
        const rec = await hanGio(one(t), MA_MS, t);
        if (rec.p || rec.y?.is) { fs.writeFileSync(path.join(OUT, t + '.json'), JSON.stringify(rec)); ok++; } else bad++;
        if (rec.err && (ok + bad) <= 5) console.log(t, rec.err);
      } catch (e) {
        if (luot === 1) { boQua.push(t); skip++; } else bad++;
        console.log('bỏ qua', t, String(e.message || e).slice(0, 120));
      }
      const n = ok + bad + skip;
      if (n % 25 === 0 || n <= 5 || Date.now() - t1 > 20e3) console.log(`[lượt ${luot}] ${t} ${((Date.now() - t1) / 1000).toFixed(1)}s · ${n}/${codes.length} · ${Math.round((Date.now() - T0) / 60000)} phút`);
      await sleep(PAUSE);
    }
  }));
}
await chay(codes, 1);
if (boQua.length && Date.now() - T0 < BUDGET) {
  console.log(`thử lại ${boQua.length} mã bị bỏ qua: ${boQua.join(' ')}`);
  skip = 0; await chay(boQua, 2);
}
console.log(`xong: ${ok} mã, lỗi ${bad}, bỏ qua ${skip}, ${Math.round((Date.now() - T0) / 1000)} giây`);
process.exit(0); // không chờ các yêu cầu treo
