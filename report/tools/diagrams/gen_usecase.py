# -*- coding: utf-8 -*-
# Sinh sơ đồ use case tổng quan và 5 sơ đồ chi tiết vào tools/design/.
import io, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from svgkit import Svg, page, wrap
import uc_catalog as cat

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'design')
W = 1340
INK = '#16241e'
WIRE = '#55635c'
GREY = '#8a948f'
PK = {'A': ('#eaf7ef', '#1f8a4c'), 'B': ('#eef4fb', '#1a5fa8'), 'C': ('#fdf1dc', '#c98a1a'),
      'D': ('#fbe9e9', '#c23b3b'), 'E': ('#f1eef8', '#6b4fa0')}
UCH, PITCH = 60, 68
MARKERS = ('<marker id="open" viewBox="0 0 12 12" refX="11" refY="6" markerWidth="10" markerHeight="10" orient="auto">'
           '<path d="M1,1 L11,6 L1,11" fill="none" stroke="#44524b" stroke-width="1.8"/></marker>'
           '<marker id="tri" viewBox="0 0 14 14" refX="13" refY="7" markerWidth="13" markerHeight="13" orient="auto">'
           '<path d="M1,1 L13,7 L1,13 z" fill="#ffffff" stroke="#44524b" stroke-width="1.6"/></marker>')


def actor(s, cx, y, name, color='#12351f'):
    """Người que, đỉnh đầu tại y; trả về điểm nối trái/phải ngang tay và đáy nhãn."""
    s.add('<g stroke="%s" stroke-width="2.4" fill="none">'
          '<circle cx="%g" cy="%g" r="11"/><line x1="%g" y1="%g" x2="%g" y2="%g"/>'
          '<line x1="%g" y1="%g" x2="%g" y2="%g"/><line x1="%g" y1="%g" x2="%g" y2="%g"/>'
          '<line x1="%g" y1="%g" x2="%g" y2="%g"/></g>'
          % (color, cx, y + 11, cx, y + 22, cx, y + 46, cx - 17, y + 30, cx + 17, y + 30,
             cx, y + 46, cx - 14, y + 64, cx, y + 46, cx + 14, y + 64))
    s.label(cx, y + 64, name, 150, size=22, color=INK, bg='#fff', pos='top', weight=700, italic=False)
    return {'L': (cx - 20, y + 30), 'R': (cx + 20, y + 30), 'T': (cx, y), 'Lb': (cx - 16, y + 54)}


def sysactor(s, cx, y, name, design=False, w=190):
    """Tác nhân hệ thống: khung có nhãn «hệ thống»; nét đứt xám nếu chưa hiện thực."""
    st, col = (GREY, GREY) if design else ('#3d4a43', INK)
    lines = [('«hệ thống»', 22, 400, col, False), (name, 22, 700, col, False)]
    if design:
        lines.append(('chưa hiện thực', 22, 400, GREY, False))
    h = 104 if design else 84
    s.box(cx - w / 2, y, w, h, lines, fill='#f6f7f6' if design else '#e4e7e5', stroke=st, rx=8,
          dash='7 5' if design else None, pad=6)
    return {'L': (cx - w / 2, y + h / 2), 'R': (cx + w / 2, y + h / 2), 'T': (cx, y)}


def uc(s, x, y, w, text, stroke, style='n'):
    """style: n thường, b trục bán lẻ (đậm), d chưa hiện thực (xám nét đứt)."""
    if style == 'd':
        s.rect(x, y, w, UCH, '#f6f7f6', GREY, 2.2, UCH / 2, '8 6')
        color, weight = GREY, 500
    else:
        s.rect(x, y, w, UCH, '#ffffff', stroke, 3.2 if style == 'b' else 2.2, UCH / 2)
        color, weight = INK, 700 if style == 'b' else 500
    lines = wrap(text, w - 44, 22, weight=weight)
    if len(lines) > 2:
        print('OVERFLOW %s' % ascii(text[:30]))
    top = y + (UCH - len(lines) * 22 * 1.18) / 2 - 4
    for i, ln in enumerate(lines):
        s.text(x + w / 2, top + (i + 1) * 22 * 1.18, ln, 22, weight, color)
    return {'L': (x, y + UCH / 2), 'R': (x + w, y + UCH / 2), 'y': y + UCH / 2}


