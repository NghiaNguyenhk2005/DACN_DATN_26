# -*- coding: utf-8 -*-
# Sinh sitemap tổng quan (cấp 1–2, hai ứng dụng) vào tools/design/sitemap-tong-quan.html.
import io, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from svgkit import Svg, page, wrap

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'design')
W = 1340
INK = '#16241e'
GREY = '#8a948f'
LINE = '#44524b'
D = '*'          # tiền tố: chưa hiện thực (đã thiết kế hoặc hướng phát triển)
P = '+'          # tiền tố: trong phạm vi hiện thực nhưng chưa có màn hình

SHOP = [
    ('Công khai', 'không cần đăng nhập', ('#e9edeb', '#4d5c55'), [
        'Trang chủ theo mùa', 'Tìm kiếm', 'Danh mục', 'Chi tiết sản phẩm', 'Trang truy xuất QR',
        'Hồ sơ nguồn gốc nhà cung cấp', 'Đăng ký, đăng nhập', 'Điều khoản dịch vụ']),
    ('Khách lẻ', 'sau đăng nhập', ('#fdf1dc', '#c98a1a'), [
        'Giỏ hàng', 'Thanh toán, sổ địa chỉ', 'Đơn hàng của tôi', 'Chi tiết đơn, đổi trả',
        P + 'Đánh giá, mua lại', P + 'Xác thực hai lớp (TOTP)']),
    ('Khách sỉ', 'sau đăng nhập', ('#eef4fb', '#1a5fa8'), [
        'Yêu cầu báo giá', 'Ký hợp đồng bằng OTP', 'Thanh toán, nhận hàng',
        D + 'Hồ sơ doanh nghiệp', D + 'Khiếu nại đơn sỉ']),
    ('Nhà cung cấp', 'sau đăng nhập', ('#eaf7ef', '#1f8a4c'), [
        'Tổng quan việc cần làm', 'Hồ sơ, chứng nhận', 'Sản phẩm', 'Lô hàng, nhật ký canh tác',
        'Chào giá lô, đơn thu mua', 'Báo giá, hợp đồng sỉ', P + 'Đối soát hoa hồng',
        D + 'Xác minh, loại thuế, xem nhập thay', D + 'Tồn kho của tôi', D + 'Đánh giá, điểm uy tín']),
]
STAFF = [
    ('Hỗ trợ vùng', 'staff_support', [D + 'Nhà cung cấp phụ trách', D + 'Nhập liệu thay nhà cung cấp']),
    ('Kiểm duyệt', 'staff_moderation', ['Hàng đợi duyệt', 'Chi tiết, ra quyết định',
                                        D + 'Đánh giá nghi vấn', D + 'Vi phạm nội dung']),
    ('Thu mua', 'staff_sourcing', [P + 'Chào giá lô, đơn thu mua', D + 'Định giá bán lẻ', D + 'Dự báo giá']),
    ('Kho', 'staff_warehouse', ['Tồn kho, sổ nhập xuất', 'Chuyến trung chuyển', P + 'Nghiệm thu, nhập kho',
                                D + 'Đóng gói, in tem']),
    ('Vận hành', 'staff_operations', ['Đơn hàng, chuyển bước', 'Xử lý đổi trả', P + 'Thu hồi lô',
                                      D + 'Bảng giám sát', D + 'Vi phạm từ đơn hàng']),
    ('Quản trị', 'platform_owner', ['Cấu hình, biểu phí', P + 'Khóa tài khoản', P + 'Từ điển tìm kiếm',
                                    D + 'Cây danh mục', D + 'Tạo tài khoản nội bộ', D + 'Nhật ký thao tác']),
]


def hline(s, x1, x2, y, color=LINE):
    s.add('<line x1="%g" y1="%g" x2="%g" y2="%g" stroke="%s" stroke-width="2.4"/>' % (x1, y, x2, y, color))


def vline(s, x, y1, y2, color=LINE):
    s.add('<line x1="%g" y1="%g" x2="%g" y2="%g" stroke="%s" stroke-width="2.4"/>' % (x, y1, x, y2, color))


def pages_col(s, x, y, colw, stroke, pages):
    """Cột trang cấp 2 treo trên một trục dọc bên trái; trả về đáy cột."""
    spine, pw = x + 14, colw - 30
    last = y
    for pg in pages:
        des, plan = pg.startswith(D), pg.startswith(P)
        txt = pg[1:] if des or plan else pg
        h = len(wrap(txt, pw - 12, 22, weight=500)) * 26 + 20
        s.box(x + 30, y, pw, h, [(txt, 22, 500, GREY if des else INK, False)],
              fill='#f6f7f6' if des else '#ffffff', stroke=GREY if des else stroke, rx=8, pad=6,
              sw=2.5 if plan else 1.6, dash='7 5' if des or plan else None)
        hline(s, spine, x + 30, y + h / 2, stroke)
        last = y + h / 2
        y += h + 10
    return spine, last, y


