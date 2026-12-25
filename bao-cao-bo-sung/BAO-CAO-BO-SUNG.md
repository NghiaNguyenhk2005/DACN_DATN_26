# Farmery: báo cáo bổ sung sau khi nộp

Giai đoạn 21/12/2026 đến 25/12/2026. Tài liệu này đọc kèm báo cáo đồ án đã nộp và không thay thế báo cáo đó: báo cáo đã nộp giữ nguyên, mọi thay đổi của hệ thống sau ngày nộp ghi ở đây.

## 1. Tóm tắt

Báo cáo đã nộp đặt ra sáu hạng mục phải hoàn thành trước buổi bảo vệ (mục 8.2, kế hoạch giai đoạn một). Tới ngày 25/12/2026, năm hạng mục đã đạt tiêu chí. Hạng mục còn lại, sản phẩm tương tự, đã có số đo tạm tính nhưng chưa dùng làm kết quả chính thức vì nhãn của các sản phẩm mới chưa được duyệt.

| Hạng mục trong kế hoạch | Tiêu chí hoàn thành | Kết quả | Trạng thái |
|---|---|---|---|
| Ca kiểm thử cho nghiệm thu và nhập tồn theo lô | Có ca kiểm thử API và ca trên trình duyệt, cả hai đạt trong lần chạy tích hợp liên tục | Đã có cả hai loại ca, đều đạt trong lần chạy tích hợp liên tục ngày 25/12/2026 | Đạt |
| Mở rộng dữ liệu và đo lại sản phẩm tương tự | Ít nhất 50 sản phẩm gán nhãn, Precision@5 từ 0,6 | Precision@5 bằng 0,66 trên 53 sản phẩm, với nhãn nháp ở 14 sản phẩm mới | Tạm tính, chờ duyệt nhãn |
| Bảng giám sát theo luật ngưỡng | Luật kích hoạt đúng ở tình huống dựng sẵn, không kích hoạt ở tình huống đối chứng | Năm ô cảnh báo và hai luật tỷ lệ chạy trên ứng dụng nội bộ; có kiểm thử cho cả hai loại tình huống | Đạt, còn hai phần chưa có (mục 2.2) |
| Giảm LCP trên điện thoại | Median ba lượt của bốn trang không quá 2,5 giây | 1,76–1,97 giây | Đạt |
| Đo lại tải khi giỏ và đơn chạy trên PostgreSQL | p95 ở 200 người dùng đồng thời không quá 2 giây ở cả ba lượt liên tiếp | 0,46–0,58 giây | Đạt |
| Bản trình diễn cho buổi bảo vệ | Chạy trên một máy, đi trọn ba luồng | Một lệnh bật cả hệ thống và chạy đủ 81 ca trên trình duyệt; các ca này đi qua cả ba luồng: đăng lô, duyệt và mở trang truy xuất; mua lẻ; mua sỉ với hợp đồng hai bên ký rồi thanh toán | Đạt |

## 2. Chức năng làm thêm

### 2.1. Các chức năng còn thiếu so với danh sách yêu cầu

Khi rà lại mã nguồn sau ngày nộp, nhóm thấy một số yêu cầu được ghi là hiện thực, hoặc hiện thực một phần, nhưng bản chạy chưa có. Các phần đó nay đã làm:

- **Đánh giá sản phẩm (FR5.5).** Khách chấm sao và viết nhận xét khi đơn đã hoàn tất, mỗi sản phẩm trong đơn một lần. Trang sản phẩm hiện điểm trung bình và danh sách nhận xét, tên người viết được che bớt. Đánh giá chưa kèm được ảnh.
- **Mua lại (FR5.6).** Từ một đơn cũ, khách đưa các mặt hàng còn bán vào giỏ và được báo mặt hàng nào không còn.
- **Khóa và mở khóa tài khoản (FR10.1).** Quản trị viên khóa tài khoản kèm lý do. Mọi phiên đăng nhập đang mở của tài khoản đó mất hiệu lực ngay và không dùng lại được, kể cả sau khi mở khóa. Việc khóa không tự dừng đơn đang xử lý hay tin đang bán; nhân viên phải rà riêng.
- **Ứng dụng cài đặt được (NFR7.3).** Ứng dụng mua hàng cài được lên màn hình chính và hiện trang báo khi mất mạng. Hệ thống cố ý không lưu các trang đã xem, để khách không gặp giá, lượng hàng hay trạng thái thu hồi đã cũ.

### 2.2. Bảng giám sát (FR10.5, FR10.2)

