# -*- coding: utf-8 -*-
"""Sinh Phụ lục L (backmatter/phuluc-api.tex): danh mục API kèm input, output, thời điểm gọi và màn dùng.

Đối chiếu với packages/contract/openapi.yaml (và các nhánh trong REFS nếu còn). Chạy trong report/:
python tools/diagrams/gen_api.py
"""
import io
import os
import subprocess
import sys

import yaml

HERE = os.path.dirname(os.path.abspath(__file__))
REPORT = os.path.join(HERE, '..', '..')
REPO = os.path.join(REPORT, '..')
CONTRACT = 'packages/contract/openapi.yaml'
REFS = ['origin/work/khai-datn', 'origin/feat/sap-xep-dieu-khoan', 'origin/feat/thong-bao-web']

ROLE = {'buyer_retail': 'khách lẻ', 'buyer_wholesale': 'khách sỉ', 'seller': 'nhà cung cấp',
        'staff_moderation': 'kiểm duyệt viên', 'staff_operations': 'NV vận hành', 'staff_warehouse': 'NV kho',
        'staff_sourcing': 'NV thu mua', 'platform_owner': 'quản trị viên'}


def R(method, path, purpose, inp, out, planned=None):
    """planned: vai được gọi, chỉ ghi cho API chưa có trong hợp đồng."""
    return {'m': method, 'p': path, 'purpose': purpose, 'in': inp, 'out': out, 'planned': planned}


