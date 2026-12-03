"""Vẽ chỉ số tìm kiếm / sản phẩm tương tự theo k từ report/data/ai-eval-at-k.json.

Chạy từ gốc repo: python report/tools/plot-ai-metrics.py  (cần matplotlib)
Sinh: report/image/comparison/ai-at-k-search-{dev,test,heldout,extension}.png, ai-at-k-similar.png
Có khóa "e5" (mô hình đối chứng) thì thêm đường E5 ở ngưỡng chỉnh trên dev, nét chấm.
"""

import json
import sys
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "report" / "data" / "ai-eval-at-k.json"
OUT = ROOT / "report" / "image" / "comparison"

METRICS = [
    ("ndcg", "nDCG@k"),
    ("recall", "Recall@k"),
    ("hitRate", "HitRate@k"),
    ("mrr", "MRR@k"),
    ("precision", "Precision@k (chia min(k, |R|))"),
]
# Màu + kiểu đường + dấu khác nhau để vẫn phân biệt khi in đen trắng.
STYLE = [
    {"color": "#257de0", "marker": "o", "linestyle": "-"},
    {"color": "#f47230", "marker": "s", "linestyle": "--"},
    {"color": "#00b894", "marker": "^", "linestyle": "-."},
    {"color": "#f2a600", "marker": "D", "linestyle": ":"},
    {"color": "#ee7fac", "marker": "v", "linestyle": ":"},
]

plt.rcParams.update(
    {
        "font.family": "DejaVu Sans",
        "font.size": 14,
        "axes.titlesize": 16,
        "axes.labelsize": 14,
        "xtick.labelsize": 13,
        "ytick.labelsize": 13,
        "legend.fontsize": 14,
        "axes.spines.top": False,
        "axes.spines.right": False,
        "axes.grid": True,
        "grid.color": "#dddddd",
        "grid.linewidth": 0.8,
    }
)


def plot(modes: dict, labels: dict, ks: list[int], title: str, path: Path) -> None:
    assert len(modes) <= len(STYLE), "thiếu kiểu đường"
    fig, axes = plt.subplots(2, 3, figsize=(15, 9.5))
    flat = axes.ravel()
    for ax, (key, name) in zip(flat, METRICS, strict=False):
        for style, (mode, summary) in zip(STYLE, modes.items(), strict=False):
            ys = [summary["atK"][str(k)][key] for k in ks]
            ax.plot(ks, ys, linewidth=2.2, markersize=8, label=labels[mode], **style)
        ax.set_title(name)
        ax.set_xticks(ks)
        ax.set_ylim(0, 1.05)
        ax.set_xlabel("k")
    legend_ax = flat[len(METRICS)]
    legend_ax.axis("off")
    handles, names = flat[0].get_legend_handles_labels()
    legend_ax.legend(handles, names, loc="center", frameon=False, title="Chế độ", title_fontsize=15, fontsize=13)
    fig.suptitle(title, fontsize=18)
    fig.tight_layout(rect=(0, 0, 1, 0.95))
    fig.savefig(path, dpi=200)
    plt.close(fig)
    print(f"Đã ghi {path.relative_to(ROOT)}")


def main() -> None:
    sys.stdout.reconfigure(encoding="utf-8")
    data = json.loads(DATA.read_text(encoding="utf-8"))
    ks = list(data["kLevels"])
    OUT.mkdir(parents=True, exist_ok=True)
    model = data["embedder"]["model"]
    search_labels = {k: f"{v['label']} — BGE-M3" if k != "keyword" else v["label"] for k, v in data["modes"]["search"].items()}
    e5 = data.get("e5")
    e5_name = e5["embedder"]["model"].split("/")[-1] if e5 else ""
    splits = (
        ("dev", "tập dev (bộ chính)"),
        ("test", "tập test (độc lập + mở rộng)"),
        ("heldout", "nhóm độc lập của tập test"),
        ("extension", "nhóm mở rộng của tập test"),
    )
    for split, name in splits:
        info = data["split"][split]
        modes = dict(data["search"][split])
        labels = dict(search_labels)
        if e5:
            tuned = e5["thresholds"]["tuned"]
            for key, label in (("vector", "Chỉ vector"), ("hybrid", "Lai RRF")):
                modes[f"e5-{key}"] = e5["search"][split][f"{key}@tuned"]
                labels[f"e5-{key}"] = f"{label} — {e5_name} (ngưỡng {tuned:.2f})".replace(".", ",")
        plot(
            modes,
            labels,
            ks,
            f"Tìm kiếm theo k — {name}, {info['inCatalog']} câu trong danh mục",
            OUT / f"ai-at-k-search-{split}.png",
        )
    sim = data["similar"]
    sim_modes = dict(sim["modes"])
    sim_labels = {k: f"{v['label']} — BGE-M3" if k != "category" else v["label"] for k, v in data["modes"]["similar"].items()}
    if e5:
        sim_modes["e5-hybrid"] = e5["similar"]["modes"]["hybrid"]
        sim_labels["e5-hybrid"] = f"Vector rồi bù cùng danh mục — {e5_name}"
    plot(
        sim_modes,
        sim_labels,
        ks,
        f"Sản phẩm tương tự theo k — {sim['products']} sản phẩm",
        OUT / "ai-at-k-similar.png",
    )


if __name__ == "__main__":
    main()
