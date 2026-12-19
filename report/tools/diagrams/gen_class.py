# -*- coding: utf-8 -*-
# Sinh sơ đồ lớp vào tools/design/: lớp miền trục bán lẻ (class-mien, bám schema.dbml),
# tìm kiếm (class-tim-kiem) và tài khoản (class-tai-khoan, bám apps/api/src)
import io, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from svgkit import Svg, page, BLK, wrap, FONT

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'design')
W = 1340
INK, MUTED, ARR, GREY = '#16241e', '#4d5c55', '#44524b', '#8a948f'
DES = ('#f6f7f6', '#8a948f')
BW, PX, GAPY, X0, Y0 = 270, 352, 54, 10, 14
LH = 25
MOD = {'supplier': 'cung', 'catalog': 'cung', 'inventory': 'cung', 'retail': 'gd', 'payment': 'gd',
       'fulfillment': 'sau', 'engagement': 'sau'}

# tên lớp: (mô-đun, (cột, hàng), [thuộc tính], [phương thức])
CLS = {
    'Certification': ('supplier', (0, 0), ['type: CertType', 'expiryDate: Date', 'approvalStatus'],
                      ['isValidAt(d): bool', 'renew(): Certification']),
    'Supplier': ('supplier', (1, 0), ['displayName', 'taxType: SellerTaxType', 'status'],
                 ['approve()', 'suspend(reason)']),
    'Product': ('catalog', (2, 0), ['name', 'unit', 'categoryId', 'status'],
                ['submitForReview()', 'approve()']),
    'Listing': ('retail', (3, 0), ['saleUnit', 'unitPrice: Money', 'status'],
                ['setPrice(p)', 'pause()']),
    'FarmingLog': ('catalog', (1, 1), ['activityDate: Date', 'activity', 'publishedAt'],
                   ['publish()', 'correct(): FarmingLog']),
    'Batch': ('catalog', (2, 1), ['batchCode', 'bestBefore: Date', 'qrToken', 'recalledAt'],
              ['approve(): QrToken', 'recall(reason)']),
    'CartItem': ('retail', (3, 1), ['quantity: Decimal'], ['changeQty(q)']),
    'Reservation': ('inventory', (1, 2), ['quantity: Decimal', 'status', 'expiresAt'],
                    ['consume()', 'release()']),
    'StockHolding': ('inventory', (2, 2), ['ownerType', 'qtyOnHand', 'qtyReserved', 'isLocked'],
                     ['reserve(q): Reservation', 'lock()']),
    'Cart': ('retail', (3, 2), [], ['add(listing, q)', 'checkout(): Order']),
    'StockMovement': ('inventory', (1, 3), ['movementType', 'quantity', 'source'], ['«chỉ thêm, không sửa»']),
    'OrderItem': ('retail', (2, 3), ['quantity', 'unitPrice: Money', 'batchId', 'holdingId'], []),
    'Review': ('engagement', (3, 3), ['rating: 1..5', 'status'], ['flag()', 'publish()', 'hide()']),
    'Payment': ('payment', (2, 5), ['method', 'amount: Money', 'status'],
                ['applyResult(r)', 'refund(amount)']),
    'Order': ('retail', (2, 4), ['orderCode', 'status: OrderStatus', 'deliverySlot', 'total: Money'],
              ['place()', 'advance(to)', 'cancel()', 'complete()']),
    'Shipment': ('fulfillment', (3, 4), ['carrierOrderCode', 'slot', 'status'], ['applyCarrierEvent(e)']),
    'ReturnRequest': ('fulfillment', (1, 4), ['requestType', 'claimDeadline', 'decision'],
                      ['decide(d)', 'escalate()']),
}
# (lớp nguồn, lớp đích, kiểu, bội số phía nguồn, bội số phía đích); kiểu: comp | assoc | ref (xuyên mô-đun)
REL = [
    ('Supplier', 'Certification', 'comp', '1', '0..*'),
    ('Supplier', 'Product', 'ref', '1', '0..*'),
    ('Product', 'Listing', 'ref', '1', '0..*'),
    ('Product', 'Batch', 'assoc', '1', '0..*'),
    ('Batch', 'FarmingLog', 'comp', '1', '1..*'),
    ('Batch', 'StockHolding', 'ref', '1', '1..*'),
    ('Listing', 'CartItem', 'assoc', '1', '0..*'),
    ('Cart', 'CartItem', 'comp', '1', '0..*'),
    ('StockHolding', 'Reservation', 'comp', '1', '0..*'),
    ('StockHolding', 'StockMovement', 'comp', '1', '0..*'),
    ('StockHolding', 'OrderItem', 'ref', '1', '0..*'),
    ('Order', 'OrderItem', 'comp', '1', '1..*'),
    ('OrderItem', 'Review', 'ref', '1', '0..1'),
    ('Order', 'Payment', 'ref', '1', '0..*'),
    ('Order', 'Shipment', 'ref', '1', '0..1'),
    ('Order', 'ReturnRequest', 'ref', '1', '0..*'),
]




