# -*- coding: utf-8 -*-
# Đọc schema.dbml, sinh các hình ERD (tools/design/erd-*.html) và Phụ lục D (backmatter/phuluc-csdl.tex)
import html, io, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from svgkit import Svg, BLK, FONT

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
OUT = os.path.join(ROOT, 'tools', 'design')


# ---------------------------------------------------------------- đọc DBML
def split_attrs(s):
    out, cur, q = [], '', False
    for ch in s:
        if ch == "'":
            q = not q
        if ch == ',' and not q:
            out.append(cur.strip())
            cur = ''
        else:
            cur += ch
    if cur.strip():
        out.append(cur.strip())
    return out


def parse(path):
    enums, tables, order = {}, {}, []
    lines = io.open(path, encoding='utf-8').read().split('\n')
    i = 0
    while i < len(lines):
        ln = lines[i]
        m = re.match(r'^Enum ([\w.]+) \{', ln)
        if m:
            vals = []
            i += 1
            while lines[i].strip() != '}':
                v = re.match(r"^\s+(\w+)(?:\s+\[note: '(.*)'\])?", lines[i])
                if v:
                    vals.append((v.group(1), v.group(2)))
                i += 1
            enums[m.group(1)] = vals
        m = re.match(r'^Table ([\w.]+) \{', ln)
        if m:
            name = m.group(1)
            t = {'name': name, 'cols': [], 'note': '', 'pk': []}
            i += 1
            while lines[i] != '}':
                l = lines[i]
                if l.strip() == 'indexes {':
                    i += 1
                    while lines[i].strip() != '}':
                        k = re.match(r'^\s+\(([^)]*)\) \[pk\]', lines[i])
                        if k:
                            t['pk'] = [c.strip() for c in k.group(1).split(',')]
                        i += 1
                elif l.strip().startswith('Note:'):
                    t['note'] = re.match(r"^\s+Note: '(.*)'", l).group(1)
                else:
                    c = re.match(r'^  (\w+) (\S+)(?: \[(.*)\])?$', l)
                    if c:
                        col = {'name': c.group(1), 'type': c.group(2), 'pk': False, 'nn': False, 'uq': False,
                               'ref': None, 'note': '', 'default': None}
                        for a in split_attrs(c.group(3) or ''):
                            if a == 'pk':
                                col['pk'] = True
                            elif a == 'not null':
                                col['nn'] = True
                            elif a == 'unique':
                                col['uq'] = True
                            elif a.startswith('ref:'):
                                col['ref'] = ('1' if '-' in a.split()[1] else 'n', a.split()[2].rsplit('.', 1)[0])
                            elif a.startswith('note:'):
                                col['note'] = re.match(r"note: '(.*)'", a).group(1)
                            elif a.startswith('default:'):
                                col['default'] = a.split(':', 1)[1].strip().strip("'")
                        t['cols'].append(col)
                i += 1
            for c in t['cols']:
                if c['name'] in t['pk']:
                    c['pk'] = True
            tables[name] = t
            order.append(name)
        i += 1
    return enums, tables, order


ENUMS, TABLES, ORDER = parse(os.path.join(ROOT, 'schema.dbml'))


def xref(col):
    m = re.match(r'→ ([\w]+\.[\w]+)', col['note'])
    return m.group(1) if m else None


def edges():
    """(bảng con, bảng cha, kiểu) — kiểu 'fk' trong schema, 'x' tham chiếu logic xuyên schema."""
    seen, out = set(), []
    for name in ORDER:
        for c in TABLES[name]['cols']:
            if c['ref']:
                tgt, kind = c['ref'][1], 'fk'
            else:
                tgt, kind = xref(c), 'x'
            if not tgt or tgt == name or (name, tgt) in seen:
                continue
            seen.add((name, tgt))
            out.append((name, tgt, kind, c['ref'][0] if c['ref'] else 'n'))
    return out


EDGES = edges()



# ---------------------------------------------------------------- ERD
# Mỗi hình: schema xếp thành dải ngang, bảng chia 2 cột; chỉ hiện PK, FK và 1-2 cột định danh.
W = 960                    # bề rộng vùng vẽ (px); ảnh rộng W+20 co về 16 cm nên 1px ~ 0,46pt
PAD, BW = 14, 410          # lề trong dải schema; bề rộng một bảng (rãnh giữa hai cột tự giãn theo số trục dọc)
STUB, STEP, MIN_GUT = 50, 18, 154   # đoạn thẳng tối thiểu ra khỏi mép bảng; bước giữa hai trục dọc; rãnh tối thiểu
LOOP_D, HALF, HOP, PARENT_GAP, CHK_STUB = 38, 8, 5, 22, 36
FS_NAME, FS_ROW, FS_DESC = 20, 18.5, 17
INK = '#16241e'
BLOCK = BLK
SCHEMA_BLOCK = {'identity': 'chung', 'notification': 'chung', 'media': 'chung', 'supplier': 'cung',
                'catalog': 'cung', 'inventory': 'cung', 'procurement': 'gd', 'retail': 'gd', 'wholesale': 'gd',
                'payment': 'gd', 'fulfillment': 'sau', 'engagement': 'sau', 'operations': 'vh'}
BLOCK_NAME = {'chung': 'Nền tảng chung', 'cung': 'Nguồn cung', 'gd': 'Giao dịch', 'sau': 'Sau bán', 'vh': 'Vận hành'}
IDENT = ['code', 'status', 'name', 'title', 'type', 'kind', 'slug', 'sku', 'role', 'channel', 'method', 'key']
SKIP_X = ('identity.users', 'media.media_files')


def wmono(s, size):
    return len(s) * 0.58 * size


def wsans(s, size):
    return len(s) * 0.5 * size


def short_desc(note):
    s = re.sub(r'\s*\((?:FR|NFR|RB)[^)]*\)', '', note)
    s = re.split(r'; | — |\. ', s)[0].strip()
    if len(s) > 80:
        s = s[:77].rsplit(' ', 1)[0] + '…'
    return s


def wrap_px(text, width, size):
    out, line = [], ''
    for w in text.split(' '):
        t = (line + ' ' + w).strip()
        if wsans(t, size) <= width:
            line = t
        else:
            out.append(line)
            line = w
    if line:
        out.append(line)
    return out


def build_rows(name, inner):
    """PK, FK, tham chiếu xuyên schema (trừ users/media) và 1-2 cột định danh; trả (dòng, số cột còn lại)."""
    cols = TABLES[name]['cols']
    pk = [c for c in cols if c['pk']]
    fk = [c for c in cols if c['ref'] and not c['pk'] and c['ref'][1] != name]
    selfref = [c for c in cols if c['ref'] and not c['pk'] and c['ref'][1] == name]
    xs = [c for c in cols if xref(c) and not c['ref'] and not c['pk'] and xref(c) not in SKIP_X]
    chosen = list(pk)
    for c in fk + xs:
        if len(chosen) < 4:
            chosen.append(c)
    if not any(c['ref'] or xref(c) for c in chosen):
        us = [c for c in cols if xref(c) == 'identity.users' and not c['ref'] and not c['pk']]
        if us:
            chosen.append(us[0])
    for c in selfref:
        if len(chosen) < 4:
            chosen.append(c)
    ids = [c for n in IDENT for c in cols if c['name'] == n and c not in chosen]
    ids += [c for c in cols if c['name'].endswith(('_code', '_status')) and c not in chosen and c not in ids]
    room = 5 - len(chosen)
    chosen += ids[:max(0, min(2 if len(chosen) <= 3 else 1, room))]
    rows = []
    for c in chosen:
        tag, tgt = [], None
        if c['pk']:
            tag.append('PK')
        if c['ref']:
            tgt = c['ref'][1]
            tag.append('FK → ' + tgt.split('.', 1)[1])
        elif xref(c):
            tgt = xref(c)
            tag.append('→ ' + tgt)
        t = ', '.join(tag)
        if wmono(c['name'], FS_ROW) + wsans(t, FS_ROW - 1.5) + 18 > inner:
            t = 'PK' if c['pk'] else ('FK' if c['ref'] else '')
            if not t:
                continue
        rows.append({'name': c['name'], 'tag': t, 'tgt': tgt, 'ref': bool(c['ref']), 'pk': c['pk'],
                     'card': c['ref'][0] if c['ref'] else 'n', 'nn': bool(c['nn'] or c['pk'])})
    return rows, len(cols) - len(rows)


def cell(name, bw):
    inner = bw - 24
    rows, more = build_rows(name, inner)
    note = TABLES[name]['note']
    desc = wrap_px(short_desc(note), inner, FS_DESC)[:2] if note else []
    h = 38 + len(desc) * 21 + 6 + len(rows) * 26 + (26 if more else 0) + 10
    return {'name': name, 'rows': rows, 'more': more, 'desc': desc, 'h': h}


def row_y(y, c, i):
    return y + 38 + len(c['desc']) * 21 + 6 + 13 + 26 * i


