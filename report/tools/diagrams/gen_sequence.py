# -*- coding: utf-8 -*-
# Sinh các sơ đồ tuần tự UML mức mô-đun (seq-*.html) vào tools/design/; lane và màu cùng quy ước hình luồng đơn lẻ
import io, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from svgkit import Svg, page, wrap, BLK

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'design')
W = 1340
WHITE, INK, MUTED, ARR, EVT, GREY = '#ffffff', '#16241e', '#4d5c55', '#44524b', '#6b4fa0', '#7d8882'
PERSON = ('#1f5f3a', '#12351f')
STAFF = ('#3d4a43', '#1f2924')
EXT = ('#e4e7e5', '#3d4a43')
DES = ('#f6f7f6', '#8a948f')   # hệ thống ngoài chưa hiện thực: nền nhạt, viền xám nét đứt
HH = 112          # cao hộp đầu lane
FS = 22           # cỡ chữ nhãn (≈7pt khi in)
LH = 25           # cao một dòng nhãn
SW = 430          # bề rộng nhãn của lời tự gọi


def bg(s, x, y, text, weight):
    w = len(text) * FS * (0.53 if weight >= 600 else 0.49) + 10
    s.add('<rect x="%g" y="%g" width="%g" height="%g" fill="#ffffff" opacity="0.92"/>' % (x, y, w, LH))


