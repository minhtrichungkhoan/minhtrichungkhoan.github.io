import { vn } from 'vnstock-js';
const out = (k, v) => console.log('### ' + k + '\n' + JSON.stringify(v, null, 0).slice(0, 2500));
for (const t of ['FPT', 'VCB', 'HPG']) {
  const st = vn.stock(t);
  const g = async (k, f) => { try { const v = await f(); out(t + ' ' + k, v); return v; } catch (e) { out(t + ' ' + k + ' ERR', String(e.message || e)); } };
  const c = await g('company', () => st.company());
  if (c) out(t + ' profileLen', { p: (c.profile || '').length, h: (c.history || '').length });
  await g('shareholders', async () => (await st.shareholders()).slice(0, 8));
  await g('officers', async () => (await st.officers()).slice(0, 5));
  await g('dividends', async () => (await st.dividends()).slice(0, 6));
  await g('events', async () => (await st.events()).slice(0, 6).map(e => ({ t: e.title, ty: e.eventTypeName, ex: e.exRightDate, p: e.publishedAt })));
  await g('news', async () => (await st.news()).slice(0, 3).map(n => ({ t: n.title, d: n.publishedAt, u: n.sourceUrl })));
  for (const k of ['income', 'cashflow', 'balance', 'ratios']) {
    await g('fin-year-' + k, async () => { const f = await st.financials(k, { period: 'year' }); return { fields: f.fields.map(x => x.field + '=' + x.titleVi).slice(0, 80), rows: f.rows.slice(-2) }; });
  }
  await g('foreign3mo', async () => { const f = await st.foreign('3mo'); return f.slice(-3); });
}
// dò thêm endpoint VietCap cho cơ cấu doanh thu
const base = 'https://iq.vietcap.com.vn/api/iq-insight-service/v1/company/FPT/';
for (const p of ['revenue-breakdown', 'business-segment', 'segment', 'revenue-structure', 'subsidiaries', 'affiliate', 'products', 'financial-highlight', 'statistics-financial', 'price-chart?lengthReport=10']) {
  try {
    const r = await fetch(base + p, { headers: { 'User-Agent': 'Mozilla/5.0', Referer: 'https://trading.vietcap.com.vn/', Origin: 'https://trading.vietcap.com.vn' } });
    const t = await r.text(); console.log('### probe ' + p + ' ' + r.status + '\n' + t.slice(0, 600));
  } catch (e) { console.log('### probe ' + p + ' ERR ' + e.message); }
}