def draw_cell(s, c, x, y, bw):
    name = c['name']
    sc, short = name.split('.')
    fill, stroke = BLOCK[SCHEMA_BLOCK[sc]]
    design = bool(re.search(r'chỉ thiết kế\)$', TABLES[name]['note']))
    s.rect(x, y, bw, c['h'], fill='#f6f7f6' if design else '#ffffff', stroke='#8a948f' if design else stroke,
           sw=2.2, rx=8, dash='8 6' if design else None)
    s.text(x + 12, y + 27, short, FS_NAME, 800, '#7d8882' if design else INK, 'start', mono=True)
    yy = y + 38
    for ln in c['desc']:
        yy += 21
        s.text(x + 12, yy - 5, ln, FS_DESC, 400, '#4d5c55', 'start')
    yy += 6
    s.add('<line x1="%g" y1="%g" x2="%g" y2="%g" stroke="#c7d1cb" stroke-width="1.4"/>' % (x + 8, yy, x + bw - 8, yy))
    for r in c['rows']:
        yy += 26
        s.text(x + 12, yy - 7, r['name'], FS_ROW, 700 if r['pk'] else 400, INK, 'start', mono=True)
        if r['tag']:
            strong = r['ref'] or r['pk']
            s.text(x + bw - 12, yy - 7, r['tag'], FS_ROW - 1.5, 600 if strong else 400,
                   '#44524b' if strong else '#6b7872', 'end')
    if c['more']:
        yy += 26
        s.text(x + 12, yy - 8, '… +%d cột khác (xem schema.dbml)' % c['more'], FS_DESC - 1, 400, '#7a8782', 'start',
               italic=True)


def layout_fig(schemas, gut):
    gx0 = PAD + BW
    bands, pos, y = [], {}, 8
    for sc in schemas:
        cells = [cell(t, BW) for t in ORDER if t.startswith(sc + '.')]
        y0 = y
        y += 46
        for i in range(0, len(cells), 2):
            row = cells[i:i + 2]
            for k, c in enumerate(row):
                pos[c['name']] = (PAD + k * (BW + gut), y, k, c)
            y += max(c['h'] for c in row) + 14
        bands.append((sc, y0, y + 2))
        y += 14
    return bands, pos, gx0, y


# Định tuyến trực giao: mỗi bảng cha một trục dọc trong rãnh giữa hai cột; đầu nối ra khỏi mép bảng
# thẳng ≥ STUB trước khi rẽ. Ký hiệu ER vẽ ở sym_svg; kiểm tra chất lượng ở check_routes.
def sym_zone(spec):
    kind, opt = spec
    if kind == 'many':
        return 25 if opt else 21
    return 21 if opt else 16


def sym_svg(p, u, spec, color):
    """Ký hiệu ER tại mép bảng p, u = hướng đơn vị đi vào đường nối; spec = (many|one, tùy chọn)."""
    kind, opt = spec
    nx, ny = -u[1], u[0]
    out = []

    def bar(d):
        cx, cy = p[0] + u[0] * d, p[1] + u[1] * d
        out.append('<line x1="%g" y1="%g" x2="%g" y2="%g" stroke="%s" stroke-width="2.2"/>'
                   % (cx + nx * HALF, cy + ny * HALF, cx - nx * HALF, cy - ny * HALF, color))

    def ring(d):
        out.append('<circle cx="%g" cy="%g" r="4.5" fill="#ffffff" stroke="%s" stroke-width="2.2"/>'
                   % (p[0] + u[0] * d, p[1] + u[1] * d, color))

    if kind == 'many':
        bx, by = p[0] + u[0] * 14, p[1] + u[1] * 14
        for k in (-1, 0, 1):
            out.append('<line x1="%g" y1="%g" x2="%g" y2="%g" stroke="%s" stroke-width="2.2"/>'
                       % (bx, by, p[0] + nx * HALF * k, p[1] + ny * HALF * k, color))
        if opt:
            ring(19.5)
        else:
            bar(19)
    else:
        bar(8)
        if opt:
            ring(16)
        else:
            bar(15)
    return ''.join(out)


def collect_edges(pos):
    """Cạnh con→cha (bỏ cạnh tới bảng có từ 4 con trỏ vào) và các khóa ngoại tự tham chiếu."""
    raw, selfs, seen = [], [], set()
    for t, (x, y, k, c) in pos.items():
        for i, r in enumerate(c['rows']):
            tgt = r['tgt']
            if tgt == t and r['ref']:
                pi = next((j for j, q in enumerate(c['rows']) if q['pk']), None)
                if pi is not None:
                    selfs.append({'t': t, 'fk_i': i, 'pk_i': pi, 'row': r})
            elif tgt in pos and tgt != t and (t, tgt) not in seen:
                seen.add((t, tgt))
                raw.append({'a': t, 'b': tgt, 'kind': 'fk' if r['ref'] else 'x', 'row': r, 'i': i})
    fan = {}
    for e in raw:
        fan[e['b']] = fan.get(e['b'], 0) + 1
    return [e for e in raw if fan[e['b']] < 4], selfs


def end_specs(row):
    child = ('one', True) if row['card'] == '1' else ('many', True)
    return child, ('one', not row['nn'])