class Seq:
    """lanes: [(khóa, tên, dòng phụ, kiểu)] kiểu = person | staff | ext | des | mod:<khối>.
    Bước: ('call'|'ret'|'evt'|'dcall'|'dret', từ, tới, nhãn) · ('self'|'dself', lane, nhãn) ·
    ('frag', loại, [(điều kiện, [bước])][, 'des']); tiền tố d và cờ 'des' = phần thiết kế, vẽ xám nét đứt."""

    def __init__(self, lanes):
        self.lanes = lanes
        n = len(lanes)
        self.lw = W / n
        self.x = {k: self.lw * i + self.lw / 2 for i, (k, _, _, _) in enumerate(lanes)}
        self.items = []   # (loại, dữ liệu, y) để vẽ sau khi biết chiều cao
        self.n = 0

    # ---- đo và đặt
    def lab_w(self, a, b):
        return max(380, min(abs(self.x[b] - self.x[a]) - 24, 620))

    def run(self, steps, y, depth=0):
        for st in steps:
            if st[0] == 'frag':
                y = self.frag(st, y, depth)
                continue
            self.n += 1
            if st[0][0] == 'd':
                self.dsteps = True
            if st[0] in ('self', 'dself'):
                lines = wrap('%d. %s' % (self.n, st[2]), SW, FS)
                h = max(len(lines) * LH + 22, 44)
                self.items.append((st[0], (st[1], '%d. %s' % (self.n, st[2])), y, h))
            else:
                kind, a, b, lab = st
                txt = '%d. %s' % (self.n, lab)
                lines = wrap(txt, self.lab_w(a, b) - 12, FS)
                h = len(lines) * LH + 24
                self.items.append((kind, (a, b, txt), y, h))
            y += h
        return y

    def lanes_in(self, steps):
        ks = set()
        for st in steps:
            if st[0] == 'frag':
                for _, sub in st[2]:
                    ks |= self.lanes_in(sub)
            elif st[0] in ('self', 'dself'):
                ks.add(st[1])
            else:
                ks |= {st[1], st[2]}
        return ks

    def frag(self, st, y, depth):
        kind, ops, des = st[1], st[2], len(st) > 3
        self.kinds.add(kind)
        if des:
            self.dsteps = True
        ks = set()
        for _, sub in ops:
            ks |= self.lanes_in(sub)
        xs = [self.x[k] for k in ks]
        pad = 118 - depth * 14
        x0 = max(6 + depth * 10, min(xs) - pad)
        x1 = min(W - 6 - depth * 10, max(xs) + pad + (190 if any(s[0] in ('self', 'dself') for _, sub in ops for s in sub) else 0))
        top = y + 6
        y += 6
        seps = []
        for i, (guard, sub) in enumerate(ops):
            if i:
                seps.append(y)
            gl = wrap('[%s]' % guard, x1 - x0 - 110, FS)
            gy = y
            y += len(gl) * LH + 10
            seps.append(('guard', gy, gl))
            y = self.run(sub, y, depth + 1)
        y += 8
        self.items.insert(0, ('frag', (kind, x0, x1, seps, des), top, y - top))
        return y + 8

    # ---- vẽ
    def draw(self, steps, fname, note):
        self.kinds = set()
        self.dsteps = False
        y_end = self.run(steps, HH + 26)
        H = int(y_end + 24)
        s = Svg(W, H)
        for k, name, sub, kind in self.lanes:
            x = self.x[k] - self.lw / 2 + 6
            w = self.lw - 12
            if kind in ('person', 'staff'):
                c = PERSON if kind == 'person' else STAFF
                s.box(x, 8, w, HH - 8, [(name, 23, 700, WHITE, False)] + ([(sub, FS, 400, '#e3f1e8', False)] if sub else []),
                      fill=c[0], stroke=c[1], rx=22, pad=6)
            elif kind in ('ext', 'des'):
                c = EXT if kind == 'ext' else DES
                s.box(x, 8, w, HH - 8, [(name, 23, 700, INK if kind == 'ext' else MUTED, False), (sub, FS, 400, MUTED, False)],
                      fill=c[0], stroke=c[1], pad=6, dash='9 6' if kind == 'des' else None)
            else:
                b = BLK[kind.split(':')[1]]
                s.box(x, 8, w, HH - 8, [(name, 23, 700, INK, False), (sub, FS, 400, b[1], True)],
                      fill=WHITE, stroke=b[1], pad=6)
            s.add('<line x1="%g" y1="%g" x2="%g" y2="%g" stroke="#9aa39e" stroke-width="2" stroke-dasharray="6 6"/>'
                  % (self.x[k], HH, self.x[k], H - 8))
        for kind, d, y, h in self.items:
            if kind == 'frag':
                fk, x0, x1, seps, des = d
                if des:
                    s.add('<rect x="%g" y="%g" width="%g" height="%g" rx="4" fill="%s" opacity="0.75"/>' % (x0, y, x1 - x0, h, DES[0]))
                    fk += ' · thiết kế'
                s.later.append('<rect x="%g" y="%g" width="%g" height="%g" rx="4" fill="none" stroke="%s" stroke-width="2"%s/>'
                               % (x0, y, x1 - x0, h, DES[1] if des else '#5d6a63', ' stroke-dasharray="12 7"' if des else ''))
                tw = len(fk) * 12.5 + 26
                s.add('<path d="M%g,%g h%g v20 l-10,12 h%g z" fill="#e9ecea" stroke="#5d6a63" stroke-width="2"/>'
                      % (x0, y, tw, -(tw - 10)))
                s.text(x0 + 10, y + 24, fk, FS, 700, INK, 'start')
                for sp in seps:
                    if isinstance(sp, tuple):
                        _, gy, gl = sp
                        for j, ln in enumerate(gl):
                            bg(s, x0 + tw + 10, gy + 6 + j * LH, ln, 600)
                            s.text(x0 + tw + 14, gy + 25 + j * LH, ln, FS, 600, MUTED, 'start', italic=False)
                    else:
                        s.add('<line x1="%g" y1="%g" x2="%g" y2="%g" stroke="#5d6a63" stroke-width="2" stroke-dasharray="10 6"/>'
                              % (x0, sp, x1, sp))
            elif kind in ('self', 'dself'):
                lane, txt = d
                xl = self.x[lane]
                dz = kind == 'dself'
                ya, yb = y + 10, y + h - 8
                s.add('<polyline points="%g,%g %g,%g %g,%g %g,%g" fill="none" stroke="%s" stroke-width="2.4"%s marker-end="url(#%s)"/>'
                      % (xl, ya, xl + 44, ya, xl + 44, yb, xl + 4, yb, DES[1] if dz else ARR,
                         ' stroke-dasharray="10 6"' if dz else '', 'sq-d' if dz else 'sq-f'))
                lines = wrap(txt, SW, FS)
                if dz:
                    lw = max(len(ln) for ln in lines) * FS * 0.49 + 14
                    s.add('<rect x="%g" y="%g" width="%g" height="%g" rx="4" fill="%s" stroke="%s" stroke-width="1.8" stroke-dasharray="8 5"/>'
                          % (xl + 50, ya, lw, len(lines) * LH + 6, DES[0], DES[1]))
                for j, ln in enumerate(lines):
                    if not dz:
                        bg(s, xl + 52, ya + 2 + j * LH, ln, 400)
                    s.text(xl + 56, ya + 20 + j * LH, ln, FS, 400, MUTED if dz else INK, 'start')
            else:
                a, b, txt = d
                xa, xb = self.x[a], self.x[b]
                yy = y + h - 10
                col = EVT if kind == 'evt' else (GREY if kind == 'ret' else (DES[1] if kind[0] == 'd' else ARR))
                dash = ' stroke-dasharray="10 6"' if kind in ('evt', 'ret', 'dcall', 'dret') else ''
                mk = 'sq-o' if kind in ('ret', 'dret') else ('sq-e' if kind == 'evt' else ('sq-d' if kind == 'dcall' else 'sq-f'))
                s.add('<line x1="%g" y1="%g" x2="%g" y2="%g" stroke="%s" stroke-width="2.4"%s marker-end="url(#%s)"/>'
                      % (xa, yy, xb - (4 if xb > xa else -4), yy, col, dash, mk))
                wl = self.lab_w(a, b)
                mid = min(max((xa + xb) / 2, wl / 2 + 4), W - wl / 2 - 4)
                s.label(mid, yy, txt, wl, size=FS, color=EVT if kind == 'evt' else (MUTED if kind[0] == 'd' else '#33413a'),
                        pos='above', italic=kind != 'call')
        s.add('<defs>'
              '<marker id="sq-f" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="%s"/></marker>'
              '<marker id="sq-e" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="%s"/></marker>'
              '<marker id="sq-o" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path d="M0,0 L10,5 L0,10" fill="none" stroke="%s" stroke-width="1.6"/></marker>'
              '<marker id="sq-d" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="%s"/></marker>'
              '</defs>' % (ARR, EVT, GREY, DES[1]))
        io.open(os.path.join(OUT, fname), 'w', encoding='utf-8').write(page('', '', s.svg(), legend(self.lanes, self.kinds, self.dsteps), note))
        print('ok', fname, H)