Báo cáo đã nộp mới thiết kế bảng giám sát; nay bảng đã chạy trên ứng dụng nội bộ. Bảng có năm ô, mỗi vai trò chỉ thấy các ô thuộc việc của mình, và mọi ngưỡng đều chỉnh được trong trang cấu hình.

| Ô | Khi nào cảnh báo (giá trị mặc định) |
|---|---|
| Lô cận hạn | Vàng khi còn từ 2 ngày; đỏ khi quá hạn mà còn tồn |
| Chuyến trong ngày | Vàng khi tới giờ xuất bến (18:00) còn đơn chưa lên chuyến; đỏ khi quá 60 phút |
| Đơn trễ | Vàng khi còn 30 phút tới hết khung giờ giao; đỏ khi quá khung giờ |
| Khiếu nại sắp quá hạn | Vàng khi còn 4 giờ tới hạn quyết định; đỏ khi quá hạn |
| Cảnh báo luật ngưỡng và từ điển | Tỷ lệ khiếu nại từ 10% trong 7 ngày, tỷ lệ hủy đơn từ 30% trong 24 giờ (khi có ít nhất 5 đơn), và các cảnh báo của từ điển tìm kiếm |

Hai chi tiết của bản thiết kế chưa có vì quy trình hiện tại chưa ghi nhận dữ liệu tương ứng: trạng thái "giao thất bại" ở ô đơn trễ và hạn "tiếp nhận" ở ô khiếu nại. Hạn quyết định khiếu nại tính theo 3 ngày làm việc, đúng cam kết ở quy trình 9, nhưng chưa trừ ngày lễ.

### 2.3. Khu nhà cung cấp trên PostgreSQL

Bản kiểm thử trước đây chạy với dữ liệu trong bộ nhớ nên không phát hiện một số thao tác ở khu nhà cung cấp bị lỗi hoặc mất dữ liệu khi lưu trên PostgreSQL. Các thao tác đó đã được sửa. Quy trình tích hợp liên tục cũng được bổ sung để toàn bộ kiểm thử trên trình duyệt chạy với cả hai kiểu lưu trữ.

Luồng bán sỉ và phần cấu hình nền tảng vẫn giữ dữ liệu trong bộ nhớ, đúng phạm vi đã chốt trước khi nộp. Dữ liệu của hai phần này mất khi khởi động lại máy chủ.

## 3. Kết quả đo

### 3.1. Tốc độ trang trên điện thoại

Đo bằng Lighthouse, cấu hình điện thoại, bản build production, lấy median ba lượt trên cùng một máy trước và sau khi sửa. CLS bằng 0 ở cả bốn trang.

| Trang | LCP trước (giây) | LCP sau (giây) | Ngưỡng |
|---|---|---|---|
| Trang chủ | 2,90 | 1,91 | 2,5 |
| Tìm kiếm | 2,95 | 1,76 | 2,5 |
| Chi tiết sản phẩm | 3,02 | 1,90 | 2,5 |
| Truy xuất nguồn gốc | 2,59 | 1,97 | 2,5 |

Nguyên nhân chính là khung chờ: nội dung đã về nhưng giao diện giữ khung xám thêm khoảng 0,3 giây. Bốn nhóm trang này nay hiện thẳng nội dung, và khi chuyển trang chậm thì có vạch báo ở mép trên màn hình.

### 3.2. Tải đồng thời trên PostgreSQL

Kịch bản k6 với 200 người dùng đồng thời (tìm kiếm, xem chi tiết, tra truy xuất), song song bốn khách đặt đơn liên tục, 39 sản phẩm mẫu, không bật dịch vụ AI. Mỗi trạng thái đo ba lượt liên tiếp trên cùng một máy.

| Chỉ số | Trước | Sau |
|---|---|---|
| p95 của ba lượt (giây) | 1,77 / 1,83 / 1,90 | 0,58 / 0,54 / 0,46 |
| Throughput (yêu cầu/giây) | khoảng 105 | 170–176 |
| Error rate | 0% | 0% |

Trước khi sửa, p95 chung đã dưới 2 giây nhưng riêng trang truy xuất vượt ngưỡng ở hai trong ba lượt (2,02 và 2,05 giây). Nút thắt nằm ở máy chủ ứng dụng: mỗi yêu cầu đều đọc và dựng lại toàn bộ danh mục. Bản sửa cho các yêu cầu tới cùng lúc dùng chung một lượt đọc, và dữ liệu luôn được đọc sau thời điểm yêu cầu tới nên khách không nhận số tồn cũ. Cách này phù hợp với danh mục cỡ hiện tại; khi có hàng nghìn sản phẩm cần chuyển việc lọc và phân trang xuống cơ sở dữ liệu.

