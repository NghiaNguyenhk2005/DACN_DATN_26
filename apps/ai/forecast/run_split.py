"""Dự báo giá tháng với chia theo thời gian train -> validation -> test.

Validation (rolling-origin) chọn bậc SARIMA, tham số LightGBM và mô hình cho từng mặt hàng; test chỉ chạy cấu hình đã
chốt, một lần, mỗi origin huấn luyện lại trên mọi dữ liệu trước origin. Chạy cả chuỗi nối điểm gãy và chuỗi thô.
Đầu ra: results/split/ (metrics_validation.csv, metrics_test.csv, grid_validation.csv, selection.json,
backtest_test.csv, SUMMARY.md). Chạy: python run_split.py [--val-months 24] [--test-months 24]
"""
import argparse
import csv
import json
from dataclasses import dataclass
from pathlib import Path

import numpy as np
import pandas as pd

from run_forecast import H, HERE, MIN_TRAIN, MODELS, SEASON, fc_lightgbm, fc_prophet, fc_sarima, fc_seasonal_naive, \
    load_series, summarize

VAL_MONTHS = 24
TEST_MONTHS = 24
SARIMA_GRID = [(o, s) for o in [(0, 1, 1), (1, 1, 0), (1, 1, 1), (2, 1, 1)] for s in [(0, 1, 1), (1, 1, 0), (0, 0, 0)]]
LGB_GRID = [{"num_leaves": nl, "n_estimators": ne} for nl in (4, 8, 16) for ne in (100, 200, 400)]
LGB_FIXED = {"n_jobs": 1, "deterministic": True, "force_row_wise": True}
SERIES_MODES = {"spliced": 0.5, "raw": 0.0}


@dataclass(frozen=True)
class Split:
    """Vị trí trên chuỗi: train = [0, train_end), validation = [train_end, test_start), test = [test_start, n).
    Mỗi origin t là vị trí tháng đầu được dự báo; mô hình huấn luyện trên y[:t] và dự báo y[t:t+H]."""
    n: int
    train_end: int
    test_start: int
    val_origins: tuple
    test_origins: tuple


def make_split(n: int, val_months: int = VAL_MONTHS, test_months: int = TEST_MONTHS, h: int = H,
               min_train: int = MIN_TRAIN) -> Split:
    if val_months % h or test_months % h:
        raise ValueError("độ dài khúc validation/test phải chia hết cho tầm dự báo")
    test_start = n - test_months
    train_end = test_start - val_months
    if train_end < min_train:
        raise ValueError(f"khúc train còn {train_end} tháng, cần tối thiểu {min_train}")
    return Split(n, train_end, test_start, tuple(range(train_end, test_start, h)), tuple(range(test_start, n, h)))


def build(model: str, cfg: dict):
    """Trả về hàm (train, h) -> (mean, lo, hi) cho mô hình với cấu hình cfg."""
    if model == "seasonal_naive":
        return lambda y, h: fc_seasonal_naive(y, h)
    if model == "sarima":
        return lambda y, h: fc_sarima(y, h, order=tuple(cfg["order"]), seasonal=tuple(cfg["seasonal"]))
    if model == "prophet":
        return lambda y, h: fc_prophet(y, h)
    if model == "lightgbm":
        return lambda y, h: fc_lightgbm(y, h, **{**cfg, **LGB_FIXED})
    raise KeyError(model)


def cfg_label(model: str, cfg: dict) -> str:
    if model == "sarima":
        return "({},{},{})({},{},{})12".format(*cfg["order"], *cfg["seasonal"])
    if model == "lightgbm":
        return f"leaves={cfg['num_leaves']},trees={cfg['n_estimators']}"
    return "-"