def icon(color, dash=False, open_=False):
    d = ' stroke-dasharray="7 5"' if dash else ''
    head = ('<path d="M34,1 L44,7 L34,13" fill="none" stroke="%s" stroke-width="2"/>' if open_
            else '<path d="M34,1 L44,7 L34,13 z" fill="%s"/>') % color
    return ('<svg width="46" height="14" style="flex:none"><line x1="0" y1="7" x2="42" y2="7" stroke="%s" '
            'stroke-width="3"%s/>%s</svg>' % (color, d, head))


FRAG = {'alt': 'alt: các nhánh loại trừ nhau', 'opt': 'opt: tùy chọn', 'loop': 'loop: lặp', 'par': 'par: chạy song song'}


def legend(lanes, frags, dsteps=False):
    kinds = {k for _, _, _, k in lanes}
    out = ('<span><i class="sw" style="background:%s;border-color:%s;border-radius:14px"></i>Người dùng, nhân sự</span>' % PERSON) + \
          ('<span><i class="sw" style="background:#fff;border-color:%s"></i>Mô-đun (màu theo khối)</span>' % BLK['gd'][1])
    if 'ext' in kinds:
        out += '<span><i class="sw" style="background:%s;border-color:%s"></i>Hệ thống ngoài, dịch vụ AI</span>' % EXT
    if 'des' in kinds:
        out += '<span><i class="sw" style="background:%s;border-color:%s;border-style:dashed"></i>Thành phần chưa hiện thực hoặc sẽ hoàn thiện</span>' % DES
    return out + ('<span>%sGọi</span>' % icon(ARR)) + ('<span>%sTrả về</span>' % icon(GREY, True, True)) + \
        ('<span>%sSự kiện qua bus sự kiện</span>' % icon(EVT, True)) + \
        ('<span>%sBước, khung nền xám nét đứt: thiết kế, sẽ hoàn thiện</span>' % icon(DES[1], True) if dsteps else '') + \
        ('<span>Khung %s</span>' % ' · '.join(FRAG[k] for k in ('alt', 'opt', 'loop', 'par') if k in frags) if frags else '')


