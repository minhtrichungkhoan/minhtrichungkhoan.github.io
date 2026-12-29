// Tạo trang chữ cho từng Bản tin cuối phiên: ban-tin/<ngày>.json -> /ban-tin/<ngày>/index.html, trang danh sách /ban-tin/ và cập nhật sitemap.xml.
// GitHub Actions tự chạy mỗi lần đăng trang nên bản tin mới có trang riêng ngay; các tệp tạo ra KHÔNG cần lưu vào repo.
// Chạy thử: node scripts/pages/build_ban_tin.mjs [thư mục xuất]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { docBai, chonBai } from './bai_viet_chung.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = process.argv[2] ? path.resolve(process.argv[2]) : ROOT;
const SITE = 'https://minhtrichungkhoan.com.vn';
const e = (s) => String(s ?? '').replace(/[&<>"]/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
// dấu trừ thống nhất "−" khi đứng trước số (không đụng tới khoảng như 14-18)
const tru = (s) => String(s ?? '').replace(/(^|[^\p{L}\p{N}-])-(?=\d)/gu, '$1−');
// ký hiệu nhấn: ** ** đậm, ++ ++ xanh, -- -- đỏ
const hl = (s) => tru(e(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\+\+(.+?)\+\+/g, '<span class="up">$1</span>').replace(/--(.+?)--/g, '<span class="dn">$1</span>'));
const tron = (s) => tru(String(s ?? '').replace(/\*\*(.+?)\*\*/g, '$1').replace(/\+\+(.+?)\+\+/g, '$1').replace(/--(.+?)--/g, '$1'));
const mau = (v) => { v = String(v).trim(); return /^[-−]/.test(v) ? 'dn' : v.startsWith('+') ? 'up' : 'fl'; };
const ma = (x) => (/^[A-Z][A-Z0-9]{2}$/.test(x) ? `<a href="/tra-cuu/?ma=${x}">${x}</a>` : e(x));
const cat = (s, n) => { if (s.length <= n) return s; const t = s.slice(0, n - 1); return t.slice(0, t.lastIndexOf(' ')).replace(/[,;:.\s]+$/, '') + '…'; };
const ld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
const TAC_GIA = { '@type': 'Person', '@id': SITE + '/#le-minh-tri', name: 'Lê Minh Trí', url: SITE + '/gioi-thieu/' };

const WM = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 80"><g fill="#D4AE5E" font-family="Inter,Arial,sans-serif" font-weight="800"><circle cx="40" cy="40" r="30" fill="none" stroke="#D4AE5E" stroke-width="4"/><path d="M26 27h28v8H44v24h-8V35H26z"/><text x="84" y="36" font-size="22">MINH TRÍ</text><text x="84" y="60" font-size="17" letter-spacing="1">CHỨNG KHOÁN</text></g></svg>')}")`;
const CSS = `:root{--bg:var(--mt-nen);--card:#fff;--line:var(--mt-vien);--ink:var(--mt-chu);--mute:var(--mt-phu);--acc:var(--mt-nhan)}
*{box-sizing:border-box;min-width:0}body{margin:0;background:var(--bg);color:var(--ink);font:var(--fs-16)/1.6 "Be Vietnam Pro",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
a{color:var(--acc)}main{max-width:860px;margin:auto;padding:clamp(var(--s-24),4vw,var(--s-48)) var(--s-16) var(--s-64)}
.bc{font-size:var(--fs-14);color:var(--mute);margin:0 0 var(--s-16)}.bc a{text-decoration:none}
h1{font-size:clamp(var(--fs-24),4vw,var(--fs-40));line-height:1.2;margin:0 0 10px;text-wrap:balance}.lead{color:var(--mute);font-size:var(--fs-18);margin:0 0 10px}.by{color:var(--mute);font-size:var(--fs-14);margin:0 0 var(--s-24)}
.c{position:relative;background:var(--card);border:1px solid var(--line);border-radius:var(--r-16);padding:var(--s-16) var(--s-24);margin:0 0 var(--s-16)}
.c::after{content:"";position:absolute;inset:0;pointer-events:none;background:${WM} center/min(280px,60%) no-repeat;opacity:.16}
h2{font-size:var(--fs-20);line-height:1.3;margin:0 0 10px}h3{font-size:var(--fs-16);margin:0 0 6px}.c p{margin:8px 0}.c ul{margin:0;padding-left:var(--s-24)}.c li{margin:6px 0}
.up{color:#047857;font-weight:600}.dn{color:#C81E1E;font-weight:600}.fl{color:#B45309;font-weight:600}.s{color:var(--mute);font-size:var(--fs-14)}
table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}th,td{text-align:right;padding:8px 6px;border-bottom:1px solid var(--line)}th{font-size:var(--fs-14);color:var(--mute);font-weight:600}th:first-child,td:first-child{text-align:left}td:first-child{font-weight:700}tr:last-child td{border-bottom:0}
.g{display:grid;grid-template-columns:1fr 1fr;gap:var(--s-8) var(--s-32)}.c a{font-weight:700;text-decoration:none}
dl{margin:0}dl div{padding:8px 0;border-top:1px solid var(--line)}dl div:first-child{border:0;padding-top:0}dt{font-size:var(--fs-14);font-weight:700;color:var(--acc)}dd{margin:0}
.im{display:block;width:100%;height:auto;border-radius:var(--r-12);border:1px solid var(--line)}details summary{cursor:pointer;font-weight:700;color:var(--acc);padding:4px 0 10px}
.cta{display:flex;flex-wrap:wrap;gap:var(--s-12);align-items:center;margin:var(--s-24) 0;padding:var(--s-16) var(--s-24);border:1px solid var(--line);border-radius:var(--r-16);background:#E8F3F7}.cta p{flex:1 1 260px;margin:0}.cta a{background:#0068FF;color:#fff;padding:10px var(--s-16);border-radius:var(--r-tron);font-weight:700;text-decoration:none}
.dt{margin:var(--s-24) 0}.dt h2{margin:0 0 10px}.dt .ls{margin:0}.dt .ls a{grid-template-columns:1fr}.dt em{font-style:normal;font-size:var(--fs-14);font-weight:700;color:var(--acc)}
.pn{display:flex;justify-content:space-between;flex-wrap:wrap;gap:var(--s-12);margin:var(--s-16) 0}.pn a{font-weight:600;text-decoration:none}
.n{color:var(--mute);font-size:var(--fs-14);margin:6px 0}
.ls{list-style:none;margin:0 0 var(--s-24);padding:0}.ls li{margin:0 0 10px}.ls a{display:grid;grid-template-columns:104px 1fr;gap:var(--s-4) var(--s-16);background:var(--card);border:1px solid var(--line);border-radius:var(--r-16);padding:var(--s-16) var(--s-16);text-decoration:none;color:var(--ink)}.ls a:hover{border-color:var(--acc)}.ls time{color:var(--mute);font-size:var(--fs-14)}.ls b{display:block;line-height:1.4}.ls small{font-size:var(--fs-14);color:var(--mute)}
@media(max-width:600px){.c{padding:var(--s-16) var(--s-16)}.g{gap:var(--s-8) var(--s-16)}th,td{padding:7px 3px;font-size:var(--fs-14)}th{font-size:var(--fs-12)}.ls a{grid-template-columns:1fr}}`;

const khung = ({ title, desc, url, img, type, head, body }) => `<!DOCTYPE html>
<!-- Tệp tạo tự động bằng scripts/pages/build_ban_tin.mjs — đừng sửa trực tiếp -->
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${e(title)}</title>
<meta name="description" content="${e(desc)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="${type}">
<meta property="og:site_name" content="Minh Trí Chứng Khoán">
<meta property="og:title" content="${e(title)}">
<meta property="og:description" content="${e(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${img}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#FFFFFF">
<link rel="icon" type="image/png" href="/favicon.png"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/tokens.css?v=1">
<style>${CSS}</style>
${head}
</head>
<body>
<script src="/assets/menu.js?v=2"></script>
<main>
${body}
</main>
<script data-goatcounter="https://minhtrichungkhoan.goatcounter.com/count" async src="//gc.zgo.at/count.js"></script>
</body>
</html>
`;

// "Đọc thêm": 2 bài ở mục Kiến thức hợp nội dung bản tin nhất (kien-thuc/bai-viet.json)
const BAI = docBai(ROOT);
const docThem = (d) => { const c = chonBai(BAI, JSON.stringify(d), 2); return c.length ? `<section class="dt"><h2>Đọc thêm</h2>
<ul class="ls">${c.map((b) => `<li><a href="${e(b.url)}" data-goatcounter-click="ban-tin-${e(b.dem)}"><span>${b.chu_de ? `<em>${e(b.chu_de)}</em>` : ''}<b>${e(b.ten)}</b><small>${e(b.mo_ta)}</small></span></a></li>`).join('')}</ul></section>
` : ''; };
const the = (t, b) => `<section class="c"><h2>${t}</h2>${b}</section>`;
const cap = (L) => `<table>${L.map((x) => `<tr><td>${ma(x[0])}</td><td class="${mau(x[1])}">${e(tru(x[1]))}</td></tr>`).join('')}</table>`;
const nhan = (L) => `<dl>${L.map((x) => `<div><dt>${ma(x[0])}</dt><dd>${hl(x[1])}</dd></div>`).join('')}</dl>`;
const hai = (t1, a, t2, b) => `<div class="g">${a?.length ? `<div><h3>${t1}</h3>${cap(a)}</div>` : ''}${b?.length ? `<div><h3>${t2}</h3>${cap(b)}</div>` : ''}</div>`;

function trang(it, truoc, sau) {
  const { d, iso } = it; const td = tron(d.tieu_de); const url = `${SITE}/ban-tin/${iso}/`;
  const coAnh = fs.existsSync(path.join(ROOT, 'ban-tin', iso + '.png')); const img = coAnh ? `${SITE}/ban-tin/${iso}.png` : SITE + '/og.jpg?v=2';
  const title = `${td} | Bản tin chứng khoán ${d.ngay}`;
  const desc = cat(`Thị trường chứng khoán ${d.ngay}: ${tron(d.diem_nhan?.[0] || d.phu_de || td)}`, 158);
  const B = [];
  if (d.diem_nhan?.length) B.push(the('Điểm nhấn phiên ' + e(d.ngay), `<ul>${d.diem_nhan.map((x) => `<li>${hl(x)}</li>`).join('')}</ul>`));
  if (d.chi_so?.length) { const c4 = { 'GT KHỚP LỆNH': 'GT khớp lệnh', 'GT GIAO DỊCH': 'GT giao dịch' }[d.chi_so_cot4] || d.chi_so_cot4 || 'GT khớp'; B.push(the('Chỉ số và thanh khoản', `<table><tr><th>Chỉ số</th><th>Đóng cửa</th><th>Thay đổi</th><th>${e(c4)}</th></tr>${d.chi_so.map((r) => `<tr><td>${e(r[0])}</td><td>${e(r[1])}</td><td class="${mau(r[2])}">${e(tru(r[2]))}</td><td>${e(r[3] || '')}</td></tr>`).join('')}</table>${d.chi_so_ghi_chu ? `<p class="s">${hl(d.chi_so_ghi_chu)}</p>` : ''}`)); }
  if (d.do_rong) { const r = d.do_rong; B.push(the('Độ rộng thị trường', `<p>${e(r.san || 'HOSE')}: <span class="up">${e(r.tang)} mã tăng</span>, <span class="fl">${e(r.dung)} mã đứng giá</span>, <span class="dn">${e(r.giam)} mã giảm</span>.</p>${r.ghi_chu ? `<p class="s">${hl(r.ghi_chu)}</p>` : ''}`)); }
  if (d.dong_tien?.length) B.push(the('Dòng tiền trong phiên', d.dong_tien.map((x) => `<p>${hl(x)}</p>`).join('')));
  if (d.khoi_ngoai) { const k = d.khoi_ngoai; B.push(the('Khối ngoại mua bán gì?', `${k.tom_tat ? `<p>${hl(k.tom_tat)}</p>` : ''}${hai('Mua ròng', k.mua, 'Bán ròng', k.ban)}`)); }
  if (d.nganh) B.push(the('Nhóm ngành mạnh nhất và yếu nhất', hai('Mạnh nhất', d.nganh.manh, 'Yếu nhất', d.nganh.yeu)));
  if (d.co_phieu?.length) B.push(the('Cổ phiếu nổi bật', nhan(d.co_phieu)));
  if (d.su_kien?.length) B.push(the('Sự kiện doanh nghiệp và vĩ mô', nhan(d.su_kien)));
  if (d.mau_nen?.length) B.push(the('Mẫu nến đáng chú ý', nhan(d.mau_nen) + `<p class="s">${e(d.mau_nen_ghi_chu || 'Mẫu nến tại vùng hỗ trợ/kháng cự, khối lượng từ 1,2 lần trung bình 20 phiên, trong rổ VN100. Cần phiên sau xác nhận; không phải khuyến nghị mua bán.')}</p>`));
  const body = `<p class="bc"><a href="/">Trang chủ</a> › <a href="/ban-tin/">Bản tin cuối phiên</a> › ${e(d.ngay)}</p>
<article>
<h1>${e(td)}</h1>
${d.phu_de ? `<p class="lead">${hl(d.phu_de)}</p>` : ''}
<p class="by">Bản tin cuối phiên <time datetime="${iso}">${e(d.thu)}, ${e(d.ngay)}</time> · <a href="/gioi-thieu/">Lê Minh Trí</a>, FPTS</p>
${B.join('\n')}
${coAnh ? `<details><summary>Xem bản tin dạng ảnh</summary><a href="/ban-tin/${iso}.png"><img class="im" src="/ban-tin/${iso}.png" alt="Bản tin cuối phiên ${e(d.ngay)}: ${e(td)}" loading="lazy"></a></details>` : ''}
<p class="n">Số liệu phiên ${e(d.ngay)}.</p>
</article>
${docThem(d)}<div class="cta"><p>Cần trao đổi thêm về một mã hoặc danh mục đang giữ? Nhắn trực tiếp cho Minh Trí.</p><a data-goatcounter-click="zalo-ban-tin" href="https://zalo.me/0833703936" target="_blank" rel="noopener">Nhắn Zalo</a></div>
<nav class="pn" aria-label="Bản tin khác">${truoc ? `<a href="/ban-tin/${truoc.iso}/">← Phiên ${e(truoc.d.ngay)}</a>` : '<span></span>'}${sau ? `<a href="/ban-tin/${sau.iso}/">Phiên ${e(sau.d.ngay)} →</a>` : '<a href="/ban-tin/">Tất cả bản tin</a>'}</nav>
<p class="n">Thông tin tham khảo, thể hiện quan điểm cá nhân, không phải khuyến nghị mua/bán chứng khoán.</p>`;
  const head = ld({ '@context': 'https://schema.org', '@graph': [
    { '@type': 'NewsArticle', headline: cat(td, 110), description: desc, image: [img], datePublished: iso, inLanguage: 'vi', mainEntityOfPage: url, author: TAC_GIA, publisher: TAC_GIA },
    { '@type': 'BreadcrumbList', itemListElement: [['Trang chủ', SITE + '/'], ['Bản tin cuối phiên', SITE + '/ban-tin/'], [d.ngay, url]].map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: x[0], item: x[1] })) }] });
  return khung({ title, desc, url, img, type: 'article', head, body });
}

