# -*- coding: utf-8 -*-
# Sinh ba hình của mục Thiết kế mô-đun AI (Ch.5) vào tools/design/: luồng năm bước có vòng phản hồi,
# sản phẩm tương tự và tìm kiếm khi có / không có dịch vụ AI. Chụp PNG: node tools/render-comparison-tables.js <tệp>.html
import io, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from svgkit import Svg, page, wrap

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'design')
INK = '#16241e'
LINE = '#44524b'
GREY = '#8a948f'
FB = '#6b4fa0'          # màu vòng phản hồi
W = 1340                 # bằng bề rộng khung .stage nên tỉ lệ ~1: chữ 23 ≈ 7,3pt khi in
FS = 23                  # cỡ chữ nội dung
D = '*'                  # tiền tố đánh dấu ô / mũi tên chưa hiện thực


def text_h(txt, w, size=FS, weight=400, pad=14):
    return len(wrap(txt, w - 2 * pad, size, weight=weight)) * size * 1.18 + 6


def write(name, svg, legend, note=''):
    io.open(os.path.join(OUT, name), 'w', encoding='utf-8').write(page('', '', svg, legend, note))


def sw(fill, stroke, label, dash=False):
    return ('<span><i class="sw" style="background:%s;border-color:%s%s"></i>%s</span>'
            % (fill, stroke, ';border-style:dashed' if dash else '', label))


# ---------------------------------------------------------------- Hình 1: luồng năm bước + vòng phản hồi
STEPS = [
    ('1. Thu thập', ('#eef4fb', '#1a5fa8')),
    ('2. Tiền xử lý', ('#eaf7ef', '#1f8a4c')),
    ('3. Tính và suy luận', ('#fdf1dc', '#c98a1a')),
    ('4. Phục vụ kết quả', ('#fbe9e9', '#b5372f')),
    ('5. Vòng phản hồi', ('#f1eef8', FB)),
]
# mỗi tính năng: năm ô của bước 1–5, rồi ba nhãn phản hồi quay về bước 1, 2, 3 ("tín hiệu → sửa gì")
ROWS = [
    ('Tìm kiếm ngữ nghĩa (FR12.3)', [
        'Sản phẩm được duyệt hoặc sửa; câu tìm của khách; bộ câu gán nhãn',
        'Ghép tên, danh mục, vùng trồng, chứng nhận, mô tả; chuẩn hóa tiếng Việt',
        'BGE-M3 tính vector khi sản phẩm đổi, nhúng câu tìm trực tuyến; hợp nhất bằng RRF',
        'Danh sách sản phẩm xếp hạng cho ô tìm kiếm và trang kết quả',
        'Nhật ký truy vấn ẩn danh (câu đã chuẩn hóa, số kết quả); kết quả bộ đo'], [
        'Câu mới gán nhãn → bổ sung tập đánh giá',
        'Câu lặp lại mà ít kết quả → tự bổ sung khái niệm vào từ điển',
        'Kết quả lệch, ít kết quả → chỉnh ngưỡng cosine, trọng số hợp nhất']),
    ('Sản phẩm tương tự (FR12.1)', [
        'Sản phẩm đang xem; vector dùng chung với tìm kiếm; tập gán nhãn tay',
        'Cùng văn bản nhúng với tìm kiếm (tên, danh mục, vùng trồng, chứng nhận, mô tả)',
        'Láng giềng gần nhất theo cosine; bỏ chính nó, lọc còn hàng; thiếu thì bù cùng danh mục',
        'Tối đa 5 sản phẩm ở trang chi tiết sản phẩm',
        'Nhãn gán tay theo từng sản phẩm; kết quả đo Precision@k'], [
        'Cặp gợi ý sai → sửa nhãn, bổ sung tập gán nhãn',
        'Gợi ý lệch nghĩa → đổi các trường ghép vào văn bản nhúng',
        'Thiếu hoặc thừa gợi ý → chỉnh ngưỡng cosine, luật bù']),
    ('Dự báo giá (FR12.2)', [
        'Giá nhà sản xuất theo tháng của FAOSTAT, bốn mặt hàng',
        'Nối chuỗi tại điểm gãy giá; chia train, validation, test theo thời gian',
        'SARIMA, Prophet, LightGBM so với seasonal naive; chạy lại theo lô',
        D + 'Giá dự báo kèm khoảng 80% cho nhân viên thu mua (hướng phát triển); hiện xuất tệp kết quả',
        'Sai số trên khúc validation sau mỗi lần chạy lại'], [
        D + 'Giá thu mua thực tế → nối vào chuỗi (hướng phát triển)',
        'Sai số tăng vọt → kiểm tra điểm gãy, cách nối chuỗi',
        'MAPE validation xấu đi → chọn lại bậc, tham số, mô hình']),
]