class Diagram:
    """cls: {tên: (dòng phụ, (cột, hàng), [thuộc tính], [phương thức], khối màu, thiết kế?)};
    rel: [(nguồn, đích, kiểu, bội số nguồn, bội số đích)], kiểu: comp | assoc | ref | inh | dep."""

    def __init__(self, cls, rel, bw=BW, px=PX):
        self.cls, self.rel, self.bw, self.px = cls, rel, bw, px
        self.lines = {c: ([ln for t in v[2] for ln in wrap(t, bw - 24, 22)], [ln for t in v[3] for ln in wrap(t, bw - 24, 22)])
                      for c, v in cls.items()}
        rowh = {}
        for c, v in cls.items():
            rowh[v[1][1]] = max(rowh.get(v[1][1], 0), self.height(c))
        self.rowy, y = {}, Y0
        for r in sorted(rowh):
            self.rowy[r] = y
            y += rowh[r] + GAPY
        self.H = int(y)

    def height(self, c):
        at, me = self.lines[c]
        return 70 + max(len(at), 1) * LH + 14 + max(len(me), 1) * LH + 10

    def rect(self, c):
        col, row = self.cls[c][1]
        return X0 + col * self.px, self.rowy[row], self.bw, self.height(c)

    def draw(self, fname, legend, note):
        s = Svg(W, self.H)
        used = {}

        def port(r, side, k):
            x, y, w, h = r
            f = (0.5, 0.3, 0.7)[k % 3]
            return {'top': (x + w * f, y), 'bottom': (x + w * f, y + h), 'left': (x, y + 40),
                    'right': (x + w, y + 40)}[side]

        def _same(rl):
            ra, rb = self.rect(rl[0]), self.rect(rl[1])
            return abs(ra[0] - rb[0]) < 1
        for a, b, kind, ma, mb in sorted(self.rel, key=lambda rl: not _same(rl)):
            ra, rb = self.rect(a), self.rect(b)
            if ra[1] + ra[3] <= rb[1]:
                sa, sb = 'bottom', 'top'
            elif rb[1] + rb[3] <= ra[1]:
                sa, sb = 'top', 'bottom'
            elif ra[0] + ra[2] <= rb[0]:
                sa, sb = 'right', 'left'
            else:
                sa, sb = 'left', 'right'
            ka = used.setdefault((a, sa), set()); kb = used.setdefault((b, sb), set())
            same_col = sa in ('top', 'bottom') and abs(ra[0] - rb[0]) < 1
            if same_col and 0 not in ka and 0 not in kb:  # cùng cột: nối thẳng ở giữa
                ia = ib = 0
            else:
                def pick(used_, toward_right):
                    pref = [2, 1, 0] if toward_right else [1, 2, 0]   # 0.7 / 0.3 / 0.5 của cạnh
                    return next((k for k in pref + list(range(3, 9)) if k not in used_), 0)
                if sa in ('top', 'bottom'):
                    ia = pick(ka, rb[0] > ra[0]); ib = pick(kb, ra[0] > rb[0])
                else:
                    ia = min(k for k in range(9) if k not in ka); ib = min(k for k in range(9) if k not in kb)
            ka.add(ia); kb.add(ib)
            pa, pb = port(ra, sa, ia), port(rb, sb, ib)
            if sa in ('top', 'bottom'):
                pts = [pa, pb] if abs(pa[0] - pb[0]) < 1 else [pa, (pa[0], (pa[1] + pb[1]) / 2), (pb[0], (pa[1] + pb[1]) / 2), pb]
            else:
                pts = [pa, pb]
            col = GREY if kind == 'ref' else ARR
            dash = ' stroke-dasharray="10 6"' if kind in ('ref', 'dep') else ''
            s.add('<polyline points="%s" fill="none" stroke="%s" stroke-width="2.4"%s/>' % (' '.join('%g,%g' % p for p in pts), col, dash))
            if kind == 'comp':  # hình thoi đặc ở phía lớp chứa
                (x0, y0), (x1, y1) = pts[0], pts[1]
                dx, dy = x1 - x0, y1 - y0
                L = (dx * dx + dy * dy) ** 0.5
                ux, uy = dx / L, dy / L
                nx, ny = -uy, ux
                q = [(x0, y0), (x0 + ux * 13 + nx * 8, y0 + uy * 13 + ny * 8), (x0 + ux * 26, y0 + uy * 26),
                     (x0 + ux * 13 - nx * 8, y0 + uy * 13 - ny * 8)]
                s.add('<polygon points="%s" fill="%s"/>' % (' '.join('%g,%g' % p for p in q), ARR))
            if kind in ('inh', 'dep'):  # tam giác rỗng (kế thừa) hoặc đầu mở (phụ thuộc) ở phía đích
                (x0, y0), (x1, y1) = pts[-2], pts[-1]
                dx, dy = x1 - x0, y1 - y0
                L = (dx * dx + dy * dy) ** 0.5
                ux, uy = dx / L, dy / L
                nx, ny = -uy, ux
                if kind == 'inh':
                    q = [(x1, y1), (x1 - ux * 20 + nx * 12, y1 - uy * 20 + ny * 12), (x1 - ux * 20 - nx * 12, y1 - uy * 20 - ny * 12)]
                    s.add('<polygon points="%s" fill="#ffffff" stroke="%s" stroke-width="2.4"/>' % (' '.join('%g,%g' % p for p in q), ARR))
                else:
                    q = [(x1 - ux * 16 + nx * 9, y1 - uy * 16 + ny * 9), (x1, y1), (x1 - ux * 16 - nx * 9, y1 - uy * 16 - ny * 9)]
                    s.add('<polyline points="%s" fill="none" stroke="%s" stroke-width="2.4"/>' % (' '.join('%g,%g' % p for p in q), ARR))
            # đầu nguồn: trái đường dọc / trên đường ngang; đầu đích: phải / dưới
            for (p, nxt, m, src) in ((pts[0], pts[1], ma, True), (pts[-1], pts[-2], mb, False)):
                if not m:
                    continue
                dx, dy = nxt[0] - p[0], nxt[1] - p[1]
                if abs(dy) > abs(dx):
                    left = src and len(pts) > 2  # đường thẳng đứng: hai nhãn cùng phía phải, không chen sang đường kề
                    d = 26 if left and kind == 'comp' else 0
                    ty = p[1] + (24 + d if dy > 0 else -8 - d)
                    s.text(p[0] - 10 if left else p[0] + 10, ty, m, 22, 600, MUTED, 'end' if left else 'start')
                else:
                    d = 34 if src and kind == 'comp' else 8
                    tx = p[0] + (d if dx > 0 else -d)
                    s.text(tx, p[1] - 8 if src else p[1] + 24, m, 22, 600, MUTED, 'start' if dx > 0 else 'end')

        for c, v in self.cls.items():
            sub, _, _, _, key, des = v
            at, me = self.lines[c]
            x, y, w, h = self.rect(c)
            fill, stroke = DES if des else BLK[key]
            dash = '9 6' if des else None
            s.rect(x, y, w, h, fill='#ffffff' if not des else DES[0], stroke=stroke, sw=2.4, rx=6, dash=dash)
            s.rect(x, y, w, 64, fill=fill, stroke=stroke, sw=2.4, rx=6, dash=dash)
            if len(c) * 23 * 0.6 > w - 16:  # tên dài: ép vừa khung, giữ cỡ chữ
                s.add('<text x="%g" y="%g" font-size="23" font-weight="800" fill="%s" text-anchor="middle" font-family="%s" '
                      'textLength="%g" lengthAdjust="spacingAndGlyphs">%s</text>' % (x + w / 2, y + 28, INK, FONT, w - 16, c))
            else:
                s.text(x + w / 2, y + 28, c, 23, 800, MUTED if des else INK)
            s.text(x + w / 2, y + 54, sub, 22, 400, stroke, mono=not sub.startswith('«'))
            yy = y + 64
            for i, t in enumerate(at):
                s.text(x + 12, yy + 24 + i * LH, t, 22, 400, MUTED if des else INK, 'start')
            yy += max(len(at), 1) * LH + 14
            s.add('<line x1="%g" y1="%g" x2="%g" y2="%g" stroke="%s" stroke-width="1.6"%s/>'
                  % (x, yy - 6, x + w, yy - 6, stroke, ' stroke-dasharray="9 6"' if des else ''))
            for i, t in enumerate(me):
                it = t.startswith('«')
                s.text(x + 12, yy + 20 + i * LH, t, 22, 400, MUTED if (it or des) else INK, 'start', italic=it)
        io.open(os.path.join(OUT, fname), 'w', encoding='utf-8').write(page('', '', s.svg(), legend, note))
        print('ok', fname, self.H)