def app(s, x0, x1, y, title, sub, fill, stroke, common_title, common_pages, light):
    """Hộp ứng dụng (trái) và nhánh trang dùng chung (phải); trả về tâm x của hộp ứng dụng."""
    xs = x0 + (x1 - x0) * 0.56
    s.box(x0, y, xs - 40 - x0, 96, [(title, 24, 800, '#ffffff', False), (sub, 22, 400, '#e6eef8', False)],
          fill=fill, stroke=stroke, rx=12)
    s.box(xs, y, x1 - xs, 96, [(common_title, 22, 700, INK, False), (' · '.join(common_pages), 22, 500, INK, False)],
          fill=light, stroke=stroke, sw=2.5, rx=12, pad=10)
    hline(s, xs - 40, xs, y + 48, stroke)
    return (x0 + xs - 40) / 2


s = Svg(W, 2000)

# ---- ứng dụng mua hàng ----
COLW, GAP, X0 = 318, 16, 10
A1Y = 10
ax = app(s, X0, X0 + 4 * COLW + 3 * GAP, A1Y, 'Ứng dụng mua hàng', 'Next.js, PWA; trang công khai dựng phía máy chủ',
         '#1a5fa8', '#0f3d6e', 'Chung sau đăng nhập',
         ['Chuông thông báo'], '#eef4fb')
BY = A1Y + 96 + 22
AY = BY + 22
hline(s, X0 + COLW / 2, X0 + 3 * (COLW + GAP) + COLW / 2, BY)
vline(s, ax, A1Y + 96, BY)
bottom = 0
for i, (name, sub, (fill, stroke), pages) in enumerate(SHOP):
    x = X0 + i * (COLW + GAP)
    vline(s, x + COLW / 2, BY, AY)
    s.box(x, AY, COLW, 80, [(name, 24, 800, INK, False), (sub, 22, 400, stroke, False)], fill=fill, stroke=stroke, sw=2.5)
    spine, last, yb = pages_col(s, x, AY + 80 + 16, COLW, stroke, pages)
    vline(s, spine, AY + 80, last, stroke)
    bottom = max(bottom, yb)

# ---- ứng dụng nội bộ ----
I1Y = bottom + 30
CW2, G2 = 210, 12
X2 = (W - 6 * CW2 - 5 * G2) / 2
ax = app(s, X2, X2 + 6 * CW2 + 5 * G2, I1Y, 'Ứng dụng nội bộ', 'React, Vite, Refine; menu theo vai trò',
         '#6b4fa0', '#4a3672', 'Chung cho mọi vai trò', ['Đăng nhập 2FA', 'Tổng quan', 'Thông báo'],
         '#f1eef8')
BY2 = I1Y + 96 + 22
RY = BY2 + 22
hline(s, X2 + CW2 / 2, X2 + 5 * (CW2 + G2) + CW2 / 2, BY2)
vline(s, ax, I1Y + 96, BY2)
bottom2 = 0
for i, (name, code, pages) in enumerate(STAFF):
    x = X2 + i * (CW2 + G2)
    vline(s, x + CW2 / 2, BY2, RY)
    s.box(x, RY, CW2, 80, [(name, 24, 800, INK, False), (code, 22, 400, '#6b4fa0', True)],
          fill='#f1eef8', stroke='#6b4fa0', sw=2.5, pad=4)
    spine, last, yb = pages_col(s, x, RY + 80 + 16, CW2, '#6b4fa0', pages)
    vline(s, spine, RY + 80, last, '#6b4fa0')
    bottom2 = max(bottom2, yb)
s.h = int(bottom2 + 6)

leg = ('<span><i class="sw" style="background:#1a5fa8;border-color:#0f3d6e"></i>Ứng dụng</span>'
       '<span><i class="sw" style="background:#eaf7ef;border-color:#1f8a4c;border-width:5px"></i>Cấp 1: khu vực, vai trò, hoặc nhóm trang dùng chung</span>'
       '<span><i class="sw" style="background:#fff;border-color:#1f8a4c"></i>Cấp 2: trang hoặc chức năng đã có màn hình</span>'
       '<span><i class="sw" style="background:#fff;border-color:#1f8a4c;border-style:dashed;border-width:3px"></i>Chức năng trong phạm vi, chưa có màn hình</span>'
       '<span><i class="sw" style="background:#f6f7f6;border-color:#8a948f;border-style:dashed"></i>Chưa hiện thực</span>')
io.open(os.path.join(OUT, 'sitemap-tong-quan.html'), 'w', encoding='utf-8').write(page(
    '', '', s.svg(), leg,
    'Hai ứng dụng gọi chung một API. Đổi trả nằm trong chi tiết đơn, sổ địa chỉ nằm trong trang thanh toán.'))
print('ok')
