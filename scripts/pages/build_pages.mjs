// Tạo các trang con từ index.html (bản gốc duy nhất).
// Mỗi trang con chỉ hiện các mục có data-pg trùng tên trang (xem CSS đầu index.html).
// Chạy: node scripts/pages/build_pages.mjs   (GitHub Actions cũng tự chạy trước khi đăng trang)
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const SITE = 'https://minhtrichungkhoan.com.vn';

const PAGES = {
  'tra-cuu': {
    title: 'Tra cứu cổ phiếu: đồ thị giá, SuperTrend, định giá, hồ sơ doanh nghiệp | Lê Minh Trí',
    desc: 'Nhập mã cổ phiếu để xem đồ thị giá, SuperTrend, P/E P/B so với lịch sử, kết quả kinh doanh, dòng tiền, cổ đông lớn, sự kiện và bộ lọc cổ phiếu.',
    h1: ["<h2 class=\"sec-h rv\" data-i=\"mH\">Nhập mã, xem ngay giá và định giá</h2>",
      "<h1 class=\"sec-h rv\" data-i=\"mH\">Tra cứu cổ phiếu: nhập mã, xem ngay giá và định giá</h1>"],
  },
  'dong-tien': {
    title: 'Dòng tiền chứng khoán hôm nay: thanh khoản, khối ngoại, 20 ngành | Lê Minh Trí',
    desc: 'Dòng tiền chứng khoán Việt Nam trong phiên: thanh khoản so với cùng thời điểm, khối ngoại mua bán ròng, bản đồ 20 ngành, lãi suất Fed, Ngân hàng Nhà nước, lợi suất trái phiếu, tỷ giá USD/VND và dòng tiền toàn cầu.',
    h1: ["<h2 class=\"sec-h rv\">Dòng tiền đang chảy vào đâu?</h2>",
      "<h1 class=\"sec-h rv\">Dòng tiền hôm nay đang chảy vào đâu?</h1>"],
  },
  'gioi-thieu': {
    title: 'Giới thiệu Lê Minh Trí – Tư vấn đầu tư chứng khoán FPTS',
    desc: 'Lê Minh Trí, tư vấn đầu tư chứng khoán tại FPTS từ 2016, chứng chỉ Quản lý quỹ 002059/QLQ. Hoạt động, hội thảo và video góc nhìn thị trường.',
    h1: ["<h2 class=\"sec-h rv\">Hơn 10 năm đồng hành cùng nhà đầu tư</h2>",
      "<h1 class=\"sec-h rv\">Lê Minh Trí: hơn 10 năm đồng hành cùng nhà đầu tư</h1>"],
  },
};

