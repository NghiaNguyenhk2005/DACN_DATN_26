# -*- coding: utf-8 -*-
"""Sinh lược đồ quan hệ dạng ô ngang, mũi tên khóa ngoại → khóa chính (tools/design/qh-*.html).

Đọc schema.dbml qua gen_erd; thêm ba bảng thiết kế chưa có trong lược đồ. Chạy trong report/:
python tools/diagrams/gen_mapping.py
"""
import io
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import gen_erd as g  # noqa: E402
from svgkit import Svg, page, BLK  # noqa: E402

OUT = os.path.join(HERE, '..', 'design')
W = 1100
FS, CH, PADX, CELL_H = 15.5, 8.6, 8, 30      # cỡ chữ ô, bề rộng ký tự, đệm ngang, cao ô
TITLE_H, LANE, CHAN = 27, 11, 15
INK = '#16241e'
ARROW = ['#1a5fa8', '#c23b3b', '#1f8a4c', '#8a4fb0', '#b26a00', '#00808a', '#a8336b', '#5a6b00',
         '#3d4fb0', '#8b4513', '#2e7d62', '#6d6d6d']


def col(name, pk=False, ref=None, phys=True):
    return {'name': name, 'pk': pk, 'ref': ref, 'phys': phys}


# Ba bảng của chức năng sẽ hoàn thiện: đã thiết kế, chưa có trong schema.dbml.
EXTRA = {
    'identity.step_up_tokens': [
        col('id', True), col('user_id', ref='identity.users'),
        col('otp_challenge_id', ref='identity.otp_challenges'), col('session_ref'), col('subject_type'),
        col('subject_id'), col('amount'), col('method'), col('token_hash'), col('expires_at'),
        col('consumed_at'), col('created_at')],
    'catalog.search_query_logs': [col('id', True), col('normalized_query'), col('result_count'), col('searched_at')],
    'catalog.search_concepts': [
        col('id', True), col('decided_by', ref='identity.users', phys=False), col('key_phrase'),
        col('target_type'), col('target_value'), col('status'), col('source'), col('confidence'),
        col('query_count'), col('reject_reason'), col('created_at'), col('decided_at')],
}

# Tham chiếu đa hình: cột nguồn trỏ thêm tới bảng thứ hai ngoài bảng ghi trong note.
MORE_REFS = {('payment.payments', 'source_id'): ['wholesale.wholesale_orders']}

DESIGN = {'identity.businesses', 'identity.ekyc_documents', 'identity.consent_records', 'identity.data_requests',
          'supplier.support_assignments', 'inventory.packing_runs', 'procurement.price_forecasts',
          'payment.supplier_payouts', 'engagement.supplier_reputation', 'operations.violation_records',
          'operations.threshold_alerts', 'operations.staff_audit_logs', 'identity.step_up_tokens',
          'catalog.search_query_logs', 'catalog.search_concepts'}
FUTURE = {'notification.deliveries', 'notification.preferences', 'notification.push_subscriptions',
          'retail.vouchers', 'retail.restock_subscriptions', 'fulfillment.messages', 'engagement.review_replies',
          'engagement.wishlist_items'}

