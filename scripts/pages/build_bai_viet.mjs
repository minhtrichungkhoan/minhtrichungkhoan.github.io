// Hoàn thiện bài viết mục Kiến thức theo kien-thuc/bai-viet.json: đường dẫn vị trí, nhãn chủ đề, bài cùng chủ đề, khai báo cho Google, sitemap.
// GitHub Actions tự chạy mỗi lần đăng trang (sau build_ban_tin.mjs); các tệp sửa ra KHÔNG cần lưu vào repo.
// Chạy thử: node scripts/pages/build_bai_viet.mjs [thư mục xuất]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { docBai, chonBai, maChuDe } from './bai_viet_chung.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = process.argv[2] ? path.resolve(process.argv[2]) : ROOT;
const SITE = 'https://minhtrichungkhoan.com.vn';
const e = (s) => String(s ?? '').replace(/[&<>"]/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
const ld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
const vn = (d) => d.split('-').reverse().join('/');
const doc = (p) => { const f = path.join(OUT, p); return fs.readFileSync(fs.existsSync(f) ? f : path.join(ROOT, p), 'utf8'); };
const ghi = (p, t) => { const f = path.join(OUT, p); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, t); };
const TAC_GIA = { '@type': 'Person', '@id': SITE + '/#le-minh-tri', name: 'Lê Minh Trí', url: SITE + '/gioi-thieu/' };
const vet = (L) => ({ '@type': 'BreadcrumbList', itemListElement: L.map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: x[0], item: SITE + x[1] })) });
const CSS = `<style id="bv-css">.bc{font-size:14.5px;color:var(--mute);margin:0 0 14px}.bc a{text-decoration:none}
.lq{margin:36px 0 0}.lq h2{margin:0 0 12px}.lq a{display:block;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:14px 16px;margin:0 0 10px;text-decoration:none;color:var(--ink);line-height:1.45}.lq a:hover{border-color:var(--acc)}.lq em{display:block;font-style:normal;font-size:14px;font-weight:700;color:var(--acc)}.lq b{display:block}.lq small{font-size:15px;color:var(--mute)}</style>`;

const BAI = docBai(ROOT); const ok = [];
for (const b of BAI) {
  try {
    const p = b.url.replace(/^\//, '') + 'index.html'; let h = doc(p);
    if (h.includes('id="bv-css"')) { ok.push(b); continue; } // đã hoàn thiện
    const sua = b.cap_nhat && b.cap_nhat > b.ngay ? b.cap_nhat : b.ngay; const cd = b.chu_de; const loc = cd && `/kien-thuc/?chu-de=${maChuDe(cd)}`;
    // bài cùng chủ đề hoặc cùng mã đứng trước, sau đó tới bài trùng nhiều từ khoá
    const khac = BAI.filter((x) => x !== b);
    const lq = chonBai(khac, [b.ten, b.mo_ta, ...(b.tu_khoa || []), ...(b.ma || [])].join(' | '), 3, (x) => (cd && x.chu_de === cd ? 10 : 0) + ((x.ma || []).some((m) => (b.ma || []).includes(m)) ? 20 : 0));
    const cung = lq.some((x) => cd && x.chu_de === cd);
    // khai báo cho Google: bổ sung vào khối Article có sẵn trong bài
    const co = h.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    let art = {}; if (co) { art = JSON.parse(co[1]); delete art['@context']; }
    art = { '@type': 'Article', headline: b.ten, description: b.mo_ta, inLanguage: 'vi', mainEntityOfPage: SITE + b.url, ...art, datePublished: b.ngay, dateModified: sua, author: TAC_GIA, publisher: TAC_GIA, ...(cd ? { articleSection: cd } : {}), ...(b.tu_khoa?.length || b.ma?.length ? { keywords: [...new Set([...(b.tu_khoa || []), ...(b.ma || [])])] } : {}) };
    const khoi = ld({ '@context': 'https://schema.org', '@graph': [art, vet([['Trang chủ', '/'], ['Kiến thức', '/kien-thuc/'], [b.ten, b.url]])] });
    if (co) h = h.replace(co[0], () => '');
    h = h.replace('</head>', () => `${khoi}
<meta property="article:published_time" content="${b.ngay}"><meta property="article:modified_time" content="${sua}">${cd ? `<meta property="article:section" content="${e(cd)}">` : ''}
${CSS}
</head>`);
    h = h.replace('<article>', () => `<article>\n<p class="bc"><a href="/">Trang chủ</a> › <a href="/kien-thuc/">Kiến thức</a>${cd ? ` › <a href="${loc}">${e(cd)}</a>` : ''}</p>`);
    if (sua !== b.ngay) h = h.replace(/(<p class="meta">[\s\S]*?)<\/p>/, (m, a) => `${a}, cập nhật ${vn(sua)}</p>`);
    if (lq.length) h = h.replace('</article>', () => `<section class="lq"><h2>${cung ? 'Bài cùng chủ đề' : 'Bài viết liên quan'}</h2>
${lq.map((x) => `<a href="${e(x.url)}" data-goatcounter-click="lien-quan-${e(x.dem)}">${x.chu_de ? `<em>${e(x.chu_de)}</em>` : ''}<b>${e(x.ten)}</b><small>${e(x.mo_ta)}</small></a>`).join('\n')}</section>
</article>`);
    ghi(p, h); ok.push(b);
  } catch (x) { console.log('Lỗi bài', b.url, x.message); }
}

if (ok.length) {
  // trang Kiến thức: ghi sẵn danh sách bài trong trang (Google đọc được ngay), trình duyệt sẽ vẽ lại kèm nút lọc
  let k = doc('kien-thuc/index.html');
  if (k.includes('<div class="bv" id="bv"></div>')) {
    k = k.replace('<div class="bv" id="bv"></div>', () => `<div class="bv" id="bv">${ok.map((b) => `<a href="${e(b.url)}"><span class="m">${b.chu_de ? `<em>${e(b.chu_de)}</em>` : ''}<span>${vn(b.ngay)}</span></span><b>${e(b.ten)}</b><p>${e(b.mo_ta)}</p><span class="go">Đọc bài →</span></a>`).join('')}</div>`)
      .replace('</head>', () => ld({ '@context': 'https://schema.org', '@graph': [
        { '@type': 'CollectionPage', name: 'Kiến thức', url: SITE + '/kien-thuc/', inLanguage: 'vi', author: TAC_GIA, mainEntity: { '@type': 'ItemList', itemListElement: ok.map((b, i) => ({ '@type': 'ListItem', position: i + 1, name: b.ten, url: SITE + b.url })) } },
        vet([['Trang chủ', '/'], ['Kiến thức', '/kien-thuc/']])] }) + '\n</head>');
    ghi('kien-thuc/index.html', k);
  }
  // sitemap: bài viết lấy theo danh sách, kèm ngày sửa gần nhất
  const moi = ok.map((b) => `  <url><loc>${SITE}${b.url}</loc><lastmod>${b.cap_nhat && b.cap_nhat > b.ngay ? b.cap_nhat : b.ngay}</lastmod></url>`).join('\n');
  const sm = doc('sitemap.xml').replace(/\s*<url>\s*<loc>[^<]*\/kien-thuc\/[^<]+<\/loc>[\s\S]*?<\/url>/g, '');
  ghi('sitemap.xml', sm.replace(/\s*<\/urlset>\s*$/, `\n${moi}\n</urlset>\n`));
  console.log('Bài viết:', ok.length);
}