def evaluate(y: pd.Series, origins, fc) -> list[dict]:
    recs = []
    for t in origins:
        train, actual = y.iloc[:t], y.iloc[t:t + H].to_numpy()
        tv = train.to_numpy()
        scale = np.mean(np.abs(tv[SEASON:] - tv[:-SEASON]))  # thang MASE: seasonal naive trong mẫu huấn luyện
        mean, lo, hi = fc(train, H)
        if not np.all(np.isfinite(mean)):
            raise FloatingPointError("dự báo không hữu hạn")
        recs.append({"t": t, "origin": str(train.index[-1]), "actual": actual, "mean": np.asarray(mean),
                     "lo": None if lo is None else np.asarray(lo), "hi": None if hi is None else np.asarray(hi),
                     "scale": scale})
    return recs


def select(y: pd.Series, split: Split, models=MODELS, sarima_grid=SARIMA_GRID, lgb_grid=LGB_GRID) -> dict:
    """Chọn tham số và mô hình chỉ trên khúc validation. Dữ liệu từ test_start trở đi bị cắt trước khi dùng."""
    yv = y.iloc[:split.test_start]
    grid_rows, val_recs, cfgs = [], {}, {}
    for m in models:
        cands = {"sarima": [{"order": o, "seasonal": s} for o, s in sarima_grid],
                 "lightgbm": [dict(p) for p in lgb_grid]}.get(m, [{}])
        best = None
        for cfg in cands:
            try:
                recs = evaluate(yv, split.val_origins, build(m, cfg))
                st = summarize(recs)
            except Exception as e:  # cấu hình không khớp được thì loại, ghi lại lý do
                grid_rows.append({"model": m, "config": cfg_label(m, cfg), "mape": None, "mase": None,
                                  "error": type(e).__name__})
                continue
            if len(cands) > 1:
                grid_rows.append({"model": m, "config": cfg_label(m, cfg), "mape": st["mape"], "mase": st["mase"],
                                  "error": ""})
            if best is None or st["mape"] < best[0]:
                best = (st["mape"], cfg, recs)
        if best is None:
            continue
        cfgs[m], val_recs[m] = best[1], best[2]
    val_stats = {m: summarize(r) for m, r in val_recs.items()}
    chosen = min(val_stats, key=lambda m: (val_stats[m]["mape"], list(models).index(m)))
    return {"configs": cfgs, "chosen": chosen, "val_stats": val_stats, "val_recs": val_recs, "grid": grid_rows,
            "val_origins": [str(yv.index[t - 1]) for t in split.val_origins]}


def run_test(y: pd.Series, split: Split, configs: dict) -> tuple[dict, dict]:
    """Chạy một lần trên khúc test với cấu hình đã chốt; mỗi origin huấn luyện lại trên y[:t]."""
    recs = {m: evaluate(y, split.test_origins, build(m, cfg)) for m, cfg in configs.items()}
    return {m: summarize(r) for m, r in recs.items()}, recs


def run_series(y: pd.Series, split: Split, models=MODELS, sarima_grid=SARIMA_GRID, lgb_grid=LGB_GRID) -> dict:
    sel = select(y, split, models, sarima_grid, lgb_grid)
    test_stats, test_recs = run_test(y, split, sel["configs"])
    return {**sel, "test_stats": test_stats, "test_recs": test_recs}


def segment_of(i: int, split: Split) -> str:
    return "train" if i < split.train_end else ("validation" if i < split.test_start else "test")


def months(y: pd.Series, a: int, b: int) -> str:
    return f"{y.index[a]:%m/%Y}–{y.index[b - 1]:%m/%Y}"


METRIC_COLS = ["mape", "mase", "coverage80", "mape_h1", "mape_h2", "mape_h3", "n_forecasts", "n_origins"]


def _r(v):
    return None if v is None else (round(v, 3) if isinstance(v, float) else v)


def old_results(outdir_old: Path, test_first_origin: str) -> dict:
    """Số của chế độ cũ (16 origin, 48 điểm, chọn trên chính các điểm đo) và MAPE của tham số cố định cũ trên đúng
    các origin thuộc khúc test, đọc từ results/ và results/raw/ nếu có."""
    out = {}
    for mode, d in (("spliced", outdir_old), ("raw", outdir_old / "raw")):
        mp, bp = d / "metrics.csv", d / "backtest.csv"
        if not mp.exists():
            continue
        met = pd.read_csv(mp, encoding="utf-8")
        old = {(r.commodity, r.model): r.mape for r in met.itertuples()}
        old_test = {}
        if bp.exists():
            bt = pd.read_csv(bp, encoding="utf-8")
            bt = bt[bt["origin"] >= test_first_origin]
            for (c, m), g in bt.groupby(["commodity", "model"]):
                old_test[(c, m)] = (float((abs(g["actual"] - g["forecast"]) / g["actual"]).mean() * 100), len(g))
        out[mode] = {"all48": old, "test_window": old_test}
    return out