def assoc(s, p, q, design=False):
    s.add('<line x1="%g" y1="%g" x2="%g" y2="%g" stroke="%s" stroke-width="2"%s/>'
          % (p[0], p[1], q[0], q[1], GREY if design else WIRE, ' stroke-dasharray="7 5"' if design else ''))


def poly(s, pts, marker=None, dash=None, color=WIRE):
    s.add('<polyline points="%s" fill="none" stroke="%s" stroke-width="2"%s%s/>'
          % (' '.join('%g,%g' % p for p in pts), color, ' stroke-dasharray="%s"' % dash if dash else '',
             ' marker-end="url(#%s)"' % marker if marker else ''))


def dep(s, pts, kind, design=False):
    """«include»/«extend»: nét đứt, đầu mũi tên mở, nhãn trên đoạn dài nhất; xám nếu chưa hiện thực."""
    poly(s, pts, 'open', '8 6', GREY if design else '#44524b')
    segs = list(zip(pts, pts[1:]))
    (x0, y0), (x1, y1) = max(segs, key=lambda q: abs(q[1][0] - q[0][0]) + abs(q[1][1] - q[0][1]))
    s.label((x0 + x1) / 2, (y0 + y1) / 2, '«%s»' % kind, 120, size=22, pos='above' if y0 == y1 else 'on',
            color=GREY if design else '#33413a')


def finish(s):
    return s.svg().replace('<defs>', '<defs>' + MARKERS, 1)


LEG_UC = ('<span><svg width="60" height="28"><rect x="2" y="3" width="56" height="22" rx="11" fill="#fff" stroke="#c98a1a" stroke-width="3.4"/></svg>Trục bán lẻ</span>'
          '<span><svg width="60" height="28"><rect x="2" y="3" width="56" height="22" rx="11" fill="#fff" stroke="#55635c" stroke-width="2"/></svg>Use case khác</span>'
          '<span><svg width="60" height="28"><rect x="2" y="3" width="56" height="22" rx="11" fill="#f6f7f6" stroke="#8a948f" stroke-width="2" stroke-dasharray="6 4"/></svg>Chưa hiện thực</span>'
          '<span><svg width="60" height="16"><line x1="2" y1="8" x2="44" y2="8" stroke="#44524b" stroke-width="2"/><path d="M44,2 L57,8 L44,14 z" fill="#fff" stroke="#44524b" stroke-width="1.6"/></svg>Tổng quát hóa (con làm được mọi việc của cha)</span>')
LEG_DEP = ('<span><svg width="60" height="16"><line x1="2" y1="8" x2="54" y2="8" stroke="#44524b" stroke-width="2" stroke-dasharray="7 5"/><path d="M47,2 L57,8 L47,14" fill="none" stroke="#44524b" stroke-width="1.8"/></svg>'
           '«include»: luôn thực hiện; «extend»: chỉ khi thỏa điều kiện</span>')


