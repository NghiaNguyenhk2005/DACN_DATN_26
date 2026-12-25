# Rà soát Chương 5 — Phân tích và thiết kế

Ngày rà: 12/12/2026. Chương gồm 6 file trong `chapters/chuong5/`, in trang 54–108 (55 trang, khoảng 37% thân báo cáo; thân hiện 149/150 trang). Chưa sửa gì.

## 0. Ràng buộc trang
Thân báo cáo đang 149 trang, hạn 150. Mọi bổ sung ở Chương 5 phải đi kèm cắt tương đương (ứng viên cắt: bảng ma trận công nghệ đã có ở Phụ lục F, 2 trong 3 đặc tả use case, hình trùng ý).

## 1. Sai/lỗi thời đã xác nhận bằng mã nguồn
- Số bảng: văn bản ghi 65 bảng (csdl.tex, Phụ lục D, Phụ lục I). Mã nguồn có **66 model** Prisma (13 schema; notification có 4). Phải kiểm lại 572 cột, 48 khóa ngoại, 94 cột xuyên schema bằng script trước khi sửa.
- Khớp mã nguồn: 13 schema, 41 kiểu liệt kê, 17 sự kiện, 40 use case (Phụ lục M), Next.js 16, React 19, Vite 8, Refine 5, Ant Design 5, pnpm 9, Turborepo 2, NestJS 11, TypeScript 5.9, Prisma 7, PostgreSQL 17.
- Trích dẫn tài liệu PostgreSQL 16 (`postgresql16constraints`) trong khi hệ thống chạy PostgreSQL 17 → đổi sang bản 17.
- `w3c_webauthn2`: danh sách tác giả trong bib (Hodges, Jones, Jones, Kumar, Lundberg) giống bản Level 3; bản Level 2 có thêm Balfanz, Czeskis, Liao, Lindemann. Cần mở trang W3C đối chiếu; hiện tại WebAuthn Level 3 cũng đã tồn tại.
- `bruch2023fusion` ghi năm 2023, Crossref ghi ACM TOIS 42(1) năm 2024 → kiểm lại.
- Phụ lục J có tồn tại (Mô hình nhúng BGE-M3); nhận định ban đầu "tham chiếu treo" là sai, không cần sửa.

## 2. Nhất quán với quy ước "nhãn phạm vi" (đã chốt ở Chương 4)
Sáu chỗ còn dùng cách nói "sẽ hoàn thiện", "sẽ bổ sung trước buổi bảo vệ", "thiết kế, sẽ hoàn thiện", đây là nhãn thứ bảy không nằm trong sáu nhãn đã định nghĩa, và trái chỉ đạo "không ghi đang hoàn thiện":
- kientruc.tex: chú giải nét vẽ sitemap; mô tả quy ước lược đồ tuần tự; chú thích Hình tuần tự từ điển; mô tả lược đồ lớp tìm kiếm.
- csdl.tex: hàng "Tìm kiếm (catalog, sẽ hoàn thiện)" ở Bảng thực thể; tiêu đề mục "Dữ liệu cho hai chức năng sẽ hoàn thiện".
Cần user cho biết trạng thái FR7.5 (commit gần nhất ghi đã hiện thực và kiểm thử) và FR12.4 (từ điển tự bổ sung) để chuyển sang "đã hiện thực" hoặc "đã thiết kế, chưa hiện thực".

## 3. Mạch lạc, logic
- Mục 5.3.1: đoạn hai về container nối bốn ý bằng dấu chấm phẩy trong một câu rất dài; nên tách.
- Phần chọn kiểu kiến trúc, ba ràng buộc RB1–RB3, quyết định (i)–(iv) đều đúng mạch; nên đánh dấu (i)–(iv) bằng gạch đầu dòng.
- Sơ đồ hoạt động: câu "Báo cáo giữ hai sơ đồ…" nên đổi "Báo cáo trình bày hai sơ đồ…" (bỏ cách nói nội bộ).
- Chương mở đầu có nhưng chưa có câu chốt cuối chương nối sang Chương 6.
- Mục AI: "vài trăm điểm theo tháng không đủ huấn luyện" (LSTM) cần khớp số điểm thực của chuỗi FAOSTAT ở Chương 7 (cần kiểm).

