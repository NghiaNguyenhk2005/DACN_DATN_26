# Rà soát Chương 8 — Tổng kết

Ngày rà: 12/12/2026. File `chapters/chuong8-tongket.tex`, in trang 146–150 (5 trang). Thân báo cáo đang đúng 150 trang, trang cuối chương còn trống khoảng 6 dòng; mọi bổ sung phải bù bằng cắt tương đương. Chưa sửa gì.

## 1. Số liệu và nhãn lỗi thời hoặc mâu thuẫn với Chương 7
- Hạn chế "Playwright đạt 35/35 ca" → 72/72 (12/12/2026). Câu "vài ca dài vượt giới hạn thời gian" chưa còn bằng chứng ở lần chạy mới → viết trung tính: kết quả có thể đổi khi máy thiếu bộ nhớ.
- MT5 trích "sáu kịch bản đầu--cuối" → viết theo lần chạy mới (72 ca đạt); ghi chú nháp `% SO-DO` chờ kết quả FR7.5 phải xóa, và bổ sung bằng chứng bước xác thực nâng (Jest và Playwright đã đạt, theo Chương 7).
- MT4 ghi Đạt chỉ với bằng chứng chống bán vượt. Mục tiêu MT4 ở Chương 1 gồm "đóng gói kèm tem QR và định giá bán", mà đóng gói (FR13.4) đã thiết kế, chưa hiện thực → đề xuất đổi **Đạt một phần**, nêu thêm bằng chứng đơn thu mua và nghiệm thu.
- MT3 ghi Đạt, trên cổng thanh toán giả lập; mục tiêu MT3 ở Chương 1 không đòi cổng thật nên giữ Đạt, ghi rõ "phạm vi tối giản" để khỏi mâu thuẫn với định nghĩa "đạt một phần" ở đoạn mở đầu chương.
- Hạn chế "điều kiện đo tải": nói chỉ tồn kho chạy trên PostgreSQL và "p95 ở 200 người từng gần 1 giây, đo lại chỉ 50 ms". Chương 7 có đợt đo lại bán lẻ trên PostgreSQL (giỏ và đơn): p95 duyệt 42, 240, 348, 1.126 ms ở 25–200 người dùng ảo, từng vượt ngưỡng 2 giây ở 200 người trong lượt giữ tải 60 giây. Con số 50 ms chỉ đúng với đợt đo đầu (danh mục và đơn ở bộ nhớ). Cần nêu cả hai đợt, và MT5 nên trích cả hai.
- Hạn chế dự báo giá: "tệ hơn 2,65% của tham số cố định trước đó" — Chương 7 đã bỏ so sánh với cách cũ → thay bằng ý sai số cà phê dồn vào tầm 3 tháng (6,71%).
- Câu "ba nhóm chức năng, hiệu năng và mô-đun AI đạt" mâu thuẫn với MT6 "đạt một phần" (Precision@5 0,56 chưa đạt) → viết "chức năng và hiệu năng đạt; mô-đun AI và giao diện đạt một phần".
- Các số khác đã khớp Chương 7: p95 10/11/26/50 ms, nDCG@10 0,95 và 0,80 so với 0,59 và 0,38, MAPE 1,1–3,4%, Precision@5 0,56, 22 câu từ điển, LCP 2,6–3,0 giây, điểm 78–85 và 99–100.

## 2. Tham chiếu
- Bảng `tab:chi-thiet-ke` đã chuyển sang Phụ lục N ở Chương 4; Chương 8 vẫn ghi "Bảng~…" trỏ đúng (nhãn giữ nguyên) nhưng người đọc không biết nó ở phụ lục → ghi "Bảng~… (Phụ lục N)".
- "giao diện tra cứu mã vùng trồng và chứng nhận cho bên ngoài" → thống nhất với Chương 4: "API tra cứu".

## 3. Mạch lạc, cấu trúc
- Chương không có đoạn kết luận chung: thiếu 3–4 câu trả lời trực tiếp câu hỏi đặt ra ở Chương 1 (hệ thống đã làm được gì, đóng góp chính, điều chưa làm được). Thêm vào đầu mục 8.1 hoặc cuối chương, bù bằng cách rút gọn hai gạch đầu dòng dài ở mục 8.3 (chức năng mới, mở rộng kinh doanh).
- "cách tách dev và test chỉ được áp dụng chặt từ nay" → "áp dụng chặt cho các lần chỉnh và đo về sau" (tránh "từ nay").
- Nhận xét "nhóm chấp nhận" ở hạn chế giao diện nên nêu lý do kỹ thuật thay vì quyết định chủ quan.

## 4. Thuật ngữ nên đổi sang tiếng Anh
| Hiện có | Gợi ý |
|---|---|
| tìm kiếm lai | hybrid search |
| học máy | machine learning |
| bus sự kiện | event bus |
| mốc so sánh bắt buộc | baseline |
| học không giám sát, có giám sát | unsupervised, supervised learning |
| kiểm thử đầu--cuối | end-to-end (E2E) test |
| search engine chuyên dụng | giữ nguyên |

## 5. Trích dẫn, công thức, trình bày
- Chương không có trích dẫn và không có công thức.
- Bảng đối chiếu MT1–MT7 là longtable 3 cột, đọc ổn; cột "Bằng chứng" dài nhất ở MT5 và MT6, nên rút MT5 sau khi thêm bằng chứng.
- Các gạch đầu dòng ở mục 8.3.1 mỗi mục 3–5 dòng; giữ.

## 6. Việc user tự kiểm
- Mức Đạt một phần của MT4 (đóng gói kèm tem QR chưa hiện thực) có đồng ý không.
- Nội dung kết luận chung (3–4 câu): có muốn nhấn đóng góp khoa học nào không.

## Kết quả sau khi sửa (12/12/2026)

- MT3: ghi rõ phạm vi tối giản, trỏ Phụ lục N. MT4 đổi sang Đạt một phần (đơn thu mua, nghiệm thu chưa có ca riêng, tem QR chưa hiện thực). MT5 trích cả hai đợt đo p95 (bộ nhớ và PostgreSQL), Playwright 72/72, xác thực nâng OTP/TOTP.
- Đoạn nhóm mục tiêu sửa lại (chức năng, hiệu năng đạt; AI, giao diện đạt một phần) và gộp với đoạn kết luận "Tóm lại".
- Hạn chế: bỏ so sánh với cách đo cũ của dự báo cà phê, tách đợt đo đầu và đo lại, Playwright 72/72, nêu lý do chấp nhận trang quản trị 78-85 trên điện thoại.
- Hướng phát triển rút gọn; thuật ngữ đổi sang hybrid search, machine learning, event bus, baseline, unsupervised/supervised.
- Kiểm tra: build 2 lần, exit 0, 0 tham chiếu thiếu, 0 lỗi LaTeX; tổng 344 trang, Kế hoạch thực hiện ở trang 151 (thân 150 trang).