# (tên nhóm, mô-đun xử lý, màn dùng, [API])
GROUPS = [
    ('Đăng nhập và tài khoản', 'identity', 'Trang đăng nhập của cửa hàng và của trang quản trị; trang thanh toán', [
        R('POST', '/auth/otp', 'Gửi mã dùng một lần tới email. Gọi khi người dùng bấm “Nhận mã” để đăng nhập hoặc đăng ký.',
          'Email', 'Mã phiên OTP và hạn dùng'),
        R('POST', '/auth/register', 'Tạo tài khoản khách lẻ ngay sau khi email được xác minh, khi email chưa có tài khoản.',
          'Mã phiên OTP, mã 6 số, tên hiển thị', 'Token đăng nhập, thông tin tài khoản'),
        R('POST', '/auth/login', 'Đăng nhập bằng mã vừa nhận. Tài khoản nội bộ phải nhập thêm mã TOTP.',
          'Mã phiên OTP, mã 6 số; mã TOTP nếu đã bật', 'Token đăng nhập, thông tin và vai trò'),
        R('POST', '/auth/totp/setup', 'Lấy mã thiết lập ứng dụng xác thực cho tài khoản nội bộ, ở lần đăng nhập đầu.',
          'Mã phiên OTP, mã 6 số', 'Đường dẫn thiết lập để quét bằng ứng dụng'),
        R('GET', '/me', 'Lấy thông tin người đang đăng nhập. Gọi khi mở trang để biết hiện menu và quyền nào.',
          'Không', 'Tên, email, vai trò, mã nhà cung cấp nếu có, đã bật xác thực hai lớp hay chưa'),
        R('POST', '/me/totp/setup', 'Khách hoặc nhà cung cấp bắt đầu bật xác thực hai lớp trong trang tài khoản (FR1.7).',
          'Mã OTP gửi tới email của tài khoản', 'Đường dẫn thiết lập TOTP để quét mã QR'),
        R('POST', '/me/totp/confirm', 'Nhập mã đầu tiên từ ứng dụng xác thực để hoàn tất bật xác thực hai lớp.', 'Mã TOTP', 'Không'),
        R('DELETE', '/me/totp', 'Tắt xác thực hai lớp đã bật; tài khoản nội bộ không tắt được.', 'Mã TOTP hiện tại', 'Không'),
    ]),
    ('Sổ địa chỉ', 'identity', 'Trang thanh toán', [
        R('GET', '/me/addresses', 'Lấy các địa chỉ đã lưu khi khách vào bước thanh toán.', 'Không', 'Danh sách địa chỉ'),
        R('POST', '/me/addresses', 'Thêm địa chỉ giao hàng mới.',
          'Người nhận, số điện thoại, địa chỉ, phường, tỉnh, nhãn, cờ mặc định', 'Địa chỉ vừa tạo'),
        R('PUT', '/me/addresses/{addressId}', 'Sửa một địa chỉ hoặc chọn nó làm mặc định.',
          'Như khi thêm', 'Địa chỉ sau khi sửa'),
        R('DELETE', '/me/addresses/{addressId}', 'Xóa địa chỉ không dùng nữa.', 'Mã địa chỉ', 'Không'),
    ]),
    ('Danh mục, tìm kiếm và truy xuất', 'catalog, supplier',
     'Trang chủ, trang danh mục, trang tìm kiếm, trang sản phẩm, trang truy xuất, hồ sơ nhà cung cấp', [
         R('GET', '/categories', 'Lấy cây danh mục để dựng menu. Gọi khi tải trang.', 'Không',
           'Cây danh mục kèm số sản phẩm'),
         R('GET', '/products', 'Tìm và lọc sản phẩm đang bán. Gọi khi mở trang danh mục, khi tìm, đổi bộ lọc hoặc đổi cách sắp xếp.',
           'Từ khóa, danh mục, vùng, chứng nhận, khoảng giá, còn hàng, đúng mùa, cách sắp xếp, con trỏ trang',
           'Danh sách sản phẩm, tổng số kết quả, con trỏ trang sau'),
         R('GET', '/search/suggest', 'Gợi ý trong lúc người dùng đang gõ, đồng thời cho biết hệ thống hiểu câu tìm ra sao.',
           'Chuỗi đang gõ', 'Sản phẩm, danh mục, vùng gợi ý; cách hiểu câu; từ đã sửa lỗi'),
         R('GET', '/products/{productId}', 'Mở trang chi tiết sản phẩm.', 'Mã sản phẩm',
           'Mô tả, ảnh, giá, lô đang bán, chứng nhận, sản phẩm tương tự'),
         R('GET', '/public/trace/{traceCode}', 'Hiện nguồn gốc của một lô khi người mua quét mã QR trên bao bì.',
           'Mã truy xuất', 'Sản phẩm, nhà cung cấp, lô, chứng nhận, nhật ký canh tác, trạng thái thu hồi'),
         R('GET', '/suppliers/{supplierId}', 'Mở trang hồ sơ nguồn gốc của một nhà cung cấp.', 'Mã nhà cung cấp',
           'Giới thiệu, vùng trồng, chứng nhận, sản phẩm'),
         R('GET', '/products/{productId}/reviews', 'Hiện đánh giá dưới trang sản phẩm (FR5.5).',
           'Mã sản phẩm, con trỏ trang', 'Điểm trung bình, danh sách đánh giá', 'công khai'),
     ]),
    ('Giỏ hàng và đặt đơn', 'retail, inventory, payment', 'Trang giỏ hàng, trang thanh toán', [
        R('GET', '/cart', 'Lấy giỏ hàng hiện tại. Gọi khi mở giỏ hoặc cập nhật số trên biểu tượng giỏ.', 'Không',
          'Các dòng hàng, tạm tính'),
        R('PUT', '/cart/items/{listingId}', 'Thêm một mặt hàng vào giỏ hoặc đổi số lượng.', 'Mã tin bán, số lượng',
          'Giỏ hàng mới'),
        R('DELETE', '/cart/items/{listingId}', 'Bỏ một mặt hàng khỏi giỏ.', 'Mã tin bán', 'Giỏ hàng mới'),
        R('GET', '/shop/delivery-settings', 'Lấy phí giao, ngưỡng miễn phí, giờ chốt và khung giờ giao để hiện trước cho khách.',
          'Không', 'Phí giao, ngưỡng miễn phí, giờ chốt, khung giờ, trần COD'),
        R('POST', '/checkout/quote', 'Tính tiền trước khi khách xác nhận. Gọi mỗi lần đổi địa chỉ.', 'Mã địa chỉ',
          'Tiền hàng, thuế, phí giao, tổng; có được COD không; khung giờ giao'),
        R('POST', '/orders', 'Đặt đơn từ giỏ hàng và giữ chỗ tồn kho. Gọi một lần khi bấm “Đặt hàng”; gửi lại không tạo đơn trùng.',
          'Địa chỉ, ngày và khung giờ giao, cách thanh toán, ghi chú giao hàng', 'Đơn vừa tạo kèm hạn giữ chỗ'),
    ]),
    ('Thanh toán và đơn của khách lẻ', 'retail, payment, fulfillment, engagement',
     'Trang đơn của tôi, trang chi tiết đơn', [
         R('GET', '/orders', 'Xem danh sách đơn đã đặt.', 'Con trỏ trang', 'Danh sách đơn, con trỏ trang sau'),
         R('GET', '/orders/{orderId}', 'Xem một đơn và dòng thời gian trạng thái.', 'Mã đơn',
           'Dòng hàng, địa chỉ, tiền, trạng thái, hóa đơn, yêu cầu đổi trả'),
         R('POST', '/orders/{orderId}/pay', 'Thanh toán đơn trả trước qua cổng giả lập, khi đơn dưới ngưỡng phải xác thực thêm.',
           'Mã đơn', 'Đơn đã thanh toán'),
         R('POST', '/orders/{orderId}/pay/otp', 'Xác thực nâng: gửi mã xác nhận khi đơn từ 2.000.000 đ (FR7.5).',
           'Mã đơn', 'Mã phiên OTP và hạn dùng'),
         R('POST', '/orders/{orderId}/pay/confirm', 'Thanh toán kèm mã xác nhận vừa nhận. Mã chỉ dùng một lần.',
           'Mã phiên OTP, mã 6 số', 'Đơn đã thanh toán'),
         R('POST', '/orders/{orderId}/cancel', 'Hủy đơn khi hàng chưa đóng gói; tồn kho được nhả.', 'Mã đơn',
           'Đơn đã hủy'),
         R('POST', '/orders/{orderId}/restore-cart', 'Đơn bị hủy vì quá hạn thanh toán thì đưa hàng về giỏ để đặt lại.',
           'Mã đơn', 'Giỏ hàng mới'),
         R('POST', '/orders/{orderId}/return-request', 'Gửi yêu cầu đổi trả sau khi đã nhận hàng.',
           'Lý do, ảnh minh chứng', 'Đơn chuyển sang đang khiếu nại'),
         R('POST', '/orders/{orderId}/reviews', 'Đánh giá từng mặt hàng sau khi đơn hoàn tất (FR5.5).',
           'Mã dòng đơn, số sao, nội dung, ảnh', 'Đánh giá vừa gửi', 'khách lẻ'),
         R('POST', '/orders/{orderId}/rebuy', 'Mua lại: đưa các mặt hàng còn bán của đơn cũ vào giỏ (FR5.6).',
           'Mã đơn', 'Giỏ hàng mới, mặt hàng đã hết', 'khách lẻ'),
     ]),
    ('Khu nhà cung cấp: sản phẩm, lô, chứng nhận', 'catalog, supplier',
     'Khu nhà cung cấp: mục Sản phẩm, Lô hàng, Hồ sơ', [
         R('GET', '/seller/products', 'Xem sản phẩm của mình và trạng thái duyệt.', 'Không', 'Danh sách sản phẩm'),
         R('POST', '/seller/products', 'Đăng sản phẩm mới; sản phẩm vào hàng đợi duyệt.',
           'Danh mục, tên, mô tả, đơn vị tính, ảnh, giá lẻ tham khảo, mùa vụ, chứng nhận', 'Sản phẩm chờ duyệt'),
         R('GET', '/seller/batches', 'Xem các lô đã khai báo.', 'Lọc theo sản phẩm, trạng thái', 'Danh sách lô'),
         R('POST', '/seller/batches', 'Khai báo lô mới sau thu hoạch; lô vào hàng đợi duyệt.',
           'Sản phẩm, ngày thu hoạch, hạn dùng, sản lượng', 'Lô chờ duyệt'),
         R('PATCH', '/seller/products/{productId}', 'Sửa sản phẩm bị từ chối rồi gửi duyệt lại (FR4.1).',
           'Các trường cần sửa', 'Sản phẩm chờ duyệt'),
         R('GET', '/seller/batches/{batchId}', 'Mở chi tiết một lô; sau khi duyệt sẽ có mã QR.', 'Mã lô',
           'Thông tin lô, lý do từ chối, mã truy xuất'),
         R('PATCH', '/seller/batches/{batchId}', 'Sửa lô đang chờ duyệt hoặc nộp lại lô bị từ chối; nhật ký canh tác được giữ.',
           'Các trường cần sửa', 'Lô chờ duyệt'),
         R('POST', '/seller/batches/{batchId}/withdraw', 'Rút lô đang chờ duyệt; lô chuyển sang trạng thái ẩn.', 'Mã lô',
           'Lô đã ẩn'),
         R('GET', '/seller/batches/{batchId}/logs', 'Xem nhật ký canh tác của lô.', 'Mã lô', 'Các dòng nhật ký'),
         R('POST', '/seller/batches/{batchId}/logs', 'Ghi một việc đã làm (bón phân, phun, thu hoạch). Sửa sai bằng dòng mới trỏ về dòng cũ.',
           'Ngày, công việc, mô tả, ảnh, dòng được đính chính', 'Dòng nhật ký vừa ghi'),
         R('GET', '/seller/certifications', 'Xem chứng nhận đã nộp và kết quả duyệt.', 'Không', 'Danh sách chứng nhận'),
         R('POST', '/seller/certifications', 'Nộp chứng nhận mới để được duyệt trước khi hiển thị công khai.',
           'Loại, số hiệu, cơ quan cấp, ngày cấp, ngày hết hạn, tệp', 'Chứng nhận chờ duyệt'),
     ]),
    ('Bán sỉ: báo giá, hợp đồng, giao hàng', 'wholesale, payment, inventory',
     'Khu khách sỉ; khu nhà cung cấp mục Báo giá', [
         R('POST', '/wholesale/quote-requests', 'Khách sỉ gửi yêu cầu báo giá cho một sản phẩm.',
           'Sản phẩm, số lượng, ngày cần, ghi chú', 'Yêu cầu vừa gửi'),
         R('GET', '/wholesale/quote-requests', 'Khách sỉ theo dõi các yêu cầu của mình tới bước nào.', 'Không',
           'Danh sách yêu cầu kèm báo giá, hợp đồng, thanh toán, giao hàng'),
         R('GET', '/seller/quote-requests', 'Nhà cung cấp xem yêu cầu gửi tới mình.', 'Không', 'Danh sách yêu cầu'),
         R('POST', '/seller/quote-requests/{id}/quote', 'Nhà cung cấp trả lời một báo giá.',
           'Giá, số lượng, ngày giao, ghi chú', 'Yêu cầu đã có báo giá'),
         R('POST', '/wholesale/quote-requests/{id}/respond', 'Khách sỉ chấp nhận hoặc từ chối báo giá. Chấp nhận thì sinh hợp đồng.',
           'Quyết định, lý do nếu từ chối', 'Yêu cầu kèm hợp đồng'),
         R('POST', '/wholesale/quote-requests/{id}/request-otp', 'Khách sỉ xin mã để ký hợp đồng (ký trước).',
           'Mã yêu cầu', 'Xác nhận đã gửi mã'),
         R('POST', '/wholesale/quote-requests/{id}/confirm-otp', 'Khách sỉ nhập mã để ký.', 'Mã 6 số',
           'Hợp đồng có chữ ký bên mua'),
         R('POST', '/seller/quote-requests/{id}/request-otp', 'Nhà cung cấp xin mã để ký sau khi khách đã ký.',
           'Mã yêu cầu', 'Xác nhận đã gửi mã'),
         R('POST', '/seller/quote-requests/{id}/confirm-otp', 'Nhà cung cấp nhập mã; đủ hai chữ ký thì hợp đồng giao kết.',
           'Mã 6 số', 'Hợp đồng đã giao kết'),
         R('POST', '/wholesale/quote-requests/{id}/pay/otp', 'Gửi mã xác nhận trước khi trả tiền đơn sỉ.',
           'Mã yêu cầu', 'Mã phiên OTP và hạn dùng'),
         R('POST', '/wholesale/quote-requests/{id}/pay/confirm', 'Thanh toán đơn sỉ kèm mã xác nhận.',
           'Mã phiên OTP, mã 6 số', 'Đơn sỉ đã thanh toán'),
         R('POST', '/wholesale/quote-requests/{id}/pay', 'Lời gọi không kèm mã. Vì đơn sỉ luôn phải xác thực nâng, máy chủ từ chối và yêu cầu đi qua hai bước ở trên.',
           'Mã yêu cầu', 'Lỗi yêu cầu mã xác nhận'),
         R('POST', '/wholesale/quote-requests/{id}/ship', 'Nhà cung cấp xuất hàng và bắt đầu giao.', 'Mã yêu cầu',
           'Đơn sỉ đang giao'),
         R('POST', '/wholesale/quote-requests/{id}/deliver', 'Khách sỉ xác nhận đã nhận hàng; hệ thống trừ tồn và tính hoa hồng.',
           'Số lượng từ chối nếu có', 'Đơn hoàn tất kèm bản đối soát'),
         R('GET', '/seller/commission-settlements', 'Nhà cung cấp xem tiền hàng, hoa hồng và số thực nhận.', 'Không',
           'Danh sách đối soát'),
     ]),
    ('Thu mua và nhập kho', 'procurement, inventory',
     'Khu nhà cung cấp mục Đơn thu mua; phía Farmery chưa có màn hình, gọi trực tiếp', [
         R('GET', '/admin/purchase-orders', 'Nhân viên thu mua xem các đơn thu mua đã lập.', 'Không', 'Danh sách đơn thu mua'),
         R('POST', '/admin/purchase-orders', 'Lập đơn thu mua từ một lô đã duyệt.',
           'Lô, chào giá, số lượng, đơn giá, hạn giao, kho nhận, ghi chú', 'Đơn thu mua chờ xác nhận'),
         R('GET', '/seller/purchase-orders', 'Nhà cung cấp xem đơn Farmery đặt mua.', 'Không', 'Danh sách đơn thu mua'),
         R('POST', '/seller/purchase-orders/{id}/confirm', 'Nhà cung cấp nhận đơn; sản lượng của lô được giữ chỗ.',
           'Mã đơn thu mua', 'Đơn đã xác nhận'),
         R('POST', '/seller/purchase-orders/{id}/reject', 'Nhà cung cấp từ chối đơn.', 'Lý do', 'Đơn đã từ chối'),
         R('POST', '/admin/purchase-orders/{id}/receive', 'Nhân viên kho nghiệm thu khi hàng về; phần đạt thành tồn của Farmery (FR13.2, FR13.3).',
           'Số đạt, số từ chối, hao hụt, ghi chú', 'Đơn thu mua đã nghiệm thu, sổ nhập xuất'),
     ]),
    ('Kiểm duyệt', 'operations', 'Trang quản trị, mục Kiểm duyệt', [
        R('GET', '/admin/review-tasks', 'Xem hàng đợi việc chờ duyệt.', 'Loại việc, trạng thái, con trỏ trang',
          'Danh sách việc kèm hạn xử lý'),
        R('GET', '/admin/review-tasks/{taskId}', 'Mở một việc để xem đủ thông tin trước khi quyết định.', 'Mã việc',
          'Sản phẩm, lô hoặc chứng nhận cần duyệt kèm minh chứng'),
        R('POST', '/admin/review-tasks/{taskId}/approve', 'Duyệt. Với lô, hệ thống sinh mã truy xuất và tạo tồn.',
          'Mã việc', 'Việc đã duyệt'),
        R('POST', '/admin/review-tasks/{taskId}/reject', 'Từ chối, lý do được gửi cho nhà cung cấp.', 'Lý do',
          'Việc bị từ chối'),
    ]),
    ('Vận hành đơn, giao hàng và đổi trả', 'retail, fulfillment', 'Trang quản trị, mục Vận hành', [
        R('GET', '/admin/orders', 'Giám sát đơn lẻ theo trạng thái, tìm theo mã đơn hoặc số điện thoại.',
          'Trạng thái, từ khóa, con trỏ trang', 'Danh sách đơn'),
        R('GET', '/admin/orders/{orderId}', 'Xem chi tiết một đơn.', 'Mã đơn', 'Đơn đầy đủ'),
        R('POST', '/admin/orders/{orderId}/advance', 'Chuyển đơn sang bước kế tiếp (xác nhận, đóng gói, đang giao, đã giao).',
          'Trạng thái đang thấy (tránh hai người cùng bấm), ghi chú', 'Đơn ở trạng thái mới'),
        R('GET', '/admin/transfer-trips', 'Xem các chuyến trung chuyển.', 'Không', 'Danh sách chuyến'),
        R('POST', '/admin/transfer-trips', 'Gom các đơn đã đóng gói thành một chuyến xe lạnh và cho khởi hành.',
          'Danh sách mã đơn (1--50)', 'Chuyến đã khởi hành'),
        R('POST', '/admin/transfer-trips/{tripId}/handover', 'Bàn giao đơn trong chuyến cho chặng giao cuối.',
          'Mã chuyến', 'Chuyến đã bàn giao'),
        R('POST', '/admin/orders/{orderId}/return-request/resolve', 'Quyết định một yêu cầu đổi trả.',
          'Hoàn toàn bộ, đổi hàng hoặc từ chối', 'Đơn sau khi xử lý'),
    ]),
    ('Kho, thu hồi và quản trị', 'inventory, identity, operations, catalog', 'Trang quản trị, mục Kho và Cấu hình', [
        R('GET', '/admin/inventory/holdings', 'Xem tồn theo lô.', 'Lọc theo lô, sản phẩm',
          'Dòng tồn: số tồn, số đang giữ, trạng thái khóa'),
        R('GET', '/admin/inventory/holdings/{holdingId}/movements', 'Xem vì sao số tồn của một dòng thay đổi.',
          'Mã dòng tồn', 'Sổ nhập xuất'),
        R('POST', '/admin/batches/{batchId}/recall', 'Thu hồi một lô có vấn đề: khóa tồn và hiện cảnh báo ở trang truy xuất (FR13.6).',
          'Lý do', 'Kết quả thu hồi, số dòng tồn bị khóa'),
        R('GET', '/admin/settings', 'Xem cấu hình nền tảng.', 'Không',
          'Trần COD, giờ chốt, khung giờ, phí giao, hoa hồng, hạn giữ chỗ, thuế'),
        R('PUT', '/admin/settings', 'Đổi cấu hình; chỉ gửi các mục cần đổi.', 'Các mục cấu hình', 'Cấu hình mới'),
        R('POST', '/admin/users/{userId}/lock', 'Tạm khóa tài khoản vi phạm (FR10.1).', 'Lý do', 'Tài khoản bị khóa',
          'quản trị viên'),
        R('POST', '/admin/users/{userId}/unlock', 'Mở khóa tài khoản.', 'Lý do', 'Tài khoản hoạt động lại', 'quản trị viên'),
        R('GET', '/admin/search-concepts', 'Xem các cặp từ khóa mà từ điển tìm kiếm đã tự thêm, đã loại hoặc đã gỡ (FR12.4).',
          'Trạng thái', 'Danh sách cặp kèm độ tương đồng và lý do'),
        R('POST', '/admin/search-concepts/run', 'Chạy ngay một vòng đề xuất khái niệm thay vì chờ chu kỳ 24 giờ.', 'Không',
          'Số cặp được áp dụng, số cặp bị loại'),
        R('POST', '/admin/search-concepts/{conceptId}/remove', 'Gỡ một cặp thêm sai và chặn không cho thêm lại.', 'Lý do',
          'Cặp đã gỡ'),
        R('GET', '/admin/search-dictionary', 'Xem công tắc, danh sách chặn và cảnh báo đang mở của từ điển tìm kiếm.', 'Không',
          'Công tắc, từ bị chặn, cảnh báo'),
        R('PUT', '/admin/search-dictionary', 'Bật hoặc tắt tự bổ sung từ khóa, đổi danh sách chặn.', 'Công tắc, từ bị chặn',
          'Trạng thái sau khi đổi'),
        R('POST', '/admin/search-dictionary/alerts/{alertId}/acknowledge', 'Xác nhận đã xem một cảnh báo của từ điển tìm kiếm.',
          'Mã cảnh báo', 'Không'),
    ]),
    ('Thông báo và tệp', 'notification, media', 'Chuông thông báo ở cả hai ứng dụng; biểu mẫu có ảnh', [
        R('GET', '/me/notifications', 'Lấy thông báo khi mở chuông.', 'Con trỏ trang',
          'Danh sách thông báo, số chưa đọc'),
        R('POST', '/me/notifications/{notificationId}/read', 'Đánh dấu một thông báo đã đọc khi người dùng bấm vào.',
          'Mã thông báo', 'Không'),
        R('POST', '/me/notifications/read-all', 'Đánh dấu đã đọc tất cả.', 'Không', 'Không'),
        R('POST', '/media', 'Tải một ảnh minh chứng lên.', 'Tệp ảnh', 'Mã tệp, đường dẫn xem'),
        R('POST', '/media/presigned', 'Xin đường dẫn tải thẳng lên kho tệp (cho tệp lớn).',
          'Tên tệp, loại, dung lượng, mức truy cập', 'Mã tệp, đường dẫn tải có hạn'),
        R('POST', '/media/confirm', 'Báo đã tải xong để máy chủ kiểm định dạng và tạo các cỡ ảnh.', 'Mã tệp',
          'Thông tin tệp'),
        R('GET', '/media/{id}', 'Lấy thông tin và đường dẫn xem một tệp.', 'Mã tệp', 'Thông tin tệp'),
    ]),
    ('Hệ thống và dịch vụ AI nội bộ', 'system; dịch vụ AI', 'Không có màn hình', [
        R('GET', '/health', 'Kiểm tra máy chủ còn sống; công cụ triển khai gọi định kỳ.', 'Không',
          'Trạng thái, thời gian đã chạy'),
        R('POST', '/dev/reset', 'Đưa dữ liệu mẫu về ban đầu trước buổi demo; chỉ dùng ở môi trường phát triển.',
          'Không', 'Không'),
    ]),
]

