// Thống kê khối ngoại cho trang Dòng tiền: data/khoi-ngoai.json
// - Mỗi lần chạy sau phiên (18h, 20h20): đọc bảng giá cuối phiên qua vnstock-js (VietCap), ghi lại mua/bán của
//   khối ngoại từng mã vào data/kn-store.json (kho lưu lâu dài, nằm trong bộ nhớ đệm của GitHub Actions).
// - Bù các phiên chưa có bằng bản ghi lịch sử của vnstock-js (ghi từ 21/10/2026, thiếu một số phiên).
// - Xuất: tổng mua/bán/ròng theo sàn mỗi phiên, top mã mua/bán ròng 1 – 5 – 20 phiên, khối ngoại theo ngành.
// Đơn vị lưu: triệu đồng (số nguyên). Đơn vị xuất: tỷ đồng.
import fs from 'node:fs';
import path from 'node:path';

const EX = ['HOSE', 'HNX', 'UPCOM'];
const KEEP_ROWS = 70; // giữ chi tiết từng mã cho 70 phiên gần nhất
const HIST = 'https://raw.githubusercontent.com/ttqteo/vnstock-js/master/data/foreign';
const tr = (v) => Math.round((Number(v) || 0) / 1e6); // đồng -> triệu đồng
const ty = (v, d = 1) => Math.round(v / 1e3 * 10 ** d) / 10 ** d; // triệu -> tỷ
const readJ = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };
// phiên điền tay (src 'tay'): chỉ có số ròng toàn thị trường (net, triệu) và ròng theo sàn nếu biết (ex), không có mua/bán, không có từng mã
const netOf = (x) => (x.t ? EX.reduce((s, e) => s + x.t[e][0] - x.t[e][1], 0) : x.net || 0);
const exOf = (x, i) => (x.t ? x.t[EX[i]][0] - x.t[EX[i]][1] : x.ex?.[i] ?? 0);
const vnNum = (s) => { const v = parseFloat(String(s).replace(/\s/g, '').replace(/\./g, '').replace(',', '.').replace(/[−–]/g, '-')); return Number.isFinite(v) ? v : null; };
// đọc khoi-ngoai-bo-sung.txt ở thư mục gốc: các phiên nguồn tự động bị thiếu, điền tay từ bản tin cuối phiên
function readManual(file) {
  const out = {};
  let txt = ''; try { txt = fs.readFileSync(file, 'utf8'); } catch { return out; }
  for (const blk of txt.split(/^\s*---\s*$/m)) {
    const it = {};
    for (const line of blk.split(/\r?\n/)) {
      if (/^\s*#/.test(line)) continue;
      const m = line.match(/^\s*([^:]{2,20}):\s*(.*)$/); if (!m) continue;
      const k = m[1].toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').trim(), v = m[2].trim();
      if (k === 'ngay') { const d = v.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/); if (d) it.d = `${d[3]}-${d[2].padStart(2, '0')}-${d[1].padStart(2, '0')}`; }
      else if (k === 'rong') it.net = vnNum(v); else if (k === 'hose') it.h = vnNum(v); else if (k === 'hnx') it.x = vnNum(v); else if (k === 'upcom') it.u = vnNum(v); else if (k === 'nguon') it.src = v;
    }
    if (it.d && it.net != null) out[it.d] = { src: 'tay', net: Math.round(it.net * 1e3), ex: [it.h, it.x, it.u].map((v) => (v == null ? null : Math.round(v * 1e3))), from: it.src || '' };
  }
  return out;
}

// rows: [[mã, sàn, mua(đồng), bán(đồng)], ...] -> bản ghi một phiên
function dayRec(rows, src) {
  const t = Object.fromEntries(EX.map((e) => [e, [0, 0]])), r = [];
  for (const [s, ex0, b, se] of rows) {
    const ex = String(ex0 || '').toUpperCase().replace('HSX', 'HOSE');
    const B = tr(b), S = tr(se);
    if (!B && !S) continue;
    if (t[ex]) { t[ex][0] += B; t[ex][1] += S; }
    r.push([s, EX.indexOf(ex), B, S]);
  }
  return { src, t, r };
}

async function getJ(url) {
  const res = await fetch(url, { headers: { 'user-agent': 'minhtrichungkhoan.github.io' } });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(url + ' HTTP ' + res.status);
  return res.json();
}

