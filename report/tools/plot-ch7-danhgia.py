"""Hình cho Chương 7: chỉ số tìm kiếm theo k (P@k chia k) và dự báo giá trên khúc test.

Chạy từ gốc repo: python report/tools/plot-ch7-danhgia.py  (cần matplotlib)
Đọc report/data/ai-eval-at-k.json, apps/api/test/search-eval/queries.ts (|R| từng câu),
apps/ai/forecast/results/split/backtest_test.csv và selection.json (mô hình được chọn).
"""

import csv
import json
import re
from collections import defaultdict
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
from matplotlib.ticker import FuncFormatter  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
AI = ROOT / "report" / "data" / "ai-eval-at-k.json"
BACKTEST = ROOT / "apps" / "ai" / "forecast" / "results" / "split" / "backtest_test.csv"
SELECTION = ROOT / "apps" / "ai" / "forecast" / "results" / "split" / "selection.json"
QUERIES = ROOT / "apps" / "api" / "test" / "search-eval" / "queries.ts"
OUT = ROOT / "report" / "image" / "comparison"

COMMA = FuncFormatter(lambda v, _pos: f"{v:g}".replace(".", ","))


def relevant_sizes() -> dict[str, list[int]]:
    """|R| của từng câu trong danh mục (bỏ câu ngoài danh mục), đọc từ bộ câu đo tìm kiếm."""
    src = QUERIES.read_text(encoding="utf-8")
    consts = {m[1]: re.findall(r'"([^"]+)"', m[2]) for m in re.finditer(r"const (\w+) = \[([^\]]*)\];", src)}

    def items(expr: str) -> set[str]:
        expr = expr.strip()
        if expr in consts:
            return set(consts[expr])
        out: set[str] = set()
        for tok in expr.strip("[]").split(","):
            tok = tok.strip()
            if tok.startswith("..."):
                out |= set(consts[tok[3:]])
            elif tok:
                out.add(tok.strip('"'))
        return out

    def sizes(name: str) -> list[int]:
        block = re.search(rf"export const {name}\b.*?= \[(.*?)\n\];", src, re.S)
        assert block, name
        rel = [items(m[1]) for m in re.finditer(r"relevant: (\[[^\]]*\]|\w+)", block[1])]
        return sorted(len(r) for r in rel if r)

    return {"dev": sizes("EVAL_QUERIES"), "test": sizes("HELDOUT_QUERIES") + sizes("EXTENSION_QUERIES")}


REL_SIZES = {k: sorted(v) for k, v in relevant_sizes().items()}

PALETTE = ["#257de0", "#e8681e", "#009e7c", "#6b4fbb"]
STYLE = [
    {"color": PALETTE[0], "marker": "o", "linestyle": "-"},
    {"color": PALETTE[1], "marker": "s", "linestyle": "--"},
    {"color": PALETTE[2], "marker": "^", "linestyle": "-."},
    {"color": PALETTE[3], "marker": "D", "linestyle": ":"},
]

plt.rcParams.update(
    {
        "font.family": "DejaVu Sans",
        "font.size": 13,
        "axes.titlesize": 13,
        "axes.labelsize": 13,
        "xtick.labelsize": 12,
        "ytick.labelsize": 12,
        "legend.fontsize": 12,
        "axes.spines.top": False,
        "axes.spines.right": False,
        "axes.grid": True,
        "grid.color": "#dddddd",
        "grid.linewidth": 0.8,
    }
)