def route_figure(pos, gx0, gut):
    """Trả về danh sách đường nối; None nếu rãnh gut không đủ chỗ cho các trục dọc."""
    edges, selfs = collect_edges(pos)
    gx1 = gx0 + gut

    def edge_x(t):
        return gx0 if pos[t][2] == 0 else gx1

    by_b = {}
    fixed = []                       # (bảng, y, cột) các đầu nối cố định: dòng FK của bảng con và hai đầu vòng
    for e in edges:
        x, y, k, c = pos[e['a']]
        e['yc'] = row_y(y, c, e['i'])
        fixed.append((e['a'], e['yc']))
        by_b.setdefault(e['b'], []).append(e)
    for s_ in selfs:
        x, y, k, c = pos[s_['t']]
        fixed += [(s_['t'], row_y(y, c, s_['fk_i'])), (s_['t'], row_y(y, c, s_['pk_i']))]
    placed = []
    for b, es in by_b.items():
        px, py, pk_, pc = pos[b]
        pi = next((j for j, q in enumerate(pc['rows']) if q['pk']), 0)
        base = row_y(py, pc, pi)
        top, bot = row_y(py, pc, 0) - 13, py + pc['h'] - 14
        for e in sorted(es, key=lambda e: e['yc']):
            hdr = list(range(int(top - 4), int(py + 15), -2))
            cands = [base] + hdr + [base + d for d in range(2, 200, 2)]
            cands = [c_ for c_ in cands if py + 16 <= c_ <= bot]

            def ok(c_, same_gap, other_gap):
                for (t_, y_) in fixed + placed:
                    if abs(c_ - y_) < (same_gap if t_ == b else other_gap):
                        return False
                return True
            e['ya'] = next((c_ for c_ in cands if ok(c_, PARENT_GAP - 2, 12)),
                           next((c_ for c_ in cands if ok(c_, PARENT_GAP - 2, 0)), base))
            placed.append((b, e['ya']))
    buses = {}
    for e in edges:
        buses.setdefault((e['b'], e['kind']), []).append(e)
    ext = {bk: (min(min(e['yc'], e['ya']) for e in es), max(max(e['yc'], e['ya']) for e in es))
           for bk, es in buses.items()}
    keys = sorted(buses, key=lambda k: ext[k][0])
    lmax = int((gut - 2 * STUB) // STEP) + 1

    def clash(o, k):
        return not (ext[o][1] + 10 < ext[k][0] - 10 or ext[k][1] + 10 < ext[o][0] - 10)

    def score(asg):
        lx = {bk: gx0 + STUB + asg[bk] * STEP for bk in keys}
        hs = []
        for e in edges:
            bk = (e['b'], e['kind'])
            hs.append((e['yc'], edge_x(e['a']), lx[bk], bk))
            hs.append((e['ya'], edge_x(e['b']), lx[bk], bk))
        cross = over = 0
        for (y, xa, xb, bk) in hs:
            for bj, (ylo, yhi) in ext.items():
                if bj != bk and min(xa, xb) < lx[bj] < max(xa, xb) and ylo < y < yhi:
                    cross += 1
        for i in range(len(hs)):
            for j in range(i + 1, len(hs)):
                p, q = hs[i], hs[j]
                if p[3] != q[3] and abs(p[0] - q[0]) < 10 and \
                        min(max(p[1], p[2]), max(q[1], q[2])) - max(min(p[1], p[2]), min(q[1], q[2])) > 2:
                    over += 1
        length = sum(abs(h[2] - h[1]) for h in hs)
        return over * 1000 + cross * 10 + length * 0.001 + (max(asg.values(), default=-1) + 1) * 2

    best, count = [None, None], [0]

    def rec(i, asg):
        if count[0] > 60000:
            return
        if i == len(keys):
            count[0] += 1
            sc = score(asg)
            if best[0] is None or sc < best[0]:
                best[0], best[1] = sc, dict(asg)
            return
        k = keys[i]
        for l in range(lmax):
            if all(not (asg[o] == l and clash(o, k)) for o in keys[:i]):
                asg[k] = l
                rec(i + 1, asg)
        asg.pop(k, None)

    rec(0, {})
    if keys and best[1] is None:
        return None
    used = sorted(set(best[1].values())) if keys else []
    rank = {l: r for r, l in enumerate(used)}
    lane = {bk: gx0 + gut / 2 + (rank[best[1][bk]] - (len(used) - 1) / 2) * STEP for bk in keys}
    routes = []
    for e in edges:
        bk = (e['b'], e['kind'])
        cs, ps = end_specs(e['row'])
        pts = [(edge_x(e['a']), e['yc']), (lane[bk], e['yc']), (lane[bk], e['ya']), (edge_x(e['b']), e['ya'])]
        routes.append({'owner': bk, 'pts': dedupe(pts), 'c': cs, 'p': ps, 'kind': e['kind']})
    for s in selfs:
        x, y, k, c = pos[s['t']]
        ex = edge_x(s['t'])
        d = LOOP_D if k == 0 else -LOOP_D
        y1, y0 = row_y(y, c, s['fk_i']), row_y(y, c, s['pk_i'])
        cs, ps = end_specs(s['row'])
        routes.append({'owner': ('self', s['t']), 'pts': [(ex, y1), (ex + d, y1), (ex + d, y0), (ex, y0)],
                       'c': cs, 'p': ps, 'kind': 'fk'})
    return routes


def dedupe(pts):
    out = [pts[0]]
    for p in pts[1:]:
        if p != out[-1]:
            out.append(p)
    return out


def segments(routes):
    out = []
    for ri, r in enumerate(routes):
        for i in range(len(r['pts']) - 1):
            (x0, y0), (x1, y1) = r['pts'][i], r['pts'][i + 1]
            out.append((ri, r['owner'], x0, y0, x1, y1))
    return out


def crossings(routes):
    """Các điểm cắt (đoạn ngang của đường này với đoạn dọc của đường khác chủ)."""
    sg = segments(routes)
    hops = {}
    n = 0
    loops = crossings.loops = [0]
    for (ri, ow, x0, y0, x1, y1) in sg:
        if y0 != y1:
            continue
        for (rj, ow2, a0, b0, a1, b1) in sg:
            if ow2 == ow or b0 == b1 or a0 != a1:
                continue
            if min(x0, x1) + HOP + 2 < a0 < max(x0, x1) - HOP - 2 and min(b0, b1) < y0 < max(b0, b1):
                hops.setdefault(ri, []).append((y0, a0))
                n += 1
                if ow2[0] == 'self':
                    loops[0] += 1
    return n, hops


def check_routes(routes, pos, name='', verbose=False):
    """V1 chỗ rẽ sát mép, V2 đoạn chồng/sát nhau, V3 ký hiệu chạm đường khác, V4 số điểm cắt, V5 xuyên bảng."""
    sg = segments(routes)
    v1 = v2 = v3 = v5 = 0

    def note(*a):
        if verbose:
            print('     ', *a)
    for r in routes:
        p = r['pts']
        for a, b in ((p[0], p[1]), (p[-1], p[-2])):
            if abs(a[0] - b[0]) + abs(a[1] - b[1]) < CHK_STUB - 0.5:
                v1 += 1
                note('V1', r['owner'], a, b)
    for i in range(len(sg)):
        for j in range(i + 1, len(sg)):
            s, t = sg[i], sg[j]
            if s[1] == t[1]:
                continue
            if s[3] == s[5] and t[3] == t[5] and abs(s[3] - t[3]) < 10 and \
                    min(max(s[2], s[4]), max(t[2], t[4])) - max(min(s[2], s[4]), min(t[2], t[4])) > 4:
                v2 += 1
                note('V2 ngang', s[1:], t[1:])
            elif s[2] == s[4] and t[2] == t[4] and abs(s[2] - t[2]) < 10 and \
                    min(max(s[3], s[5]), max(t[3], t[5])) - max(min(s[3], s[5]), min(t[3], t[5])) > 4:
                v2 += 1
                note('V2 doc', s[1:], t[1:])
    for ri, r in enumerate(routes):
        for spec, a, b in ((r['c'], r['pts'][0], r['pts'][1]), (r['p'], r['pts'][-1], r['pts'][-2])):
            L = sym_zone(spec)
            ux = 1 if b[0] > a[0] else -1
            rx0, rx1 = sorted((a[0] + 1 * ux, a[0] + ux * L))
            ry0, ry1 = a[1] - HALF - 1, a[1] + HALF + 1
            for (rj, ow, x0, y0, x1, y1) in sg:
                if rj == ri:
                    continue
                if min(x0, x1) < rx1 and max(x0, x1) > rx0 and min(y0, y1) < ry1 and max(y0, y1) > ry0:
                    v3 += 1
                    note('V3 ky hieu', routes[ri]['owner'], (a, b), 'cham', ow, (x0, y0, x1, y1))
    for t, (x, y, k, c) in pos.items():
        bx0, bx1, by0, by1 = x + 3, x + BW - 3, y + 3, y + c['h'] - 3
        for (ri, ow, x0, y0, x1, y1) in sg:
            if min(x0, x1) < bx1 and max(x0, x1) > bx0 and min(y0, y1) < by1 and max(y0, y1) > by0:
                v5 += 1
    v4, _ = crossings(routes)
    v4loop = crossings.loops[0]
    res = {'V1': v1, 'V2': v2, 'V3': v3, 'V4': v4, 'V5': v5, 'V4loop': v4loop}
    print('   check %-30s V1=%d V2=%d V3=%d V4(cross)=%d (loop %d) V5=%d' % (name, v1, v2, v3, v4, v4loop, v5))
    return res


def path_d(pts, hops):
    d = 'M%g,%g' % pts[0]
    for i in range(len(pts) - 1):
        (x0, y0), (x1, y1) = pts[i], pts[i + 1]
        if y0 == y1:
            sgn = 1 if x1 > x0 else -1
            for hx in sorted((h[1] for h in hops if h[0] == y0 and min(x0, x1) < h[1] < max(x0, x1)),
                             reverse=sgn < 0):
                d += ' L%g,%g A%g,%g 0 0 %d %g,%g' % (hx - sgn * HOP, y0, HOP, HOP, 1 if sgn > 0 else 0,
                                                       hx + sgn * HOP, y0)
        d += ' L%g,%g' % (x1, y1)
    return d


def draw_figure(fname, schemas, verbose=False):
    for gut in range(MIN_GUT, MIN_GUT + 6 * STEP, STEP):
        bands, pos, gx0, H = layout_fig(schemas, gut)
        routes = route_figure(pos, gx0, gut)
        if routes is not None:
            break
    else:
        raise SystemExit('Không đủ chỗ cho các trục dọc ở ' + fname)
    fw = 2 * PAD + 2 * BW + gut
    s = Svg(fw, H)
    for sc, y0, y1 in bands:
        fill, stroke = BLOCK[SCHEMA_BLOCK[sc]]
        s.rect(2, y0, fw - 4, y1 - y0, fill=fill, stroke=stroke, sw=2.5, rx=14)
        n = sum(1 for t in pos if t.startswith(sc + '.'))
        s.text(PAD, y0 + 31, sc, 24, 800, stroke, 'start', mono=True)
        s.text(PAD + wmono(sc, 24) + 14, y0 + 30, '%d bảng' % n, 18, 400, '#4d5c55', 'start')
    _, hop_map = crossings(routes)
    for ri, r in enumerate(routes):
        color = '#44524b' if r['kind'] == 'fk' else '#6b7872'
        dash = ' stroke-dasharray="9 6"' if r['kind'] == 'x' else ''
        s.add('<path d="%s" fill="none" stroke="%s" stroke-width="%g" stroke-linejoin="round"%s/>'
              % (path_d(r['pts'], hop_map.get(ri, [])), color, 2.4 if r['kind'] == 'fk' else 2.2, dash))
        for spec, a, b in ((r['c'], r['pts'][0], r['pts'][1]), (r['p'], r['pts'][-1], r['pts'][-2])):
            L = max(1e-6, ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2) ** 0.5)
            s.add(sym_svg(a, ((b[0] - a[0]) / L, (b[1] - a[1]) / L), spec, color))
    for t, (x, y, k, c) in pos.items():
        draw_cell(s, c, x, y, BW)
    res = check_routes(routes, pos, fname, verbose)
    io.open(os.path.join(OUT, fname), 'w', encoding='utf-8').write(
        page(s.svg(), legend(), NOTE, fw))
    print('ok', fname, len(pos), 'tables', 'H=%d' % H, 'W=%d' % fw, len(routes), 'routes', 'gut=%d' % gut)
    return res


# ---------------------------------------------------------------- tổng quan 13 schema
SC_POS = {  # schema: (hàng, cột)
    'identity': (0, 0), 'notification': (0, 1), 'media': (0, 2),
    'supplier': (1, 0), 'catalog': (1, 1), 'inventory': (1, 2),
    'procurement': (2, 0), 'retail': (2, 1), 'wholesale': (2, 2), 'payment': (2, 3),
    'engagement': (3, 0), 'fulfillment': (3, 1), 'operations': (3, 3)}