VN = {
    'identity.users': 'Tài khoản', 'identity.user_roles': 'Vai trò của tài khoản', 'identity.otp_challenges': 'Mã OTP',
    'identity.addresses': 'Địa chỉ', 'identity.businesses': 'Doanh nghiệp mua sỉ',
    'identity.ekyc_documents': 'Giấy tờ xác minh danh tính', 'identity.consent_records': 'Lần đồng ý chính sách',
    'identity.data_requests': 'Yêu cầu về dữ liệu cá nhân', 'identity.step_up_tokens': 'Kết quả xác thực nâng',
    'notification.notifications': 'Thông báo', 'notification.deliveries': 'Lần gửi qua kênh ngoài',
    'notification.preferences': 'Tùy chọn kênh nhận', 'notification.push_subscriptions': 'Đăng ký thông báo đẩy',
    'media.media_files': 'Tệp', 'supplier.suppliers': 'Nhà cung cấp', 'supplier.certifications': 'Chứng nhận',
    'supplier.support_assignments': 'Phân công hỗ trợ vùng', 'catalog.categories': 'Danh mục',
    'catalog.products': 'Sản phẩm', 'catalog.batches': 'Lô hàng', 'catalog.farming_logs': 'Nhật ký canh tác',
    'catalog.product_embeddings': 'Vector sản phẩm', 'catalog.search_query_logs': 'Nhật ký truy vấn ẩn danh',
    'catalog.search_concepts': 'Khái niệm từ điển tìm kiếm', 'inventory.stock_holdings': 'Dòng tồn',
    'inventory.stock_movements': 'Bút toán nhập xuất', 'inventory.reservations': 'Giữ chỗ',
    'inventory.packing_runs': 'Lượt đóng gói', 'inventory.batch_recalls': 'Thu hồi lô',
    'procurement.supplier_offers': 'Chào giá lô', 'procurement.purchase_orders': 'Đơn thu mua',
    'procurement.goods_receipts': 'Phiếu nghiệm thu', 'procurement.price_forecasts': 'Dự báo giá',
    'retail.listings': 'Tin bán lẻ', 'retail.vouchers': 'Mã giảm giá', 'retail.carts': 'Giỏ hàng',
    'retail.cart_items': 'Dòng giỏ hàng', 'retail.orders': 'Đơn lẻ', 'retail.order_items': 'Dòng đơn',
    'retail.order_status_events': 'Mốc trạng thái đơn', 'retail.restock_subscriptions': 'Đăng ký báo có hàng',
    'wholesale.price_tiers': 'Bậc giá sỉ', 'wholesale.rfqs': 'Yêu cầu báo giá', 'wholesale.rfq_messages': 'Báo giá',
    'wholesale.contracts': 'Hợp đồng', 'wholesale.contract_versions': 'Phiên bản hợp đồng',
    'wholesale.contract_confirmations': 'Xác nhận giao kết', 'wholesale.wholesale_orders': 'Đơn sỉ',
    'payment.payments': 'Giao dịch thanh toán', 'payment.refunds': 'Hoàn tiền', 'payment.invoices': 'Hóa đơn',
    'payment.commission_settlements': 'Đối soát hoa hồng', 'payment.supplier_payouts': 'Chi trả nhà cung cấp',
    'fulfillment.transfer_trips': 'Chuyến trung chuyển', 'fulfillment.trip_orders': 'Đơn trong chuyến',
    'fulfillment.shipments': 'Vận đơn', 'fulfillment.shipment_events': 'Sự kiện vận đơn',
    'fulfillment.return_requests': 'Yêu cầu đổi trả', 'fulfillment.messages': 'Tin trao đổi theo đơn',
    'engagement.reviews': 'Đánh giá', 'engagement.review_replies': 'Phản hồi đánh giá',
    'engagement.supplier_reputation': 'Điểm uy tín', 'engagement.wishlist_items': 'Sản phẩm yêu thích',
    'operations.platform_settings': 'Cấu hình nền tảng', 'operations.review_tasks': 'Việc chờ duyệt',
    'operations.violation_records': 'Hồ sơ vi phạm', 'operations.threshold_alerts': 'Cảnh báo luật ngưỡng',
    'operations.staff_audit_logs': 'Nhật ký thao tác nhân sự',
}


def columns(name):
    if name in EXTRA:
        return EXTRA[name]
    t, out = g.TABLES[name], []
    for c in t['cols']:
        if c['ref']:
            out.append(col(c['name'], c['pk'], c['ref'][1], True))
        else:
            x = g.xref(c)
            out.append(col(c['name'], c['pk'], x, False))
    return out


def table_block(name):
    return name.split('.')[0]