# ============================== TỔNG QUAN ==============================
def overview():
    LX, LW, RXc, RW = 262, 370, 712, 380          # cột trái (người dùng ngoài), cột phải (nội bộ)
    PX0, PX1 = 244, 1110
    packs = [
        ('A', 'A. Nền tảng chung (FR1, FR11)',
         [('A1', 'Đăng ký tài khoản mua hàng', 'n')],
         [('A2', 'Đăng nhập hai lớp, nhận việc và thông báo', 'n')]),
        ('B', 'B. Nguồn cung (FR2–FR4)',
         [('B1', 'Tìm kiếm, quét QR xem truy xuất', 'b'), ('B2', 'Đăng sản phẩm, lô, nhật ký', 'n'),
          ('B3', 'Quản lý hồ sơ, khai báo chứng nhận', 'n')],
         [('B5', 'Hỗ trợ, nhập liệu thay nhà cung cấp', 'd')]),
        ('C', 'C. Giao dịch (FR5–FR7, FR12.2, FR13)',
         [('C5', 'Gửi chào giá lô, xác nhận đơn thu mua', 'n'), ('C3', 'Gửi RFQ, giao kết hợp đồng sỉ', 'n'),
          ('C1', 'UC-C4 Đặt hàng, thanh toán đơn lẻ', 'b'),
          ('C2', 'Mua lại đơn cũ', 'b')],
         [('C9', 'Định giá bán lẻ', 'd'), ('C6', 'Lập đơn thu mua, nghiệm thu', 'n'),
          ('C7', 'Quản lý dòng tồn, sổ nhập xuất', 'n'), ('C8', 'Đóng gói, in tem QR', 'd')]),
        ('D', 'D. Sau bán (FR8, FR9)',
         [('D2', 'UC-C6 Yêu cầu đổi trả, hoàn tiền', 'b'), ('D1', 'Theo dõi đơn, nhận hóa đơn', 'b'),
          ('D5', 'Đánh giá sản phẩm', 'b')],
         [('D3', 'Lập chuyến trung chuyển, vận đơn', 'n'), ('D4', 'Xử lý khiếu nại, đổi trả', 'n')]),
        ('E', 'E. Vận hành (FR10)',
         [],
         [('E1', 'Thu hồi lô', 'n'), ('B4', 'UC-B4 Duyệt hồ sơ, sản phẩm và lô', 'n'),
          ('D6', 'Kiểm duyệt đánh giá nghi vấn', 'd'), ('E2', 'Xử lý vi phạm nội dung', 'd'),
          ('E3', 'Cấu hình nền tảng, khóa tài khoản', 'n')]),
    ]
    s = Svg(W, 1800)
    U = {}
    y = 14
    for key, title, lc, rc in packs:
        n = max(len(lc), len(rc))
        h = 56 + n * PITCH
        x0 = 700 if not lc else PX0               # gói chỉ có use case nội bộ thì thu về cột phải
        s.rect(x0, y, PX1 - x0, h, PK[key][0], PK[key][1], 1.6, 16)
        s.text(x0 + 16, y + 32, title, 24, 800, PK[key][1], 'start')
        for items, x, w in ((lc, LX, LW), (rc, RXc, RW)):
            for i, (k, t, st) in enumerate(items):
                U[k] = uc(s, x, y + 46 + i * PITCH, w, t, PK[key][1], st)
        y += h + 18
    PB = y - 18                                   # đáy gói cuối
    ymid = lambda *ks: sum(U[k]['y'] for k in ks) / len(ks)

    # Tác nhân trái
    ax = 100
    A = {}
    A['vl'] = actor(s, ax, ymid('A1', 'B1') - 40, 'Khách vãng lai')
    A['ncc'] = actor(s, ax, ymid('B2', 'C3') - 40, 'Nhà cung cấp')
    A['si'] = actor(s, ax, ymid('C3', 'C1') - 30, 'Khách sỉ')
    A['le'] = actor(s, ax, ymid('C2', 'D2') - 10, 'Khách lẻ')
    for a, ks in [('vl', ['A1', 'B1']), ('ncc', ['B2', 'B3', 'C5', 'C3']), ('si', ['C3']),
                  ('le', ['C1', 'C2', 'D2', 'D1', 'D5'])]:
        for k in ks:
            assoc(s, A[a]['R'], U[k]['L'])
    # Tổng quát hóa: khách lẻ, khách sỉ -> khách vãng lai (mỗi mũi tên một đường riêng)
    for a, gx, ty in [('si', 26, 20), ('le', 14, 52)]:
        (x0, y0), (x1, y1) = A[a]['L'], A['vl']['L']
        poly(s, [(x0, y0), (gx, y0), (gx, y1 - 30 + ty), (x1 + 4, y1 - 30 + ty)], 'tri')

    # Khung nhân sự nội bộ, 6 vai trò; quan hệ chung nối từ biên khung tới A2
    FX0, FY0 = 1126, U['B5']['y'] - 92
    rx = 1252
    roles = [('sup', 'Hỗ trợ vùng', ['B5']), ('src', 'Nhân viên thu mua', ['C9', 'C6']),
             ('wh', 'Nhân viên kho', ['C6', 'C7', 'C8', 'D3']), ('ops', 'Nhân viên vận hành', ['D4', 'E1']),
             ('mod', 'Kiểm duyệt viên', ['B4', 'D6', 'E2']), ('own', 'Quản trị viên', ['E3'])]
    R = {}
    frame_at = len(s.parts)          # khung nền vẽ dưới các tác nhân
    for k, name, ks in roles:
        yy = ymid(*ks) - 40
        if k == 'sup':
            yy = U['B5']['y'] - 30
        if k == 'own':
            yy = U['E3']['y'] - 28
        R[k] = actor(s, rx, yy, name)
        for u in ks:
            assoc(s, R[k]['L'], U[u]['R'])
    FY1 = U['E3']['y'] + 112
    s.rect(FX0, FY0, W - 6 - FX0, FY1 - FY0, '#f3f8f5', '#12351f', 1.6, 16)
    s.parts.insert(frame_at, s.parts.pop())
    s.text((FX0 + W - 6) / 2, FY0 + 28, 'Nhân sự nội bộ', 22, 800, '#12351f')
    assoc(s, (FX0 + 60, FY0), (FX0 + 60, U['A2']['y']))
    assoc(s, (FX0 + 60, U['A2']['y']), U['A2']['R'])

    # Tác nhân hệ thống ở góc dưới trái; mỗi đường đi riêng trong khe giữa hai cột
    S = {'hd': sysactor(s, 430, U['E1']['y'] - 42, 'Dịch vụ HĐĐT', w=230),
         'tt': sysactor(s, 430, U['D6']['y'] - 42, 'Cổng thanh toán', w=230),
         '3pl': sysactor(s, 430, U['E3']['y'] - 42, 'Đơn vị vận chuyển', design=True, w=230)}
    chan = [('hd', 'D1', 652, 0, 'L', 'hóa đơn'), ('tt', 'D2', 664, -16, 'L', 'hoàn tiền'),
            ('tt', 'C1', 676, 16, 'L', 'thanh toán'), ('3pl', 'D3', 690, 0, 'R', 'vận đơn')]
    for a, k, cxx, dy, side, lab in chan:
        des = a == '3pl'
        rx_, ry = S[a]['R']
        ux = U[k]['R'][0] if side == 'L' else U[k]['L'][0]
        poly(s, [(ux, U[k]['y']), (cxx, U[k]['y']), (cxx, ry + dy), (rx_, ry + dy)], 'open',
             '7 5' if des else None, GREY if des else WIRE)
        s.label((rx_ + cxx) / 2 + 1, ry + dy + (28 if dy > 0 else 0), lab, cxx - rx_ - 8, size=20, pos='above',
                color=GREY if des else '#33413a')
    s.h = int(max(PB, FY1) + 16)
    leg = ''.join('<span><i class="sw" style="background:%s;border-color:%s;border-width:1.5px"></i>%s</span>'
                  % (PK[k][0], PK[k][1], t) for k, t in
                  [('A', 'Nền tảng chung'), ('B', 'Nguồn cung'), ('C', 'Giao dịch'), ('D', 'Sau bán'), ('E', 'Vận hành')]) + LEG_UC + \
        '<span><svg width="40" height="28"><rect x="2" y="3" width="36" height="22" rx="4" fill="#f3f8f5" stroke="#12351f" stroke-width="1.5"/></svg>Nối từ biên khung: áp cho mọi vai trò</span>' +         '<span><svg width="60" height="16"><line x1="2" y1="8" x2="54" y2="8" stroke="#44524b" stroke-width="2"/><path d="M47,2 L57,8 L47,14" fill="none" stroke="#44524b" stroke-width="1.8"/></svg>Use case gọi hệ thống bên ngoài (mũi tên chỉ về hệ thống, nhãn ghi nội dung gọi)</span>'
    io.open(os.path.join(OUT, 'usecase-overview.html'), 'w', encoding='utf-8').write(page(
        '', '', finish(s), leg, 'Mã UC ghi cho ba use case đặc tả ngay trong chương; đặc tả đủ 40 use case ở Phụ lục M.'))