OBW, OBH, OGX, OX0 = 188, 74, 44, 36
OROW_Y = {0: 44, 1: 214, 2: 446, 3: 760}      # đỉnh hàng hộp
OCH = {1: 172, 2: 380, 3: 650}                # trục kênh phía trên hàng i


def ov_box(sc):
    r, c = SC_POS[sc]
    return OX0 + c * (OBW + OGX), OROW_Y[r], OBW, OBH


def overview_pairs():
    cnt = {}
    for t in ORDER:
        for col in TABLES[t]['cols']:
            x = xref(col)
            if x and not col['ref']:
                a, b = t.split('.')[0], x.split('.')[0]
                if a != b and b not in ('identity', 'media'):
                    cnt[(a, b)] = cnt.get((a, b), 0) + 1
    return cnt


def draw_overview(fname):
    # Ma trận phụ thuộc: hàng = schema tham chiếu, cột = schema được tham chiếu; ô ghi số cột tham chiếu
    cnt = overview_pairs()
    nt = {}
    for t in ORDER:
        nt[t.split('.')[0]] = nt.get(t.split('.')[0], 0) + 1
    order = sorted(SC_POS, key=lambda k: (SCHEMA_BLOCK[k] != 'chung', list(BLOCK).index(SCHEMA_BLOCK[k]), SC_POS[k]))
    rows_ = [a for a in order if any((a, b) in cnt for b in order)]
    cols_ = [b for b in order if any((a, b) in cnt for a in order)]
    LW, CW, RH, HH = 190, 106, 50, 70
    H = 30 + HH + len(rows_) * RH + 20
    s = Svg(W, H)
    x0 = (W - LW - CW * len(cols_)) / 2
    y0 = 20
    for j, b in enumerate(cols_):
        fill, stroke = BLOCK[SCHEMA_BLOCK[b]]
        s.rect(x0 + LW + j * CW + 2, y0, CW - 4, HH - 6, fill=fill, stroke=stroke, sw=2, rx=8)
        s.text(x0 + LW + j * CW + CW / 2, y0 + 30, b, 16, 800, INK, 'middle', mono=True)
        s.text(x0 + LW + j * CW + CW / 2, y0 + 54, '%d bảng' % nt[b], 16, 400, '#4d5c55', 'middle')
    for i, a in enumerate(rows_):
        y = y0 + HH + i * RH
        fill, stroke = BLOCK[SCHEMA_BLOCK[a]]
        s.rect(x0, y + 2, LW - 6, RH - 4, fill=fill, stroke=stroke, sw=2, rx=8)
        s.text(x0 + 14, y + 24, a, 18, 800, INK, 'start', mono=True)
        s.text(x0 + 14, y + 42, '%d bảng' % nt[a], 15, 400, '#4d5c55', 'start')
        for j, b in enumerate(cols_):
            cx = x0 + LW + j * CW
            n = cnt.get((a, b))
            s.rect(cx + 2, y + 2, CW - 4, RH - 4, fill='#ffffff' if not n else BLOCK[SCHEMA_BLOCK[b]][0],
                   stroke='#dfe5e1' if not n else BLOCK[SCHEMA_BLOCK[b]][1], sw=1.4, rx=6)
            if n:
                s.text(cx + CW / 2, y + 33, str(n), 22, 800, INK, 'middle')
    leg = ('<span>Hàng: schema có cột tham chiếu; cột: schema được tham chiếu; số = số cột tham chiếu (bằng định danh, '
           'không phải khóa ngoại vật lý); màu ô theo khối của schema được tham chiếu</span>')
    note = ('Không đưa identity và media vào cột vì hầu hết schema đều tham chiếu tới hai schema này. '
            'Tên schema trùng với 13 mô-đun.')
    io.open(os.path.join(OUT, fname), 'w', encoding='utf-8').write(page(s.svg(), leg, note))
    print('ok', fname, len(rows_), 'x', len(cols_))


def legend():
    def glyph(spec):
        col = '#44524b'
        return ('<svg width="54" height="24" viewBox="0 0 54 24"><line x1="0" y1="12" x2="52" y2="12" stroke="%s" '
                'stroke-width="2.4"/>%s</svg>' % (col, sym_svg((52, 12), (-1, 0), spec, col)))
    return ('<span><i class="sw" style="background:#fff;border-color:#1f8a4c"></i>Bảng (khung màu theo schema)</span>'
            '<span><i class="sw" style="background:#f6f7f6;border-color:#8a948f;border-style:dashed"></i>Bảng chỉ thiết kế</span>'
            '<span><i class="ln"></i>Khóa ngoại cùng schema</span>'
            '<span><i class="ln" style="border-top:3px dashed #6b7872"></i>Tham chiếu định danh (RB3)</span>'
            '<span>%sĐúng một (FK bắt buộc)</span>'
            '<span>%sKhông hoặc một (FK cho phép NULL)</span>'
            '<span>%sKhông hoặc nhiều</span>') % (glyph(('one', False)), glyph(('one', True)), glyph(('many', True)))


NOTE = ('PK: khóa chính; FK: khóa ngoại; dòng “→ schema.bảng”: tham chiếu bằng định danh tới bảng đích, '
        'vẽ nét đứt khi đích nằm trong cùng hình. Ký hiệu cạnh bảng cha: đúng một hoặc không hoặc một; cạnh bảng con: '
        'không hoặc nhiều. Vòng nhỏ sát mép bảng là khóa ngoại trỏ về chính bảng đó. '
        'Không vẽ đường tới bảng được từ 4 bảng trở lên trỏ vào (chỉ ghi ở cột bên phải).')


def page(svg, legend_html, note='', width=None):
    width = width or W
    return '''<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<!-- Sinh tự động bởi gen_erd.py; ảnh rộng %d px co về 16 cm, chữ 18,5px ~ 8,5pt. -->
<style>
  *{box-sizing:border-box;}
  body{margin:0; padding:10px; width:%dpx; background:#fff; font-family:%s; color:#16241e;}
  .legend{display:flex; flex-wrap:wrap; gap:6px 22px; margin-top:10px; font-size:17px; color:#33413a; align-items:center;}
  .legend span{display:inline-flex; align-items:center; gap:8px;}
  .sw{width:30px; height:20px; border-radius:5px; display:inline-block; border:2px solid; flex:none;}
  .ln{width:40px; height:0; border-top:3px solid #44524b; display:inline-block;}
  .note{margin-top:6px; font-size:17px; color:#4d5c55;}
</style>
</head>
<body>
  <div>%s</div>
  <div class="legend">%s</div>
  %s
</body>
</html>
''' % (width + 20, width + 20, FONT, svg, legend_html, '<div class="note">%s</div>' % html.escape(note) if note else '')


FIGS = [
    ('erd-dinh-danh.html', ['identity']),
    ('erd-thong-bao-tep.html', ['notification', 'media']),
    ('erd-nha-cung-cap-ton-kho.html', ['supplier', 'inventory']),
    ('erd-danh-muc.html', ['catalog']),
    ('erd-ban-le.html', ['retail']),
    ('erd-thu-mua.html', ['procurement']),
    ('erd-thanh-toan.html', ['payment']),
    ('erd-ban-si.html', ['wholesale']),
    ('erd-giao-hang-doi-tra.html', ['fulfillment']),
    ('erd-danh-gia-van-hanh.html', ['engagement', 'operations']),
]


# ---------------------------------------------------------------- Phụ lục D
def tex(s):
    s = s.replace('\\', '\\textbackslash{}')
    for a, b in (('&', '\\&'), ('%', '\\%'), ('#', '\\#'), ('_', '\\_'), ('$', '\\$'), ('{', '\\{'), ('}', '\\}')):
        s = s.replace(a, b)
    s = s.replace('\\textbackslash\\{\\}', '\\textbackslash{}')
    return (s.replace('→', '$\\to$').replace('≤', '$\\le$').replace('–', '--').replace('…', '\\ldots{}')
            .replace('`', ''))


def tt(s):
    # cho phép ngắt dòng sau dấu gạch dưới trong tên dài
    return '\\texttt{%s}' % tex(s).replace('\\_', '\\_\\allowbreak{}')


BLOCKS = [
    ('Nền tảng chung', ['identity', 'notification', 'media']),
    ('Nguồn cung', ['supplier', 'catalog', 'inventory']),
    ('Giao dịch', ['procurement', 'retail', 'wholesale', 'payment']),
    ('Sau bán', ['fulfillment', 'engagement']),
    ('Vận hành', ['operations']),
]


