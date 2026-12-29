# Quy chuẩn thiết kế web Minh Trí Chứng Khoán

Đọc file này trước mỗi lần làm hoặc sửa trang. Giá trị thật nằm ở `assets/tokens.css`; file này nói **khi nào dùng cái nào**.
Quy tắc nội dung (tên trang, nguồn, watermark, dòng cập nhật) nằm trong hướng dẫn dự án và được ưu tiên hơn file này.

## 1. Vì sao chọn Carbon làm nền

Web là trang tĩnh HTML/CSS, nhiều bảng, số và biểu đồ; người đọc là nhà đầu tư cá nhân, phần đông xem bằng điện thoại.

| Bộ quy chuẩn | Hợp với web này | Lấy gì |
|---|---|---|
| **Carbon** (IBM) | Nhất: sinh ra cho sản phẩm nhiều dữ liệu, thang khoảng cách rõ, dùng được với HTML thuần | Thang khoảng cách 2-4-8-12-16-24-32-40-48-64, mốc 1056px, không dùng số lẻ ngoài thang |
| Fluent 2 (Microsoft) | Một phần: thiên về phần mềm văn phòng | Vùng bấm 44×44, cách xếp lại nội dung khi màn hình hẹp |
| Material 3 (Google) | Một phần: thiên về ứng dụng Android | Mốc 600 và 840, bố cục "lưới thẻ" và "nội dung chính + phụ" |
| Apple HIG | Một phần: thiên về ứng dụng iPhone, Mac | Việc quan trọng nhất ở trên cùng, căn thẳng mép, chi tiết chỉ mở khi cần |

Chỉ mượn quy tắc bố cục. Không dùng kiểu dáng, phông, màu hay logo của 4 hãng. Màu và tên thương hiệu là của Minh Trí.

## 2. Tokens