STEP_UP = 'Đơn từ 2.000.000 đ: bước xác thực nâng (thiết kế, sơ đồ riêng)'

# ======================= 1. ĐẶT HÀNG VÀ THANH TOÁN ĐƠN LẺ (bản hiện thực) =======================
Seq([('kh', 'Khách lẻ', 'ứng dụng mua hàng', 'person'), ('rt', 'Bán lẻ', 'retail', 'mod:gd'),
     ('iv', 'Tồn kho', 'inventory', 'mod:cung'), ('pm', 'Thanh toán', 'payment', 'mod:gd'),
     ('tt', 'Cổng thanh toán', 'bản giả lập', 'ext'), ('nt', 'Thông báo', 'notification', 'mod:chung')]).draw([
    ('call', 'kh', 'rt', 'Đặt đơn: giỏ, địa chỉ, khung giờ, cách thanh toán'),
    ('call', 'rt', 'iv', 'Giữ chỗ cả đơn (đủ hoặc không)'),
    ('self', 'iv', 'Chọn dòng tồn theo FEFO, khóa dòng (FOR UPDATE), ghi giữ chỗ'),
    ('ret', 'iv', 'rt', 'Phân bổ theo lô, hoặc hết hàng'),
    ('frag', 'alt', [
        ('COD đủ điều kiện: dưới ngưỡng, chưa từng từ chối nhận', [
            ('call', 'rt', 'pm', 'Ghi nhận đơn COD'),
            ('call', 'rt', 'iv', 'Chuyển giữ chỗ thành trừ tồn'),
        ]),
        ('trả trước', [
            ('self', 'rt', 'Đơn "Đã đặt", giữ chỗ 15 phút'),
        ]),
    ]),
    ('evt', 'rt', 'nt', 'OrderPlaced'),
    ('ret', 'rt', 'kh', 'Mã đơn, hạn giữ chỗ'),
    ('frag', 'alt', [
        ('trả trước, khách thanh toán trong 15 phút', [
            ('call', 'kh', 'rt', 'Thanh toán đơn'),
            ('dself', 'rt', STEP_UP),
            ('call', 'rt', 'pm', 'Thu tiền (đơn, số tiền)'),
            ('call', 'pm', 'tt', 'Lệnh thanh toán (chờ 5 s, thử lại)'),
            ('ret', 'tt', 'pm', 'Kết quả'),
            ('self', 'pm', 'Ghi giao dịch; đơn đã thu thì không thu lần nữa'),
            ('evt', 'pm', 'nt', 'PaymentSucceeded'),
            ('ret', 'pm', 'rt', 'Thành công'),
            ('call', 'rt', 'iv', 'Trừ tồn, ghi sổ xuất'),
            ('ret', 'rt', 'kh', 'Đơn "Đã thanh toán"'),
        ]),
        ('quá 15 phút chưa thanh toán', [
            ('self', 'rt', 'Hủy đơn'),
            ('call', 'rt', 'iv', 'Nhả giữ chỗ'),
            ('evt', 'rt', 'nt', 'OrderCancelled'),
        ]),
    ]),
], 'seq-dat-hang.html',
    'Cổng lỗi thì đơn vẫn chờ thanh toán đến hết hạn giữ chỗ. Kết nối VNPay và IPN chưa hiện thực (sơ đồ kết nối ngoài).')