# API của dịch vụ AI (không nằm trong hợp đồng OpenAPI), chỉ máy chủ chính gọi.
AI_ROWS = [
    R('POST', '/embed', 'Đổi câu tìm hoặc mô tả sản phẩm thành vector. Máy chủ chính gọi khi tìm kiếm ngữ nghĩa và khi sản phẩm được duyệt.',
      'Danh sách câu (có token nội bộ)', 'Tên mô hình, số chiều, các vector', 'nội bộ'),
]


def contract_ops():
    docs = [yaml.safe_load(io.open(os.path.join(REPO, CONTRACT), encoding='utf-8'))]
    for ref in REFS:
        r = subprocess.run(['git', 'show', '%s:%s' % (ref, CONTRACT)], capture_output=True, cwd=REPO)
        if r.returncode == 0:
            docs.append(yaml.safe_load(r.stdout.decode('utf-8')))
    ops = {}
    for d in docs:
        for path, item in d['paths'].items():
            for m, op in item.items():
                if m in ('get', 'post', 'put', 'delete', 'patch'):
                    key = (m.upper(), path)
                    if key not in ops:
                        public = op.get('security') == []
                        roles = op.get('x-roles')
                        ops[key] = 'công khai' if public else (
                            ', '.join(ROLE[x] for x in roles) if roles else 'đã đăng nhập')
    return ops