const L = [];
for (const f of fs.readdirSync(path.join(ROOT, 'ban-tin'))) {
  const m = f.match(/^(\d{4}-\d\d-\d\d)\.json$/); if (!m) continue;
  try { const d = JSON.parse(fs.readFileSync(path.join(ROOT, 'ban-tin', f), 'utf8')); if (d.ngay && d.tieu_de) L.push({ iso: m[1], d }); } catch (x) { console.log('Bỏ qua', f, x.message); }
}
L.sort((a, b) => (a.iso < b.iso ? 1 : -1)); // mới nhất trước
const ghi = (p, t) => { const f = path.join(OUT, p); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, t); };
const ok = [];
L.forEach((it, i) => { try { ghi(`ban-tin/${it.iso}/index.html`, trang(it, L[i + 1], L[i - 1])); ok.push(it); } catch (x) { console.log('Lỗi trang', it.iso, x.message); } });

if (ok.length) {
  const thang = new Map(); for (const it of ok) { const k = it.iso.slice(0, 7); thang.set(k, [...(thang.get(k) || []), it]); }
  const title = 'Bản tin chứng khoán cuối phiên hằng ngày: VN-Index, khối ngoại | Lê Minh Trí';
  const desc = 'Tổng hợp thị trường chứng khoán Việt Nam sau mỗi phiên: VN-Index, thanh khoản, khối ngoại, nhóm ngành, cổ phiếu nổi bật và sự kiện doanh nghiệp.';
  ghi('ban-tin/index.html', khung({ title, desc, url: SITE + '/ban-tin/', img: SITE + '/og.jpg?v=2', type: 'website', head: ld({ '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Bản tin cuối phiên', description: desc, url: SITE + '/ban-tin/', inLanguage: 'vi', author: TAC_GIA }),
    body: `<p class="bc"><a href="/">Trang chủ</a> › Bản tin cuối phiên</p>
<h1>Bản tin chứng khoán cuối phiên</h1>
<p class="lead">Diễn biến VN-Index, thanh khoản, khối ngoại, nhóm ngành và cổ phiếu nổi bật sau mỗi phiên giao dịch.</p>
<p class="by">Cập nhật gần nhất: phiên ${e(ok[0].d.ngay)}</p>
${[...thang].map(([k, A]) => `<h2>Tháng ${+k.slice(5)}/${k.slice(0, 4)}</h2>
<ul class="ls">${A.map(({ iso, d }) => { const v = d.chi_so?.[0]; return `<li><a href="/ban-tin/${iso}/"><time datetime="${iso}">${e(d.thu)}<br>${e(d.ngay)}</time><span><b>${e(tron(d.tieu_de))}</b>${v ? `<small>${e(v[0])} ${e(v[1])} <span class="${mau(v[2])}">${e(tru(v[2]))}</span></small>` : ''}</span></a></li>`; }).join('\n')}</ul>`).join('\n')}
<p class="n">Thông tin tham khảo, không phải khuyến nghị mua/bán chứng khoán.</p>` }));

  // sitemap: giữ các trang khai báo tay, thay toàn bộ phần bản tin
  const sm = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8').replace(/\s*<url>\s*<loc>[^<]*\/ban-tin\/[^<]*<\/loc>[\s\S]*?<\/url>/g, '');
  const moi = [`  <url><loc>${SITE}/ban-tin/</loc><lastmod>${ok[0].iso}</lastmod></url>`, ...ok.map((x) => `  <url><loc>${SITE}/ban-tin/${x.iso}/</loc><lastmod>${x.iso}</lastmod></url>`)].join('\n');
  ghi('sitemap.xml', sm.replace(/\s*<\/urlset>\s*$/, `\n${moi}\n</urlset>\n`));
}
console.log(`đã tạo ${ok.length}/${L.length} trang bản tin, mới nhất ${ok[0]?.iso}`);
