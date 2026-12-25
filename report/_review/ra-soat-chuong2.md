# Rà soát Chương 2 (ngày 11/12/2026)

Trạng thái: **đã sửa xong**, PDF build sạch (340 trang), chưa commit. Mục A–G là hiện trạng TRƯỚC khi sửa.

## A. Nghiêm trọng: một tài liệu tham khảo sai hoàn toàn

Mục `springer_article` trong references.bib:

| | Báo cáo đang ghi | Thực tế theo DOI 10.1007/s11129-026-09313-1 (Crossref) |
|---|---|---|
| Tiêu đề | Blockchain-driven traceability in multi-tier supply chains: Opportunities and implementation challenges | The limits of reputation in platform markets: An empirical analysis and field experiment |
| Tác giả | Ahmadi, Zhang, Chen | Chris Nosko, Steven Tadelis |
| Tạp chí | Journal of Marketing Analytics | Quantitative Marketing and Economics, 24(1), 2026 |

Được trích ở mục 2.3.3 (hệ thống uy tín) và Chương 4 (câu "Thang 0–100 phân biệt tốt hơn thang sao vốn dồn cụm ở 4–5 sao"). Cần sửa thông tin và **đọc bài thật để xem có đỡ được hai câu đó không**; bài nói về giới hạn của hệ thống uy tín, chưa chắc nói gì về thang 0–100.

Việc nên làm tiếp: đối chiếu tự động mọi DOI trong toàn bộ file .bib, vì lỗi kiểu này có thể còn ở mục khác.

## B. Lỗi nội dung, logic

1. Mục 2.3.5 viết "ba chỉ số Core Web Vitals" nhưng chỉ định nghĩa LCP và CLS; **thiếu INP** (TBT chỉ là chỉ số thay thế).
2. Mục 2.3.4: "nhằm giảm hao hụt 20–40% đã nêu ở Chương 1" đọc thành "giảm bớt 20–40%". Sửa: "nhằm kéo giảm tỷ lệ hao hụt vốn ở mức 20–40% (Chương 1)".
3. Mục 2.1.2 gán 20–40% cho nông sản nói chung, Chương 1 nói riêng rau quả.
4. Chỉ số bán vượt: "Q ≤ S0 và tồn cuối S0 − Q không âm" là một điều kiện viết hai lần. Bỏ vế sau.
5. `botnmt_2025` là tin Bộ NN&MT bắt đầu hoạt động (3/2025), không đỡ được nội dung Quyết định 5943. Bỏ khỏi cụm trích dẫn đó.
6. Ký hiệu trùng nghĩa: m (chu kỳ mùa vụ, và chỉ số cây f_m); h (tầm dự báo, và h(t) ngày lễ); M (số cây, và chỉ số đánh giá M).
7. RRF có trọng số w_j là biến thể, bài gốc không có trọng số; nên ghi "biến thể có trọng số". Mục này cũng chỉ nói hai danh sách, trong khi Chương 1 và 7 có thêm từ điển khái niệm.
8. Chương 8 trỏ tới "phân tích khoảng cách" ở đoạn xuất khẩu (mục 2.1.3) với ba bước cụ thể, nhưng đoạn đó không còn phân tích này.
9. Mục 2.1.3 nói "xuất khẩu là hướng phát triển" hai lần liền ở hai đoạn.

## C. Diễn đạt

| Hiện tại | Đề xuất |
|---|---|
| "Điều này vừa thuận lợi cho định hướng của Farmery, vừa là nguồn cung sản phẩm có thương hiệu..." | "Định hướng này thuận lợi cho Farmery; sản phẩm OCOP cũng là nguồn cung có sẵn thương hiệu và câu chuyện xuất xứ." |
| "chuỗi truy xuất giãn từ hai lên năm, sáu bên độc lập" | "số bên độc lập trong chuỗi truy xuất tăng từ hai lên năm, sáu" |
| "Chi phí hạ tầng không phải lý do để từ chối... Lý do thật là rào cản áp dụng" | "Trở ngại chính không nằm ở chi phí hạ tầng... mà ở khâu áp dụng" |
| 2.3.1 gọi lúc là "tiêu chí", lúc là "trục" | dùng thống nhất "trục" |

## D. Trình bày

- Chỉ công thức cosine và RRF được đánh số, các công thức còn lại không. Nên thống nhất.
- Mục 2.3.4 gom ba chủ đề (công nghệ, doanh thu, kho vận) → tách mục.
- 14 trang không có hình nào. Có thể thêm 1–2 hình (3P so với 1P, luồng hybrid search).
- Tên chương có "công nghệ nền tảng" nhưng gần như không nói công nghệ sử dụng → thêm một câu trỏ sang phụ lục công nghệ.
- Phần chỉ số (2.3.5, 2.4.3, 2.4.6) dày công thức; có thể thêm bảng tóm tắt chỉ số.

