// Tạo các trang con từ index.html (bản gốc duy nhất).
// Mỗi trang con chỉ hiện các mục có data-pg trùng tên trang (xem CSS đầu index.html).
// Chạy: node scripts/pages/build_pages.mjs   (GitHub Actions cũng tự chạy trước khi đăng trang)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const SITE = 'https://minhtrichungkhoan.github.io';

const PAGES = {
  'tra-cuu': {
    title: 'Tra cứu cổ phiếu: đồ thị giá, SuperTrend, định giá, hồ sơ doanh nghiệp | Lê Minh Trí',
    desc: 'Nhập mã cổ phiếu để xem đồ thị giá, SuperTrend, P/E P/B so với lịch sử, kết quả kinh doanh, dòng tiền, cổ đông lớn, sự kiện và bộ lọc cổ phiếu.',
  },
  'dong-tien': {
    title: 'Dòng tiền ngành: bản đồ 20 ngành, chỉ số ngành | Lê Minh Trí',
    desc: 'Giá trị giao dịch và biến động giá theo nhóm ngành, chỉ số ngành HOSE, khối ngoại, báo cáo dữ liệu ngành Ngân hàng và Chứng khoán.',
  },
  'gioi-thieu': {
    title: 'Giới thiệu Lê Minh Trí – Tư vấn đầu tư chứng khoán FPTS',
    desc: 'Lê Minh Trí, tư vấn đầu tư chứng khoán tại FPTS từ 2016, chứng chỉ Quản lý quỹ 002059/QLQ. Hoạt động, hội thảo và video góc nhìn thị trường.',
  },
};

const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
// đường dẫn tương đối -> tuyệt đối (trang con nằm trong thư mục riêng)
const absPaths = (h) => h.replace(/(["'`(])((?:data|img|ban-tin|tiktok)\/|(?:live\.js|rp-addon\.js|nhan-dinh\.txt|tin-noi-bat\.txt|og\.jpg|favicon\.png|apple-touch-icon\.png)\b)/g, '$1/$2');

for (const [pg, meta] of Object.entries(PAGES)) {
  let h = SRC;
  h = h.replace("window.PG='home'", `window.PG='${pg}'`);
  h = h.replace(/<title>[^<]*<\/title>/, `<title>${esc(meta.title)}</title>`);
  h = h.replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(meta.desc)}">`);
  h = h.replace(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${esc(meta.title)}">`);
  h = h.replace(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${esc(meta.desc)}">`);
  h = h.replace(/<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${SITE}/${pg}/">`);
  h = absPaths(h);
  h = h.replace('<!DOCTYPE html>', `<!DOCTYPE html>\n<!-- Tệp tạo tự động từ /index.html bằng scripts/pages/build_pages.mjs — đừng sửa trực tiếp -->`);
  fs.mkdirSync(path.join(ROOT, pg), { recursive: true });
  fs.writeFileSync(path.join(ROOT, pg, 'index.html'), h);
  console.log('đã tạo', pg + '/index.html', (h.length / 1024).toFixed(0) + ' KB');
}