## 4. Thuật ngữ tiếng Việt nên cân nhắc đổi sang tiếng Anh
| Hiện có | Gợi ý |
|---|---|
| mô hình nhúng, nhúng (câu tìm) | embedding model, embed |
| tìm kiếm lai / lai | hybrid search |
| khớp quá mức | overfitting |
| đường cơ sở, mốc | baseline |
| kiểm tra ngược | backtesting |
| hồi quy phân vị | quantile regression |
| học máy, học sâu | machine learning, deep learning |
| bus sự kiện, cổng phát sự kiện | event bus |
| lớp tích hợp | integration layer / adapter |
| đường dẫn ký trước | presigned URL |
| đường lùi | fallback |
| chống bán vượt tồn | overselling (giữ tiếng Việt kèm chú) |
| khóa dòng | row-level locking (đã có ở một chỗ) |
| thực thể yếu, chuyên biệt hóa, kiểu hợp | weak entity, specialization, union type (giữ tiếng Việt kèm chú ở lần đầu) |
Giữ tiếng Việt kèm chú: dòng tồn, sổ nhập xuất, giữ chỗ, luật ngưỡng.

## 5. Số liệu, công thức, trích dẫn
- Phiên bản thư viện, năm ra mắt (Vercel 2016, NestJS 2017, FastAPI 2018, Prisma 2020, Drizzle 2022, MongoDB 2009…) trong ma trận công nghệ: cần đối chiếu từng mục; không tìm nguồn riêng trong bib.
- Khoảng dự báo 80%, SARIMA (1,1,1)(0,1,1)12 trên log giá, RRF k = 60: công thức đại số đúng, đã đánh số.
- Các số cấu hình (15 phút giữ chỗ, 2.000.000 đ, 5 giây chờ, 2 giây timeout nhúng, cosine 0,5 và 0,45, 5 gợi ý) nhất quán trong chương; nên đối chiếu với mã khi sửa.
- Tập đánh giá (36 câu dev, 18+12 câu test, 39 sản phẩm, train/validation/test 01/2021, 01/2023, 01/2025) nhất quán với Chương 7 (cần kiểm khi rà Chương 7).
- Tài liệu tham khảo còn lại (Cormack 2009, Su 2009, Chandola 2009, Reimers 2019, Chen 2024, RFC 6238, NIST 800-63B-4, Elmasri 2016, Manning 2008, Tashman 2000) khớp thông tin bib; chưa mở từng nguồn.

## 6. Trình bày, bố cục
- Chương có 55 trang với nhiều hình toàn trang; vài trang lược đồ tuần tự có khoảng trống lớn do hình chiếm cả trang kèm `[!htbp]`.
- Bảng ma trận công nghệ và bảng so sánh AI chạy nhiều trang; một số ô đánh giá `\rate{}` khó đọc ở cỡ chữ nhỏ.
- Tên nhiều hình rất dài (Hình luồng dữ liệu AI). Nên rút gọn, đưa phần giải thích sang văn bản.
- Hình 5.x nên có tham chiếu chắc chắn tới Phụ lục D, G, I bằng `\ref{apdx:...}` thay vì viết chữ cái cứng ("Phụ lục~D", "Phụ lục~M"…), để không lệch khi đổi thứ tự phụ lục.

## 7. Việc user cần tự kiểm
- Tác giả WebAuthn Level 2 và năm của Bruch (mở nguồn).
- Năm ra mắt các framework trong ma trận.
- Số 66 bảng: có phải bảng thông báo thêm sau khi đếm?