def search_figure() -> None:
    data = json.loads(AI.read_text(encoding="utf-8"))
    ks = data["kLevels"]
    series = [
        ("Chỉ từ khóa", lambda s: data["search"][s]["keyword"]),
        ("Chỉ vector (BGE-M3)", lambda s: data["search"][s]["vector"]),
        ("Lai RRF, bản chốt (BGE-M3)", lambda s: data["search"][s]["hybrid"]),
        ("Lai RRF, Multilingual-E5 (ngưỡng 0,45)", lambda s: data["e5"]["search"][s]["hybrid@current"]),
    ]
    metrics = [("ndcg", "nDCG@k"), ("recall", "Recall@k"), ("precisionStrict", "Precision@k")]
    rows = [("dev", "Tập dev (33 câu trong danh mục)"), ("test", "Tập test (25 câu trong danh mục)")]

    fig, axes = plt.subplots(2, 3, figsize=(10.5, 7.4), sharex=True)
    for r, (split, row_title) in enumerate(rows):
        for c, (key, name) in enumerate(metrics):
            ax = axes[r][c]
            for style, (label, pick) in zip(STYLE, series, strict=True):
                ys = [pick(split)["atK"][str(k)][key] for k in ks]
                ax.plot(ks, ys, label=label, linewidth=1.8, markersize=6, **style)
            if key == "precisionStrict":
                sizes = REL_SIZES[split]
                cap = [sum(min(k, n) / k for n in sizes) / len(sizes) for k in ks]
                ax.plot(ks, cap, color="#7a7a7a", linewidth=1.5, linestyle=(0, (2, 2)), label="Trần của P@k")
            ax.set_ylim(0, 1.05)
            ax.set_xticks(ks)
            ax.yaxis.set_major_formatter(COMMA)
            ax.set_title(f"{name}, {row_title.split(' (')[0].lower().replace('tập ', '')}")
            if r == 1:
                ax.set_xlabel("k")
    handles, labels = axes[0][2].get_legend_handles_labels()
    fig.legend(handles, labels, loc="upper center", ncol=2, frameon=False, bbox_to_anchor=(0.5, 1.0))
    fig.tight_layout(rect=(0, 0, 1, 0.86))
    fig.savefig(OUT / "ai-at-k-ch7-search.png", dpi=200)
    plt.close(fig)


def forecast_figure() -> None:
    sel = json.loads(SELECTION.read_text(encoding="utf-8"))["series"]["spliced"]
    chosen = {com: v["chosenModel"] for com, v in sel.items()}
    names = {"sarima": "SARIMA", "lightgbm": "LightGBM"}
    actual: dict[str, dict[str, float]] = defaultdict(dict)
    paths: dict[str, dict[str, list]] = defaultdict(lambda: defaultdict(list))
    with BACKTEST.open(encoding="utf-8") as f:
        for row in csv.DictReader(f):
            if row["series"] != "spliced":
                continue
            com = row["commodity"]
            actual[com][row["month"]] = float(row["actual"]) / 1e6
            if row["model"] == chosen[com]:
                lo = float(row["lower"]) / 1e6 if row["lower"] else None
                hi = float(row["upper"]) / 1e6 if row["upper"] else None
                paths[com][row["origin"]].append((row["month"], float(row["forecast"]) / 1e6, lo, hi))

    fig, axes = plt.subplots(2, 2, figsize=(10.5, 7.4))
    for ax, com in zip(axes.ravel(), ["Chè", "Cà phê", "Khoai tây", "Nấm"], strict=True):
        months = sorted(actual[com])
        idx = {m: i for i, m in enumerate(months)}
        ax.plot(range(len(months)), [actual[com][m] for m in months], color="#333333", linewidth=2, marker="o",
                markersize=4, label="Giá thực tế")
        first = True
        for origin in sorted(paths[com]):
            pts = sorted(paths[com][origin])
            xs = [idx[m] for m, *_ in pts]
            ax.fill_between(xs, [p[2] for p in pts], [p[3] for p in pts], color=PALETTE[0], alpha=0.15,
                            linewidth=0, label="Khoảng 80%" if first else None)
            ax.plot(xs, [p[1] for p in pts], color=PALETTE[1], linewidth=2, marker="s", markersize=5,
                    linestyle="--", label=f"Dự báo 3 tháng ({names[chosen[com]]})" if first else None)
            first = False
        ticks = [i for i, m in enumerate(months) if m.endswith("-02") or m.endswith("-08")]
        ax.set_xticks(ticks)
        ax.set_xticklabels([f"{months[i][5:]}/{months[i][:4]}" for i in ticks])
        ax.set_title(f"{com} — mô hình chọn: {names[chosen[com]]}")
        ax.set_ylabel("triệu đồng/tấn")
        ax.yaxis.set_major_formatter(COMMA)
        ax.legend(loc="best", frameon=False, fontsize=12)
    fig.tight_layout()
    fig.savefig(OUT / "du-bao-gia-test.png", dpi=200)
    plt.close(fig)


if __name__ == "__main__":
    search_figure()
    forecast_figure()