export async function khoiNgoai(vn, root, errors, debug, updated) {
  const fStore = path.join(root, 'kn-store.json');
  const store = readJ(fStore, { v: 1, days: {} });
  const px = readJ(path.join(root, 'px', 'VNINDEX.json'), null);
  const sess = (px?.bars || []).map((b) => b[0]).filter((d) => d >= '2026-01-01');
  let lastSess = sess.at(-1);
  const now = new Date(Date.now() + 7 * 3600e3), today = now.toISOString().slice(0, 10), wd = now.getUTCDay();
  const log = (debug.khoiNgoai = {});

  // 1) phiên hiện tại từ bảng giá (chỉ nhận khi ngày trùng phiên cuối của VN-Index)
  try {
    const rows = [];
    let date = null;
    for (const ex of EX) {
      const f = await vn.market.foreign({ exchange: ex, top: 5000 });
      date = date || f.date;
      for (const x of [...(f.topNetBuy || []), ...(f.topNetSell || [])]) rows.push([x.symbol, ex, x.buyValue, x.sellValue]);
      // mã mua = bán (ròng 0) không nằm trong 2 danh sách: bù vào tổng sàn qua chênh lệch
      const sb = [...(f.topNetBuy || []), ...(f.topNetSell || [])].reduce((a, x) => [a[0] + x.buyValue, a[1] + x.sellValue], [0, 0]);
      if (f.buyValue - sb[0] > 1e6 || f.sellValue - sb[1] > 1e6) rows.push(['_' + ex, ex, f.buyValue - sb[0], f.sellValue - sb[1]]);
    }
    log.board = { date, rows: rows.length, lastSess };
    // nhận số liệu nếu đúng phiên cuối của VN-Index, hoặc là phiên hôm nay (sau 15h, thứ 2–6) khi giá ngày chưa cập nhật
    const todayOk = date === today && wd >= 1 && wd <= 5 && now.getUTCHours() >= 15;
    if (date && rows.length > 50 && (!lastSess || date === lastSess || todayOk)) {
      store.days[date] = dayRec(rows, 'board');
      if (todayOk && lastSess && date > lastSess) { sess.push(date); lastSess = date; }
    }
  } catch (e) { errors.knBoard = String(e.message || e).slice(0, 200); }

  // 2) bù phiên còn thiếu từ bản ghi lịch sử (chỉ đọc các tháng gần đây)
  try {
    const idx = await getJ(HIST + '/index.json');
    const months = (idx?.months || []).filter((m) => m >= '2026-01').slice(-4);
    let add = 0;
    for (const m of months) {
      const j = await getJ(`${HIST}/${m.replace('-', '/')}.json`);
      for (const d of j?.days || []) {
        if (store.days[d.date]?.src === 'board') continue;
        if (sess.length && !sess.includes(d.date)) continue; // bỏ ngày không phải phiên giao dịch
        store.days[d.date] = dayRec(d.rows.map((x) => [x[0], x[1], x[4], x[5]]), 'hist');
        add++;
      }
    }
    log.hist = { months, add };
  } catch (e) { errors.knHist = String(e.message || e).slice(0, 200); }

  // 2b) phiên điền tay: chỉ dùng khi nguồn tự động không có phiên đó
  try {
    const man = readManual(path.join(root, '..', 'khoi-ngoai-bo-sung.txt'));
    let add = 0;
    for (const [d, rec] of Object.entries(man)) { if (store.days[d] && store.days[d].src !== 'tay') continue; if (sess.length && !sess.includes(d)) continue; store.days[d] = rec; add++; }
    for (const d of Object.keys(store.days)) if (store.days[d].src === 'tay' && !man[d]) delete store.days[d]; // đã xoá khỏi tệp thì bỏ
    log.tay = add;
  } catch (e) { errors.knTay = String(e.message || e).slice(0, 200); }

  // gọn kho: bỏ chi tiết từng mã của phiên cũ
  const dates = Object.keys(store.days).sort();
  dates.slice(0, -KEEP_ROWS).forEach((d) => { delete store.days[d].r; });
  fs.writeFileSync(fStore, JSON.stringify(store));
  if (!dates.length) return null;

  // 3) xuất số liệu cho trang
  const first = dates[0];
  const win = sess.filter((d) => d >= first && d <= dates.at(-1)); // các phiên từ ngày đầu tiên đến phiên mới nhất có số liệu
  const all = win.length ? win : dates;
  const days = all.slice(-60).map((d) => {
    const x = store.days[d];
    if (!x) return [d, null];
    if (!x.t) return [d, null, null, ty(x.net), ...(x.ex || [null, null, null]).map((v) => (v == null ? null : ty(v))), 'tay'];
    const ex = EX.map((e) => x.t[e][0] - x.t[e][1]);
    const b = EX.reduce((a, e) => a + x.t[e][0], 0), s = EX.reduce((a, e) => a + x.t[e][1], 0);
    return [d, ty(b), ty(s), ty(b - s), ...ex.map((v) => ty(v))];
  });
  const per = {};
  const perSym = {}; // mã -> [ròng 1, 5, 20 phiên] (tỷ), cùng khoảng phiên với per
  const symMap = {}; // mã -> Map(ngày -> ròng, triệu)
  for (const n of [1, 5, 20]) {
    const ds = all.slice(-n), have = ds.filter((d) => store.days[d]?.r);
    const acc = new Map();
    let B = 0, S = 0, N = 0; const exN = [0, 0, 0];
    const tay = ds.filter((d) => store.days[d] && !store.days[d].t);
    for (const d of tay) { const x = store.days[d]; N += x.net; EX.forEach((e, i) => { exN[i] += exOf(x, i); }); }
    for (const d of have) {
      const x = store.days[d];
      EX.forEach((e, i) => { B += x.t[e][0]; S += x.t[e][1]; exN[i] += x.t[e][0] - x.t[e][1]; });
      N += x.t ? netOf(x) : 0;
      for (const [s, ei, b, se] of x.r) {
        if (s[0] === '_') continue;
        const a = acc.get(s) || [ei, 0, 0]; a[1] += b; a[2] += se; acc.set(s, a);
        if (n === 20) (symMap[s] ||= new Map()).set(d, b - se);
      }
    }
    const wi = [1, 5, 20].indexOf(n);
    for (const [s, [, b, se]] of acc) (perSym[s] ||= [null, null, null])[wi] = ty(b - se, 2);
    const L = [...acc.entries()].map(([s, [ei, b, se]]) => [s, EX[ei] || '', ty(b - se, 2), ty(b, 1), ty(se, 1)]).sort((a, b) => b[2] - a[2]);
    per[n] = {
      n: ds.length, have: have.length + tay.length, miss: ds.filter((d) => !store.days[d]),
      from: ds[0], to: ds.at(-1), buy: ty(B), sell: ty(S), net: ty(N), ex: exN.map((v) => ty(v)), tay,
      top: { buy: L.filter((x) => x[2] > 0).slice(0, 10), sell: L.filter((x) => x[2] < 0).slice(-10).reverse() },
    };
  }
  const tot = dates.filter((d) => !sess.length || sess.includes(d)).reduce((a, d) => a + netOf(store.days[d]), 0);
  const out = {
    updated, date: dates.at(-1), from: first, last: lastSess,
    missAll: all.filter((d) => !store.days[d]).length, nAll: all.length, cum: ty(tot),
    days, per,
  };
  fs.writeFileSync(path.join(root, 'khoi-ngoai.json'), JSON.stringify(out));
  // khối ngoại ròng từng mã theo đúng khoảng phiên của khoi-ngoai.json (dùng cho ô Tra nhanh mã của bảng tin livestream)
  fs.writeFileSync(path.join(root, 'kn-ma.json'), JSON.stringify({ updated, w: Object.fromEntries([1, 5, 20].map((n) => [n, [per[n].from, per[n].to, per[n].have, per[n].n]])), rows: perSym }));
  // giữ tệp cũ foreign.json (dùng cho ô tóm tắt khối ngoại): [ngày, ròng (đồng)]
  fs.writeFileSync(path.join(root, 'foreign.json'), JSON.stringify({ from: first, rows: dates.map((d) => [d, netOf(store.days[d]) * 1e6]) }));
  log.out = { date: out.date, from: first, days: dates.length, miss: out.missAll };
  // cập nhật luôn ô tóm tắt khối ngoại trong sectors.json (không chờ lượt lấy số liệu buổi tối)
  try {
    const fS = path.join(root, 'sectors.json'), sj = readJ(fS, null);
    if (sj) {
      const r = dates.map((d) => [d, netOf(store.days[d]) / 1e3]), sum = (k) => r.slice(-k).reduce((a, x) => a + x[1], 0);
      sj.mkt = { date: r.at(-1)[0], from: first, f1: r.at(-1)[1], f5: sum(5), f20: sum(20), fY: sum(r.length), spark: r.slice(-20).map((x) => Math.round(x[1])) };
      fs.writeFileSync(fS, JSON.stringify(sj));
    }
  } catch {}
  return symMap;
}