# (tệp, các bảng theo thứ tự từ trên xuống)
FIGS = [
    ('qh-tai-khoan.html', [
        'identity.users', 'identity.user_roles', 'identity.otp_challenges', 'identity.addresses',
        'identity.businesses', 'identity.ekyc_documents', 'identity.consent_records', 'identity.data_requests',
        'identity.step_up_tokens']),
    ('qh-nha-cung-cap-danh-muc.html', [
        'supplier.suppliers', 'supplier.certifications', 'supplier.support_assignments', 'catalog.categories',
        'catalog.products', 'catalog.product_embeddings', 'catalog.batches', 'catalog.farming_logs',
        'catalog.search_concepts', 'catalog.search_query_logs']),
    ('qh-ton-kho-thu-mua.html', [
        'inventory.stock_holdings', 'inventory.stock_movements', 'inventory.reservations', 'inventory.packing_runs',
        'inventory.batch_recalls', 'procurement.supplier_offers', 'procurement.purchase_orders',
        'procurement.goods_receipts', 'procurement.price_forecasts']),
    ('qh-ban-le.html', [
        'retail.listings', 'retail.carts', 'retail.cart_items', 'retail.orders', 'retail.order_items',
        'retail.order_status_events', 'retail.vouchers', 'retail.restock_subscriptions']),
    ('qh-ban-si.html', [
        'wholesale.price_tiers', 'wholesale.rfqs', 'wholesale.rfq_messages', 'wholesale.contracts',
        'wholesale.contract_versions', 'wholesale.contract_confirmations', 'wholesale.wholesale_orders']),
    ('qh-thanh-toan.html', [
        'payment.payments', 'payment.refunds', 'payment.invoices', 'payment.commission_settlements',
        'payment.supplier_payouts']),
    ('qh-giao-hang-danh-gia.html', [
        'fulfillment.transfer_trips', 'fulfillment.trip_orders', 'fulfillment.shipments',
        'fulfillment.shipment_events', 'fulfillment.return_requests', 'fulfillment.messages', 'engagement.reviews',
        'engagement.review_replies', 'engagement.supplier_reputation', 'engagement.wishlist_items']),
    ('qh-thong-bao-tep-van-hanh.html', [
        'media.media_files', 'notification.notifications', 'notification.deliveries', 'notification.preferences',
        'notification.push_subscriptions', 'operations.platform_settings', 'operations.review_tasks',
        'operations.violation_records', 'operations.threshold_alerts', 'operations.staff_audit_logs']),
]

BLOCK_OF = g.SCHEMA_BLOCK


def cell_w(c):
    return round(len(c['name']) * CH + 2 * PADX)


def layout_cells(cols, x0, x1):
    """Khóa đứng trước; dòng nối tiếp thụt qua cột khóa cuối để đường đi xuống không cắt ô nào."""
    keys = [c for c in cols if c['pk']] + [c for c in cols if c['ref'] and not c['pk']]
    rest = [c for c in cols if not c['pk'] and not c['ref']]
    placed, x, line, indent = [], x0, 0, None
    for i, c in enumerate(keys + rest):
        w = cell_w(c)
        is_key = i < len(keys)
        if x + w > x1:
            if is_key:
                raise SystemExit('Hàng khóa quá rộng: ' + c['name'])
            if indent is None:
                last = placed[len(keys) - 1] if keys else None
                indent = min((last[1] + last[3] + 14) if last else x0 + 40, x1 - 260)
                if last:
                    indent = max(indent, last[1] + last[3] / 2 + 9)
                if indent + max(cell_w(r) for r in rest) > x1:
                    raise SystemExit('Không đủ chỗ cho dòng nối tiếp: ' + c['name'])
            line += 1
            x = indent
        placed.append((c, x, line, w))
        x += w
    return placed, line + 1