def write_summary(path: Path, res: dict, info: dict, old: dict, val_m: int, test_m: int) -> None:
    L = []
    name = {"seasonal_naive": "Seasonal naive", "sarima": "SARIMA", "prophet": "Prophet", "lightgbm": "LightGBM"}
    mode_name = {"spliced": "chuỗi nối điểm gãy", "raw": "chuỗi thô"}
    L.append("# Dự báo giá tháng: chia train / validation / test\n")
    L.append("Sinh bởi `run_split.py`; không sửa tay. MAPE, MASE, độ phủ khoảng 80% tính trên các điểm của khúc; "
             f"tầm 3 tháng, bước 3 tháng. Validation {val_m} tháng, test {test_m} tháng cuối.\n")
    L.append("## Cách chia theo mặt hàng\n")
    L.append("| Mặt hàng | Train | Validation (chọn tham số, mô hình) | Test (đo một lần) | Điểm gãy được nối (khúc) |")
    L.append("|---|---|---|---|---|")
    for c, d in info.items():
        br = ", ".join(f"{b} ({s})" for b, s in d["breaks"]) or "không"
        L.append(f"| {c} | {d['train']} ({d['n_train']} tháng) | {d['val']} ({d['n_val_origins']} origin) | "
                 f"{d['test']} ({d['n_test_origins']} origin) | {br} |")
    L.append("")
    L.append("Lưới chọn trên validation: SARIMA trên log giá, bậc không mùa vụ {(0,1,1), (1,1,0), (1,1,1), (2,1,1)} × "
             "mùa vụ {(0,1,1), (1,1,0), (0,0,0)} chu kỳ 12 (12 tổ hợp); LightGBM `num_leaves` {4, 8, 16} × "
             "`n_estimators` {100, 200, 400} (9 tổ hợp, learning_rate 0,05, random_state 0, một luồng, deterministic). "
             "Seasonal naive và Prophet không có tham số chọn. Tiêu chí: MAPE trên các điểm validation; mô hình chọn "
             "cho mặt hàng là mô hình (đã chỉnh tham số) có MAPE validation thấp nhất.\n")
    for mode in ("spliced", "raw"):
        R = res[mode]
        L.append(f"## Kết quả — {mode_name[mode]}\n")
        L.append("### Lựa chọn trên validation\n")
        L.append("| Mặt hàng | Bậc SARIMA | Tham số LightGBM | Mô hình chọn | MAPE val (%) |")
        L.append("|---|---|---|---|---|")
        for c, r in R.items():
            L.append(f"| {c} | {cfg_label('sarima', r['configs']['sarima'])} | "
                     f"{cfg_label('lightgbm', r['configs']['lightgbm'])} | {name[r['chosen']]} | "
                     f"{r['val_stats'][r['chosen']]['mape']:.2f} |")
        L.append("")
        for seg, key in (("Validation", "val_stats"), ("Test", "test_stats")):
            L.append(f"### {seg}: MAPE % / MASE / độ phủ 80 % (in đậm: mô hình chọn)\n")
            L.append("| Mặt hàng | " + " | ".join(name[m] for m in MODELS) + " |")
            L.append("|---|" + "---|" * len(MODELS))
            for c, r in R.items():
                cells = []
                for m in MODELS:
                    s = r[key].get(m)
                    if s is None:
                        cells.append("—")
                        continue
                    cov = "—" if s["coverage80"] is None else f"{s['coverage80']:.0f}"
                    txt = f"{s['mape']:.2f} / {s['mase']:.2f} / {cov}"
                    cells.append(f"**{txt}**" if m == r["chosen"] else txt)
                L.append(f"| {c} | " + " | ".join(cells) + " |")
            L.append("")
        L.append("### Mô hình chọn trên test, MAPE theo tầm\n")
        L.append("| Mặt hàng | Mô hình | MAPE | MASE | Độ phủ 80 % | MAPE t+1 | t+2 | t+3 |")
        L.append("|---|---|---|---|---|---|---|---|")
        for c, r in R.items():
            s = r["test_stats"][r["chosen"]]
            cov = "—" if s["coverage80"] is None else f"{s['coverage80']:.1f}"
            L.append(f"| {c} | {name[r['chosen']]} | {s['mape']:.2f} | {s['mase']:.2f} | {cov} | "
                     f"{s['mape_h1']:.2f} | {s['mape_h2']:.2f} | {s['mape_h3']:.2f} |")
        L.append("")
        o = old.get(mode)
        if o:
            L.append("### So với chế độ cũ (16 origin, 48 điểm 02/2021–01/2025, tham số cố định, chọn trên chính các "
                     "điểm đo)\n")
            L.append("| Mặt hàng | Cũ: mô hình chọn, MAPE 48 điểm | Cũ: cùng mô hình, tham số cố định, MAPE trên 24 "
                     "điểm test | Mới: mô hình chọn trên validation, MAPE test |")
            L.append("|---|---|---|---|")
            for c, r in R.items():
                cand = {m: v for (cc, m), v in o["all48"].items() if cc == c}
                if not cand:
                    continue
                ob = min(cand, key=cand.get)
                tw = o["test_window"].get((c, ob))
                tw_txt = "—" if tw is None else f"{tw[0]:.2f} ({tw[1]} điểm)"
                L.append(f"| {c} | {name[ob]} {cand[ob]:.2f} | {name[ob]} {tw_txt} | {name[r['chosen']]} "
                         f"{r['test_stats'][r['chosen']]['mape']:.2f} |")
            L.append("")
    L.append("## Ghi chú\n")
    L.append("- Test không tham gia chọn: hàm chọn cắt chuỗi tại tháng đầu khúc test trước khi chạy; các origin test "
             "chỉ dùng cấu hình đã ghi ở `selection.json`. Bộ kiểm `tests/test_split.py` kiểm điều này.")
    L.append("- Nối điểm gãy (chuỗi nối) dò trên toàn chuỗi như chế độ cũ. Các điểm gãy đều trước khúc test nên mọi "
             "origin test chỉ dùng tỷ lệ nối đã quan sát được; với các origin validation trước 01/2022, phần lịch sử "
             "được nhân với tỷ lệ của tháng gãy về sau (đổi thang hằng số, không đổi hình dạng chuỗi).")
    L.append("- Chuỗi thô: khúc test nằm hoàn toàn sau điểm gãy 01/2022, nên mô hình học trên lịch sử có bước nhảy mức "
             "giá; validation chứa chính điểm gãy nên MAPE validation của chuỗi thô cao và lựa chọn bị chi phối bởi "
             "các origin quanh điểm gãy.")
    L.append("- Khoai tây không có điểm gãy nên kết quả hai chế độ giống nhau.")
    path.write_text("\n".join(L) + "\n", encoding="utf-8")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--input", default=str(HERE / "data" / "faostat_vn_monthly.csv"))
    ap.add_argument("--outdir", default=str(HERE / "results" / "split"))
    ap.add_argument("--old-dir", default=str(HERE / "results"), help="thư mục kết quả chế độ cũ để so sánh")
    ap.add_argument("--val-months", type=int, default=VAL_MONTHS)
    ap.add_argument("--test-months", type=int, default=TEST_MONTHS)
    args = ap.parse_args()
    outdir = Path(args.outdir)
    outdir.mkdir(parents=True, exist_ok=True)
    np.random.seed(0)

    res, info, sel_json = {}, {}, {}
    grid_rows, val_rows, test_rows, bt_rows = [], [], [], []
    for mode, thresh in SERIES_MODES.items():
        series = load_series(Path(args.input), thresh)
        res[mode], sel_json[mode] = {}, {}
        for c, s in series.items():
            y = s["y"]
            sp = make_split(len(y), args.val_months, args.test_months)
            if mode == "spliced":
                info[c] = {"train": months(y, 0, sp.train_end), "n_train": sp.train_end,
                           "val": months(y, sp.train_end, sp.test_start), "n_val_origins": len(sp.val_origins),
                           "test": months(y, sp.test_start, sp.n), "n_test_origins": len(sp.test_origins),
                           "breaks": [(b, segment_of(y.index.get_loc(pd.Period(b, freq="M")), sp))
                                      for b in s["breaks"]]}
            r = run_series(y, sp)
            res[mode][c] = r
            sel_json[mode][c] = {"split": {k: info[c][k] for k in ("train", "val", "test")},
                                 "valOrigins": r["val_origins"],
                                 "testOrigins": [str(y.index[t - 1]) for t in sp.test_origins],
                                 "breaks": [list(b) for b in info[c]["breaks"]] if mode == "spliced" else [],
                                 "sarima": {"order": list(r["configs"]["sarima"]["order"]),
                                            "seasonal": list(r["configs"]["sarima"]["seasonal"])},
                                 "lightgbm": r["configs"]["lightgbm"], "chosenModel": r["chosen"],
                                 "valMape": {m: round(v["mape"], 3) for m, v in r["val_stats"].items()}}
            for g in r["grid"]:
                grid_rows.append({"series": mode, "commodity": c, **{k: _r(v) for k, v in g.items()}})
            for rows, key in ((val_rows, "val_stats"), (test_rows, "test_stats")):
                for m, st in r[key].items():
                    rows.append({"series": mode, "commodity": c, "model": m,
                                 "config": cfg_label(m, r["configs"][m]), "chosen": int(m == r["chosen"]),
                                 **{k: _r(st.get(k)) for k in METRIC_COLS}})
            for m, recs in r["test_recs"].items():
                for rec in recs:
                    for h in range(H):
                        bt_rows.append([mode, c, m, rec["origin"], h + 1, str(y.index[rec["t"] + h]),
                                        float(rec["actual"][h]), float(rec["mean"][h]),
                                        None if rec["lo"] is None else float(rec["lo"][h]),
                                        None if rec["hi"] is None else float(rec["hi"][h])])
            print(mode, c.encode("ascii", "replace").decode(), "chosen:", r["chosen"],
                  "test MAPE:", round(r["test_stats"][r["chosen"]]["mape"], 2))

    cols = ["series", "commodity", "model", "config", "chosen"] + METRIC_COLS
    for fname, rows in (("metrics_validation.csv", val_rows), ("metrics_test.csv", test_rows)):
        with (outdir / fname).open("w", encoding="utf-8", newline="") as f:
            w = csv.DictWriter(f, fieldnames=cols)
            w.writeheader()
            w.writerows(rows)
    with (outdir / "grid_validation.csv").open("w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=["series", "commodity", "model", "config", "mape", "mase", "error"])
        w.writeheader()
        w.writerows(grid_rows)
    with (outdir / "backtest_test.csv").open("w", encoding="utf-8", newline="") as f:
        w = csv.writer(f)
        w.writerow(["series", "commodity", "model", "origin", "horizon", "month", "actual", "forecast", "lower", "upper"])
        w.writerows(bt_rows)
    with (outdir / "selection.json").open("w", encoding="utf-8") as f:
        json.dump({"valMonths": args.val_months, "testMonths": args.test_months, "horizon": H,
                   "sarimaGrid": [[list(o), list(s)] for o, s in SARIMA_GRID], "lightgbmGrid": LGB_GRID,
                   "lightgbmFixed": LGB_FIXED, "series": sel_json}, f, ensure_ascii=False, indent=2)
    first_test_origin = next(iter(sel_json["spliced"].values()))["testOrigins"][0]
    write_summary(outdir / "SUMMARY.md", res, info, old_results(Path(args.old_dir), first_test_origin),
                  args.val_months, args.test_months)


if __name__ == "__main__":
    main()
