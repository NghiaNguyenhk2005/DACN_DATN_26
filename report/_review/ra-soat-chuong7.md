# Rà soát Chương 7 — Đánh giá hệ thống

Ngày rà: 12/12/2026. File `chapters/chuong7-danhgia.tex`, in trang 123–144 (22 trang). Thân báo cáo 149/150 trang. Chưa sửa gì.

## 1. Số liệu lỗi thời sau khi gộp PR #106–#111 (đã đo lại trên máy)
- Bảng kết quả kiểm thử: Jest API ghi 230 ca, 206 chạy, 24 bỏ qua, 26 tệp; đo lại: **242 ca, 217 chạy, 25 bỏ qua, 29 tệp**.
- Coverage ghi 90,0 / 72,6 / 92,6 / 91,2; đo lại (statements / branches / functions / lines): **91,1 / 73,5 / 93,6 / 92,5%**. Ngưỡng CI 88/70/90/89 không đổi.
- Playwright ghi 35 ca; `playwright test --list` hiện **72 ca trong 24 tệp** (có thể đã tăng sau #110, #111 hoặc đếm cả nhiều project). Phải chạy lại trước khi sửa số; câu "35/35 ca Playwright" ở mục Ưu điểm phụ thuộc số này.
- Jest trên PostgreSQL thật (7 tệp, 39 ca): sau #111 có thêm tệp totp-pg; cần chạy lại khi PostgreSQL bật (chưa đo được trong phiên này).
- Đo ngày 11/12 → ghi chú ngày đo phải đổi theo lần đo lại.

## 2. Mâu thuẫn và sai khác nội bộ
- Hàng FR1 còn "TOTP tùy chọn (FR1.7, TC-69) sẽ hoàn thiện trước bảo vệ", kèm ghi chú nháp `% SO-DO` bên dưới; hàng FR7 còn "TOTP… chưa có"; mục Hạn chế còn "TOTP tùy chọn chưa có số đo". FR1.7 đã gộp (#111) → cập nhật thành đã hiện thực; số ca TC-69, TC-71 lấy từ lần chạy lại.
- Hàng FR12: dự báo giá ghi "Đạt MAPE", nhưng Bảng 7.x tổng hợp ghi mức Tốt → thống nhất "Tốt".
- NFR3.7 ghi "chưa gắn phiên" trong khi Chương 5 (lược đồ tuần tự và lớp) ghi kết quả xác thực gắn với phiên và đơn; Chương 6 ghi "gắn với tài khoản, đơn và số tiền". Phải đối chiếu mã rồi thống nhất cả ba chương.
- NFR2.2 ghi "Máy chủ không giữ phiên trong bộ nhớ → đã thiết kế, chưa hiện thực": JWT đã không giữ phiên; điều chưa có là nhân bản ngang vì dữ liệu còn ở bộ nhớ → viết lại cho đúng ý.
- Soak test: văn bản "RAM đi từ 178 MB lên 201 MB" nhưng bảng ghi RAM cao nhất 204 MB.
- Mục máy chủ: "đơn hàng và giỏ vẫn ở bộ nhớ" (đợt đo đầu) rồi ngay sau đó "Đo lại bán lẻ trên PostgreSQL" nơi đơn và giỏ đã ở PostgreSQL; dễ gây hiểu nhầm, cần ghi rõ phạm vi từng đợt.
- Câu "113/113 ca hộp đen": chưa đối chiếu lại sau các PR mới.

## 3. Cách nói nhắc tới lịch sử nội bộ (nên bỏ vì người đọc báo cáo không biết "bản cũ")
- Bảng dự báo có cột "Cách cũ" và một ý "Cà phê kém hơn cách đo cũ"; "Chè và nấm cải thiện nhẹ". Đề xuất: đổi thành so với "SARIMA bậc cố định (1,1,1)(0,1,1)12" (baseline hợp lệ, trùng mô tả ở Chương 5) và bỏ lời kể "trước đây".
- "Lần đánh giá trước báo 0,65 là do chia cho min(k, |Rq|)…" và hàng "Chỉ cùng danh mục (bản đầu)" → bỏ lời kể, ghi "baseline: chỉ cùng danh mục".
- "Cần nói thẳng rằng tập test không hoàn toàn sạch" → diễn đạt học thuật: nêu hạn chế về rò rỉ giữa dev và test.

## 4. Diễn đạt, mạch lạc
- Mục AI dài nhất (khoảng 9 trang); đoạn đối chứng E5 là một khối rất dài, nên tách thành 3 ý (xếp hạng, chặn ngoài danh mục, độ nhạy ngưỡng).
- Đoạn "Đo lại bán lẻ trên PostgreSQL" trộn nhiều con số trong một khối; nên bảng hóa hoặc tách thành ba ý.
- Hình "Dự báo giá" và "ai-at-k" có chú thích dài; rút gọn.
- Thiếu một câu mở đầu cho mục Tổng hợp nói tiêu chí Đạt, Tốt, Chưa đạt; có nhưng nằm giữa đoạn.

## 5. Thuật ngữ nên giữ hoặc đổi sang tiếng Anh
| Hiện có | Gợi ý |
|---|---|
| mô hình nhúng, dịch vụ nhúng | embedding model, embedding service |
| tìm kiếm lai, chế độ Lai | hybrid search, Hybrid |
| đường cơ sở | baseline |
| đường lùi | fallback |
| kiểm thử hộp đen | black-box test |
| kiểm thử đầu--cuối | end-to-end (E2E) test |
| tích hợp liên tục | continuous integration (CI) |
| rò rỉ bộ nhớ | memory leak |
| khóa bi quan | pessimistic locking |
| tầm dự báo | forecast horizon (đã có) |
Giữ tiếng Anh sẵn có: p95, throughput, error rate, VUs, Precision@k, nDCG, MAPE, MASE, Coverage, LCP, TBT, CLS.

## 6. Trích dẫn, công thức, số
- Trích dẫn trong chương: webdev_vitals, wang2024me5, faostat_producerprices, khuyennong_lamdong_gia; thông tin bib khớp. Chương không có công thức hiển thị (các công thức ở Chương 2).
- Số suy ra từ bảng nhất quán: nDCG@10 lai hơn từ khóa 61–62% (dev) và 111% (test), trần P@5 (0,67, 0,61, 0,53) và 75–85% trần, MAPE 1,06–3,35%, load test p95 50 ms = 1/40 ngưỡng 2 giây.
- Khuyến nông Lâm Đồng "sáu kỳ liên tục" khớp ghi chú nguồn.
- Các số đo ngày 10/12 (k6, Lighthouse, độ trễ nhúng) giữ nguyên nếu không đổi mã; cần xác nhận việc gộp #107, #110 không đổi giao diện khách (Lighthouse).

## 7. Trình bày
- Nhiều bảng và hình dùng `[htbp]` để lại trang thưa (một trang gần như trắng giữa các bảng AI).
- Bảng tìm kiếm 12 cột, bảng Lighthouse 12 cột chữ nhỏ; cần giữ nhưng kiểm khả năng đọc khi in.
- Tham chiếu Phụ lục K, F, H viết cứng chữ cái.

## 8. Việc user cần tự quyết hoặc kiểm
- Chạy lại Playwright và Jest trên PostgreSQL ở máy có Docker để lấy số mới (Claude đã đo Jest bộ nhớ và coverage).
- Quyết định bảng "so với SARIMA bậc cố định" có giữ không, hay bỏ hẳn cột so sánh với cách cũ.
- Mức đánh giá FR1.7: sau khi có số chạy lại TC-69, TC-71.
