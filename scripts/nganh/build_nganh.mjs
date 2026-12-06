// Tạo số liệu cho phần "Tổng quan & tra cứu" của 2 trang Dữ liệu ngành.
// Đọc thẳng số liệu đang nằm trong ngan-hang/index.html và chung-khoan/index.html
// (bản phân tích chi tiết), tính chỉ tiêu theo từng mã bằng chính công thức của bản đó,
// rồi ghi ra data/nganh/ngan-hang.json và data/nganh/chung-khoan.json.
// Chạy lại mỗi khi thay số liệu quý mới:  node scripts/nganh/build_nganh.mjs
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = path.join(ROOT, 'data', 'nganh');
fs.mkdirSync(OUT, { recursive: true });

function inner(file, id) {
  const s = fs.readFileSync(path.join(ROOT, file), 'utf8');
  const m = s.match(new RegExp(`<script type="application/json" id="${id}">([\\s\\S]*?)</script>`));
  return JSON.parse(m[1]);
}
function jsonAfter(src, marker) {
  const i = src.indexOf(marker);
  if (i < 0) throw new Error('Không thấy ' + marker);
  let j = i + marker.length, depth = 0, inStr = false, esc = false;
  const st = j;
  for (; j < src.length; j++) {
    const c = src[j];
    if (inStr) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') inStr = false; continue; }
    if (c === '"') inStr = true;
    else if (c === '{' || c === '[') depth++;
    else if (c === '}' || c === ']') { depth--; if (!depth) break; }
  }
  return JSON.parse(src.slice(st, j + 1));
}
const r = (x, d = 4) => x == null || !isFinite(x) ? null : +x.toFixed(d);

