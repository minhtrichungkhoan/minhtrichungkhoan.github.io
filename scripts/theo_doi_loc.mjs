// Bộ tiêu chí "Danh mục theo dõi": hàm thuần, không đọc ghi tệp (dùng chung cho máy chủ và khi chạy thử).
// Chỉ xét tiêu chí định lượng công khai; KHÔNG có giá mua, giá mục tiêu, tỷ trọng, cắt lỗ. Xếp theo bảng chữ cái để không ngụ ý thứ hạng.
export const CHUNG = { gtgd: 10, von: 3000 }; // GTGD TB20 (tỷ/phiên), vốn hoá (tỷ)
export const NHOM = [
  { k: 'khoe', t: 'Tài chính khoẻ', tc: ['ROE 12 tháng từ 15%, năm gần nhất từ 12%', 'Dòng tiền kinh doanh 3 năm từ 80% lợi nhuận', 'Nợ vay không quá 1 lần vốn chủ', 'Lợi nhuận quý gần nhất không giảm so với cùng kỳ'], gc: 'Không xét ngân hàng, chứng khoán, bảo hiểm vì cấu trúc tài chính khác.' },
  { k: 'cotuc', t: 'Cổ tức tiền mặt đều', tc: ['Có chi cổ tức tiền mặt cả 5 năm gần nhất, năm nào cũng có lãi', 'Cổ tức đã chi năm gần nhất từ 4% vốn hoá', 'Không chi quá lợi nhuận trong năm, quý gần nhất không lỗ'], gc: 'Không xét ngân hàng, chứng khoán, bảo hiểm.' },
  { k: 'tang', t: 'Tăng trưởng lợi nhuận', tc: ['Lợi nhuận quý gần nhất tăng từ 20% so với cùng kỳ', 'Doanh thu quý tăng từ 10%', 'Lợi nhuận năm tăng cả 2 năm gần nhất', 'ROE 12 tháng từ 15%'], gc: '' },
];
const ok = (x) => typeof x === 'number' && isFinite(x);
const gr = (a, b) => (ok(a) && ok(b) && b > 0 ? a / b - 1 : null);
const nf = (x, d = 0) => x.toLocaleString('vi-VN', { minimumFractionDigits: d, maximumFractionDigits: d }).replace('-', '−');
const pc = (x, d = 0) => nf(x * 100, d) + '%';
const sg = (x) => (x > 0 ? '+' : '') + pc(x);
const quy = (q) => { const m = String(q || '').match(/^Q(\d)\/(\d{2})$/); return m ? `Q${m[1]}/20${m[2]}` : String(q || ''); };