# ============================== CHI TIẾT ==============================
def detail(fname, color, mains, sides, deps, left, right, gens=(), note=''):
    """mains: [(id, chữ, kiểu)] theo hàng; sides: {id: (hàng, chữ, kiểu)};
    deps: [(từ, tới, loại)]; left/right: [(khóa, tên, [id], hệ thống?, hàng đặt, chưa hiện thực?)]."""
    MX, MW, SX, SW = 250, 420, 772, 326
    s = detail.s
    U = {}
    for r, (k, t, st) in enumerate(mains):
        U[k] = uc(s, MX, 16 + r * PITCH, MW, t, color, st)
    for k, (r, t, st) in sides.items():
        U[k] = uc(s, SX, 16 + r * PITCH, SW, t, '#55635c', st)
    for a, b, kind, *des in deps:
        (xa, ya), (xb, yb) = (U[a]['R'], U[b]['L']) if U[a]['R'][0] < U[b]['L'][0] else (U[a]['L'], U[b]['R'])
        mid = (xa + xb) / 2
        # đầu mũi tên tách khỏi đường nối tác nhân bên phải
        if any(b in ks for _, _, ks, *_ in right):
            xb, yb = xb - 5, yb + 15
        dep(s, [(xa, ya), (xb, yb)] if ya == yb else [(xa, ya), (mid, ya), (mid, yb), (xb, yb)], kind, bool(des and des[0]))
    A = {}
    for side, lst in (('L', left), ('R', right)):
        for k, name, ks, sysf, row, des in lst:
            cx = 116 if side == 'L' else (1222 if sysf else 1236)
            yy = 16 + row * PITCH
            A[k] = (sysactor(s, cx, yy, name, des, w=226) if sysf else actor(s, cx, yy, name))
            for u in ks:
                p = A[k]['R'] if side == 'L' else A[k]['L']
                q = U[u]['L'] if side == 'L' else U[u]['R']
                assoc(s, p, q, design=des)
    for child, parent, gx in gens:
        (x0, y0), (x1, y1) = A[child]['L'], A[parent]['Lb']
        poly(s, [(x0, y0), (gx, y0), (gx, y1), (x1, y1)], 'tri')
    leg = LEG_UC + LEG_DEP
    io.open(os.path.join(OUT, fname), 'w', encoding='utf-8').write(page('', '', finish(s), leg, note))


