# Rà soát Chương 6 — Hiện thực và kiểm thử

Ngày rà: 12/12/2026. Một file `chapters/chuong6-hienthuc-kiemthu.tex`, in trang 109–122 (14 trang). Thân báo cáo hiện 149/150 trang. Chưa sửa gì.

## 1. Đã đối chiếu với mã nguồn và khớp
- Ngưỡng coverage 88/70/90/89, Node 22, Python 3.11, PostgreSQL 17, JWT hết hạn 8 giờ, OTP sống 10 phút.
- Jest: chạy thật cho kết quả 211 ca (189 chạy, 22 bỏ qua), 23 tệp (3 tệp bỏ qua); pytest 13 ca. Khớp văn bản.
- 78 test case duy nhất trong Phụ lục H; 13 mô-đun, 9 vai trò (3 ngoài, 6 nội bộ).
- Chú thích dòng của hai đoạn mã (dòng 4–5, 6–7, 8, 9–13; RRF dòng 1–12, 7, 14–18) khớp từng dòng.
- RFC 9457, 7519, 9470, Myers 2011 (xuất bản lần 3), ISO/IEC/IEEE 29119-4:2021: thông tin bib khớp.

## 2. Sai hoặc cần chỉnh
- Mục 6.1.1 (Dữ liệu): danh sách mô-đun có kho PostgreSQL thiếu **sản phẩm, lô** (danh mục có cả ba) và **thông báo** (có kho PostgreSQL riêng). Cần thêm cho đúng mã.
- Mục AI, ý "Từ điển tự bổ sung": "đang hoàn thiện theo thiết kế" là cách nói chờ làm xong, trái chỉ đạo; viết như các tính năng khác (nhãn đã hiện thực hoặc đã thiết kế, chưa hiện thực tùy FR12.4 xong chưa).
- Ghi chú nháp `% SO-DO: ...` còn trong file nguồn (không hiện trên PDF), cần xóa.
- Câu "Ca TOTP tùy chọn và từ điển tự bổ sung theo phạm vi triển khai của từng chức năng" (mục kiểm thử) không có động từ; viết lại: hai chức năng này chỉ có ca khi hiện thực.
- "TOTP tùy chọn (FR1.7) còn ở mức thiết kế" → dùng nhãn chuẩn "đã thiết kế, chưa hiện thực".
- Số cho Chương 5 phát hiện ở đây: chuỗi FAOSTAT từ 12/2011 đến 01/2025 chỉ khoảng 157 điểm tháng, nhưng Chương 5 viết "vài trăm điểm theo tháng" → sửa "khoảng 150 điểm".

## 3. Mạch lạc, diễn đạt
- Mục "Mô-đun vận hành và giao hàng" là một đoạn rất dài trộn tính năng đã hiện thực, hiện thực tối giản, đã thiết kế và hướng phát triển; nên tách thành ba đoạn theo nhãn.
- Cuối chương thiếu câu chốt nối sang Chương 7 (có câu mở đầu, không có đóng).
- Tên mục "Giải thuật và đoạn code quan trọng" → "đoạn mã quan trọng" cho thống nhất với "Đoạn mã".
- Mục 6.2.2: câu tả mức "Đơn vị" và "Hộp đen" dùng "hộp đen" hai lần ở hai nghĩa (một mức kiểm thử, một nhóm kỹ thuật); nên đổi mức thứ ba thành "Black-box trên bản build".

## 4. Thuật ngữ tiếng Việt nên đổi sang tiếng Anh
| Hiện có | Gợi ý |
|---|---|
| mô hình nhúng BGE-M3, nhúng lại | embedding model, re-embed |
| bus sự kiện | event bus |
| tìm kiếm lai | hybrid search |
| kiểm tra ngược | backtesting |
| phân tích tĩnh | static analysis (lint) |
| kiểm thử đầu--cuối | end-to-end (E2E) testing |
| kiểm thử tải | load testing |
| hợp đồng trước | contract-first |
| phân trang theo con trỏ | cursor-based pagination |
| khóa tư vấn | advisory lock |
| khóa dòng | row-level lock |
| phân vùng tương đương, giá trị biên, bảng quyết định, chuyển trạng thái | equivalence partitioning, boundary value analysis, decision table, state transition testing (thêm chú tiếng Anh ở lần đầu) |
| chặn hợp nhất | block merge |
| tuần tự hóa | serialize |

## 5. Trình bày
- Cây thư mục mã nguồn (listing) bị cắt đôi giữa trang 110 và 111.
- Mục 6.1.5 bắt đầu ở cuối trang 115 chỉ với hai dòng rồi sang trang sau; nên cho đoạn mã đứng đầu trang.
- Bảng "Cách dùng mã trạng thái HTTP" để một dòng (mã 501) rơi sang trang sau; nên giữ cả bảng trong một trang.
- Phụ lục L, H, M tham chiếu bằng chữ cái cứng.

## 6. Việc user tự kiểm
- Trạng thái FR12.4 và FR1.7 tại ngày nộp.
- Nhãn "hiện thực tối giản" cho các mục FR13.1, FR13.2, FR13.6, FR8.3, FR5.5, FR5.6, FR11.1: ghi chú nháp đã nhắc kiểm tại mốc 10/12 xem đã chạy chưa.