const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
// đường dẫn tương đối -> tuyệt đối (trang con nằm trong thư mục riêng)
const absPaths = (h) => h.replace(/(["'`(])((?:data|img|ban-tin|tiktok)\/|(?:live\.js|rp-addon\.js|nhan-dinh\.txt|tin-noi-bat\.txt|og\.jpg|favicon\.png|apple-touch-icon\.png)\b)/g, '$1/$2');

// --toi-uu (chạy khi đăng trang trên GitHub Actions): tách CSS, JS lớn và ảnh nhúng base64 ra tệp riêng trong /assets
// để trình duyệt tải một lần rồi dùng lại cho mọi trang; ghi đè cả /index.html (chỉ trong bản đăng, không sửa bản gốc trên repo)
const TOI_UU = process.argv.includes('--toi-uu');
const hash = (t) => crypto.createHash('md5').update(t).digest('hex').slice(0, 10);
function toiUu(html) {
  if (!TOI_UU) return html;
  const A = path.join(ROOT, 'assets'); fs.mkdirSync(A, { recursive: true });
  const put = (ext, body) => { const n = `site-${hash(body)}.${ext}`; fs.writeFileSync(path.join(A, n), body); return '/assets/' + n; };
  // CSS lớn trong <head>
  html = html.replace(/<style>([^<]*(?:<(?!\/style>)[^<]*)*)<\/style>/g, (m, css) => (css.length < 20000 ? m : `<link rel="stylesheet" href="${put('css', absPaths(css))}">`));
  // JS lớn (khối chính cuối trang): vẫn chạy đúng thứ tự vì là <script src> không defer
  html = html.replace(/<script>([^<]*(?:<(?!\/script>)[^<]*)*)<\/script>/g, (m, js) => (js.length < 20000 ? m : `<script src="${put('js', absPaths(js))}"></script>`));
  // ảnh base64 lớn -> tệp ảnh, tải lười
  html = html.replace(/<img([^>]*?)src="data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]{20000,})"([^>]*)>/g, (m, a1, typ, b64, a2) => {
    const buf = Buffer.from(b64, 'base64'); const n = `img-${hash(b64)}.${typ === 'jpeg' ? 'jpg' : typ}`;
    fs.writeFileSync(path.join(A, n), buf); const lazy = /loading=/.test(a1 + a2) ? '' : ' loading="lazy"';
    return `<img${a1}src="/assets/${n}"${lazy}${a2}>`;
  });
  return html;
}

for (const [pg, meta] of Object.entries(PAGES)) {
  let h = SRC;
  h = h.replace("window.PG='home'", `window.PG='${pg}'`);
  h = h.replace(/<title>[^<]*<\/title>/, `<title>${esc(meta.title)}</title>`);
  h = h.replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(meta.desc)}">`);
  h = h.replace(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${esc(meta.title)}">`);
  h = h.replace(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${esc(meta.desc)}">`);
  h = h.replace(/<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${SITE}/${pg}/">`);
  h = h.replace(/<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${SITE}/${pg}/">`);
  // mỗi trang một tiêu đề lớn (h1) riêng: bỏ h1 của trang chủ (đang ẩn), nâng tiêu đề mục chính của trang thành h1
  h = h.replace(/<h1 class="name"([\s\S]*?)<\/h1>/, '<p class="name"$1</p>');
  const truoc = h; h = h.replace(meta.h1[0], () => meta.h1[1]);
  if (h === truoc) console.log('CẢNH BÁO: không thấy tiêu đề để làm h1 cho trang', pg);
  h = absPaths(h);
  h = toiUu(h);
  h = h.replace('<!DOCTYPE html>', `<!DOCTYPE html>\n<!-- Tệp tạo tự động từ /index.html bằng scripts/pages/build_pages.mjs — đừng sửa trực tiếp -->`);
  fs.mkdirSync(path.join(ROOT, pg), { recursive: true });
  fs.writeFileSync(path.join(ROOT, pg, 'index.html'), h);
  console.log('đã tạo', pg + '/index.html', (h.length / 1024).toFixed(0) + ' KB');
}
if (TOI_UU) {
  // mẫu nến phiên gần nhất cho trang Tra cứu; lỗi ở đây không chặn việc đăng trang
  try { await import('../mau_nen_web.mjs'); } catch (e) { console.log('mẫu nến: bỏ qua,', e.message); }
  try { globalThis.__LOC_WEB = 1; await import('../loc_web.mjs'); } catch (e) { console.log('bộ lọc: bỏ qua,', e.message); }
  // trang Ngân hàng: bản chi tiết (2,6 MB) tách ra tệp riêng, chỉ tải khi bấm "Chi tiết"
  { const f = path.join(ROOT, 'ngan-hang', 'index.html'); let h = fs.readFileSync(f, 'utf8'), n = 0;
    h = h.replace(/(<script type="application\/json" id="d-bank")>([\s\S]*?)<\/script>/, (m, a, j) => { JSON.parse(j); const t = `chi-tiet-${hash(j)}.json`; fs.writeFileSync(path.join(ROOT, 'assets', t), j); n++; return `${a} data-src="/assets/${t}"></script>`; });
    if (n) fs.writeFileSync(f, h); else console.log('CẢNH BÁO: không tách được bản chi tiết trang Ngân hàng'); }
  const root = toiUu(SRC);
  fs.writeFileSync(path.join(ROOT, 'index.html'), root);
  console.log('đã tối ưu index.html', (root.length / 1024).toFixed(0) + ' KB');
}