**Màu**: `--mt-nen` nền trang, `--mt-nen2` dải nền xen kẽ, `--mt-the` thẻ, `--mt-the2` thẻ trên nền trắng, `--mt-vien` viền, `--mt-chu` chữ chính, `--mt-chu2` chữ thân, `--mt-phu` chữ phụ, `--mt-nhan` nút và liên kết, `--mt-nhan2` nhấn trên nền màu, `--mt-tang` tăng, `--mt-giam` giảm, `--mt-dung` đứng giá, cảnh báo.
Đen – vàng đồng (#0A090B, #D4AE5E, #F0D595) chỉ dùng cho logo, tên kênh và watermark. Xanh lá, đỏ chỉ dùng cho tăng, giảm. Biểu đồ được dùng xanh/đỏ tươi hơn cho cột, đường; chữ thì không.

**Cỡ chữ** (phông Be Vietnam Pro):

| Token | Dùng cho |
|---|---|
| `--fs-12` | Nhãn biểu đồ, thời gian, chú thích ngắn. Không nhỏ hơn 12 |
| `--fs-14` | Chữ phụ, bảng dày số, nút nhỏ |
| `--fs-16` | Chữ thân, ô nhập (nhỏ hơn 16 thì iPhone tự phóng to trang) |
| `--fs-18`, `--fs-20` | Tên thẻ, câu dẫn |
| `--fs-24`, `--fs-28` | Tên mục, số chính trong thẻ |
| `--fs-32`, `--fs-40`, `--fs-48` | Tên trang (được co giãn bằng `clamp()` giữa hai mức) |

**Khoảng cách**: trong một cụm `--s-4`, `--s-8`; giữa các cụm trong thẻ `--s-12`; đệm thẻ và khe giữa thẻ `--s-16`; đệm khối lớn `--s-24`; giữa hai mục `--s-32` đến `--s-48`. Đệm dưới 12px trong nút, nhãn được chỉnh theo mắt.
**Bo góc**: nhãn `--r-4`/`--r-8`, nút và ô nhập `--r-12`, thẻ và bảng nổi `--r-16`, khối lớn `--r-24`, nút tròn `--r-tron`.
**Đổ bóng**: thẻ `--bong-1`, khối nổi khi rê chuột hoặc menu `--bong-2`, bảng nổi `--bong-3`.
**Khung**: `--khung` 1180px (bài viết `--khung-doc` 760px), lề `--le` 24px, điện thoại 16px. Mép trái nội dung phải thẳng mép trái logo trên menu. Riêng Tin tức thị trường rộng 1500px vì là lưới theo dõi.
**Vùng bấm**: nút chính cao `--nut` 44px; nút nhỏ trong thẻ tối thiểu 32px.

## 3. Lưới và điểm ngắt

| Cỡ | Rộng | Lưới thẻ |
|---|---|---|
| Điện thoại | đến 600 | 1 cột, thẻ số nhỏ 2 cột |
| Máy tính bảng dọc | 601–840 | 2 cột, 3 nếu mỗi thẻ còn từ 230px |
| Máy tính bảng ngang | 841–1056 | 2–3 cột |
| Máy tính | trên 1056 | 3–4 cột |

Chỉ viết `max-width:600px`, `840px`, `1056px` (hoặc `min-width` 601, 841, 1057). Ngoại lệ: thanh menu 960px; máy rất nhỏ dưới 430px.
Thẻ số liệu nên dùng `repeat(auto-fill,minmax(max(230px,(100% - 32px)/3),1fr))` để tự xếp, không cần thêm điểm ngắt. Số thẻ phải chia hết cho số cột, không để một thẻ lẻ hàng cuối.

## 4. Thứ bậc và thành phần

- Mỗi trang một tiêu đề chính `h1`; tên mục `h2`; tên thẻ `h3`, không nhảy cấp.
- Số chính to và đậm nhất thẻ, nhãn nhỏ phía trên, so sánh ngay dưới, "Xem chi tiết →" ở cuối thẻ.
- Tổng quan hiện sẵn; chi tiết mở bằng bảng nổi, bấm ra ngoài hoặc Esc là đóng.
- Cột số căn phải, dùng `font-variant-numeric:tabular-nums`. Bảng rộng cuộn trong khung của nó, không làm trang cuộn ngang.
- Chữ đạt tương phản 4,5:1 (chữ to 3:1). Không làm mờ thẻ có chữ bằng `opacity`; dùng nền `--mt-the2`.
- Bàn phím phải thấy viền khi chọn (`:focus-visible`). Tôn trọng `prefers-reduced-motion`.

## 5. Quy trình bắt buộc mỗi lần sửa trang

1. Đọc file này, nói ngắn gọn sẽ sửa gì.
2. Sửa ở **bản gốc**: `index.html` (sinh ra tra-cuu, dong-tien, gioi-thieu), không sửa trang con.
3. `python3 scripts/thiet-ke/chuan_hoa.py <tệp vừa sửa>` đưa số lẻ về thang (`SO=1` cho `assets/menu.js`).
4. `node scripts/pages/build_pages.mjs`
5. `python3 scripts/thiet-ke/kiem_tra.py <đường dẫn trang>` mở trang thật ở 5 cỡ màn hình, chụp ảnh, dò lỗi. Sửa menu hoặc tokens thì chạy cả bộ, không ghi đường dẫn.
6. **Mở ảnh `bang-*.png` xem bằng mắt**: máy không thấy được thẻ lẻ hàng, khoảng trống xấu, ảnh cắt mặt, nút nổi che chữ.
7. Còn lỗi ✗ thì sửa rồi quay lại bước 3. Tối đa 5 vòng; còn vướng thì báo rõ, không giấu.
8. Tăng số `?v=` của tệp css/js đã đổi, rồi mới đăng.

Thư mục dùng số liệu giả (`scripts/thiet-ke/du_lieu_mau.py`) nên ảnh chụp chỉ để xem trình bày, không dùng làm số liệu.
Trò chơi trong `giai-tri/`, trang `ngan-hang/`, `chung-khoan/` và Máy quay nhắc chữ có giao diện riêng, chưa theo bộ tokens này.