def check(ops):
    listed = [(r['m'], r['p']) for g in GROUPS for r in g[3]]
    dup = sorted({k for k in listed if listed.count(k) > 1})
    have = {(r['m'], r['p']) for g in GROUPS for r in g[3] if not r['planned']}
    planned = {(r['m'], r['p']) for g in GROUPS for r in g[3] if r['planned']}
    missing = sorted(set(ops) - set(listed))
    unknown = sorted(have - set(ops))
    done = sorted(planned & set(ops))
    if dup or missing or unknown or done:
        raise SystemExit('Lệch hợp đồng: thiếu %s; không có trong hợp đồng %s; đã có nhưng ghi dự kiến %s; trùng %s'
                         % (missing, unknown, done, dup))
    return len(have), len(planned)


def esc(s):
    for a, b in (('\\', r'\textbackslash{}'), ('_', r'\_'), ('%', r'\%'), ('&', r'\&'), ('#', r'\#')):
        s = s.replace(a, b)
    return s.replace('“', '``').replace('”', "''")


def path_tex(p):
    out = p.replace('{', '\\{').replace('}', '\\}').replace('_', '\\_')
    return out.replace('/', '/\\allowbreak{}').replace('-', '-\\allowbreak{}')


def row_tex(r, ops):
    who = r['planned'] or ops[(r['m'], r['p'])]
    head = r'\textbf{\texttt{%s}} \newline \texttt{%s}' % (r['m'], path_tex(r['p']))
    head += r' \newline \textit{%s}' % esc(who)
    if r['planned'] and r['p'] != '/embed':
        head = r'\cellcolor{tblaltbg}' + head + r' \newline \textit{(sẽ bổ sung)}'
    return '%s & %s & %s & %s \\\\\n\\midrule' % (head, esc(r['purpose']), esc(r['in']), esc(r['out']))