def ai_flow():
    X0, GAP = 10, 20
    CW = (W - 2 * X0 - 4 * GAP) / 5
    cx = [X0 + i * (CW + GAP) for i in range(5)]
    s = Svg(W, 10)
    y = 12
    HH = 72
    for i, (name, (fill, stroke)) in enumerate(STEPS):
        s.box(cx[i], y, CW, HH, [(name, 24, 800, INK, False)], fill=fill, stroke=stroke, sw=2.5)
        if i:
            s.arrow([(cx[i] - GAP + 3, y + HH / 2), (cx[i] - 3, y + HH / 2)], color=LINE)
    y += HH + 22
    AX = 22                      # vị trí mũi tên phản hồi tính từ mép trái cột
    for name, cells, back in ROWS:
        s.rect(X0, y, W - 2 * X0, 40, fill='#f6f7f6', stroke='#c7d1cb', sw=1.5, rx=8)
        s.text(X0 + 16, y + 28, name, 24, 800, INK, 'start')
        y += 50
        RH = max(text_h(t.lstrip(D), CW) for t in cells) + 18
        for i, raw in enumerate(cells):
            design = raw.startswith(D)
            txt = raw.lstrip(D)
            if design:
                s.box(cx[i], y, CW, RH, [(txt, FS, 400, '#5f6a64', False)], fill='#f6f7f6', stroke=GREY, sw=2, dash='7 5')
            else:
                s.box(cx[i], y, CW, RH, [(txt, FS, 400, INK, False)], fill='#ffffff', stroke=STEPS[i][1][1], sw=2.2)
            if i:
                dashed = design or cells[i - 1].startswith(D)
                s.arrow([(cx[i] - GAP + 3, y + RH / 2), (cx[i] - 3, y + RH / 2)], color=GREY if dashed else LINE,
                        dash='6 5' if dashed else None)
        bottom = y + RH
        LW = CW - AX - 12
        LH = max(text_h(t.lstrip(D), LW, pad=0) for t in back) + 14
        yl = bottom + LH + 12
        x5 = cx[4] + CW / 2
        order = sorted(range(3), key=lambda i: not back[i].startswith(D))   # vẽ nét đứt trước, nét liền đè lên
        for i in order:
            design = back[i].startswith(D)
            xa = cx[i] + AX
            s.arrow([(x5, bottom + 3), (x5, yl), (xa, yl), (xa, bottom + 5)], color=GREY if design else FB,
                    sw=2.6, dash='8 6' if design else None)
            s.block(xa + 8, bottom + 6, LW + 8, [(back[i].lstrip(D), FS, 400, '#5f6a64' if design else FB, False)],
                    anchor='start', pad=4, gap=0)
        y = yl + 26
    s.h = int(y - 8)
    legend = (sw('#fff', '#1a5fa8', 'Có trong hệ thống') + sw('#f6f7f6', GREY, 'Hướng phát triển', True)
              + '<span><i class="ln" style="border-color:%s"></i>Phản hồi quay về bước 1, 2, 3: tín hiệu → điều chỉnh</span>' % FB)
    write('ai-luong-du-lieu.html', s.svg(), legend)


# ---------------------------------------------------------------- Hình 2, 3: có AI / không có AI
COMMON = ('#ffffff', LINE)
AI = ('#eaf7ef', '#1f8a4c')
NOAI = ('#fdf1dc', '#c98a1a')
DEC = ('#eef4fb', '#1a5fa8')


