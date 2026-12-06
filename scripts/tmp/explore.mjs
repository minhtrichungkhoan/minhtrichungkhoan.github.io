import { vn } from 'vnstock-js';
for (const t of ['HPG', 'VCB', 'SSI']) {
  const st = vn.stock(t);
  for (const k of ['income', 'balance', 'cashflow']) {
    try { const f = await st.financials(k, { period: 'year' });
      const last = f.rows.at(-1)?.values || {};
      console.log(`### ${t} ${k} years=${f.rows.map(r => r.period).join(',')}`);
      console.log(f.fields.map(x => `${x.field}|${x.level}|${x.titleVi}|${last[x.field] ?? ''}`).join('\n'));
    } catch (e) { console.log('### ERR', t, k, e.message); }
  }
  try { const n = await st.news(); console.log('### news', JSON.stringify(n.slice(0, 2).map(x => ({ t: x.title, u: x.sourceUrl, s: (x.summary || '').slice(0, 120) })))); } catch (e) {}
}
