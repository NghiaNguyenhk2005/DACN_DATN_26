# -*- coding: utf-8 -*-
"""Danh mục use case: nguồn chung cho sơ đồ chi tiết và Phụ lục M (gen_usecase.py đọc file này)."""

DONE, MIN, MOCK = 'đã hiện thực', 'hiện thực tối giản', 'bản giả lập'


def U(code, name, actor, fr, scope, pre, steps, alt, axis=False):
    return {'code': code, 'name': name, 'actor': actor, 'fr': fr.split(), 'scope': scope, 'pre': pre,
            'steps': steps, 'alt': alt, 'axis': axis}


GROUPS = [
    ('Tài khoản và dùng chung', [
        U('A1', 'Đăng ký tài khoản mua hàng', 'Khách vãng lai', '1.1 1.2', DONE, 'Email chưa có tài khoản.',
          ['Nhập email, nhận mã OTP.', 'Nhập mã và tên hiển thị.', 'Hệ thống tạo tài khoản khách lẻ và đăng nhập luôn.'],
          'Mã sai hoặc hết hạn: nhập lại; sai nhiều lần thì bị khóa tạm.'),
        U('A2', 'Đăng nhập', 'Mọi người dùng', '1.1 1.2', DONE, 'Đã có tài khoản.',
          ['Nhập email, nhận mã OTP.', 'Nhập mã; nhân sự nội bộ và người đã bật xác thực hai lớp nhập thêm mã TOTP.',
           'Hệ thống cấp phiên đăng nhập theo vai trò.'], 'Gửi mã quá nhiều lần: phải chờ.'),
        U('A3', 'Bật xác thực hai lớp', 'Khách, nhà cung cấp', '1.7', DONE, 'Đã đăng nhập.',
          ['Mở phần bảo mật tài khoản.', 'Quét mã QR bằng ứng dụng tạo mã.', 'Nhập mã đầu tiên để xác nhận.'],
          'Tắt lại cần nhập mã TOTP hiện tại.'),
        U('A4', 'Quản lý sổ địa chỉ', 'Khách lẻ', '1.5', DONE, 'Đã đăng nhập.',
          ['Xem các địa chỉ đã lưu.', 'Thêm, sửa, xóa hoặc chọn địa chỉ mặc định.'],
          'Thiếu thông tin người nhận: không lưu.'),
        U('A5', 'Xem thông báo', 'Người đã đăng nhập', '11.1', MIN, 'Đã đăng nhập.',
          ['Chuông hiện số thông báo chưa đọc.', 'Mở danh sách, bấm một thông báo để tới đơn hoặc lô liên quan.',
           'Đánh dấu đã đọc.'], 'Email và thông báo đẩy thuộc hướng phát triển.'),
        U('A6', 'Xem điều khoản dịch vụ', 'Khách vãng lai', '1.6', DONE, 'Không.',
          ['Mở trang điều khoản từ chân trang.', 'Đọc điều khoản và chính sách.'],
          'Ghi nhận đồng ý và quyền dữ liệu: đã thiết kế, chưa hiện thực.'),
    ]),
    ('Nguồn cung và truy xuất', [
        U('B1', 'Tìm kiếm và lọc sản phẩm', 'Khách vãng lai', '4.4 4.5 12.3', DONE, 'Không.',
          ['Gõ từ khóa (được gợi ý khi gõ) hoặc chọn danh mục.',
           'Hệ thống hiểu câu, chịu được gõ không dấu và sai chính tả.', 'Lọc, sắp xếp kết quả.'],
          'Không có kết quả: gợi ý cách tìm khác.', True),
        U('B2', 'Xem chi tiết sản phẩm', 'Khách vãng lai', '4.1 12.1', DONE, 'Sản phẩm đã được duyệt.',
          ['Mở sản phẩm, xem giá, lô đang bán, chứng nhận.', 'Xem các sản phẩm tương tự.'],
          'Hết hàng: không cho thêm vào giỏ.', True),
        U('B3', 'Quét QR xem truy xuất', 'Khách vãng lai', '4.2 13.6', DONE, 'Lô đã được duyệt và có mã QR.',
          ['Quét mã trên bao bì.', 'Xem nhà cung cấp, ngày thu hoạch, chứng nhận, nhật ký canh tác.'],
          'Lô đã thu hồi: trang hiện cảnh báo và lý do.', True),
        U('B4', 'Duyệt sản phẩm và lô', 'Kiểm duyệt viên', '10.1 4.6', DONE, 'Có việc trong hàng đợi.',
          ['Đặc tả đầy đủ ở Bảng~\\ref{tab:uc-b4}.'], ''),
        U('B5', 'Xem hồ sơ nhà cung cấp', 'Khách vãng lai', '2.1', DONE, 'Không.',
          ['Từ trang sản phẩm, mở hồ sơ nhà cung cấp.', 'Xem vùng trồng, chứng nhận, các sản phẩm.'], ''),
        U('B6', 'Đăng sản phẩm', 'Nhà cung cấp', '4.1 4.6', DONE, 'Đã đăng nhập bằng tài khoản nhà cung cấp.',
          ['Chọn danh mục, nhập tên, mô tả, đơn vị, ảnh.', 'Gửi duyệt.', 'Hệ thống tạo việc cho kiểm duyệt viên.'],
          'Sai danh mục hoặc thiếu trường bắt buộc: không gửi được.'),
        U('B7', 'Khai báo lô hàng', 'Nhà cung cấp', '4.1', DONE, 'Sản phẩm đã được duyệt.',
          ['Nhập ngày thu hoạch, hạn dùng, sản lượng.', 'Gửi duyệt; theo dõi trạng thái lô.'],
          'Bị từ chối: xem lý do và khai lại.'),
        U('B8', 'Ghi nhật ký canh tác', 'Nhà cung cấp', '4.2', DONE, 'Đã có lô.',
          ['Chọn lô, nhập ngày, công việc, ảnh.', 'Hệ thống thêm một dòng nhật ký.'],
          'Ghi sai: thêm dòng đính chính, dòng cũ vẫn còn.'),
        U('B9', 'Khai báo chứng nhận', 'Nhà cung cấp', '3.1', DONE, 'Đã đăng nhập.',
          ['Chọn loại chứng nhận, nhập số hiệu, cơ quan cấp, hạn.', 'Đính kèm tệp và gửi duyệt.'],
          'Chưa duyệt thì chưa hiển thị công khai.'),
        U('B10', 'Duyệt chứng nhận', 'Kiểm duyệt viên', '3.2 10.1', DONE, 'Có chứng nhận chờ duyệt.',
          ['Mở việc, đối chiếu tệp chứng nhận.', 'Duyệt hoặc từ chối kèm lý do.'],
          'Chứng nhận đã duyệt chỉ sửa bằng bản mới.'),
        U('B11', 'Rà soát từ điển tìm kiếm', 'Quản trị viên', '12.4', DONE,
          'Hệ thống đã tự thêm hoặc đề xuất khái niệm.',
          ['Xem các cặp từ khóa mới kèm độ tương đồng.', 'Gỡ cặp sai; cặp đã gỡ bị chặn thêm lại.'],
          'Có thể tắt hẳn tính năng tự bổ sung.'),
    ]),
    ('Mua bán và thu mua', [
        U('C1', 'Quản lý giỏ hàng', 'Khách lẻ', '5.1', DONE, 'Đã đăng nhập.',
          ['Thêm sản phẩm, đổi số lượng, bỏ sản phẩm.', 'Xem tạm tính và còn thiếu bao nhiêu để miễn phí giao.'],
          'Vượt tồn: báo số tối đa còn mua được.', True),
        U('C3', 'Mua lại đơn cũ', 'Khách lẻ', '5.6', MIN, 'Có đơn đã đặt trước đó.',
          ['Mở đơn cũ, chọn mua lại.', 'Hệ thống đưa các mặt hàng còn bán vào giỏ.'],
          'Mặt hàng đã ngừng bán: báo và bỏ qua.', True),
        U('C4', 'Đặt hàng và thanh toán', 'Khách lẻ', '4.3 5.2 7.1 7.5 8.2', DONE, 'Giỏ có hàng.',
          ['Đặc tả đầy đủ ở Bảng~\\ref{tab:uc-c4}.'], '', True),
        U('C5', 'Theo dõi và hủy đơn', 'Khách lẻ', '5.4', DONE, 'Đã đặt đơn.',
          ['Xem danh sách đơn và dòng thời gian.', 'Hủy nếu đơn chưa đóng gói; tồn được nhả.'],
          'Đơn đã đóng gói: không hủy được.', True),
        U('C6', 'Yêu cầu đổi trả, hoàn tiền', 'Khách lẻ', '8.3', MIN, 'Đơn đã giao.',
          ['Đặc tả đầy đủ ở Bảng~\\ref{tab:uc-c6}.'], '', True),
        U('C7', 'Gửi yêu cầu báo giá', 'Khách sỉ', '6.1 6.4', DONE, 'Tài khoản mua sỉ.',
          ['Chọn sản phẩm, nhập số lượng và ngày cần.', 'Gửi yêu cầu tới nhà cung cấp.'],
          'Chưa đạt số lượng tối thiểu: không gửi được.'),
        U('C8', 'Báo giá', 'Nhà cung cấp', '6.2', DONE, 'Có yêu cầu gửi tới mình.',
          ['Xem yêu cầu.', 'Nhập giá, số lượng, ngày giao và gửi một lần.'],
          'Khách sỉ từ chối thì yêu cầu đóng.'),
        U('C9', 'Giao kết hợp đồng sỉ', 'Khách sỉ, nhà cung cấp', '6.3', DONE, 'Khách sỉ đã chấp nhận báo giá.',
          ['Hệ thống sinh hợp đồng từ mẫu.', 'Khách sỉ nhập mã OTP để ký.', 'Nhà cung cấp nhập mã OTP để ký.',
           'Đủ hai chữ ký thì hợp đồng có hiệu lực.'], 'Mã sai: ký lại; chưa đủ hai bên thì chưa thanh toán được.'),
        U('C10', 'Thanh toán và giao nhận đơn sỉ', 'Khách sỉ, nhà cung cấp', '6.3 7.5 7.4', DONE,
          'Hợp đồng đã giao kết.',
          ['Khách sỉ thanh toán toàn bộ, kèm mã xác nhận.', 'Nhà cung cấp xuất hàng.',
           'Khách sỉ xác nhận đã nhận; hệ thống trừ tồn và tính hoa hồng.'],
          'Nhận thiếu: ghi số lượng từ chối.'),
        U('C11', 'Xem đối soát hoa hồng', 'Nhà cung cấp', '7.4', DONE, 'Có đơn sỉ đã hoàn tất.',
          ['Xem tiền hàng, tỷ lệ hoa hồng, số thực nhận từng đơn.'], 'Chưa có màn hình, xem qua API.'),
        U('C12', 'Lập đơn thu mua', 'Nhân viên thu mua', '13.1', MIN, 'Lô đã được duyệt.',
          ['Chọn lô, nhập số lượng, đơn giá, hạn giao.', 'Gửi đơn cho nhà cung cấp.'],
          'Chưa có màn hình, thực hiện qua API.'),
        U('C13', 'Xác nhận đơn thu mua', 'Nhà cung cấp', '13.1', MIN, 'Có đơn thu mua chờ xác nhận.',
          ['Xem số lượng và giá.', 'Xác nhận; sản lượng của lô được giữ chỗ.'], 'Từ chối kèm lý do.'),
        U('C14', 'Nghiệm thu, nhập kho', 'Nhân viên kho', '13.2', MIN, 'Đơn thu mua đã xác nhận, hàng đã về.',
          ['Ghi số đạt, số loại, hao hụt.', 'Phần đạt thành tồn của Farmery, giữ nguyên mã lô và QR.'],
          'Không đạt toàn bộ: không tạo tồn.'),
    ]),
    ('Giao hàng và sau bán', [
        U('D1', 'Chuẩn bị và đóng gói đơn', 'Nhân viên kho, vận hành', '5.4 10.5', DONE, 'Đơn đã thanh toán hoặc COD.',
          ['Mở danh sách đơn theo trạng thái.', 'Xác nhận, đóng gói và chuyển đơn sang bước kế tiếp.'],
          'Người khác vừa đổi trạng thái: hệ thống báo để tải lại.', True),
        U('D2', 'Lập chuyến trung chuyển', 'Nhân viên kho', '8.1', MIN, 'Có đơn đã đóng gói.',
          ['Chọn các đơn, cho chuyến khởi hành.', 'Tới nơi thì bàn giao cho chặng cuối.'],
          'Đơn chưa đóng gói không đưa vào chuyến được.', True),
        U('D3', 'Cập nhật giao chặng cuối', 'Nhân viên vận hành', '8.1', MIN, 'Đơn đã bàn giao.',
          ['Chuyển đơn sang đang giao rồi đã giao.', 'Khách nhận thông báo; đơn hoàn tất sinh hóa đơn.'],
          'Kết nối đơn vị vận chuyển: đã thiết kế, chưa hiện thực.', True),
        U('D4', 'Xử lý yêu cầu đổi trả', 'Nhân viên vận hành', '8.3 7.1', MIN, 'Khách đã gửi yêu cầu.',
          ['Xem lý do và ảnh.', 'Chọn hoàn tiền, đổi hàng hoặc từ chối.', 'Nếu hoàn tiền, hệ thống gọi cổng hoàn tiền.'],
          'Từ chối: đơn trở về hoàn tất.', True),
        U('D5', 'Đánh giá sản phẩm', 'Khách lẻ', '5.5', MIN, 'Đơn đã hoàn tất.',
          ['Chọn sản phẩm trong đơn, cho điểm, viết nhận xét.', 'Đánh giá hiện ở trang sản phẩm.'],
          'Mỗi dòng đơn đánh giá một lần.', True),
        U('D6', 'Nhận hóa đơn điện tử', 'Khách lẻ', '7.2', MOCK, 'Đơn đã hoàn tất.',
          ['Mở chi tiết đơn, xem mã tra cứu hóa đơn.'], 'Kết nối nhà cung cấp hóa đơn thật: hướng phát triển.', True),
    ]),
    ('Vận hành và quản trị', [
        U('E1', 'Theo dõi tồn kho', 'Nhân viên kho', '13.3 10.5', DONE, 'Đã đăng nhập.',
          ['Xem tồn theo lô: số tồn, số đang giữ.', 'Mở một dòng để xem sổ nhập xuất.'],
          'Không sửa trực tiếp số tồn.'),
        U('E2', 'Thu hồi lô', 'Nhân viên vận hành', '13.6', MIN, 'Phát hiện lô có vấn đề.',
          ['Chọn lô, ghi lý do thu hồi.', 'Hệ thống khóa tồn và hiện cảnh báo ở trang truy xuất.'],
          'Báo cho người đã mua: đã thiết kế, chưa hiện thực.'),
        U('E3', 'Cấu hình nền tảng', 'Quản trị viên', '10.6', DONE, 'Đã đăng nhập.',
          ['Xem cấu hình hiện hành.', 'Đổi phí giao, giờ chốt, trần COD, hoa hồng.'],
          'Nhân viên vận hành chỉ được xem.'),
        U('E4', 'Khóa, mở khóa tài khoản', 'Quản trị viên', '10.1', MIN, 'Tài khoản vi phạm.',
          ['Tìm tài khoản, khóa kèm lý do.', 'Mở khóa khi đã xử lý xong.'], 'Tài khoản bị khóa không đăng nhập được.'),
    ]),
]

UC = {u['code']: u for _, items in GROUPS for u in items}

# Yêu cầu thuộc phạm vi chạy được; mỗi yêu cầu phải có ít nhất một use case.
IN_SCOPE_FR = ('1.1 1.2 1.5 1.6 1.7 2.1 3.1 3.2 4.1 4.2 4.3 4.4 4.5 4.6 5.1 5.2 5.4 5.5 5.6 6.1 6.2 6.3 6.4 '
               '7.1 7.2 7.4 7.5 8.1 8.2 8.3 10.1 10.5 10.6 11.1 12.1 12.3 12.4 13.1 13.2 13.3 13.6').split()


def check():
    covered = {fr for u in UC.values() for fr in u['fr']}
    missing = [f for f in IN_SCOPE_FR if f not in covered]
    extra = sorted(covered - set(IN_SCOPE_FR))
    if missing or extra:
        raise SystemExit('Yêu cầu chưa có use case: %s; ngoài phạm vi: %s' % (missing, extra))
    return len(UC)