def sw(k, t):
    return '<span><i class="sw" style="background:%s;border-color:%s"></i>%s</span>' % (BLK[k][0], BLK[k][1], t)


L_COMP = ('<span><svg width="46" height="16"><line x1="0" y1="8" x2="46" y2="8" stroke="%s" stroke-width="3"/>'
          '<polygon points="0,8 12,2 24,8 12,14" fill="%s"/></svg>Hợp thành (thoi ở lớp chứa)</span>' % (ARR, ARR))
L_ASSOC = ('<span><svg width="46" height="16"><line x1="0" y1="8" x2="46" y2="8" stroke="%s" stroke-width="3"/></svg>'
           'Liên kết trong mô-đun</span>' % ARR)
L_REF = ('<span><svg width="46" height="16"><line x1="0" y1="8" x2="46" y2="8" stroke="%s" stroke-width="3" '
         'stroke-dasharray="8 5"/></svg>Tham chiếu bằng định danh sang mô-đun khác</span>' % GREY)
L_INH = ('<span><svg width="46" height="18"><line x1="0" y1="9" x2="30" y2="9" stroke="%s" stroke-width="3"/>'
         '<polygon points="44,9 30,2 30,16" fill="#fff" stroke="%s" stroke-width="2"/></svg>Kế thừa, hiện thực lớp trừu tượng</span>' % (ARR, ARR))