HEADER = r'\textbf{API, ai được gọi} & \textbf{Dùng để làm gì, gọi khi nào} & \textbf{Input} & \textbf{Output} \\'


def group_tex(i, g, ops):
    title, module, screen, rows = g
    rows = rows + (AI_ROWS if title.startswith('Hệ thống') else [])
    body = '\n'.join(row_tex(r, ops) for r in rows)
    return '\n'.join([
        r'\subsection*{L.%d. %s}' % (i, title),
        r'\noindent\emph{Xử lý tại mô-đun:} %s. \emph{Nơi dùng:} %s.' % (esc(module), esc(screen)),
        r'\begingroup', r'\tblsetup\footnotesize\setstretch{1}\setlength{\tabcolsep}{3pt}',
        r'\begin{longtable}{L{3.70cm} L{5.20cm} L{3.00cm} L{2.90cm}}',
        r'\caption{API nhóm %s}' % (title[0].lower() + title[1:]),
        r'\label{tab:api-pl-%d} \\' % i,
        r'\toprule', r'\rowcolor{tblheadbg}', HEADER, r'\midrule', r'\endfirsthead',
        r'\toprule', r'\rowcolor{tblheadbg}', HEADER, r'\midrule', r'\endhead',
        r'\bottomrule', r'\endfoot', body, r'\end{longtable}', r'\endgroup', ''])