def draw(fname, names):
    shown = set(names)
    targets = []
    for n in names:
        for c in columns(n):
            if c['ref']:
                for t in [c['ref']] + MORE_REFS.get((n, c['name']), []):
                    if t not in targets:
                        targets.append(t)
    stubs = [t for t in targets if t not in shown]
    # Mỗi bảng đích một rãnh dọc bên trái và một màu; đích chỉ tự tham chiếu thì không cần rãnh.
    need = [t for t in targets if t in stubs or any(
        c['ref'] and t in [c['ref']] + MORE_REFS.get((n, c['name']), []) and n != t
        for n in names for c in columns(n))]
    order = sorted(need, key=lambda t: names.index(t) if t in names else len(names) + stubs.index(t))
    chan = {t: 14 + i * CHAN for i, t in enumerate(order)}
    color = {t: ARROW[i % len(ARROW)] for i, t in enumerate(targets)}
    x0 = 14 + len(order) * CHAN + 14
    x1 = W - 8

    s = Svg(W, 100)
    wires, boxes, heads = [], [], []
    pk_pos = {}
    pending_in, pending_out = {}, []
    y = 6

    def incoming(t, lane_y, px, py):
        pending_in[t] = (lane_y, px, py)

    for n in names:
        cols = columns(n)
        placed, nlines = layout_cells(cols, x0, x1)
        design, future = n in DESIGN, n in FUTURE
        schema = table_block(n)
        fill, stroke = BLK[BLOCK_OF[schema]]
        title = n.split('.', 1)[1]
        boxes.append(('title', x0, y + 19, title, VN[n], schema, design, future, stroke))
        y += TITLE_H
        for c, x, line, w in placed:
            boxes.append(('cell', x, y + line * CELL_H, w, c, fill, stroke, design or future))
            if c['pk'] and n not in pk_pos:
                pk_pos[n] = (x + min(w / 2, 20), y + CELL_H)
        bottom = y + nlines * CELL_H
        # làn dưới bảng: trước hết là làn nhận mũi tên, sau đó các làn đi ra theo x tăng dần
        ly = y + CELL_H + 9
        if n in targets:
            incoming(n, ly, pk_pos[n][0], pk_pos[n][1])
            ly += LANE
        outs = {}
        for c, x, line, w in placed:
            if c['ref']:
                for k, t in enumerate([c['ref']] + MORE_REFS.get((n, c['name']), [])):
                    cx = x + w / 2 + (k * 12 - 6 if MORE_REFS.get((n, c['name'])) else 0)
                    outs.setdefault(t, []).append((cx, y + line * CELL_H + CELL_H, c['phys']))
        for t, lst in sorted(outs.items(), key=lambda kv: max(p[0] for p in kv[1])):
            pending_out.append((n, t, ly, lst))
            ly += LANE
        y = max(bottom, ly - LANE + 4) + 15

    if stubs:
        y += 6
        boxes.append(('note', x0, y + 14, 'Bảng được tham chiếu, thuộc hình khác'))
        y += 24
        per_row = 3
        for r in range(0, len(stubs), per_row):
            row = stubs[r:r + per_row]
            colw = (x1 - x0) / per_row
            for i, t in enumerate(row):
                sx = x0 + i * colw
                label = t
                boxes.append(('stub', sx, y, label, VN[t]))
                pk_pos[t] = (sx + 20, y + CELL_H)
                incoming(t, y + CELL_H + 9 + i * LANE, pk_pos[t][0], pk_pos[t][1])
            y += CELL_H + 9 + len(row) * LANE + 10
    height = int(y + 4)

    # đường nối
    for n, t, ly, lst in pending_out:
        col_ = color[t]
        dash = '' if all(p[2] for p in lst) else ' stroke-dasharray="6 4"'
        in_y, px, py = pending_in[t]
        right = max(p[0] for p in lst)
        for cx, top, _ in lst:
            wires.append('<path d="M%g,%g V%g" fill="none" stroke="%s" stroke-width="1.8"%s/>' % (cx, top, ly, col_, dash))
        if n == t:
            wires.append('<path d="M%g,%g H%g V%g" fill="none" stroke="%s" stroke-width="1.8"%s/>'
                         % (right, ly, px, py + 6, col_, dash))
            heads.append((px, py, col_))
        else:
            wires.append('<path d="M%g,%g H%g V%g" fill="none" stroke="%s" stroke-width="1.8"%s/>'
                         % (right, ly, chan[t], in_y, col_, dash))
    for t, (in_y, px, py) in pending_in.items():
        if t in chan:
            logical = all(not p[2] for _, t2, _, lst in pending_out if t2 == t for p in lst)
            wires.append('<path d="M%g,%g H%g V%g" fill="none" stroke="%s" stroke-width="1.8"%s/>'
                         % (chan[t], in_y, px, py + 6, color[t], ' stroke-dasharray="6 4"' if logical else ''))
            heads.append((px, py, color[t]))

    s.h = height
    for w_ in wires:
        s.add(w_)
    for px, py, col_ in heads:
        s.add('<path d="M%g,%g l-5,9 h10 z" fill="%s"/>' % (px, py, col_))
    for b in boxes:
        if b[0] == 'title':
            _, x, ty, title, vn, schema, design, future, stroke = b
            s.text(x, ty, title, 17, 800, INK, 'start', mono=True)
            tx = x + len(title) * 9.4 + 12
            note = vn + (' · chưa hiện thực' if design else ' · hướng phát triển' if future else '')
            s.text(tx, ty, note, 15.5, 400, '#55635c', 'start', italic=True)
        elif b[0] == 'cell':
            _, x, cy, w, c, fill, stroke, grey = b
            bg = fill if c['pk'] else '#ffffff'
            if grey:
                bg, stroke = ('#eceeed' if c['pk'] else '#f8f9f8'), '#8a948f'
            s.rect(x, cy, w, CELL_H, bg, stroke, 1.4, 0, '5 3' if grey else None)
            tc = '#4d5c55' if grey else INK
            s.text(x + w / 2, cy + 20, c['name'], FS, 800 if c['pk'] else 400, tc, 'middle', mono=True,
                   italic=bool(c['ref']))
            if c['pk']:
                tw = len(c['name']) * CH * 0.95
                s.add('<line x1="%g" y1="%g" x2="%g" y2="%g" stroke="%s" stroke-width="1.6"/>'
                      % (x + (w - tw) / 2, cy + 24, x + (w + tw) / 2, cy + 24, tc))
        elif b[0] == 'stub':
            _, x, sy, label, vn = b
            s.rect(x, sy, 40, CELL_H, '#e4e7e5', '#7d8882', 1.4, 0)
            s.text(x + 20, sy + 20, 'id', FS, 800, INK, 'middle', mono=True)
            s.add('<line x1="%g" y1="%g" x2="%g" y2="%g" stroke="%s" stroke-width="1.6"/>'
                  % (x + 12, sy + 24, x + 28, sy + 24, INK))
            s.text(x + 48, sy + 13, label, 14.5, 700, INK, 'start', mono=True)
            s.text(x + 48, sy + 28, vn, 13.5, 400, '#55635c', 'start', italic=True)
        else:
            s.text(b[1], b[2], b[3], 15, 700, '#55635c', 'start')
    leg = ('<span><svg width="44" height="26"><rect x="1" y="3" width="42" height="20" fill="#eef4fb" stroke="#1a5fa8"/>'
           '<text x="22" y="17" font-size="14" text-anchor="middle" font-weight="800" text-decoration="underline">id</text></svg>Khóa chính (gạch chân)</span>'
           '<span><svg width="70" height="26"><text x="2" y="18" font-size="16" font-style="italic" font-family="Consolas">fk_id</text></svg>Khóa ngoại (in nghiêng)</span>'
           '<span><svg width="50" height="14"><line x1="2" y1="7" x2="48" y2="7" stroke="#44524b" stroke-width="2.4"/></svg>Khóa ngoại trong cùng schema</span>'
           '<span><svg width="50" height="14"><line x1="2" y1="7" x2="48" y2="7" stroke="#44524b" stroke-width="2.4" stroke-dasharray="7 5"/></svg>Tham chiếu sang schema khác</span>'
           '<span><svg width="44" height="26"><rect x="1" y="3" width="42" height="20" fill="#f8f9f8" stroke="#8a948f" stroke-dasharray="5 3"/></svg>Chưa hiện thực hoặc hướng phát triển</span>')
    html_ = page('', '', s.svg(), leg).replace('width:1420px', 'width:1180px').replace('font-size:22px; color:#33413a', 'font-size:17px; color:#33413a')
    io.open(os.path.join(OUT, fname), 'w', encoding='utf-8').write(html_)
    print('ok %s bảng=%d đích=%d ngoài=%d cao=%d' % (fname, len(names), len(targets), len(stubs), height))


def check():
    drawn = [n for _, names in FIGS for n in names]
    missing = [n for n in g.ORDER if n not in drawn]
    dup = sorted({n for n in drawn if drawn.count(n) > 1})
    if missing or dup:
        raise SystemExit('Thiếu bảng: %s; trùng: %s' % (missing, dup))
    print('phủ đủ %d bảng trong lược đồ + %d bảng thiết kế' % (len(g.ORDER), len(EXTRA)))


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    check()
    for f, names in FIGS:
        draw(f, names)
    # hình ví dụ trong thân chương
    draw('qh-vi-du.html', ['retail.listings', 'retail.carts', 'retail.cart_items'])