/* ================= NGÂN HÀNG ================= */
{
  const doc = inner('ngan-hang/index.html', 'd-bank');
  const RAW = jsonAfter(doc, 'window.RAW=');
  const a = doc.indexOf('const E = (() => {'), b = doc.indexOf('/* ===== ui: state');
  const ctx = { window: { RAW }, console };
  vm.createContext(ctx);
  vm.runInContext(doc.slice(a, b) + '\nthis.E = E;', ctx);
  const E = ctx.E;
  const yt = E.latest('FY'), q = E.latest('Q');
  const N = E.banks.length;

  // [khoá, tên, nhóm, loại, số, định dạng, hướng tốt (1 cao tốt, -1 thấp tốt, 0 trung tính), mô tả]
  const M = [
    ['ta', 'Tổng tài sản', 'quy-mo', 'item', 90, 'bn', 0],
    ['loan', 'Cho vay khách hàng', 'quy-mo', 'item', 47, 'bn', 0],
    ['dep', 'Tiền gửi khách hàng', 'quy-mo', 'item', 98, 'bn', 0],
    ['eq', 'Vốn chủ sở hữu', 'quy-mo', 'item', 110, 'bn', 0],
    ['toi', 'Tổng thu nhập kinh doanh (TOI)', 'ket-qua', 'item', 14, 'bn', 1],
    ['nii', 'Thu nhập lãi ròng', 'ket-qua', 'item', 1, 'bn', 1],
    ['prov', 'Chi phí dự phòng', 'ket-qua', 'item', 21, 'bn', 0],
    ['pbt', 'Lợi nhuận trước thuế', 'ket-qua', 'item', 29, 'bn', 1],
    ['npat', 'Lợi nhuận sau thuế', 'ket-qua', 'item', 33, 'bn', 1],
    ['roe', 'ROE', 'sinh-loi', 'ratio', 281],
    ['roa', 'ROA', 'sinh-loi', 'ratio', 280],
    ['nim', 'NIM', 'sinh-loi', 'ratio', 294],
    ['ci', 'Lợi suất tài sản sinh lời', 'sinh-loi', 'ratio', 285],
    ['ce', 'Chi phí huy động', 'sinh-loi', 'ratio', 284],
    ['cir', 'CIR (chi phí / thu nhập)', 'sinh-loi', 'ratio', 286],
    ['nonii', 'Tỷ trọng thu nhập ngoài lãi', 'sinh-loi', 'ratio', 304],
    ['npl', 'Nợ xấu (NPL)', 'tai-san', 'ratio', 296],
    ['g2', 'Nợ nhóm 2', 'tai-san', 'ratio', 282],
    ['llr', 'Bao phủ nợ xấu (LLR)', 'tai-san', 'ratio', 301],
    ['pl', 'Dự phòng / dư nợ', 'tai-san', 'ratio', 300],
    ['nimp', 'NIM sau dự phòng', 'tai-san', 'ratio', 295],
    ['casa', 'Tỷ lệ CASA', 'thanh-khoan', 'ratio', 283],
    ['ldr', 'LDR', 'thanh-khoan', 'ratio', 292],
    ['retail', 'Tiền gửi cá nhân / tiền gửi KH', 'thanh-khoan', 'ratio', 305],
    ['lg', 'Tăng trưởng cho vay (so cùng kỳ)', 'thanh-khoan', 'growth', 47, 'pct1', 0],
    ['dg', 'Tăng trưởng tiền gửi (so cùng kỳ)', 'thanh-khoan', 'growth', 98, 'pct1', 0],
    ['px', 'Giá gần nhất (đồng)', 'dinh-gia', 'live'],
    ['capL', 'Vốn hoá theo giá gần nhất', 'dinh-gia', 'live'],
    ['peL', 'P/E theo giá gần nhất', 'dinh-gia', 'live'],
    ['pbL', 'P/B theo giá gần nhất', 'dinh-gia', 'live'],
    ['eps', 'EPS (VND)', 'dinh-gia', 'ratio', 289],
  ];
  const LIVE = { px: ['vnd', 0, 'Giá khớp gần nhất trong phiên hoặc giá đóng cửa phiên gần nhất.'], capL: ['bn', 0, 'Giá gần nhất × số cổ phiếu cuối quý gần nhất.'], peL: ['x', 0, 'Vốn hoá theo giá gần nhất / LNST 4 quý gần nhất.'], pbL: ['x', 0, 'Vốn hoá theo giá gần nhất / (Vốn và các quỹ + lợi ích cổ đông thiểu số) cuối quý gần nhất.'] };
  const metrics = M.map(([k, label, tab, kind, no, fmt, dir]) => {
    if (kind === 'live') return { k, label, tab, kind: 'live', fmt: LIVE[k][0], dir: LIVE[k][1], desc: LIVE[k][2] };
    const sp = kind === 'ratio' ? E.specByNo[no] : null;
    return { k, label, tab, kind, fmt: sp ? sp.fmt : fmt, dir: sp ? (k === 'pe' || k === 'pb' ? 0 : sp.dir) : dir, desc: sp ? sp.desc : null };
  });
  const calc = (m, bs, pi) => {
    const [, , , kind, no] = M.find(x => x[0] === m.k);
    if (kind === 'live') return [null, null];
    if (kind === 'item') {
      const v = bs.length === 1 ? E.val(no, bs[0], pi) : E.itemAt(no, bs, pi);
      return [r(v, 1), r(E.chg(no, bs, pi, 'yoy'))];
    }
    if (kind === 'growth') return [r(E.growthItem(no, bs, pi)), null];
    const sp = E.specByNo[no], v = E.ratioAt(sp, bs, pi), py = E.yoyIdx(pi);
    const v0 = py != null ? E.ratioAt(sp, bs, py) : null;
    const dv = v == null || v0 == null ? null : (sp.fmt === 'x' || sp.fmt === 'vnd' ? (v0 ? (v - v0) / Math.abs(v0) : null) : v - v0);
    return [r(v, sp.fmt === 'vnd' ? 0 : 5), r(dv, 5)];
  };
  const dump = pi => {
    const out = {}, all = E.banks.map((_, i) => i);
    E.banks.forEach((bk, bi) => { out[bk.id] = {}; metrics.forEach(m => { out[bk.id][m.k] = calc(m, [bi], pi); }); });
    const ind = {}; metrics.forEach(m => { ind[m.k] = m.k === 'eps' ? [null, null] : calc(m, all, pi); });
    return { label: E.labelLong(pi), short: E.label(pi), basis: E.basis(pi), v: out, ind };
  };
  const ql = E.plist('Q').slice(-8);
  // số liệu nền để tính định giá theo giá mới: số CP (cổ phiếu), LNST 4 quý (tỷ), VCSH (tỷ) tại quý gần nhất
  const q4 = E.plist('Q').slice(-4), qL = q4[q4.length - 1];
  const lv = {};
  E.banks.forEach((bk, bi) => {
    const sh = E.val(159, bi, qL), np = q4.map(pi => E.val(33, bi, pi));
    lv[bk.id] = { sh: sh == null ? null : Math.round(sh * 1e9), ttm: np.every(x => x != null) ? r(np.reduce((a, x) => a + x, 0), 1) : null, bv: r(E.sumItems([110, 125], bi, qL), 1) };
  });
  const spark = {}; E.banks.forEach((bk, bi) => { spark[bk.id] = ql.map(pi => r(E.val(29, bi, pi), 1)); });
  const res = {
    name: 'Ngân hàng', unit: 'tỷ đồng',
    tabs: [['quy-mo', 'Quy mô'], ['ket-qua', 'Kết quả kinh doanh'], ['sinh-loi', 'Hiệu quả sinh lời'], ['tai-san', 'Chất lượng tài sản'], ['thanh-khoan', 'Huy động & thanh khoản'], ['dinh-gia', 'Định giá']],
    kpi: ['pbt', 'npat', 'ta', 'loan', 'roe', 'nim', 'npl', 'casa'],
    groups: [...new Set(E.banks.map(b => b.grp))].sort().map(g => [g, g.replace(/^\d\.\s*Nhóm\s*/, '').replace(/^NHTM-?\s*/, '')]),
    cos: E.banks.map(b => ({ id: b.id, g: b.grp })),
    metrics, periods: { ytd: dump(yt), q: dump(q) },
    spark: { title: 'LNTT theo quý (tỷ đồng)', labels: ql.map(pi => E.label(pi)), v: spark },
    lv, lvNote: 'LNST 4 quý ' + q4.map(pi => E.label(pi)).join(', ') + '; số cổ phiếu và vốn chủ sở hữu tại ' + E.label(qL),
    color: Object.fromEntries(Object.entries(jsonAfter(doc, 'window.BANKX=')).map(([k, v]) => [k, v.c])),
  };
  fs.writeFileSync(path.join(OUT, 'ngan-hang.json'), JSON.stringify(res));
  console.log('ngân hàng:', N, 'mã ·', res.periods.ytd.label, '·', res.periods.q.label);
}