INTRO = r"""% Phụ lục L — danh mục API (sinh bởi tools/diagrams/gen_api.py, không sửa tay).

\section*{Phụ lục L. Danh mục API}
\label{apdx:api}
\addcontentsline{toc}{section}{Phụ lục L. Danh mục API}

Phụ lục này liệt kê từng API theo nhóm nghiệp vụ: API đó dùng để làm gì, được gọi lúc nào, cần gửi gì lên và nhận lại gì. Quy ước chung và cách xác thực đã trình bày ở mục~\ref{sec:thietkeapi}; ở đây chỉ nhắc ba điểm cần nhớ khi đọc bảng:
\begin{itemize}
    \item Dòng in nghiêng dưới mỗi đường dẫn cho biết ai được gọi. Trừ nhóm công khai, mọi lời gọi đều phải kèm token đăng nhập.
    \item Các thao tác tạo mới (đặt đơn, đăng sản phẩm, khai báo lô\ldots) nhận thêm khóa chống trùng, nên bấm hai lần hay mạng chập chờn cũng chỉ tạo một bản ghi.
    \item Ô tô nền và ghi ``sẽ bổ sung'' là API của phần sẽ hoàn thiện trước buổi bảo vệ; tên đường dẫn của chúng là dự kiến.
\end{itemize}
"""


def main():
    sys.stdout.reconfigure(encoding='utf-8')
    ops = contract_ops()
    n_have, n_planned = check(ops)
    parts = [INTRO] + [group_tex(i, g, ops) for i, g in enumerate(GROUPS, 1)]
    io.open(os.path.join(REPORT, 'backmatter', 'phuluc-api.tex'), 'w', encoding='utf-8', newline='\n').write(
        '\n'.join(parts))
    print('ok phuluc-api.tex: %d API trong hợp đồng, %d dự kiến, %d dịch vụ AI' % (n_have, n_planned, len(AI_ROWS)))


if __name__ == '__main__':
    main()