def col_rows(t):
    rows = []
    for c in t['cols']:
        typ = c['type']
        kind = []
        if c['pk']:
            kind.append('PK')
        if c['ref']:
            kind.append('FK $\\to$ %s' % tt(c['ref'][1].split('.', 1)[1]))
        x = xref(c)
        if x and not c['ref']:
            kind.append('$\\to$ %s' % tt(x))
        if c['uq']:
            kind.append('duy nhất')
        if c['nn'] and not c['pk']:
            kind.append('bắt buộc')
        desc = re.sub(r'^→ [\w.]+(?: \|)?\s*', '', c['note'])
        if typ in ENUMS:
            vals = ', '.join(v + (' (%s)' % n if n else '') for v, n in ENUMS[typ])
            desc = (desc + '. ' if desc else '') + 'Giá trị: ' + vals
            typ = 'enum'
        if c['default'] and c['default'] != '`now()`' and not c['default'].startswith('`'):
            desc = (desc + '. ' if desc else '') + 'Mặc định: ' + c['default']
        second = tt(typ) + ('; ' + ', '.join(kind) if kind else '')
        rows.append('%s & %s & %s \\\\' % (tt(c['name']), second, tex(desc) if desc else ''))
    return rows


def appendix():
    n_tab = len(ORDER)
    n_col = sum(len(TABLES[t]['cols']) for t in ORDER)
    n_fk = sum(1 for t in ORDER for c in TABLES[t]['cols'] if c['ref'])
    L = []
    L.append('% Phụ lục D — từ điển dữ liệu. SINH TỰ ĐỘNG từ schema.dbml bằng tools/diagrams/gen_erd.py; không sửa tay.')
    L.append('')
    L.append('\\section*{Phụ lục D. Từ điển dữ liệu và sơ đồ ERD}')
    L.append('\\label{apdx:tudien}')
    L.append('\\addcontentsline{toc}{section}{Phụ lục D. Từ điển dữ liệu và sơ đồ ERD}')
    L.append('')
    L.append('Cơ sở dữ liệu gồm %d bảng, %d cột, chia thành 13 schema trùng tên và ranh giới với 13 mô-đun tại '
             'Bảng~\\ref{tab:module-io}; sơ đồ quan hệ ở Hình~\\ref{fig:erd-tong-quan} và các hình ERD theo miền cuối phụ lục này. '
             'Các Bảng~\\ref{tab:db-identity} đến~\\ref{tab:db-operations} ghi, với mỗi bảng, mục đích, số cột và các cột khóa. Danh sách đầy đủ từng cột (kiểu, ràng buộc, giá trị hợp lệ) '
             'nằm trong tệp lược đồ \\texttt{report/schema.dbml} của dự án, nguồn sinh duy nhất của bảng này và các hình ERD nên luôn khớp nhau. '
             'Quy ước cột cuối:' % (n_tab, n_col))
    L.append('\\begin{itemize}')
    L.append('    \\item \\textbf{PK} --- khóa chính; \\textbf{FK $\\to$ bảng} --- khóa ngoại tới bảng trong cùng schema '
             '(%d khóa ngoại);' % n_fk)
    L.append('    \\item \\textbf{$\\to$ schema.bảng} --- tham chiếu sang schema khác bằng định danh, không tạo khóa '
             'ngoại vật lý, theo ràng buộc RB3 tại mục~\\ref{sec:kientruc}; tính nhất quán do mô-đun sở hữu bảng đích '
             'bảo đảm qua giao diện công khai và sự kiện.')
    L.append('\\end{itemize}')
    L.append('Bảng ghi \\emph{chỉ thiết kế} có trong lược đồ để không phải đổi cấu trúc khi mở rộng, nhưng bản '
             'hiện thực không ghi dữ liệu vào.')
    L.append('')
    for bname, schemas in BLOCKS:
        L.append('\\paragraph*{Khối %s}' % bname)
        L.append('')
        for sc in schemas:
            ts = [t for t in ORDER if t.startswith(sc + '.')]
            L.append('\\begingroup')
            L.append('\\tblsetup\\footnotesize\\renewcommand{\\arraystretch}{1.1}')
            L.append('\\begin{longtable}{L{3.20cm} L{5.60cm} L{1.10cm} L{5.00cm}}')
            L.append('\\caption{Các bảng của schema \\texttt{%s} (%d bảng)}' % (sc, len(ts)))
            L.append('\\label{tab:db-%s} \\\\' % sc)
            hdr = ['\\toprule', '\\rowcolor{tblheadbg}',
                   '\\textbf{Bảng} & \\textbf{Mục đích} & \\textbf{Số cột} & \\textbf{Khóa, tham chiếu} \\\\', '\\midrule']
            L += hdr + ['\\endfirsthead'] + hdr + ['\\endhead', '\\bottomrule', '\\endfoot']
            for t in ts:
                T = TABLES[t]
                keys = []
                for c in T['cols']:
                    if c['pk']:
                        keys.append('PK %s' % tt(c['name']))
                    elif c['ref']:
                        keys.append('%s FK $\\to$ %s' % (tt(c['name']), tt(c['ref'][1].split('.', 1)[1])))
                    elif xref(c):
                        keys.append('%s $\\to$ %s' % (tt(c['name']), tt(xref(c))))
                L.append('%s & %s & %d & %s \\\\' % (tt(t.split('.', 1)[1]), tex(T['note']), len(T['cols']),
                                                  '; '.join(keys)))
            L.append('\\end{longtable}')
            L.append('\\endgroup')
            L.append('')
    io.open(os.path.join(ROOT, 'backmatter', 'phuluc-csdl.tex'), 'w', encoding='utf-8', newline='\n').write(
        '\n'.join(L) + '\n')
    print('ok phuluc-csdl.tex', n_tab, n_col, n_fk)




# ---------------------------------------------------------------- EERD khái niệm theo miền (thân Chương 5)
# Ký hiệu Elmasri–Navathe: thực thể yếu khung đôi, quan hệ xác định hình thoi đôi, tham gia toàn phần nét đôi,
# vòng d/o là chuyên biệt hóa rời nhau/chồng lấn, vòng U là kiểu hợp (category). Vị trí đặt tay trong EERD_FIGS.
E_TITLE, E_TBL, E_ATTR, E_REL, E_CARD = 19, 16.5, 16.5, 17, 18
E_KIND = {'strong': ('#ffffff', INK, None), 'weak': ('#ffffff', INK, None), 'ref': ('#f3f5f4', '#7d8882', None),
          'design': ('#f6f7f6', '#8a948f', '8 6')}


def e_height(e):
    return 30 + (20 if e.get('table') else 0) + 22 * len(e.get('attrs', [])) + 12


def e_anchor(e, side, off=0):
    x, y, w, h = e['x'], e['y'], e['w'], e['h']
    return {'t': (x + w / 2 + off, y), 'b': (x + w / 2 + off, y + h), 'l': (x, y + h / 2 + off),
            'r': (x + w, y + h / 2 + off)}[side]


def r_anchor(r, side):
    x, y, hw, hh = r['x'], r['y'], r['hw'], 30
    return {'t': (x, y - hh), 'b': (x, y + hh), 'l': (x - hw, y), 'r': (x + hw, y)}[side]


def e_line(s, pts, total=False, dash=None, color='#44524b'):
    p = ' '.join('%g,%g' % q for q in pts)
    d = ' stroke-dasharray="%s"' % dash if dash else ''
    if total:
        s.add('<polyline points="%s" fill="none" stroke="%s" stroke-width="7.4"%s/>' % (p, color, d))
        s.add('<polyline points="%s" fill="none" stroke="#ffffff" stroke-width="2.8"/>' % p)
    else:
        s.add('<polyline points="%s" fill="none" stroke="%s" stroke-width="2.4"%s/>' % (p, color, d))


def subset_mark(s, a, b, color='#44524b'):
    """Ký hiệu tập con (chữ U nằm ngang trên đoạn a→b, miệng quay về phía a)."""
    mx, my = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
    L = max(1e-6, ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2) ** 0.5)
    ux, uy = (b[0] - a[0]) / L, (b[1] - a[1]) / L
    nx, ny = -uy, ux
    p0 = (mx + nx * 10 - ux * 6, my + ny * 10 - uy * 6)
    p1 = (mx - nx * 10 - ux * 6, my - ny * 10 - uy * 6)
    c = (mx + ux * 14, my + uy * 14)
    s.add('<path d="M%g,%g Q%g,%g %g,%g" fill="none" stroke="%s" stroke-width="2.6"/>'
          % (p0[0], p0[1], c[0], c[1], p1[0], p1[1], color))


def route(a, side_a, b, via):
    if via is not None:
        return [a] + list(via) + [b]
    if abs(a[0] - b[0]) < 0.5 or abs(a[1] - b[1]) < 0.5:
        return [a, b]
    return [a, (b[0], a[1]) if side_a in 'lr' else (a[0], b[1]), b]