Sau khi sửa, nhóm chạy lại bài thử tranh hàng trên PostgreSQL: 50 người mua cùng đặt một mặt hàng có 8 đơn vị tồn, lặp 15 vòng (750 yêu cầu đặt đơn). Không vòng nào bán vượt.

### 3.3. Sản phẩm tương tự

Tập đo được mở rộng từ 39 lên 53 sản phẩm. Các sản phẩm mới chỉ dùng để đo, không đưa vào dữ liệu trình diễn. Nhãn của 14 sản phẩm mới được gán trước khi chạy đo, theo cùng quy tắc nhóm với tập cũ, nhưng **là nhãn nháp do công cụ AI soạn và chưa có thành viên nào duyệt**. Mô hình, ngưỡng và cách gợi ý giữ nguyên như báo cáo đã nộp.

| Tập đo | Số sản phẩm | Precision@5 cùng danh mục | Precision@5 láng giềng BGE-M3 | Trần của Precision@5 theo nhãn |
|---|---|---|---|---|
| Báo cáo đã nộp | 39 | 0,47 | 0,56 | 0,85 |
| Tập mở rộng, tính chung | 53 | 0,60 | 0,66 | 0,95 |
| Tập mở rộng, riêng 14 sản phẩm mới | 14 | 0,64 | 0,57 | |

Khi đọc bảng này cần lưu ý hai điểm:

- **Con số tăng không có nghĩa là mô hình tốt lên.** Cách gợi ý không đổi; mức tăng đến từ việc tập đo có thêm sản phẩm cùng nhóm: trước đây nhiều sản phẩm có ít hơn 5 sản phẩm tương tự hợp lệ nên không thể đạt điểm tối đa, nay trần tăng từ 0,85 lên 0,95.
- **Riêng nhóm sản phẩm mới chưa đạt 0,6 và thua cách lấy cùng danh mục.** Trên toàn tập, kết quả yếu nhất là măng tây (0 trên 5 gợi ý đúng), rồi tới ớt chuông, bơ, mận và bí ngòi (1 trên 5).

### 3.4. Kiểm thử

| Bộ kiểm thử | Kết quả ngày 25/12/2026 |
|---|---|
| Kiểm thử API, dữ liệu trong bộ nhớ | 241 đạt, 0 trượt; 36 ca bỏ qua vì cần PostgreSQL hoặc dịch vụ AI thật |
| Kiểm thử API, PostgreSQL | 68 đạt, 0 trượt, 1 bỏ qua |
| Kiểm thử trên trình duyệt, dữ liệu trong bộ nhớ | 81/81 đạt |
| Kiểm thử trên trình duyệt, PostgreSQL | 81/81 đạt |

Số ca trong bảng là kết quả chạy trên máy phát triển. Ở lần chạy đầu, một ca trên trình duyệt trượt và chỉ ra lỗi thật: khách bấm liên kết khi trang chưa tải xong thì không thấy vạch báo chuyển trang. Lỗi đã được sửa trước lượt chạy ghi ở bảng trên. Quy trình tích hợp liên tục chạy lại cùng các bộ kiểm thử này trên phiên bản chính thức trong ngày 25/12/2026 và đạt toàn bộ. Trước đó có một lượt trượt hai ca trên trình duyệt vì bộ kiểm thử gửi quá giới hạn 600 yêu cầu mỗi phút của máy chủ; nhóm đã nới giới hạn này riêng cho môi trường kiểm thử.

## 4. Điểm cần lưu ý khi đối chiếu với báo cáo đã nộp

- Bảng tổng hợp chức năng ở Chương 7 ghi đánh giá, mua lại, khóa tài khoản là phần còn thiếu, trong khi phụ lục checklist ghi các phần này đã hiện thực ở luồng chính. Bản hiện tại đã có cả ba.
- Checklist ghi FR10.2 và bảng cảnh báo của FR10.5 là hướng phát triển. Bản hiện tại đã có, trừ hai chi tiết nêu ở mục 2.2 và phần gắn cờ đánh giá giả.
- LCP trên điện thoại và p95 trên PostgreSQL ở Chương 7, Chương 8 là số đo trước khi cải thiện.

## 5. Việc còn lại

- **Nhãn của tập đo sản phẩm tương tự:** cần thành viên trong nhóm duyệt nhãn của 14 sản phẩm mới rồi mới dùng số đo làm kết quả chính thức.
- **Thử khả dụng với người dùng thật** và **kết nối cổng thanh toán, đơn vị vận chuyển thật:** thuộc giai đoạn hai, chưa bắt đầu.
- **Dữ liệu mẫu:** ảnh sản phẩm mẫu lấy từ địa chỉ bên ngoài, nên máy trình diễn cần có mạng để hiện ảnh.
