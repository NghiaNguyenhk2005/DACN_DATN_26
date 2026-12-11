# Rà soát Chương 4 (ngày 11/12/2026)

Trạng thái: **đã sửa xong** (11/12/2026), PDF build sạch (341 trang), thân báo cáo 149 trang, chưa commit. Mục 0–F là hiện trạng TRƯỚC khi sửa. Chương 3: người dùng đã duyệt ngày 11/12/2026.

## 0. Giới hạn trang (ảnh hưởng toàn báo cáo)

Thân báo cáo (Chương 1–8) tối đa 150 trang. Bản commit gần nhất (main.pdf 338 trang) vừa đủ 150 trang thân; hiện **153 trang** (PDF 341 trang) vì Chương 1, 2, 3 mỗi chương dài thêm 1 trang sau khi sửa. Chương 4 dài 31 trang (27–57). Bảng 4.3 (phần chưa hiện thực) chiếm khoảng 5 trang.

## A. Sai, lỗi thời hoặc không khớp

1. Mục 4.1.2, định nghĩa nhãn "Đã hiện thực": còn ghi "phần đang hoàn thiện theo kế hoạch trước buổi bảo vệ (FR7.5, FR1.7, FR12.4, sắp xếp kết quả tìm kiếm, xác nhận giao kết hợp đồng sỉ, trang điều khoản)". Theo lịch sử git, xác thực nâng (#104), sắp xếp và trang điều khoản (#100), ký hợp đồng bằng OTP (#94) đã hiện thực và kiểm thử. Cần người dùng xác nhận TOTP (FR1.7) và từ điển tự bổ sung (FR12.4). Câu tương ứng ở Chương 7 (bảng FR12) và Chương 8 (ghi chú chờ kết quả FR7.5, FR12.4).
2. Cùng mục: câu "Báo cáo mô tả hệ thống theo phạm vi sẽ hoàn thiện trước buổi bảo vệ" và "Năm mã của phiên bản trước ..." nói về lịch sử nội bộ, người đọc ngoài không biết "phiên bản trước".
3. Công thức lợi nhuận luồng 1P: "Cước giao không có trong vế phải vì đã thu đủ từ khách", nhưng cước được miễn khi vượt ngưỡng (FR8.2, bảng BMC): khi miễn cước, Farmery chịu.
4. Cùng đoạn: "Với tổn thất sau thu hoạch 20–40% (V3), số hạng hao hụt bằng 25–67% giá thu mua". Tính đúng (h/(1−h) với h = 0,2 và 0,4), nhưng h trong công thức chỉ là hao hụt từ nghiệm thu tới lúc bán, còn 20–40% là tổn thất cả chuỗi.
5. Quy trình 1 kể eKYC, loại người bán, tầng đối chiếu thủ công trong "Luồng chính" mà chỉ gắn nhãn ở dòng sau. Bảng 3.1 (Chương 3) chấm "ba tầng" ✓ cho Farmery trong khi Chương 8 ghi "xác minh chứng nhận vẫn làm thủ công": nên chấm một phần.
6. Số pháp lý cần đối chiếu văn bản gốc: NFR8.5 "hóa đơn ít nhất 5 năm" (Luật Kế toán 2015, Điều 41, tài liệu dùng ghi sổ thường 10 năm); "hợp đồng 3 năm"; "thông báo trước 5 ngày khi khóa người bán" (không tìm thấy ở Luật TMĐT 2025 qua tìm kiếm).
7. Dòng "sau 1 năm chuyển lưu trữ lạnh" ở cuối mục dữ liệu không gắn nhãn phạm vi (nhiều khả năng chưa hiện thực).
8. Mục 4.2.3: "cơ quan cấp chưa có giao diện tra cứu công khai" mâu thuẫn bề ngoài với quy trình 1 ("cổng công bố của Bộ"): ý đúng là chưa có giao diện lập trình (API) để tra cứu tự động.
9. "Gói nổi bật gắn nhãn Tài trợ" là hướng phát triển (BMC) nhưng mục chính sách viết "(nếu bật)" như thể đã có.
10. Persona: không nói là nhân vật giả định và xây dựng từ đâu; "GreenMart" có thể trùng tên doanh nghiệp thật.

## B. Logic, đầy đủ

- Vấn đề nghiên cứu NC1–NC5 chưa gắn nhãn phạm vi: NC1 (uy tín) mới thiết kế; NC4 (gợi ý kết hợp hành vi người dùng) là hướng phát triển; chỉ phần "gợi ý theo vector mô tả" đã làm.
- MoSCoW (Must, Should, Challenging) dùng mà chưa giải thích ở thân; "11 nhóm", "Mười ba nhóm" lẫn chữ và số.
- Tám trạng thái đơn: liệt kê 8 mốc, mốc cuối "Hoàn tất hoặc Khiếu nại" là nhánh; nói "tám mốc" rõ hơn.

## C. Diễn đạt

Xem bảng trong câu trả lời. Chương dùng nhiều đoạn gạch đầu dòng dạng "Luồng chính / Ngoại lệ", ổn; vài câu rất dài (quy trình 4, quy trình 6) nên tách.

## D. Thuật ngữ

Nên đổi hoặc chú tiếng Anh ở lần đầu: xác thực nâng (step-up authentication), xác thực hai lớp (two-factor authentication), kho tệp (object storage), tìm kiếm toàn văn (full-text search), mở rộng theo chiều ngang (horizontal scaling), trang dựng sẵn phía máy chủ (server-side rendering), chặng giữa/chặng cuối (middle mile, last mile), giờ chốt (cut-off time), đối soát (reconciliation), hậu kiểm và kiểm duyệt trước (post-moderation, pre-moderation), vector mô tả (embedding). Giữ tiếng Việt kèm chú: dòng tồn (stock line), sổ nhập xuất (stock ledger), giữ chỗ (reservation), luật ngưỡng (threshold rule), đặc quyền tối thiểu (least privilege), chuyến trung chuyển (line-haul).

## E. Số liệu, công thức, trích dẫn

- Chỉ 3 trích dẫn: Nosko và Tadelis (đã sửa ở Chương 2), Brown (C4), Cooper và cộng sự (About Face, bản 4, 2014): đúng.
- Một công thức hiển thị, chưa đánh số (Chương 2 đã đánh số mọi công thức). Đại số đúng.
- Số cấu hình (2.000.000 đ, 15 phút, 5 và 10 lần OTP, 24 giờ, 48 giờ, 7 ngày, 3 ngày làm việc, 80/100, 6 tháng) nhất quán trong chương.
- "Khoảng 300 km" Lâm Đồng đến TP.HCM: hợp lý, chưa tra nguồn.

## F. Trình bày

- Bảng 4.3 (5 trang) và ba bảng dài khác làm chương nặng; nên rút gọn hoặc chuyển phụ lục.
- Mục 4.2.1 gom tổng quan hệ thống, nhóm người dùng, vai trò, persona; nhãn "doituongnguoidung" đặt giữa đoạn văn không có tiêu đề: tách mục "Người dùng của hệ thống".
- Sáu nhãn phạm vi và Bảng 4.3 nằm giữa 4.1.2: nên thành mục riêng.
- Trang 42: hình C4 và khoảng trống bên dưới.

## Kết quả sau khi sửa

- Đã làm: bỏ cách nói "đang hoàn thiện trước buổi bảo vệ" và "phiên bản trước"; công thức 1P đánh số, sửa chú thích cước và mức 20–40%; Bảng 4.3 chuyển sang Phụ lục N (thân giảm từ 153 xuống 149 trang); tách mục 4.1.3 "Nhãn phạm vi hiện thực" và 4.2.2 "Người dùng của hệ thống"; gắn nhãn phạm vi cho NC1, NC4, eKYC, FR2.4, lưu trữ lạnh, vị trí trả phí; làm rõ đối chiếu chứng nhận là thủ công (Bảng 3.1 đổi sang "một phần"); persona ghi là giả định, bỏ tên GreenMart; thời hạn lưu hóa đơn, chứng từ theo pháp luật kế toán (Chương 4 và Phụ lục B); chú tiếng Anh cho step-up authentication, two-factor authentication, server-side rendering, middle mile, last mile, cut-off time, stock line, least privilege; object storage, full-text search, horizontal scaling.
- Chưa làm: câu "sẽ hoàn thiện trước bảo vệ" ở Chương 7 (bảng FR12) và ghi chú chờ kết quả ở Chương 8; số "5 ngày thông báo trước khi khóa người bán" (chưa tìm thấy trong luật); các chú tiếng Anh còn lại ở mục D.