def run_detail(fname, rows, *a, **kw):
    detail.s = Svg(W, 40 + rows * PITCH)
    detail(fname, *a, **kw)


def n(code):
    """Một use case trên sơ đồ: mã và tên lấy từ danh mục."""
    u = cat.UC[code]
    return (code, 'UC-%s %s' % (code, u['name']), 'b' if u['axis'] else 'n')


def d(key, text):
    return (key, text, 'd')


def actor_row(key, name, ids, row, system=False, design=False):
    return (key, name, ids, system, row, design)


def retail():
    mains = [n(c) for c in ('A1', 'A2', 'B1', 'B2', 'B3', 'B5', 'A6', 'A3', 'A4', 'A5', 'C1', 'C4', 'C3', 'C5',
                            'C6', 'D5', 'D6')]
    sides = {'su': (13, 'Xác thực nâng bằng OTP', 'n')}
    left = [actor_row('vl', 'Khách vãng lai', ['A1', 'A2', 'B1', 'B2', 'B3', 'B5', 'A6'], 2.6),
            actor_row('le', 'Khách lẻ', ['A3', 'A4', 'A5', 'C1', 'C4', 'C3', 'C5', 'C6', 'D5', 'D6'], 11.4)]
    right = [actor_row('tt', 'Cổng thanh toán', ['C4'], 10.4, True),
             actor_row('hd', 'Dịch vụ HĐĐT', ['D6'], 15.4, True)]
    run_detail('usecase-nguoi-mua-le.html', 17.2, PK['C'][1], mains, sides, [('su', 'C4', 'extend')], left, right,
               gens=[('le', 'vl', 20)], note='Xác thực nâng chỉ xảy ra khi đơn từ 2.000.000 đ.')