/** r = dòng của rank.json [s, pe, pb, roe, nm, cap]; a = dòng của ta.json; h = data/hs; p = data/px */
export function xet(s, nganh, r, a, h, p) {
  const [, pe, , roe, , cap] = r; if (!a || !(a[11] >= CHUNG.gtgd) || !(cap >= CHUNG.von) || !h?.y?.is || !p?.fin) return null;
  const k = h.k || 'dn', I = h.y.is, Y = I.y, n = Y.length, F = p.fin, me = I.parent || I.npat; if (!me || n < 5) return null;
  const lay = (S) => (f) => (S?.y && S[f] ? Y.map((t) => { const i = S.y.indexOf(t); return i >= 0 && ok(S[f][i]) ? S[f][i] : null; }) : null);
  const B = lay(h.y.bs), C = lay(h.y.cf), L = n - 1, ln = I.npat || me;
  const ta = B('ta'), li = B('liab'), eq = B('eq') || (ta && li ? ta.map((v, i) => (ok(v) && ok(li[i]) ? v - li[i] : null)) : null);
  const ry = eq && ok(eq[L]) && ok(eq[L - 1]) ? ln[L] / ((eq[L] + eq[L - 1]) / 2) : null;
  const m = F.np?.length - 1, q = quy(F.q?.[m]), gq = m >= 4 ? gr(F.np[m], F.np[m - 4]) : null, gd = m >= 4 ? gr(F.rev?.[m], F.rev?.[m - 4]) : null;
  const g1 = gr(me[L], me[L - 1]), g2 = gr(me[L - 1], me[L - 2]);
  const cfo = C('cfo'), dv = C('div'), capex = C('capex'), sum3 = (x) => (x && [0, 1, 2].every((i) => ok(x[L - i])) ? x[L] + x[L - 1] + x[L - 2] : null);
  const cf = sum3(cfo), l3 = sum3(ln), tl = cf != null && l3 > 0 ? cf / l3 : null;
  const sv = B('std'), lv = B('ltd'), de = eq && eq[L] > 0 && (ok(sv?.[L]) || ok(lv?.[L])) ? ((sv?.[L] || 0) + (lv?.[L] || 0)) / eq[L] : null;
  const taiChinh = k !== 'dn' || /ngân hàng|bảo hiểm|dịch vụ tài chính/i.test(nganh), o = {};
  if (!taiChinh && roe >= 0.15 && ry >= 0.12 && tl >= 0.8 && de != null && de <= 1 && gq != null && gq >= 0) o.khoe = [['ROE 12 tháng', pc(roe, 1)], ['Dòng tiền / lợi nhuận 3 năm', pc(tl)], ['Nợ vay / vốn chủ', nf(de, 2) + ' lần'], ['Lợi nhuận ' + q, sg(gq)]];
  if (!taiChinh && dv) { const d5 = dv.slice(-5), y5 = me.slice(-5), dl = Math.abs(dv[L] || 0);
    if (d5.length === 5 && d5.every((x) => ok(x) && x < 0) && y5.every((x) => x > 0) && dl / cap >= 0.04 && dl <= ln[L] && F.np[m] > 0) o.cotuc = [['Đã chi năm ' + Y[L], nf(dl) + ' tỷ'], ['So với vốn hoá', pc(dl / cap, 1)], ['So với lợi nhuận', pc(dl / ln[L])], ['Số năm chi liên tục', '5 năm']]; }
  if (gq >= 0.2 && gd >= 0.1 && g1 > 0 && g2 > 0 && roe >= 0.15) o.tang = [['Lợi nhuận ' + q, sg(gq)], ['Doanh thu ' + q, sg(gd)], ['Lợi nhuận năm ' + Y[L], sg(g1)], ['ROE 12 tháng', pc(roe, 1)]];
  if (!Object.keys(o).length) return null;
  // điểm cần kiểm tra: luôn nêu mặt trái, không chỉ nêu điểm đạt
  const c = [], fcf = (i) => (ok(cfo?.[i]) && ok(capex?.[i]) ? cfo[i] - Math.abs(capex[i]) : null), rc = B('recv');
  if (gq != null && gq < 0) c.push(`Lợi nhuận ${q} giảm ${pc(-gq)}`);
  if (gq > 1) c.push(`Lợi nhuận ${q} tăng đột biến, cần xem có bền không`);
  if (gd != null && gd < -0.1) c.push(`Doanh thu ${q} giảm ${pc(-gd)}`);
  if (!taiChinh && tl != null && tl < 0.8) c.push(`Dòng tiền kinh doanh 3 năm chỉ bằng ${pc(tl)} lợi nhuận`);
  if (!taiChinh && de > 1) c.push(`Nợ vay bằng ${nf(de, 1)} lần vốn chủ`);
  if (!taiChinh && fcf(L) < 0 && fcf(L - 1) < 0 && fcf(L) != null && fcf(L - 1) != null) c.push('Dòng tiền tự do âm 2 năm liền');
  const gp = rc ? gr(rc[L], rc[L - 1]) : null, gn = gr(I.rev?.[L], I.rev?.[L - 1]); if (!taiChinh && gp != null && gn != null && gp - gn > 0.3 && gp > 0.3) c.push(`Phải thu năm ${Y[L]} tăng ${pc(gp)}, nhanh hơn doanh thu`);
  if (a[3] != null && a[3] < -20) c.push(`Giá thấp hơn trung bình 200 phiên ${pc(-a[3] / 100)}`);
  if (a[10] >= 30) c.push(`Giá đã tăng ${pc(a[10] / 100)} trong 20 phiên`);
  if (pe > 25) c.push(`P/E cao: ${nf(pe, 1)} lần`);
  if (k === 'nh') c.push('Xem thêm nợ xấu ở trang Dữ liệu ngành Ngân hàng');
  return { s, n: nganh, g: a[0], o, c: c.slice(0, 3) };
}

/** Ghép toàn bộ: doc(duong_dan) trả JSON hoặc null (đọc tệp trên máy chủ, fetch khi chạy thử) */
export async function lap(doc) {
  const rk = await doc('rank.json'), ta = await doc('ta.json'); if (!rk?.groups || !ta?.rows) throw new Error('thiếu rank.json hoặc ta.json');
  const D = Object.values(ta.rows).map((r) => r[12]).filter(Boolean).sort().at(-1), S = new Map();
  for (const [g, rows] of Object.entries(rk.groups)) for (const x of rows) if (!S.has(x[0])) S.set(x[0], [g, x]);
  const U = [...S].filter(([s, [, x]]) => { const a = ta.rows[s]; return a && a[12] === D && a[11] >= CHUNG.gtgd && x[5] >= CHUNG.von; }), ma = [], thieu = [];
  for (let i = 0; i < U.length; i += 10) await Promise.all(U.slice(i, i + 10).map(async ([s, [g, x]]) => { const [h, p] = await Promise.all([doc(`hs/${s}.json`), doc(`px/${s}.json`)]); if (!h?.y?.is || !p?.fin) { thieu.push(s); return; } const z = xet(s, g, x, ta.rows[s], h, p); if (z) ma.push(z); }));
  return { phien: D, luc: ta.updated || '', xet: U.length - thieu.length, thieu: thieu.sort(), chung: CHUNG, nhom: NHOM, ma: ma.sort((a, b) => (a.s < b.s ? -1 : 1)) };
}