class Flow:
    """Lưới năm cột; ô định vị theo (cột, tâm y), trả về khung để nối mũi tên."""

    def __init__(self):
        self.X0, self.GAP = 10, 34
        self.CW = (W - 2 * self.X0 - 4 * self.GAP) / 5
        self.s = Svg(W, 10)

    def col(self, i):
        return self.X0 + i * (self.CW + self.GAP)

    def box(self, c, cy, txt, kind, span=1, h=None, bold=None):
        x, w = self.col(c), self.CW * span + self.GAP * (span - 1)
        lines = ([(bold, FS, 800, INK, False)] if bold else []) + [(txt, FS, 400, INK, False)]
        if h is None:
            h = sum(text_h(t, w, weight=wt) for (t, _, wt, _, _) in lines) + 16
        fill, stroke = kind
        self.s.box(x, cy - h / 2, w, h, lines, fill=fill, stroke=stroke, sw=2.4)
        return dict(l=x, r=x + w, t=cy - h / 2, b=cy + h / 2, cx=x + w / 2, cy=cy)

    def diamond(self, c, cy, txt, h=230):
        x, w = self.col(c), self.CW
        fill, stroke = DEC
        self.s.add('<polygon points="%g,%g %g,%g %g,%g %g,%g" fill="%s" stroke="%s" stroke-width="2.4"/>'
                   % (x + w / 2, cy - h / 2, x + w, cy, x + w / 2, cy + h / 2, x, cy, fill, stroke))
        tw = w * 0.5
        th = text_h(txt, tw, pad=0)
        self.s.block(x + (w - tw) / 2, cy - th / 2 - 4, tw, [(txt, FS, 600, INK, False)], pad=0, gap=0)
        return dict(l=x, r=x + w, t=cy - h / 2, b=cy + h / 2, cx=x + w / 2, cy=cy)

    def tag(self, x, y, txt, color, anchor='start'):
        self.s.text(x, y, txt, FS, 700, color, anchor, italic=True)

    def arrow(self, pts, color=LINE):
        self.s.arrow(pts, color=color, sw=2.4)


def similar_flow():
    f = Flow()
    yA, yB = 120, 380
    ym = (yA + yB) / 2
    start = f.box(0, ym, 'Khách mở trang chi tiết của một sản phẩm', COMMON)
    dec = f.diamond(1, ym, 'Sản phẩm đã có vector trong chỉ mục?', h=215)
    a1 = f.box(2, yA, 'Lấy láng giềng theo cosine, từ ngưỡng 0,5 trở lên, xếp từ gần nhất', AI, bold='Có AI')
    a2 = f.box(3, yA, 'Bỏ chính sản phẩm đang xem, lọc còn hàng, lấy tối đa 5', AI)
    b1 = f.box(2, yB, 'Lấy sản phẩm đã duyệt cùng danh mục lá, theo thứ tự lưu', NOAI, bold='Không có AI')
    b2 = f.box(3, yB, 'Bỏ sản phẩm đang xem và sản phẩm đã chọn; lọc còn hàng', NOAI)
    out = f.box(4, ym, 'Tối đa 5 thẻ sản phẩm tương tự ở trang chi tiết', COMMON)
    f.arrow([(start['r'] + 2, ym), (dec['l'] - 3, ym)])
    f.arrow([(dec['cx'], dec['t']), (dec['cx'], yA), (a1['l'] - 3, yA)], AI[1])
    f.tag(dec['cx'] + 24, yA - 10, 'có', AI[1])
    f.arrow([(dec['cx'], dec['b']), (dec['cx'], yB), (b1['l'] - 3, yB)], NOAI[1])
    f.tag(dec['cx'] + 24, yB - 10, 'không', NOAI[1])
    f.arrow([(a1['r'] + 2, yA), (a2['l'] - 3, yA)], AI[1])
    f.arrow([(b1['r'] + 2, yB), (b2['l'] - 3, yB)], NOAI[1])
    f.arrow([(a2['r'] + 2, yA), (out['cx'], yA), (out['cx'], out['t'] - 3)], AI[1])
    f.tag(a2['r'] + 8, yA - 10, 'đủ 5', AI[1])
    f.arrow([(b2['r'] + 2, yB), (out['cx'], yB), (out['cx'], out['b'] + 3)], NOAI[1])
    # chưa đủ 5 gợi ý: bù bằng nhánh cùng danh mục
    yg = ym + 10
    f.arrow([(a2['cx'], a2['b'] + 2), (a2['cx'], yg), (b1['cx'], yg), (b1['cx'], b1['t'] - 3)], NOAI[1])
    f.tag(a2['cx'] - 12, yg - 10, 'chưa đủ 5: bù', NOAI[1], anchor='end')
    f.s.h = int(max(b1['b'], b2['b']) + 20)
    legend = (sw(*AI, label='Khi có AI (vector BGE-M3)') + sw(*NOAI, label='Đường lùi cùng danh mục')
              + sw(*DEC, label='Điểm rẽ nhánh'))
    write('ai-tuong-tu-hai-che-do.html', f.s.svg(), legend)