def supplier():
    mains = [n(c) for c in ('B9', 'B6', 'B7', 'B8', 'C13', 'C8', 'C9', 'C10', 'C11')]
    mains += [d('x1', 'Xác minh danh tính (eKYC)'), d('x2', 'Khai báo loại người bán')]
    sides = {'s6': (1, 'UC-B4 Duyệt sản phẩm và lô', 'n'), 's9': (0, 'UC-B10 Duyệt chứng nhận', 'n')}
    ids = ['B9', 'B6', 'B7', 'B8', 'C13', 'C8', 'C9', 'C10', 'C11', 'x1', 'x2']
    left = [actor_row('ncc', 'Nhà cung cấp', ids, 4.6)]
    right = [actor_row('mod', 'Kiểm duyệt viên', ['s9', 's6'], 0.1),
             actor_row('src', 'Nhân viên thu mua', ['C13'], 3.6),
             actor_row('si', 'Khách sỉ', ['C8', 'C9', 'C10'], 6.0)]
    run_detail('usecase-nha-ban.html', 11.4, PK['B'][1], mains, sides, [], left, right,
               note='Nhà cung cấp gửi, kiểm duyệt viên duyệt rồi mới hiển thị công khai.')


def wholesale():
    mains = [n(c) for c in ('C7', 'C8', 'C9', 'C10')] + [d('x1', 'Nộp hồ sơ doanh nghiệp')]
    sides = {'s9': (2, 'Ký bằng mã OTP', 'n'), 's10': (4, 'Xác thực nâng bằng OTP', 'n')}
    deps = [('C9', 's9', 'include'), ('C10', 's10', 'include')]
    left = [actor_row('si', 'Khách sỉ', ['C7', 'C9', 'C10', 'x1'], 1.6)]
    right = [actor_row('ncc', 'Nhà cung cấp', ['C8'], 0.4),
             actor_row('tt', 'Cổng thanh toán', ['C10'], 2.75, True)]
    run_detail('usecase-nguoi-mua-si.html', 5.9, PK['A'][1], mains, sides, deps, left, right,
               note='Nhà cung cấp cũng tham gia ký (UC-C9) và giao hàng (UC-C10).')


def internal_supply():
    mains = [n('C12'), d('x2', 'Xem dự báo giá')] + [n(c) for c in ('C14', 'E1', 'D1', 'D2')]
    mains += [d('x1', 'Đóng gói, in tem QR và nhãn')]
    left = [actor_row('src', 'Nhân viên thu mua', ['C12', 'x2'], 0.1),
            actor_row('wh', 'Nhân viên kho', ['C14', 'E1', 'D1', 'D2', 'x1'], 3.7)]
    right = [actor_row('ncc', 'Nhà cung cấp', ['C12', 'C14'], 0.3)]
    run_detail('usecase-noibo-nguonhang.html', 7.4, PK['E'][1], mains, {}, [], left, right,
               note='Chiều nhận đơn thu mua của nhà cung cấp là UC-C13.')


def internal_ops():
    mains = [n('B4'), n('B10'), d('x1', 'Xử lý vi phạm theo luật ngưỡng')]
    mains += [n(c) for c in ('D1', 'D3', 'D4', 'E2', 'E3', 'E4', 'B11')] + [d('x2', 'Xem nhật ký thao tác')]
    left = [actor_row('mod', 'Kiểm duyệt viên', ['B4', 'B10', 'x1'], 0.5),
            actor_row('ops', 'Nhân viên vận hành', ['D1', 'D3', 'D4', 'E2'], 4.0),
            actor_row('own', 'Quản trị viên', ['E3', 'E4', 'B11', 'x2'], 8.0)]
    right = [actor_row('tt', 'Cổng thanh toán', ['D4'], 4.9, True)]
    run_detail('usecase-noibo-vanhanh.html', 11.4, PK['D'][1], mains, {}, [], left, right)


