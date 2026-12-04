# -*- coding: utf-8 -*-
"""Đối chiếu bảng cột trong thân mục CSDL (chapters/chuong5/csdl.tex) với schema.dbml: đủ 5 ô, tên, kiểu, ràng buộc.
Bảng thiết kế mới (tab:csdl-moi) chỉ liệt kê, không đối chiếu. Chạy: python tools/diagrams/check_csdl_than.py
"""
import io
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
os.chdir(os.path.join(HERE, "..", ".."))
import gen_erd as g  # noqa: E402

SRC = [os.path.join("chapters", "chuong5", "csdl.tex"), os.path.join("backmatter", "phuluc-csdl-truc.tex")]
BASE = {"bigint", "varchar", "text", "timestamp", "date", "boolean", "jsonb", "int", "smallint", "tsvector"}


def un(s):
    return s.replace("\\_", "_").replace("\\allowbreak{}", "").strip()


def table_block(tex, label):
    i = tex.index("\\label{%s}" % label)
    return tex[i:tex.index("\\end{longtable}", i)]


def rows(block):
    cur, out = None, []
    for ln in block.split("\n"):
        m = re.match(r"\\tbhead\{([^}]*)\}", ln)
        if m:
            cur = un(m.group(1))
            out.append((cur, None))
        elif ln.startswith("\\texttt{") and cur:
            cells = [c.strip() for c in ln.rstrip().rstrip("\\").split(" & ")]
            out.append((cur, cells))
    return out


def dbml_type(c):
    t = c["type"]
    return t.split(".", 1)[1] if t in g.ENUMS else t


def check_row(t, cells, errs):
    name = un(re.match(r"\\texttt\{(.*)\}$", cells[0]).group(1))
    col = next((c for c in g.TABLES[t]["cols"] if c["name"] == name), None)
    if col is None:
        errs.append("%s.%s: cột không có trong DBML" % (t, name))
        return name
    typ, cons = un(cells[1]), un(cells[2])
    if typ != dbml_type(col):
        errs.append("%s.%s: kiểu %s, DBML %s" % (t, name, typ, dbml_type(col)))
    pk = col["pk"] or name in g.TABLES[t]["pk"]
    if pk != bool(re.search(r"\bPK\b", cons)):
        errs.append("%s.%s: PK lệch" % (t, name))
    fk = re.search(r"FK\$\\rightarrow\$(\w+)", cons)
    want_fk = col["ref"][1].split(".", 1)[1] if col["ref"] else None
    if (fk.group(1) if fk else None) != want_fk:
        errs.append("%s.%s: FK %s, DBML %s" % (t, name, fk and fk.group(1), want_fk))
    xr = re.search(r"(?<!FK)\$\\rightarrow\$([\w]+\.[\w]+)", cons)
    want_x = g.xref(col) if not col["ref"] else None
    if (xr.group(1) if xr else None) != want_x:
        errs.append("%s.%s: tham chiếu %s, DBML %s" % (t, name, xr and xr.group(1), want_x))
    uq = bool(re.search(r"\bUQ\b(?! ghép)", cons))
    if uq != col["uq"]:
        errs.append("%s.%s: UNIQUE lệch" % (t, name))
    if (col["nn"] and not pk) != ("NN" in cons):
        errs.append("%s.%s: NOT NULL lệch" % (t, name))
    df = re.search(r"DF (?:\\texttt\{)?([^},]+)", cons)
    want_df = col["default"].strip("`") if col["default"] else None
    if (un(df.group(1)) if df else None) != want_df:
        errs.append("%s.%s: mặc định %s, DBML %s" % (t, name, df and df.group(1), want_df))
    return name


def known_names():
    names = set(g.TABLES)
    for t, tb in g.TABLES.items():
        names.add(t.split(".", 1)[1])
        names.update(c["name"] for c in tb["cols"])
        names.update(t.split(".", 1)[1] + "." + c["name"] for c in tb["cols"])
    names.update(e.split(".", 1)[1] for e in g.ENUMS)
    names.update(v for vals in g.ENUMS.values() for v, _ in vals)
    return names


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    tex = "\n".join(io.open(f, encoding="utf-8").read() for f in SRC)
    errs, body_tables, n_rows = [], [], 0
    seen = {}
    for t, cells in rows(table_block(tex, "tab:csdl-truc")):
        if cells is None:
            if t not in g.TABLES:
                errs.append("%s: bảng không có trong DBML" % t)
            body_tables.append(t)
            seen[t] = []
            continue
        n_rows += 1
        if len(cells) != 5 or any(not c for c in cells):
            errs.append("%s: dòng không đủ 5 ô: %s" % (t, cells))
            continue
        if t in g.TABLES:
            seen[t].append(check_row(t, cells, errs))
    for t in body_tables:
        if t in g.TABLES:
            want = [c["name"] for c in g.TABLES[t]["cols"]]
            if seen[t] != want:
                errs.append("%s: thiếu/thừa/lệch thứ tự cột: %s" % (t, sorted(set(want) ^ set(seen[t]))))
    design, d_rows, d_bad = [], 0, []
    for t, cells in rows(table_block(tex, "tab:csdl-moi")):
        if cells is None:
            design.append(t)
            continue
        d_rows += 1
        if len(cells) != 5 or any(not c for c in cells):
            d_bad.append((t, cells))
    for t in design:
        if t in g.TABLES:
            errs.append("%s: bảng thiết kế mới lại trùng tên bảng đã có" % t)
    # tên trong \texttt của toàn file (ngoài bảng thiết kế mới)
    design_cols = set()
    for t, cells in rows(table_block(tex, "tab:csdl-moi")):
        if cells:
            design_cols.add(un(re.match(r"\\texttt\{(.*)\}$", cells[0]).group(1)))
    known = known_names() | set(design) | {d.split(".", 1)[1] for d in design} | design_cols
    unknown = set()
    for m in re.finditer(r"\\texttt\{((?:[^{}]|\{[^{}]*\})*)\}", tex):
        s = re.sub(r"\\underline\{([^}]*)\}", r"\1", un(m.group(1)))
        for tok in re.findall(r"[a-z][a-z0-9]*(?:[._][a-z0-9]+)+", s):
            parts = [tok] + tok.split(".")
            if not any(p in known for p in parts) or ("." in tok and tok not in known):
                unknown.add(tok)
    print("Bảng trong thân: %d bảng, %d dòng cột" % (len(body_tables), n_rows))
    print("Lệch so với schema.dbml: %d" % len(errs))
    for e in errs:
        print("  -", e)
    print("Tên trong \\texttt không có trong DBML: %d %s" % (len(unknown), sorted(unknown)))
    print("Bảng thiết kế mới (không đối chiếu): %s; %d dòng cột, dòng thiếu ô: %d"
          % (", ".join(design), d_rows, len(d_bad)))
    sys.exit(1 if errs or unknown or d_bad else 0)


if __name__ == "__main__":
    main()
