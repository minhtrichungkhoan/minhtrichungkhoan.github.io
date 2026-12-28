// Dùng chung cho build_ban_tin.mjs và build_bai_viet.mjs: đọc danh sách bài viết và chọn bài liên quan.
import fs from 'node:fs';
import path from 'node:path';

export const CHU_DE = ['Kinh tế vĩ mô', 'Ngành', 'Cổ phiếu', 'Kiến thức cơ bản'];
export const maChuDe = (x) => String(x).toLowerCase().replace(/đ/g, 'd').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-');

// Bài mới nhất trước; lỗi đọc tệp thì coi như chưa có bài (không chặn việc đăng web)
export function docBai(root) {
  try {
    const { bai = [] } = JSON.parse(fs.readFileSync(path.join(root, 'kien-thuc', 'bai-viet.json'), 'utf8'));
    for (const b of bai) if (!CHU_DE.includes(b.chu_de)) console.log('Bài chưa có chủ đề hợp lệ:', b.url);
    return bai.filter((b) => b.url && b.ten && b.ngay).sort((a, b) => (a.ngay < b.ngay ? 1 : a.ngay > b.ngay ? -1 : 0));
  } catch (x) { console.log('Không đọc được bai-viet.json:', x.message); return []; }
}

// Số từ khoá, mã cổ phiếu của bài có mặt trong đoạn chữ (khớp nguyên từ)
const diem = (b, chu) => [...new Set([...(b.tu_khoa || []), ...(b.ma || [])])].filter((k) =>
  new RegExp(`(?<![\\p{L}\\p{N}])${k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'iu').test(chu)).length;

// Chọn n bài hợp nhất với đoạn chữ; bằng điểm thì ưu tiên bài mới hơn
export const chonBai = (bai, chu, n, cong = () => 0) => bai.map((b, i) => ({ b, i, d: diem(b, chu) + cong(b) }))
  .sort((x, y) => y.d - x.d || x.i - y.i).slice(0, n).map((x) => x.b);