# ============================== PHỤ LỤC M ==============================
DETAILS = [
    ('usecase-nguoi-mua-le', 'Use case của khách vãng lai và khách lẻ'),
    ('usecase-nha-ban', 'Use case của nhà cung cấp'),
    ('usecase-nguoi-mua-si', 'Use case của khách sỉ'),
    ('usecase-noibo-nguonhang', 'Use case của nhân viên thu mua và nhân viên kho'),
    ('usecase-noibo-vanhanh', 'Use case của kiểm duyệt viên, nhân viên vận hành và quản trị viên'),
]


def spec_row(u):
    head = r'\textbf{UC-%s. %s} \newline \textit{%s} \newline FR%s \newline %s' % (
        u['code'], u['name'], u['actor'], ', FR'.join(u['fr']), u['scope'])
    if len(u['steps']) == 1:
        flow = u['steps'][0]
    else:
        flow = r' \newline '.join('%d. %s' % (i, x) for i, x in enumerate(u['steps'], 1))
    cond = r'\emph{Trước:} ' + u['pre']
    if u['alt']:
        cond += r' \newline \emph{Lưu ý:} ' + u['alt']
    return '%s & %s & %s \\\\\n\\midrule' % (head, flow, cond)


def appendix():
    total = cat.check()
    L = [r'% Phụ lục M — use case (sinh bởi tools/diagrams/gen_usecase.py từ uc_catalog.py, không sửa tay).', '',
         r'\section*{Phụ lục M. Use case chi tiết}', r'\label{apdx:usecase}',
         r'\addcontentsline{toc}{section}{Phụ lục M. Use case chi tiết}', '',
         r'Sơ đồ tổng quan ở Hình~\ref{fig:usecase-overview} chỉ vẽ những việc chính. Phụ lục này vẽ riêng cho từng nhóm người dùng (mục M.1) rồi mô tả ngắn cả %d use case nằm trong phạm vi hiện thực (mục M.2); mỗi bảng ghi rõ use case nào mới hiện thực tối giản hoặc bản giả lập. Chức năng nào chưa có màn hình thì được vẽ viền đứt trên sitemap (Hình~\ref{fig:sitemap}). Trong sơ đồ, use case viền đậm nằm trên trục bán lẻ; use case xám nét đứt đã thiết kế nhưng chưa hiện thực và không có bảng mô tả.' % total,
         '', r'\subsection*{M.1. Sơ đồ theo nhóm người dùng}', '']
    for name, caption in DETAILS:
        L += [r'\begin{figure}[H]', r'\centering',
              r'\includegraphics[width=\textwidth,height=0.88\textheight,keepaspectratio]{image/comparison/%s.png}' % name,
              r'\caption{%s}' % caption, r'\label{fig:%s}' % name, r'\end{figure}', '']
    L += [r'\clearpage', r'\subsection*{M.2. Mô tả use case}', '']
    head = r'\textbf{Use case} & \textbf{Luồng chính} & \textbf{Điều kiện, lưu ý} \\'
    for i, (title, items) in enumerate(cat.GROUPS, 1):
        L += [r'\begingroup', r'\tblsetup\footnotesize\setstretch{1}\setlength{\tabcolsep}{4pt}',
              r'\begin{longtable}{L{3.80cm} L{6.40cm} L{4.40cm}}',
              r'\caption{Use case nhóm %s}' % (title[0].lower() + title[1:]), r'\label{tab:uc-pl-%d} \\' % i,
              r'\toprule', r'\rowcolor{tblheadbg}', head, r'\midrule', r'\endfirsthead',
              r'\toprule', r'\rowcolor{tblheadbg}', head, r'\midrule', r'\endhead', r'\bottomrule', r'\endfoot']
        L += [spec_row(u) for u in items]
        L += [r'\end{longtable}', r'\endgroup', '']
    io.open(os.path.join(OUT, '..', '..', 'backmatter', 'phuluc-usecase.tex'), 'w', encoding='utf-8',
            newline='\n').write('\n'.join(L))
    print('ok phuluc-usecase.tex: %d use case' % total)


overview()
supplier()
retail()
wholesale()
internal_supply()
internal_ops()
appendix()
print('ok')