# ======================= 2. BƯỚC XÁC THỰC NÂNG KHI THANH TOÁN (FR7.5, FR1.7) =======================
Seq([('kh', 'Khách lẻ, khách sỉ', 'ứng dụng mua hàng', 'person'), ('gd', 'Bán lẻ, bán sỉ', 'retail, wholesale', 'mod:gd'),
     ('id', 'Tài khoản', 'identity', 'mod:chung'), ('em', 'Dịch vụ email', 'SMTP', 'ext'),
     ('pm', 'Thanh toán', 'payment', 'mod:gd')]).draw([
    ('call', 'kh', 'gd', 'Thanh toán đơn'),
    ('frag', 'opt', [
        ('đơn lẻ từ 2.000.000 đ, hoặc mọi đơn sỉ', [
            ('dcall', 'gd', 'id', 'Yêu cầu bước nâng cho phiên và đơn này'),
            ('frag', 'alt', [
                ('tài khoản đã bật TOTP', [
                    ('dret', 'id', 'kh', 'Yêu cầu mã từ ứng dụng xác thực'),
                ]),
                ('chưa bật TOTP', [
                    ('dcall', 'id', 'em', 'Gửi mã dùng một lần'),
                    ('dret', 'id', 'kh', 'Yêu cầu nhập mã vừa gửi qua email'),
                ]),
            ]),
            ('dcall', 'kh', 'id', 'Nhập mã'),
            ('dself', 'id', 'Kiểm mã, đếm số lần sai; cấp kết quả xác thực ngắn hạn gắn phiên và đơn'),
            ('dret', 'id', 'kh', 'Kết quả xác thực'),
            ('dcall', 'kh', 'gd', 'Thanh toán đơn, kèm kết quả xác thực'),
            ('dcall', 'gd', 'id', 'Kiểm kết quả bước nâng: đúng phiên, đúng đơn, còn hạn, chưa dùng'),
            ('dret', 'id', 'gd', 'Hợp lệ; đánh dấu đã dùng'),
        ]),
    ], 'des'),
    ('call', 'gd', 'pm', 'Thu tiền (đơn, số tiền)'),
    ('ret', 'pm', 'gd', 'Kết quả thanh toán'),
    ('ret', 'gd', 'kh', 'Trạng thái đơn'),
], 'seq-buoc-nang.html',
    'Bước xác thực nâng: thiết kế, sẽ hoàn thiện. Kết quả xác thực sai phiên, sai đơn, hết hạn hoặc đã dùng thì từ chối thanh toán và yêu cầu xác thực lại. Phần thu tiền giống sơ đồ đặt hàng.')

# ======================= 3. BÁN SỈ: RFQ, HỢP ĐỒNG, THANH TOÁN, GIAO MỘT ĐỢT =======================
Seq([('ks', 'Khách sỉ', 'ứng dụng mua hàng', 'person'), ('ws', 'Bán sỉ', 'wholesale', 'mod:gd'),
     ('nc', 'Nhà cung cấp', 'ứng dụng mua hàng', 'person'), ('em', 'Dịch vụ email', 'SMTP', 'ext'),
     ('pm', 'Thanh toán', 'payment', 'mod:gd')]).draw([
    ('call', 'ks', 'ws', 'Gửi RFQ: sản phẩm, lượng, ngày'),
    ('self', 'ws', 'Kiểm MOQ theo bảng giá bậc, ngày cần'),
    ('frag', 'alt', [
        ('dưới MOQ', [
            ('ret', 'ws', 'ks', 'Từ chối, nêu lượng tối thiểu'),
        ]),
        ('đạt MOQ', [
            ('call', 'nc', 'ws', 'Báo giá một lượt: giá, lượng, ngày'),
            ('call', 'ks', 'ws', 'Chấp nhận báo giá (hoặc từ chối)'),
            ('self', 'ws', 'Sinh hợp đồng từ mẫu, băm SHA-256'),
            ('call', 'ks', 'ws', 'Khách sỉ xin mã giao kết'),
            ('call', 'ws', 'em', 'Gửi mã dùng một lần'),
            ('ret', 'em', 'ks', 'Mã qua email'),
            ('call', 'ks', 'ws', 'Nhập mã'),
            ('self', 'ws', 'Ghi xác nhận khách sỉ (thời điểm, băm)'),
            ('call', 'nc', 'ws', 'Nhà cung cấp xin mã giao kết'),
            ('call', 'ws', 'em', 'Gửi mã dùng một lần'),
            ('ret', 'em', 'nc', 'Mã qua email'),
            ('call', 'nc', 'ws', 'Nhập mã'),
            ('self', 'ws', 'Ghi xác nhận nhà cung cấp; đủ hai bên thì hợp đồng có hiệu lực'),
            ('call', 'ks', 'ws', 'Thanh toán toàn bộ hợp đồng'),
            ('dself', 'ws', 'Bước xác thực nâng (thiết kế)'),
            ('call', 'ws', 'pm', 'Thu tiền qua cổng giả lập, như đơn lẻ'),
            ('ret', 'pm', 'ws', 'Thành công'),
            ('self', 'ws', 'Lập đơn sỉ giao một đợt, "chờ giao"'),
            ('call', 'nc', 'ws', 'Xuất kho, giao hàng'),
            ('call', 'ks', 'ws', 'Nhận hàng, ghi lượng không nhận'),
            ('self', 'ws', 'Hoàn tất; lập đối soát hoa hồng'),
        ]),
    ]),
], 'seq-hop-dong-si.html',
    'Không có ký quỹ: đơn sỉ trả toàn bộ ngay sau khi ký và giao một đợt. Thương lượng nhiều vòng, nhiều phiên bản hợp đồng, giao nhiều đợt đã bỏ khỏi phạm vi.')