/* ================= CHỨNG KHOÁN ================= */
{
  const doc = inner('chung-khoan/index.html', 'd-sec');
  const D = jsonAfter(doc, 'const D=');
  const DS = jsonAfter(doc, 'const DS=');
  const any = DS[D[0].t], qlab = any.q[any.q.length - 1];
  const last = (t, k, n = 1) => { const a = DS[t] && DS[t][k]; if (!a) return null; const s = a.slice(-n); return s.length === n && s.every(x => x != null) ? s : null; };
  const sum = a => a ? a.reduce((x, y) => x + y, 0) : null;
  const div = (a, b) => a == null || b == null || !b ? null : a / b;
  const prevOf = (cur, y) => cur == null || y == null || y === -1 ? null : cur / (1 + y);

  // [khoá, tên, nhóm, định dạng, hướng tốt, hàm(d)->giá trị, hàm cùng kỳ (để tính toàn ngành)]
  const M = [
    ['tts', 'Tổng tài sản', 'quy-mo', 'bn', 0, d => d.tts],
    ['vcsh', 'Vốn chủ sở hữu', 'quy-mo', 'bn', 0, d => d.vcsh],
    ['vdl', 'Vốn điều lệ', 'quy-mo', 'bn', 0, d => d.k_vdl],
    ['no', 'Dư nợ margin & ứng trước', 'quy-mo', 'bn', 0, d => d.no],
    ['fvtpl', 'Tài sản FVTPL', 'quy-mo', 'bn', 0, d => d.fvtpl],
    ['htm', 'Tài sản HTM', 'quy-mo', 'bn', 0, d => d.htm],
    ['afs', 'Tài sản AFS', 'quy-mo', 'bn', 0, d => d.afs],
    ['dt', 'Doanh thu hoạt động', 'ket-qua', 'bn', 1, d => d.dt],
    ['pbt', 'Lợi nhuận trước thuế', 'ket-qua', 'bn', 1, d => d.pbt],
    ['pbt0', 'LNTT cùng kỳ', 'ket-qua', 'bn', 0, d => d.pbt0],
    ['ypbt', 'LNTT so cùng kỳ', 'ket-qua', 'pct1', 1, d => d.y_pbt],
    ['mpbt', 'Biên LNTT / doanh thu', 'ket-qua', 'pct1', 1, d => div(d.pbt, d.dt)],
    ['lnmg', 'LN môi giới', 'co-cau', 'bn', 1, d => d.lnmg],
    ['lncv', 'LN cho vay margin', 'co-cau', 'bn', 1, d => d.lncv],
    ['lnfv', 'LN FVTPL (tự doanh)', 'co-cau', 'bn', 1, d => d.lnfv],
    ['lnhtm', 'LN HTM', 'co-cau', 'bn', 1, d => d.lnhtm],
    ['lnafs', 'LN AFS', 'co-cau', 'bn', 1, d => d.lnafs],
    ['lnk', 'LN khác', 'co-cau', 'bn', 0, d => d.lnk],
    ['roe', 'ROE 4 quý gần nhất', 'hieu-qua', 'pct1', 1, d => div(sum(last(d.t, 'lnst', 4)), d.vcsh)],
    ['roa', 'ROA 4 quý gần nhất', 'hieu-qua', 'pct1', 1, d => div(sum(last(d.t, 'lnst', 4)), d.tts)],
    ['mlev', 'Dư nợ margin / VCSH', 'hieu-qua', 'x', 0, d => div(d.no, d.vcsh)],
    ['lev', 'Tổng tài sản / VCSH', 'hieu-qua', 'x', 0, d => div(d.tts, d.vcsh)],
    ['ymg', 'DT môi giới so cùng kỳ', 'tang-truong', 'pct1', 1, d => d.y_mg],
    ['ymar', 'DT cho vay margin so cùng kỳ', 'tang-truong', 'pct1', 1, d => d.y_mar],
    ['yno', 'Dư nợ margin so cùng kỳ', 'tang-truong', 'pct1', 0, d => d.y_no],
    ['yvdl', 'Vốn điều lệ so cùng kỳ', 'tang-truong', 'pct1', 0, d => d.y_vdl],
    ['px', 'Giá gần nhất (đồng)', 'dinh-gia', 'vnd', 0, () => null],
    ['capL', 'Vốn hoá theo giá gần nhất', 'dinh-gia', 'bn', 0, () => null],
    ['peL', 'P/E theo giá gần nhất', 'dinh-gia', 'x', 0, () => null],
    ['pbL', 'P/B theo giá gần nhất', 'dinh-gia', 'x', 0, () => null],
  ];
  const LD = { px: 'Giá khớp gần nhất trong phiên hoặc giá đóng cửa phiên gần nhất.', capL: 'Giá gần nhất × số cổ phiếu (vốn điều lệ / mệnh giá 10.000đ).', peL: 'Vốn hoá theo giá gần nhất / LNST 4 quý gần nhất.', pbL: 'Vốn hoá theo giá gần nhất / vốn chủ sở hữu cuối quý.' };
  const metrics = M.map(([k, label, tab, fmt, dir]) => LD[k] ? { k, label, tab, kind: 'live', fmt, dir, desc: LD[k] } : ({ k, label, tab, kind: fmt === 'bn' ? 'item' : 'ratio', fmt, dir }));
  const lv = {}; D.forEach(d => { const n4 = last(d.t, 'lnst', 4); lv[d.t] = { sh: d.k_vdl ? Math.round(d.k_vdl * 1e5) : null, ttm: n4 ? r(sum(n4), 1) : null, bv: r(d.vcsh, 1) }; });
  const v = {};
  D.forEach(d => { v[d.t] = {}; M.forEach(([k, , , fmt, , f]) => { v[d.t][k] = [r(f(d), fmt === 'bn' ? 1 : 5), null]; }); v[d.t].pbt[1] = r(d.y_pbt); });
  // toàn ngành
  const S = k => D.reduce((s, d) => s + (d[k] || 0), 0);
  const growth = (kc, ky) => { let c = 0, p = 0; D.forEach(d => { const pv = prevOf(d[kc], d[ky]); if (pv != null) { c += d[kc]; p += pv; } }); return p ? c / p - 1 : null; };
  const lnst4 = D.reduce((s, d) => s + (sum(last(d.t, 'lnst', 4)) || 0), 0);
  const ind = {
    tts: [r(S('tts'), 1), null], vcsh: [r(S('vcsh'), 1), null], vdl: [r(S('k_vdl'), 1), r(growth('k_vdl', 'y_vdl'))], no: [r(S('no'), 1), r(growth('k_no', 'y_no'))],
    fvtpl: [r(S('fvtpl'), 1), null], htm: [r(S('htm'), 1), null], afs: [r(S('afs'), 1), null], dt: [r(S('dt'), 1), null],
    pbt: [r(S('pbt'), 1), r(S('pbt') / S('pbt0') - 1)], pbt0: [r(S('pbt0'), 1), null], ypbt: [r(S('pbt') / S('pbt0') - 1), null], mpbt: [r(S('pbt') / S('dt')), null],
    lnmg: [r(S('lnmg'), 1), null], lncv: [r(S('lncv'), 1), null], lnfv: [r(S('lnfv'), 1), null], lnhtm: [r(S('lnhtm'), 1), null], lnafs: [r(S('lnafs'), 1), null], lnk: [r(S('lnk'), 1), null],
    roe: [r(lnst4 / S('vcsh')), null], roa: [r(lnst4 / S('tts')), null], mlev: [r(S('no') / S('vcsh')), null], lev: [r(S('tts') / S('vcsh')), null],
    ymg: [r(growth('k_mg', 'y_mg')), null], ymar: [r(growth('k_mar', 'y_mar')), null], yno: [r(growth('k_no', 'y_no')), null], yvdl: [r(growth('k_vdl', 'y_vdl')), null],
  };
  const qlast = any.q.slice(-8);
  const spark = {}; D.forEach(d => { const a = DS[d.t] && DS[d.t].pbt; spark[d.t] = a ? a.slice(-8).map(x => x == null ? null : r(x, 1)) : []; });
  const qq = qlab.match(/Q(\d)\/(\d+)/);
  const lbl = qq ? `Q${qq[1]}/20${qq[2]}` : qlab;
  const res = {
    name: 'Chứng khoán', unit: 'tỷ đồng',
    tabs: [['quy-mo', 'Quy mô'], ['ket-qua', 'Kết quả kinh doanh'], ['co-cau', 'Cơ cấu lợi nhuận'], ['hieu-qua', 'Hiệu quả & đòn bẩy'], ['tang-truong', 'Tăng trưởng'], ['dinh-gia', 'Định giá']],
    lv, lvNote: 'LNST 4 quý đến ' + lbl + '; số cổ phiếu tính từ vốn điều lệ, vốn chủ sở hữu tại ' + lbl,
    kpi: ['pbt', 'ypbt', 'dt', 'no', 'vcsh', 'roe', 'mlev', 'tts'],
    groups: [['Cho vay Margin', 'Nhóm cho vay margin'], ['Tự doanh', 'Nhóm tự doanh']],
    cos: D.map(d => ({ id: d.t, g: d.g })),
    metrics, periods: { q: { label: lbl, short: qlab, basis: 'Số liệu quý; ROE, ROA tính trên lợi nhuận sau thuế 4 quý gần nhất', v, ind } },
    spark: { title: 'LNTT theo quý (tỷ đồng)', labels: qlast, v: spark },
  };
  fs.writeFileSync(path.join(OUT, 'chung-khoan.json'), JSON.stringify(res));
  console.log('chứng khoán:', D.length, 'mã ·', lbl);
}