L_DEP = ('<span><svg width="46" height="18"><line x1="0" y1="9" x2="44" y2="9" stroke="%s" stroke-width="3" stroke-dasharray="8 5"/>'
         '<polyline points="32,2 44,9 32,16" fill="none" stroke="%s" stroke-width="2"/></svg>Phụ thuộc, gọi tới</span>' % (ARR, ARR))
L_DES = ('<span><i class="sw" style="background:%s;border-color:%s;border-style:dashed"></i>'
         'Hướng phát triển (chưa có trong source code)</span>' % DES)

# ----- 1. lớp miền trục bán lẻ
Diagram({c: (m, pos, at, me, MOD[m], False) for c, (m, pos, at, me) in CLS.items()}, REL).draw(
    'class-mien.html',
    sw('cung', 'Nguồn cung') + sw('gd', 'Giao dịch') + sw('sau', 'Sau bán') + L_COMP + L_ASSOC + L_REF,
    'Thuộc tính rút gọn; đủ cột ở schema.dbml. Money, Decimal, Date là kiểu giá trị. Mỗi lớp thuộc đúng một mô-đun, '
    'đổi trạng thái chỉ qua phương thức của chính lớp đó.')

# ----- 2. tìm kiếm (catalog/search); bám apps/api/src/modules/catalog và integrations
BW2, PX2 = 306, 341
Diagram({
    'KeywordSearch': ('«abstract»', (0, 0), [], ['rank(q, fuzzy?): SearchHit[]'], 'cung', False),
    'CatalogService': ('catalog', (1, 0), [], ['searchProducts(filter)', 'suggest(q)', '- rankByQuery(q): id[]'], 'cung', False),
    'SemanticSearch': ('«abstract»', (2, 0), [], ['rank(q): SearchHit[]'], 'cung', False),
    'InMemoryKeywordSearch': ('catalog', (0, 1), ['tầng: tên > danh mục > mô tả'], ['rank(q, fuzzy?)'], 'cung', False),
    'fuseRrf': ('«hàm» catalog', (1, 1), ['RRF_K = 60'], ['fuseRrf(lists): id[]'], 'cung', False),
    'VectorSemanticSearch': ('catalog', (2, 1), ['minSim = 0,45', 'conceptWeight = 0,5'], ['rank(q)', '- queryVector(q)'], 'cung', False),
    'ConceptSemanticSearch': ('catalog', (3, 1), ['khái niệm: khóa → danh mục, tên, chứng nhận'], ['rank(q)'], 'cung', False),
    'SearchCorpus': ('catalog', (0, 2), [], ['docs(): SearchDoc[]'], 'cung', False),
    'EmbeddingProvider': ('«abstract» integrations', (1, 2), [], ['embed(texts): vector[]'], 'chung', False),
    'ProductEmbeddingIndex': ('catalog', (2, 2), ['ready: bool'], ['build()', 'refresh(productId)', 'nearest(v, k, minSim)', 'neighbors(id, k, minSim)'], 'cung', False),
    'SearchDictionaryService': ('catalog', (3, 2), ['nhật ký truy vấn ẩn danh', 'khái niệm đã học: LearnedConcepts', 'công tắc, danh sách chặn'],
                                ['recordSearch(q, n)', 'run()', 'remove(id, reason)'], 'cung', False),
    'HttpEmbeddingProvider': ('integrations', (1, 3), ['POST /embed, chờ 2 giây'], ['embed(texts)'], 'chung', False),
}, [
    ('CatalogService', 'KeywordSearch', 'dep', '', ''),
    ('CatalogService', 'SemanticSearch', 'dep', '', ''),
    ('CatalogService', 'fuseRrf', 'dep', '', ''),
    ('InMemoryKeywordSearch', 'KeywordSearch', 'inh', '', ''),
    ('VectorSemanticSearch', 'SemanticSearch', 'inh', '', ''),
    ('ConceptSemanticSearch', 'SemanticSearch', 'inh', '', ''),
    ('VectorSemanticSearch', 'ConceptSemanticSearch', 'dep', '', ''),
    ('InMemoryKeywordSearch', 'SearchCorpus', 'dep', '', ''),
    ('VectorSemanticSearch', 'ProductEmbeddingIndex', 'dep', '', ''),
    ('VectorSemanticSearch', 'EmbeddingProvider', 'dep', '', ''),
    ('ProductEmbeddingIndex', 'EmbeddingProvider', 'dep', '', ''),
    ('HttpEmbeddingProvider', 'EmbeddingProvider', 'inh', '', ''),
    ('SearchDictionaryService', 'ConceptSemanticSearch', 'dep', '', ''),
], BW2, PX2).draw(
    'class-tim-kiem.html',
    sw('cung', 'Mô-đun catalog') + sw('chung', 'Lớp tích hợp') + L_INH + L_DEP,
    'ConceptSemanticSearch cũng dùng SearchCorpus; SearchDictionaryService cấp cho nó khái niệm đã học qua LearnedConcepts. Chưa cấu hình dịch vụ AI thì SemanticSearch được gắn thẳng ConceptSemanticSearch.')