# ======================= 4. TÌM KIẾM LAI (bản hiện thực) =======================
Seq([('kh', 'Khách', 'ứng dụng mua hàng', 'person'), ('cs', 'Sản phẩm, lô', 'catalog', 'mod:cung'),
     ('kw', 'Tìm từ khóa', 'catalog', 'mod:cung'), ('vs', 'Tìm ngữ nghĩa', 'catalog', 'mod:cung'),
     ('dt', 'Từ điển khái niệm', 'catalog', 'mod:cung'), ('ix', 'Chỉ mục vector', 'catalog', 'mod:cung'),
     ('ai', 'Dịch vụ AI', 'POST /embed', 'ext')]).draw([
    ('call', 'kh', 'cs', 'GET /products: câu tìm, bộ lọc'),
    ('frag', 'par', [
        ('nhánh từ khóa', [
            ('call', 'cs', 'kw', 'Xếp hạng theo từ khóa'),
            ('ret', 'kw', 'cs', 'Tầng khớp tốt nhất (tên, danh mục, mô tả)'),
        ]),
        ('nhánh ngữ nghĩa', [
            ('call', 'cs', 'vs', 'Xếp hạng theo nghĩa'),
            ('frag', 'alt', [
                ('chỉ mục đã dựng, dịch vụ AI trả lời trong 2 giây', [
                    ('call', 'vs', 'ai', 'Nhúng câu tìm (BGE-M3)'),
                    ('ret', 'ai', 'vs', 'Vector câu tìm'),
                    ('call', 'vs', 'ix', 'Sản phẩm có cosine ≥ 0,45'),
                    ('ret', 'ix', 'vs', 'Danh sách theo cosine'),
                    ('call', 'vs', 'dt', 'Tra khái niệm'),
                    ('ret', 'dt', 'vs', 'Sản phẩm của khái niệm'),
                    ('self', 'vs', 'RRF, từ điển nửa trọng số'),
                ]),
                ('chỉ mục chưa dựng, dịch vụ AI lỗi hoặc hết giờ', [
                    ('call', 'vs', 'dt', 'Tra khái niệm (đường lùi)'),
                    ('ret', 'dt', 'vs', 'Sản phẩm của khái niệm'),
                ]),
            ]),
            ('ret', 'vs', 'cs', 'Danh sách ngữ nghĩa'),
        ]),
    ]),
    ('self', 'cs', 'Hợp nhất RRF; khớp chỉ ở mô tả nửa trọng số'),
    ('frag', 'opt', [
        ('cả hai nhánh rỗng', [
            ('call', 'cs', 'kw', 'Khớp gần đúng (sai 1–2 ký tự)'),
            ('ret', 'kw', 'cs', 'Kết quả ít lỗi nhất'),
        ]),
    ]),
    ('self', 'cs', 'Lọc danh mục, giá, chứng nhận, còn hàng; phân trang'),
    ('ret', 'cs', 'kh', 'Trang kết quả'),
], 'seq-tim-kiem.html',
    'Năm lane của catalog ứng với năm lớp ở sơ đồ lớp tìm kiếm. Chưa cấu hình dịch vụ AI thì nhánh ngữ nghĩa chỉ có từ điển. Từ khóa và vector chạy trong bộ nhớ.')

