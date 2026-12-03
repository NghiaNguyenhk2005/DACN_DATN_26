"""Hình cho Chương 7: chỉ số tìm kiếm theo k (P@k chia k) và dự báo giá trên khúc test.

Chạy từ gốc repo: python report/tools/plot-ch7-danhgia.py  (cần matplotlib)
Đọc report/data/ai-eval-at-k.json, apps/ai/forecast/results/split/backtest_test.csv.
"""

import csv
import json
from collections import defaultdict
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
AI = ROOT / "report" / "data" / "ai-eval-at-k.json"
BACKTEST = ROOT / "apps" / "ai" / "forecast" / "results" / "split" / "backtest_test.csv"
OUT = ROOT / "report" / "image" / "comparison"

# Số sản phẩm liên quan |R| của từng câu trong danh mục, lấy từ nhãn của bộ đo tìm kiếm.
REL_SIZES = {
    "dev": [1] * 6 + [2] * 3 + [3] * 6 + [4] * 9 + [5, 7, 7, 8, 8, 9, 9, 9, 9],
    "test": [1] * 10 + [2, 3, 4, 4, 4, 4, 5, 5, 5, 5, 6, 7, 7, 8, 9],
}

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
        "axes.titlesize": 14,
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

    fig, axes = plt.subplots(2, 3, figsize=(14, 8.6), sharex=True)
    for r, (split, row_title) in enumerate(rows):
        for c, (key, name) in enumerate(metrics):
            ax = axes[r][c]
            for style, (label, pick) in zip(STYLE, series, strict=True):
                ys = [pick(split)["atK"][str(k)][key] for k in ks]
                ax.plot(ks, ys, label=label, linewidth=2, markersize=8, **style)
            if key == "precisionStrict":
                sizes = REL_SIZES[split]
                cap = [sum(min(k, n) / k for n in sizes) / len(sizes) for k in ks]
                ax.plot(ks, cap, color="#7a7a7a", linewidth=1.5, linestyle=(0, (2, 2)), label="Trần của P@k")
            ax.set_ylim(0, 1.05)
            ax.set_xticks(ks)
            ax.set_title(f"{name} — {row_title.split(' (')[0].lower()}")
            if r == 1:
                ax.set_xlabel("k")
    handles, labels = axes[0][2].get_legend_handles_labels()
    fig.legend(handles, labels, loc="upper center", ncol=3, frameon=False, bbox_to_anchor=(0.5, 1.0))
    fig.tight_layout(rect=(0, 0, 1, 0.9))
    fig.savefig(OUT / "ai-at-k-ch7-search.png", dpi=200)
    plt.close(fig)


def forecast_figure() -> None:
    chosen = {"Chè": "sarima", "Cà phê": "sarima", "Khoai tây": "sarima", "Nấm": "lightgbm"}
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

    fig, axes = plt.subplots(2, 2, figsize=(14, 8))
    for ax, com in zip(axes.ravel(), ["Chè", "Cà phê", "Khoai tây", "Nấm"], strict=True):
        months = sorted(actual[com])
        idx = {m: i for i, m in enumerate(months)}
        ax.plot(range(len(months)), [actual[com][m] for m in months], color="#333333", linewidth=2, marker="o",
                markersize=5, label="Giá thực tế")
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
        ax.legend(loc="best", frameon=False, fontsize=11)
    fig.tight_layout()
    fig.savefig(OUT / "du-bao-gia-test.png", dpi=200)
    plt.close(fig)


if __name__ == "__main__":
    search_figure()
    forecast_figure()