def search_flow():
    f = Flow()
    yK, yA, yB = 78, 320, 610
    ym = (yK + yB) / 2
    start = f.box(0, ym, 'Câu tìm của khách: chữ thường, tách từ; bỏ dấu khi khách gõ không dấu', COMMON)
    kw = f.box(1, yK, 'Khớp theo từ ở tên, rồi danh mục, rồi mô tả; chỉ giữ tầng tốt nhất có kết quả', COMMON,
               span=2, bold='Nhánh từ khóa')
    dec = f.diamond(1, yA, 'Chỉ mục vector sẵn sàng, dịch vụ AI phản hồi?', h=250)
    a = f.box(2, yA, 'BGE-M3 nhúng câu tìm, lấy sản phẩm có cosine từ 0,45; trộn từ điển khái niệm với nửa trọng số',
              AI, bold='Ngữ nghĩa, có AI')
    b = f.box(2, yB, 'Chỉ dùng từ điển khái niệm: câu chứa khóa → sản phẩm thuộc danh mục, tên, chứng nhận đã gán',
              NOAI, bold='Ngữ nghĩa, không AI')
    rrf = f.box(3, ym, 'Hợp nhất hai nhánh bằng RRF; khớp chỉ ở mô tả tính nửa trọng số', COMMON, bold='Hợp nhất')
    out = f.box(4, ym, 'Cả hai nhánh rỗng thì khớp gần đúng (sai 1–2 ký tự); lọc, phân trang giữ thứ tự', COMMON,
                bold='Kết quả')
    xs = start['r'] + 14
    f.arrow([(start['r'] + 2, ym), (xs, ym), (xs, yK), (kw['l'] - 3, yK)])
    f.arrow([(xs, ym), (xs, yA), (dec['l'] - 3, yA)])
    f.arrow([(dec['r'] + 2, yA), (a['l'] - 3, yA)], AI[1])
    f.tag(dec['r'] - 6, yA - 14, 'có', AI[1])
    f.arrow([(dec['cx'], dec['b']), (dec['cx'], yB), (b['l'] - 3, yB)], NOAI[1])
    f.tag(dec['cx'] + 10, dec['b'] + 30, 'không', NOAI[1])
    xj = rrf['l'] - 16
    f.arrow([(kw['r'] + 2, yK), (xj, yK), (xj, rrf['t'] + 24), (rrf['l'] - 3, rrf['t'] + 24)])
    f.arrow([(a['r'] + 2, yA), (rrf['l'] - 3, yA)], AI[1])
    f.arrow([(b['r'] + 2, yB), (xj, yB), (xj, rrf['b'] - 24), (rrf['l'] - 3, rrf['b'] - 24)], NOAI[1])
    f.arrow([(rrf['r'] + 2, ym), (out['l'] - 3, ym)])
    f.s.h = int(b['b'] + 20)
    legend = (sw(*COMMON, label='Dùng chung hai chế độ') + sw(*AI, label='Khi có AI')
              + sw(*NOAI, label='Đường lùi khi không có AI') + sw(*DEC, label='Điểm rẽ nhánh'))
    write('ai-tim-kiem-hai-che-do.html', f.s.svg(), legend)


ai_flow()
similar_flow()
search_flow()
print('ok')