# ======================= 5. VÒNG TỰ BỔ SUNG TỪ ĐIỂN (FR12.4) =======================
Seq([('kh', 'Khách', 'ứng dụng mua hàng', 'person'), ('tk', 'Tìm kiếm', 'catalog', 'mod:cung'),
     ('td', 'Từ điển tự bổ sung', 'catalog', 'mod:cung'), ('ai', 'Dịch vụ AI', 'BGE-M3', 'ext'),
     ('op', 'Vận hành', 'operations', 'mod:vh'), ('nv', 'Vận hành, quản trị', 'ứng dụng nội bộ', 'staff')]).draw([
    ('call', 'kh', 'tk', 'Tìm kiếm'),
    ('ret', 'tk', 'kh', 'Kết quả (sơ đồ tìm kiếm lai)'),
    ('frag', 'opt', [
        ('công tắc bật; lượt tìm trang đầu, không bộ lọc, không phải bộ đo', [
            ('call', 'tk', 'td', 'Ghi câu đã chuẩn hóa, số kết quả, thời điểm; không ghi tài khoản'),
        ]),
    ]),
    ('frag', 'loop', [
        ('định kỳ, hoặc quản trị viên bấm chạy ngay', [
            ('self', 'td', 'Gom câu lặp nhiều lần mà ít kết quả'),
            ('call', 'td', 'ai', 'Nhúng các câu ứng viên'),
            ('frag', 'alt', [
                ('dịch vụ AI không phản hồi', [
                    ('call', 'td', 'op', 'Cảnh báo: dịch vụ AI không phản hồi'),
                ]),
                ('có vector', [
                    ('ret', 'ai', 'td', 'Vector câu ứng viên'),
                    ('self', 'td', 'So với vector sản phẩm: danh mục của láng giềng gần thành đề xuất'),
                    ('self', 'td', 'Kiểm ràng buộc: cosine, tần suất, hạn mức ngày, danh sách chặn, không trùng'),
                    ('frag', 'alt', [
                        ('qua đủ', [('self', 'td', 'Thêm vào từ điển, ghi lịch sử để gỡ lại được')]),
                        ('bị loại', [('self', 'td', 'Ghi đề xuất kèm lý do')]),
                        ('vượt hạn mức ngày', [('call', 'td', 'op', 'Cảnh báo: đề xuất vượt hạn mức')]),
                    ]),
                ]),
            ]),
            ('frag', 'opt', [
                ('tỷ lệ truy vấn rỗng tăng đột biến', [('call', 'td', 'op', 'Cảnh báo bất thường')]),
            ]),
        ]),
    ]),
    ('call', 'nv', 'op', 'Xem cảnh báo tìm kiếm, lịch sử thay đổi; gỡ khái niệm sai'),
    ('call', 'nv', 'td', 'Quản trị viên: bật hoặc tắt công tắc, sửa danh sách chặn'),
], 'seq-tu-dien.html',
    'Vòng tự bổ sung và cảnh báo của từ điển tìm kiếm. Công tắc tắt: ngừng ghi nhật ký và ngừng tự áp dụng; tìm kiếm chỉ dùng từ điển gốc. Mặc định: cosine từ 0,45, lặp từ 5 lần trong 7 ngày, tối đa 5 khái niệm mỗi ngày.')