# ----- 3. tài khoản (identity); bám apps/api/src/modules/identity
Diagram({
    'IdentityController': ('identity', (0, 0), ['POST /auth/otp, /auth/login', 'POST /auth/register', 'POST /auth/totp/setup', 'GET /me'],
                           [], 'chung', False),
    'IdentityService': ('identity', (1, 0), [], ['requestOtp(email)', 'login(challengeId, code, totpCode?)', 'register(challengeId, code, tên)',
                                                  'setupTotp(challengeId, code)', 'setupMyTotp, confirmMyTotp, disableMyTotp', 'getMe(userId)'], 'chung', False),
    'TokenService': ('core', (2, 0), [], ['cấp và kiểm phiên đăng nhập'], 'chung', False),
    'Bước xác thực nâng': ('«thiết kế»', (3, 0), ['ngưỡng 2.000.000 đ, mọi đơn sỉ', 'cách: mã email hoặc TOTP'],
                           ['yêu cầu(phiên, đơn)', 'xác minh(mã)', 'dùng(phiên, đơn)'], 'chung', True),
    'AccountRepository': ('«abstract»', (0, 1), [], ['findByEmail(email)', 'findById(id)', 'register(...)', 'enableTotp(id, khóa, bước)',
                                                     'consumeTotp(id, bước)', 'disableTotp(id)'], 'chung', False),
    'OtpChallenge': ('«nội bộ» identity', (1, 1), ['email', 'codeHash (HMAC)', 'expiresAt', 'attemptsLeft'], [], 'chung', False),
    'OtpSender': ('«abstract» integrations', (2, 1), [], ['send(email, code)'], 'chung', False),
    'Kết quả bước nâng': ('«thiết kế»', (3, 1), ['phiên, đơn', 'hết hạn sau thời gian ngắn', 'đã dùng: bool'], [], 'chung', True),
    'PrismaAccountRepository': ('identity', (0, 2), ['bảng users, user_roles'], [], 'chung', False),
    'Account': ('identity', (1, 2), ['emails', 'roles: RoleCode[]', 'supplierId', 'refusedCod', 'totpSecretEnc (mã hóa)'], [], 'chung', False),
    'SmtpOtpSender': ('integrations', (2, 2), ['gửi thư qua SMTP'], [], 'chung', False),
}, [
    ('IdentityService', 'OtpChallenge', 'comp', '1', '0..*'),
    ('Bước xác thực nâng', 'Kết quả bước nâng', 'comp', '1', '0..*'),
    ('IdentityController', 'IdentityService', 'dep', '', ''),
    ('IdentityService', 'TokenService', 'dep', '', ''),
    ('IdentityService', 'AccountRepository', 'dep', '', ''),
    ('IdentityService', 'OtpSender', 'dep', '', ''),
    ('PrismaAccountRepository', 'AccountRepository', 'inh', '', ''),
    ('AccountRepository', 'Account', 'dep', '', ''),
    ('SmtpOtpSender', 'OtpSender', 'inh', '', ''),
    ('Bước xác thực nâng', 'OtpSender', 'dep', '', ''),
], BW2, PX2).draw(
    'class-tai-khoan.html',
    sw('chung', 'Nền tảng chung: identity, core, integrations') + L_COMP + L_INH + L_DEP + L_DES,
    'Mã TOTP kiểm bằng các hàm của identity (tạo khóa, kiểm mã, mã hóa khóa). TOTP bắt buộc cho nhân sự nội bộ, khách và nhà cung cấp '
    'tự bật được (FR1.7). Bước xác thực nâng (FR7.5) vẽ nét đứt vì kết quả của nó chưa có bảng lưu bền.')