## E. Thuật ngữ dịch từ tiếng Anh

| Đang viết | Tiếng Anh | Gợi ý |
|---|---|---|
| tìm kiếm lai | hybrid search | **đổi** (đồng bộ Chương 1) |
| khớp quá mức | overfitting | đổi |
| đặc trưng trễ | lag features | đổi |
| mô hình nhúng | embedding model | đổi |
| cây quyết định tăng cường theo gradient | gradient boosting | đổi |
| đường cơ sở, mốc so sánh | baseline | đổi |
| tìm kiếm ngữ nghĩa | semantic search | giữ, chú tiếng Anh |
| phát hiện bất thường | anomaly detection | giữ, chú |
| lựa chọn đối nghịch | adverse selection | giữ, chú |
| đặc quyền tối thiểu | least privilege | giữ, chú |
| kho lưu trữ đối tượng | object storage | đổi |
| khung nhìn / luồng chính / tác vụ dài | viewport / main thread / long task | đổi |
| tốc độ học, nhiễu trắng, sai phân, tự hồi quy, trung bình trượt | learning rate, white noise, differencing, autoregressive, moving average | giữ |
| độ tương đồng cosine, trung bình điều hòa, nội suy tuyến tính, chuỗi thời gian, khoảng dự báo | | giữ |

## F. Số liệu

Chưa mở bài gốc để kiểm (để sau khi reset hạn mức):

- GlobalGAP "252 tiêu chuẩn": nghi là phiên bản cũ, **ưu tiên kiểm**. VietGAP "khoảng 70 tiêu chí".
- Blockchain rẻ hơn 43% (nghiên cứu Thái Lan); Walmart 7 ngày còn 2,2 giây; Farm2Market 82%.
- Cổng dữ liệu mở "chỉ có hai bộ dữ liệu": số thay đổi theo thời gian.
- TraceViet: thí điểm 26/12/2025, chính thức 1/7/2026.
- Số hiệu, ngày hiệu lực văn bản pháp luật (nhất là 122/2025, 248/2026, 356/2025, 149/2025, 68/2026, 37/2026, QĐ 5943).
- "chuỗi khoảng 150 điểm" và "vài trăm điểm theo tháng": chưa đối chiếu Chương 7.

## G. Công thức, trích dẫn

- Đã soát công thức: phân vị, throughput, error rate, cosine, RRF, P@k, R@k, HR@k, DCG/nDCG, MRR, AP@k, ΔM (ví dụ 60% đúng), CLS, TBT, trọng số Lighthouse (tổng bằng 1), SARIMA, Prophet, pinball loss, MAPE, MASE. Không thấy sai về toán, trừ các điểm B4, B6, B7.
- 66 khóa trích dẫn đều có trong .bib, không trùng khóa. Nội dung từng nguồn **chưa** đối chiếu, trừ mục A.

## Kết quả kiểm sau khi sửa

- DOI: kiểm 28 DOI qua Crossref, chỉ springer_article sai (đã đổi thành nosko_tadelis_2026). 90 mục không có DOI chưa kiểm.
- bruch2023fusion ghi năm 2023, Crossref ghi bản in 2024 (chưa sửa).
- Xác nhận đúng: VietGAP 70 tiêu chí, mã GGN 13 chữ số, Walmart 7 ngày còn 2,2 giây (thử nghiệm trên Hyperledger Fabric).
- Đã sửa vì sai/lỗi thời: GlobalGAP 252 (bản v6 không còn số này), mốc TraceViet (thí điểm từ 1/1/2026, không phải 26/12/2025).
- CHƯA kiểm được, cần mở bằng trình duyệt: 43% (Springer chặn), 82% Farm2Market (Research Square chỉ trả tiêu đề), "hai bộ dữ liệu" trên data.gov.vn (không truy cập được), số hiệu văn bản pháp luật.
- Không làm: bảng tóm tắt chỉ số (gợi ý tùy chọn ở mục D), hình luồng tìm kiếm (Chương 5 đã có).

## Tiếp theo (bàn giao)

1. Chờ người dùng xem Chương 2, rồi rà Chương 3.
2. Thuật ngữ tiếng Anh mới đổi ở Chương 1 và 2.
3. Chương 8: xem lại mức "Đạt" của MT3, MT4.