# ======================= 6. KẾT NỐI THẬT VNPAY VÀ GHN (chưa hiện thực) =======================
Seq([('kh', 'Khách lẻ', 'ứng dụng mua hàng', 'person'), ('pm', 'Thanh toán', 'payment', 'mod:gd'),
     ('vn', 'VNPay', 'chưa hiện thực', 'des'), ('rt', 'Bán lẻ', 'retail', 'mod:gd'),
     ('fu', 'Giao hàng', 'fulfillment', 'mod:sau'), ('vh', 'Nhân viên vận hành', 'ứng dụng nội bộ', 'staff'),
     ('gh', 'GHN', 'chưa hiện thực', 'des')]).draw([
    ('call', 'pm', 'vn', 'Tạo yêu cầu thanh toán: mã đơn, số tiền, chữ ký'),
    ('ret', 'vn', 'pm', 'Đường dẫn trang thanh toán'),
    ('ret', 'pm', 'kh', 'Chuyển hướng sang VNPay'),
    ('call', 'kh', 'vn', 'Thanh toán trên trang VNPay'),
    ('call', 'vn', 'pm', 'IPN: kết quả kèm chữ ký'),
    ('self', 'pm', 'Kiểm chữ ký, số tiền; giao dịch đã xử lý thì bỏ qua'),
    ('ret', 'pm', 'vn', 'Xác nhận đã nhận'),
    ('evt', 'pm', 'rt', 'PaymentSucceeded'),
    ('call', 'vh', 'fu', 'Bàn giao đơn chặng cuối tại kho TP.HCM'),
    ('call', 'fu', 'gh', 'Tạo vận đơn: địa chỉ, khung giờ, khối lượng (chờ 5 giây, thử lại)'),
    ('ret', 'gh', 'fu', 'Mã vận đơn, phí'),
    ('frag', 'loop', [
        ('mỗi lần GHN đổi trạng thái', [
            ('call', 'gh', 'fu', 'Webhook trạng thái kèm chữ ký'),
            ('self', 'fu', 'Kiểm chữ ký, bỏ bản gửi lặp, đổi sang trạng thái giao'),
            ('evt', 'fu', 'rt', 'ShipmentStatusChanged'),
        ]),
    ]),
    ('frag', 'opt', [
        ('giao thất bại, hoàn hàng', [('call', 'fu', 'vh', 'Tạo việc xử lý cho nhân viên vận hành')]),
    ]),
], 'seq-ket-noi-ngoai.html',
    'Bản hiện thực: cổng giả lập trả kết quả ngay trong lời gọi thu tiền; chặng cuối do nhân viên vận hành chuyển bước, không có vận đơn GHN.')

# ======================= 7. ĐĂNG LÔ, DUYỆT LÔ, SINH QR (không đưa vào báo cáo) =======================
Seq([('nc', 'Nhà cung cấp', '', 'person'), ('md', 'Tệp', 'media', 'mod:chung'),
     ('ct', 'Sản phẩm, lô', 'catalog', 'mod:cung'), ('op', 'Vận hành', 'operations', 'mod:vh'),
     ('kd', 'Kiểm duyệt viên', '', 'staff'), ('iv', 'Tồn kho', 'inventory', 'mod:cung'),
     ('ai', 'Dịch vụ AI', 'FastAPI', 'ext')]).draw([
    ('call', 'nc', 'md', 'Xin đường dẫn ký trước cho ảnh'),
    ('ret', 'md', 'nc', 'Đường dẫn ký trước'),
    ('self', 'nc', 'Tải ảnh thẳng lên kho tệp'),
    ('call', 'nc', 'ct', 'Tạo lô: sản phẩm, ngày thu hoạch, sản lượng, ảnh'),
    ('call', 'nc', 'ct', 'Ghi nhật ký canh tác (ít nhất một bản ghi)'),
    ('call', 'kd', 'op', 'Mở hàng đợi duyệt'),
    ('call', 'op', 'ct', 'Lấy các lô chờ duyệt'),
    ('ret', 'ct', 'op', 'Lô, nhật ký, ảnh, chứng nhận'),
    ('frag', 'alt', [
        ('duyệt', [
            ('call', 'kd', 'op', 'Duyệt lô'),
            ('call', 'op', 'ct', 'Duyệt lô'),
            ('self', 'ct', 'Sinh mã QR, lô chuyển "đã duyệt"'),
            ('evt', 'ct', 'iv', 'BatchApproved'),
            ('self', 'iv', 'Mở dòng tồn của nhà cung cấp'),
            ('self', 'ct', 'Nhận ProductChanged: nhúng lại sản phẩm'),
            ('call', 'ct', 'ai', 'Nhúng mô tả sản phẩm'),
            ('ret', 'ai', 'ct', 'Vector; phát ProductEmbedded'),
        ]),
        ('từ chối', [
            ('call', 'kd', 'op', 'Từ chối kèm lý do'),
            ('call', 'op', 'ct', 'Từ chối lô; lý do hiện ở trang lô của nhà cung cấp'),
        ]),
    ]),
], 'seq-duyet-lo.html',
    'Nhà cung cấp có điểm uy tín từ 80 được hậu kiểm: lô mở bán ngay, kiểm duyệt viên duyệt sau theo cùng luồng.')