def draw_eerd(fname, spec):
    ents = {e['id']: dict(e) for e in spec['entities']}
    for e in ents.values():
        e['h'] = e_height(e)
    rels = {r['id']: dict(r, hw=r.get('hw', 64)) for r in spec.get('rels', [])}
    s = Svg(spec['W'], spec['H'])
    # đường nối thực thể – quan hệ
    for ed in spec.get('edges', []):
        eid, rid, card, total, se, sr = ed[:6]
        opt = ed[6] if len(ed) > 6 else {}
        e, r = ents[eid], rels[rid]
        a, b = e_anchor(e, se, opt.get('off', 0)), r_anchor(r, sr)
        pts = route(a, se, b, opt.get('via'))
        dash = '8 6' if (e['kind'] == 'design' or r.get('design')) else None
        e_line(s, pts, total, dash)
        if card:
            q, p = pts[-1], pts[-2]
            L = max(1e-6, ((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2) ** 0.5)
            ux, uy = (p[0] - q[0]) / L, (p[1] - q[1]) / L
            if 'lab' in opt:
                lx, ly = q[0] + opt['lab'][0], q[1] + opt['lab'][1]
            elif abs(uy) > 0.5:        # đoạn dọc: số đặt bên phải, sát đỉnh hình thoi
                lx, ly = q[0] + 12, q[1] + uy * 16 + 6
            else:                      # đoạn ngang: số đặt giữa đoạn, phía trên
                lx, ly = (q[0] + p[0]) / 2, q[1] - 9
            s.text(lx, ly, card, E_CARD, 700, '#16241e', 'start' if abs(uy) > 0.5 else 'middle')
    # chuyên biệt hóa và kiểu hợp
    for sp in spec.get('specs', []):
        cx, cy, R = sp['x'], sp['y'], 19
        if sp['kind'] in 'do':
            sup = ents[sp['super']]
            a = e_anchor(sup, 'b', sp.get('off', 0))
            e_line(s, route(a, 'b', (cx, cy - R), sp.get('via')), sp.get('total', False))
            for sid in sp['subs']:
                sub = ents[sid]
                t = e_anchor(sub, sp.get('sub_side', 't'))
                if sp.get('sub_side', 't') == 't':
                    ymid = sp.get('ymid', (cy + R + t[1]) / 2)
                    pts = [(cx, cy + R), (cx, ymid), (t[0], ymid), t] if abs(t[0] - cx) > 0.5 else [(cx, cy + R), t]
                else:
                    pts = [(cx + (R if t[0] > cx else -R), cy), (t[0] + (-30 if t[0] > cx else 30), cy),
                           (t[0] + (-30 if t[0] > cx else 30), t[1]), t]
                e_line(s, pts)
                subset_mark(s, pts[-2], pts[-1])
            if sp.get('label'):
                s.text(cx + R + 8, cy - R - 4, sp['label'], E_TBL, 400, '#4d5c55', 'start', mono=True)
        else:   # U: các lớp cha nối vào vòng, vòng nối tới thực thể kiểu hợp
            for sid, side, via in sp['supers']:
                a = e_anchor(ents[sid], side)
                e_line(s, route(a, side, (cx, cy), via))
            cat = ents[sp['cat']]
            t = e_anchor(cat, sp.get('cat_side', 't'))
            pts = route((cx, cy), 'b', t, sp.get('cat_via'))
            e_line(s, pts)
            subset_mark(s, pts[-2], pts[-1])
        s.add('<circle cx="%g" cy="%g" r="%g" fill="#ffffff" stroke="%s" stroke-width="2.4"/>' % (cx, cy, R, INK))
        s.text(cx, cy + 7, sp['kind'] if sp['kind'] != 'U' else '∪', 21, 700, INK, 'middle')
    # quan hệ
    for r in rels.values():
        x, y, hw, hh = r['x'], r['y'], r['hw'], 30
        dash = ' stroke-dasharray="7 5"' if r.get('design') else ''
        fill = '#f6f7f6' if r.get('design') else '#ffffff'
        s.add('<polygon points="%g,%g %g,%g %g,%g %g,%g" fill="%s" stroke="%s" stroke-width="2.3"%s/>'
              % (x, y - hh, x + hw, y, x, y + hh, x - hw, y, fill, INK, dash))
        if r.get('ident'):
            k = 6
            s.add('<polygon points="%g,%g %g,%g %g,%g %g,%g" fill="none" stroke="%s" stroke-width="1.8"/>'
                  % (x, y - hh + k, x + hw - 2 * k, y, x, y + hh - k, x - hw + 2 * k, y, INK))
        s.text(x, y + 6, r['name'], E_REL, 600, INK, 'middle')
        if r.get('attr'):
            s.text(x, y + hh + 19, r['attr'], E_TBL, 400, '#33413a', 'middle', mono=True)
    # thực thể
    for e in ents.values():
        x, y, w, h = e['x'], e['y'], e['w'], e['h']
        fill, stroke, dash = E_KIND[e['kind']]
        if e.get('block') and e['kind'] in ('strong', 'weak'):
            fill = BLOCK[e['block']][0]
            stroke = BLOCK[e['block']][1]
        s.rect(x, y, w, h, fill=fill, stroke=stroke, sw=2.4, rx=4, dash=dash)
        if e['kind'] == 'weak':
            s.rect(x + 5, y + 5, w - 10, h - 10, fill='none', stroke=stroke, sw=1.8, rx=2)
        tc = '#5d6a64' if e['kind'] in ('ref', 'design') else INK
        fs = min(E_TITLE, (w - 18) / (0.66 * len(e['title'])))
        s.text(x + w / 2, y + 25, e['title'], fs, 800, tc, 'middle')
        yy = y + 30
        if e.get('table'):
            yy += 20
            s.text(x + w / 2, yy - 3, e['table'], E_TBL, 400, '#4d5c55', 'middle', mono=True)
        for (txt, st) in e.get('attrs', []):
            yy += 22
            shown = '{%s}' % txt if st == 'mv' else txt
            tx = x + 14
            if st == 'nt':
                s.text(x + w / 2, yy - 4, shown, E_TBL + 0.5, 400, '#4d5c55', 'middle', italic=True)
                continue
            s.text(tx, yy - 4, shown, E_ATTR, 700 if st in ('key', 'pkey') else 400, tc, 'start', mono=True)
            if st in ('key', 'pkey'):
                ww = wmono(shown, E_ATTR) * 0.95
                s.add('<line x1="%g" y1="%g" x2="%g" y2="%g" stroke="%s" stroke-width="1.6"%s/>'
                      % (tx, yy - 1, tx + ww, yy - 1, tc, ' stroke-dasharray="5 3"' if st == 'pkey' else ''))
    for (x, y, txt) in spec.get('notes', []):
        s.text(x, y, txt, E_TBL, 400, '#4d5c55', 'start', italic=True)
    io.open(os.path.join(OUT, fname), 'w', encoding='utf-8').write(page(s.svg(), eerd_legend(), '', spec['W']))
    over = [e['id'] for e in ents.values() if e['y'] + e['h'] > spec['H'] or e['x'] + e['w'] > spec['W']]
    print('ok', fname, len(ents), 'entities', len(rels), 'rels', 'H=%d' % spec['H'], 'tràn:' if over else '', over)


def eerd_legend():
    def mini(inner, w=46, h=26):
        return '<svg width="%d" height="%d" viewBox="0 0 %d %d">%s</svg>' % (w, h, w, h, inner)
    ent = mini('<rect x="2" y="3" width="42" height="20" fill="#fff" stroke="#16241e" stroke-width="2"/>')
    weak = mini('<rect x="2" y="3" width="42" height="20" fill="#fff" stroke="#16241e" stroke-width="2"/>'
                '<rect x="6" y="7" width="34" height="12" fill="none" stroke="#16241e" stroke-width="1.5"/>')
    dsg = mini('<rect x="2" y="3" width="42" height="20" fill="#f6f7f6" stroke="#8a948f" stroke-width="2" '
               'stroke-dasharray="6 4"/>')
    ref = mini('<rect x="2" y="3" width="42" height="20" fill="#f3f5f4" stroke="#7d8882" stroke-width="2"/>')
    dia = mini('<polygon points="23,2 44,13 23,24 2,13" fill="#fff" stroke="#16241e" stroke-width="2"/>')
    idia = mini('<polygon points="23,2 44,13 23,24 2,13" fill="#fff" stroke="#16241e" stroke-width="2"/>'
                '<polygon points="23,6 37,13 23,20 9,13" fill="none" stroke="#16241e" stroke-width="1.5"/>')
    tot = mini('<line x1="2" y1="13" x2="44" y2="13" stroke="#44524b" stroke-width="7"/>'
               '<line x1="2" y1="13" x2="44" y2="13" stroke="#fff" stroke-width="2.6"/>')
    return ('<span>%sThực thể (màu theo khối)</span><span>%sThực thể yếu</span><span>%sThực thể ở hình khác</span>'
            '<span>%sSẽ hoàn thiện (chỉ thiết kế dữ liệu)</span><span>%sQuan hệ</span><span>%sQuan hệ xác định</span>'
            '<span>%sTham gia toàn phần</span><span><b>d</b>/<b>o</b>: chuyên biệt hóa rời nhau/chồng lấn; '
            '<b>∪</b>: kiểu hợp</span><span><u>khóa</u>, khóa riêng phần gạch đứt, {thuộc tính đa trị}</span>'
            ) % (ent, weak, ref, dsg, dia, idia, tot)


def _e(id_, title, table, attrs, x, y, w=214, kind='strong', block=None):
    return {'id': id_, 'title': title, 'table': table, 'attrs': attrs, 'x': x, 'y': y, 'w': w, 'kind': kind,
            'block': block}


K, PK_, MV, A, NT = 'key', 'pkey', 'mv', 'plain', 'nt'
X0, X1, X2 = 16, 393, 770      # ba cột thực thể; tâm 123, 500, 877; hình thoi nằm ở tâm rãnh 311,5 và 688,5


def _r(id_, name, x, y, **kw):
    return dict({'id': id_, 'name': name, 'x': x, 'y': y, 'hw': 52}, **kw)


EERD_FIGS = [
    ('eerd-tai-khoan.html', {
        'W': 1000, 'H': 612,
        'entities': [
            _e('otp', 'MÃ OTP', 'otp_challenges', [('id', K), ('purpose', A), ('expires_at', A)], X0, 43, block='chung'),
            _e('user', 'TÀI KHOẢN', 'users', [('id', K), ('email', A), ('phone', A), ('totp_secret_enc', A),
                                              ('status', A), ('role', MV)], X1, 10, block='chung'),
            _e('addr', 'ĐỊA CHỈ', 'addresses', [('id', K), ('recipient_name', A), ('province', A)], X2, 43,
               block='chung'),
            _e('retail', 'KHÁCH LẺ', '', [('không có bảng riêng', NT)], 16, 330, 220, block='chung'),
            _e('biz', 'KHÁCH SỈ', 'businesses', [('id', K), ('company_name', A), ('tax_code', A),
                                                ('verification_status', A)], 266, 330, 220, block='chung'),
            _e('sup', 'NHÀ CUNG CẤP', 'suppliers', [('id', K), ('display_name', A), ('growing_region', A),
                                                   ('tax_type', A)], 516, 330, 220, block='cung'),
            _e('staff', 'NHÂN VIÊN', '', [('sáu vai trò nội bộ,', NT), ('không có bảng riêng', NT)], 766, 330,
               220, block='vh'),
        ],
        'rels': [_r('r_otp', 'nhận', 311.5, 107), _r('r_addr', 'có', 688.5, 107),
                 _r('r_sa', 'phân công', 751, 540, hw=62, attr='support_assignments')],
        'edges': [('user', 'r_otp', '1', False, 'l', 'r'), ('otp', 'r_otp', 'N', True, 'r', 'l'),
                  ('user', 'r_addr', '1', False, 'r', 'l'), ('addr', 'r_addr', 'N', True, 'l', 'r'),
                  ('sup', 'r_sa', 'N', False, 'b', 'l', {'off': -40}), ('staff', 'r_sa', 'M', False, 'b', 'r')],
        'specs': [{'kind': 'o', 'x': 500, 'y': 250, 'super': 'user', 'subs': ['retail', 'biz', 'sup', 'staff'],
                   'total': True, 'label': 'role', 'ymid': 298}],
    }),
    ('eerd-danh-muc.html', {
        'W': 1000, 'H': 880,
        'entities': [
            _e('concept', 'KHÁI NIỆM TÌM KIẾM', 'search_concepts', [('id', K), ('key_phrase', A), ('status', A),
                                                                  ('source', A), ('confidence', A)], X0, 10,
               kind='design'),
            _e('sup', 'NHÀ CUNG CẤP', 'suppliers', [], X1, 10, kind='ref'),
            _e('cert', 'CHỨNG NHẬN', 'certifications', [('id', K), ('type', A), ('expiry_date', A),
                                                       ('approval_status', A)], X2, 10, block='cung'),
            _e('cat', 'DANH MỤC', 'categories', [('id', K), ('name', A), ('is_leaf', A)], X0, 322, block='cung'),
            _e('prod', 'SẢN PHẨM', 'products', [('id', K), ('name', A), ('unit', A), ('status', A),
                                               ('search_tsv', A)], X1, 300, block='cung'),
            _e('emb', 'VECTOR SẢN PHẨM', 'product_embeddings', [('embedding', A), ('model_version', A)], X2, 333,
               kind='weak', block='cung'),
            _e('qlog', 'NHẬT KÝ TRUY VẤN', 'search_query_logs', [('id', K), ('normalized_query', A),
                                                               ('result_count', A), ('searched_at', A)], X0, 610,
               kind='design'),
            _e('batch', 'LÔ HÀNG', 'batches', [('id', K), ('batch_code', A), ('qr_token', A), ('best_before', A),
                                              ('recalled_at', A)], X1, 600, block='cung'),
            _e('flog', 'NHẬT KÝ CANH TÁC', 'farming_logs', [('id', K), ('activity_date', A), ('activity', A),
                                                           ('published_at', A)], X2, 611, block='cung'),
        ],
        'rels': [_r('r_cert', 'có', 688.5, 41), _r('r_cc', 'trỏ tới', 123, 245, design=True),
                 _r('r_post', 'đăng', 500, 245), _r('r_in', 'thuộc', 311.5, 386), _r('r_emb', 'nhúng', 688.5, 386,
                                                                                     ident=True),
                 _r('r_par', 'cha của', 123, 520, hw=56), _r('r_has', 'gồm', 500, 540),
                 _r('r_log', 'ghi', 688.5, 686), _r('r_fix', 'đính chính', 877, 826, hw=62)],
        'edges': [('sup', 'r_cert', '1', False, 'r', 'l'), ('cert', 'r_cert', 'N', True, 'l', 'r', {'off': -44}),
                  ('concept', 'r_cc', 'N', False, 'b', 't'), ('cat', 'r_cc', '1', False, 't', 'b'),
                  ('sup', 'r_post', '1', False, 'b', 't'), ('prod', 'r_post', 'N', True, 't', 'b'),
                  ('cat', 'r_in', '1', False, 'r', 'l'), ('prod', 'r_in', 'N', True, 'l', 'r'),
                  ('prod', 'r_emb', '1', False, 'r', 'l'), ('emb', 'r_emb', '1', True, 'l', 'r'),
                  ('cat', 'r_par', '1', False, 'b', 'l', {'off': -80, 'lab': (-22, -14)}),
                  ('cat', 'r_par', 'N', False, 'b', 'r', {'off': 80, 'lab': (22, -14)}),
                  ('prod', 'r_has', '1', False, 'b', 't'), ('batch', 'r_has', 'N', True, 't', 'b'),
                  ('batch', 'r_log', '1', False, 'r', 'l'), ('flog', 'r_log', 'N', True, 'l', 'r'),
                  ('flog', 'r_fix', '1', False, 'b', 'l', {'off': -70, 'lab': (-22, -14)}),
                  ('flog', 'r_fix', 'N', False, 'b', 'r', {'off': 70, 'lab': (22, -14)})],
        'notes': [(X0, 790, 'không gắn tài khoản hay phiên')],
    }),
    ('eerd-ton-kho.html', {
        'W': 1000, 'H': 660,
        'entities': [
            _e('batch', 'LÔ HÀNG', 'batches', [], X1, 10, kind='ref'),
            _e('recall', 'THU HỒI LÔ', 'batch_recalls', [('id', K), ('reason', A), ('initiated_at', A),
                                                        ('closed_at', A)], X2, 10, block='cung'),
            _e('res', 'GIỮ CHỖ', 'reservations', [('id', K), ('quantity', A), ('status', A), ('expires_at', A)],
               X0, 252, block='cung'),
            _e('hold', 'DÒNG TỒN', 'stock_holdings', [('id', K), ('owner_type', A), ('location_type', A),
                                                     ('qty_on_hand', A), ('qty_reserved', A), ('is_locked', A)],
               X1, 230, block='cung'),
            _e('mov', 'BÚT TOÁN NHẬP XUẤT', 'stock_movements', [('id', K), ('movement_type', A), ('quantity', A),
                                                               ('source_type', A), ('source_id', A)], X2, 241,
               block='cung'),
            _e('hs', 'TỒN CỦA NHÀ CUNG CẤP', '', [('owner_supplier_id', A)], 200, 560, 260, block='cung'),
            _e('hf', 'TỒN CỦA FARMERY', '', [('hàng đã thu mua', NT)], 540, 560, 260, block='cung'),
        ],
        'rels': [_r('r_rc', 'thu hồi', 688.5, 41), _r('r_in', 'chứa', 500, 160),
                 _r('r_res', 'giữ', 311.5, 327), _r('r_mov', 'ghi sổ', 688.5, 327)],
        'edges': [('batch', 'r_rc', '1', False, 'r', 'l'), ('recall', 'r_rc', '1', False, 'l', 'r', {'off': -44}),
                  ('batch', 'r_in', '1', False, 'b', 't'), ('hold', 'r_in', 'N', True, 't', 'b'),
                  ('hold', 'r_res', '1', False, 'l', 'r'), ('res', 'r_res', 'N', True, 'r', 'l'),
                  ('hold', 'r_mov', '1', False, 'r', 'l'), ('mov', 'r_mov', 'N', True, 'l', 'r')],
        'specs': [{'kind': 'd', 'x': 500, 'y': 480, 'super': 'hold', 'subs': ['hs', 'hf'], 'total': True,
                   'label': 'owner_type', 'ymid': 525}],
    }),
    ('eerd-ban-le.html', {
        'W': 1000, 'H': 1145,
        'entities': [
            _e('cart', 'GIỎ HÀNG', 'carts', [('id', K), ('updated_at', A)], X0, 42, block='gd'),
            _e('list', 'TIN BÁN LẺ', 'listings', [('id', K), ('sale_unit', A), ('unit_price', A), ('status', A)],
               X1, 20, block='gd'),
            _e('prod', 'SẢN PHẨM', 'products', [], X2, 64, kind='ref'),
            _e('buyer', 'KHÁCH LẺ', 'users', [], X0, 344, kind='ref'),
            _e('item', 'DÒNG ĐƠN', 'order_items', [('id', K), ('quantity', A), ('unit_price', A),
                                                  ('line_total', A)], X1, 300, block='gd'),
            _e('hold', 'DÒNG TỒN', 'stock_holdings', [], X2, 344, 214, kind='ref'),
            _e('order', 'ĐƠN LẺ', 'orders', [('id', K), ('order_code', A), ('payment_option', A),
                                            ('total_amount', A), ('status', A), ('reserve_expires_at', A)],
               X1, 580, block='gd'),
            _e('ship', 'VẬN ĐƠN', 'shipments', [('id', K), ('carrier', A), ('slot_start', A), ('status', A)], X2,
               602, block='sau'),
            _e('evt', 'MỐC TRẠNG THÁI', 'order_status_events', [('id', K), ('to_status', A), ('source', A),
                                                              ('occurred_at', A)], X0, 785, block='gd'),
            _e('ws', 'ĐƠN SỈ', 'wholesale_orders', [], X2, 849, kind='ref'),
            _e('payable', 'ĐƠN CẦN THANH TOÁN', '', [('source_type', K), ('source_id', K)], X1, 950,
               block='gd'),
            _e('pay', 'THANH TOÁN', 'payments', [('id', K), ('method', A), ('amount', A), ('status', A),
                                                ('gateway_txn_ref', A)], X0, 960, block='gd'),
            _e('step', 'XÁC THỰC NÂNG', 'step_up_tokens', [('id', K), ('token_hash', A), ('expires_at', A),
                                                          ('consumed_at', A)], X2, 960, kind='design'),
        ],
        'rels': [_r('r_cart', 'chứa', 311.5, 95, attr='cart_items'), _r('r_sell', 'bán qua', 688.5, 95, hw=56),
                 _r('r_own', 'có', 123, 245), _r('r_of', 'theo', 500, 235), _r('r_from', 'lấy từ', 688.5, 375),
                 _r('r_place', 'đặt', 311.5, 677), _r('r_line', 'gồm', 500, 515), _r('r_ship', 'có', 688.5, 677),
                 _r('r_evt', 'qua', 311.5, 860), _r('r_pay', 'trả cho', 311.5, 993, hw=56),
                 _r('r_step', 'cho phép', 688.5, 993, hw=56, design=True)],
        'edges': [('cart', 'r_cart', 'M', False, 'r', 'l'), ('list', 'r_cart', 'N', False, 'l', 'r'),
                  ('list', 'r_sell', 'N', True, 'r', 'l'), ('prod', 'r_sell', '1', False, 'l', 'r'),
                  ('cart', 'r_own', '1', True, 'b', 't'), ('buyer', 'r_own', '1', False, 't', 'b'),
                  ('list', 'r_of', '1', False, 'b', 't'), ('item', 'r_of', 'N', True, 't', 'b'),
                  ('item', 'r_from', 'N', True, 'r', 'l'), ('hold', 'r_from', '1', False, 'l', 'r'),
                  ('buyer', 'r_place', '1', False, 'b', 'l'), ('order', 'r_place', 'N', True, 'l', 'r'),
                  ('order', 'r_line', '1', False, 't', 'b'), ('item', 'r_line', 'N', True, 'b', 't'),
                  ('order', 'r_ship', '1', False, 'r', 'l'), ('ship', 'r_ship', '1', True, 'l', 'r'),
                  ('order', 'r_evt', '1', False, 'b', 'r', {'off': -60}), ('evt', 'r_evt', 'N', True, 'r', 'l'),
                  ('payable', 'r_pay', '1', False, 'l', 'r'), ('pay', 'r_pay', 'N', True, 'r', 'l', {'off': -53}),
                  ('payable', 'r_step', '1', False, 'r', 'l'), ('step', 'r_step', 'N', True, 'l', 'r',
                                                                 {'off': -42})],
        'specs': [{'kind': 'U', 'x': 500, 'y': 880, 'supers': [('order', 'b', None), ('ws', 'l', None)],
                   'cat': 'payable', 'cat_side': 't'}],
    }),
    ('eerd-ban-si.html', {
        'W': 1000, 'H': 1000,
        'entities': [
            _e('biz', 'KHÁCH SỈ', 'businesses', [], X0, 10, kind='ref'),
            _e('prod', 'SẢN PHẨM', 'products', [], X1, 10, kind='ref'),
            _e('sup', 'NHÀ CUNG CẤP', 'suppliers', [], X2, 10, kind='ref'),
            _e('rfq', 'YÊU CẦU BÁO GIÁ', 'rfqs', [('id', K), ('requested_qty', A), ('desired_delivery', A),
                                                  ('status', A)], X1, 210, block='gd'),
            _e('quote', 'BÁO GIÁ', 'rfq_messages', [('id', K), ('proposed_qty', A), ('proposed_price', A),
                                                   ('proposed_delivery', A)], X0, 395, block='gd'),
            _e('ct', 'HỢP ĐỒNG', 'contracts', [('id', K), ('contract_code', A), ('agreed_unit_price', A),
                                              ('total_amount', A), ('status', A)], X1, 520, block='gd'),
            _e('ver', 'PHIÊN BẢN HỢP ĐỒNG', 'contract_versions', [('version', PK_), ('document_hash', A),
                                                               ('created_at', A)], X0, 572, kind='weak',
               block='gd'),
            _e('conf', 'XÁC NHẬN GIAO KẾT', 'contract_confirmations', [('party', PK_), ('version', A),
                                                                     ('document_hash', A), ('confirmed_at', A)],
               X2, 531, kind='weak', block='gd'),
            _e('otp', 'MÃ OTP', 'otp_challenges', [], X2, 800, kind='ref'),
            _e('wo', 'ĐƠN SỈ', 'wholesale_orders', [('id', K), ('shipped_at', A), ('received_at', A),
                                                   ('status', A)], X1, 830, block='gd'),
            _e('hold', 'DÒNG TỒN', 'stock_holdings', [], X0, 874, kind='ref'),
        ],
        'rels': [_r('r_send', 'gửi', 123, 140), _r('r_about', 'về', 500, 140), _r('r_recv', 'nhận', 877, 140),
                 _r('r_reply', 'phản hồi', 311.5, 470, hw=58), _r('r_make', 'lập', 500, 440),
                 _r('r_ver', 'có', 311.5, 606, ident=True), _r('r_conf', 'được ký', 688.5, 606, hw=60, ident=True),
                 _r('r_otp', 'bằng', 877, 740), _r('r_gen', 'sinh', 500, 760), _r('r_take', 'lấy từ', 311.5, 905)],
        'edges': [('biz', 'r_send', '1', False, 'b', 't'), ('rfq', 'r_send', 'N', True, 'l', 'b'),
                  ('prod', 'r_about', '1', False, 'b', 't'), ('rfq', 'r_about', 'N', True, 't', 'b'),
                  ('sup', 'r_recv', '1', False, 'b', 't'), ('rfq', 'r_recv', 'N', True, 'r', 'b'),
                  ('rfq', 'r_reply', '1', False, 'b', 'r', {'off': -80}), ('quote', 'r_reply', 'N', True, 'r', 'l'),
                  ('rfq', 'r_make', '1', False, 'b', 't'), ('ct', 'r_make', '1', True, 't', 'b'),
                  ('ct', 'r_ver', '1', False, 'l', 'r'), ('ver', 'r_ver', 'N', True, 'r', 'l', {'off': -30}),
                  ('ct', 'r_conf', '1', False, 'r', 'l'), ('conf', 'r_conf', '2', True, 'l', 'r'),
                  ('conf', 'r_otp', 'N', True, 'b', 't'), ('otp', 'r_otp', '1', False, 't', 'b'),
                  ('ct', 'r_gen', '1', False, 'b', 't'), ('wo', 'r_gen', '1', True, 't', 'b'),
                  ('wo', 'r_take', 'N', True, 'l', 'r'), ('hold', 'r_take', '1', False, 'r', 'l')],
    }),
]


if __name__ == '__main__':
    for fn, sp in EERD_FIGS:
        draw_eerd(fn, sp)
    draw_overview('erd-tong-quan.html')
    bad = 0
    for fn, scs in FIGS:
        r = draw_figure(fn, scs, '-v' in sys.argv)
        bad += r['V1'] + r['V2'] + r['V3'] + r['V5']
    appendix()
    if bad:
        print('ERD CHECK FAILED: %d violations in V1/V2/V3/V5' % bad)
        sys.exit(1)
