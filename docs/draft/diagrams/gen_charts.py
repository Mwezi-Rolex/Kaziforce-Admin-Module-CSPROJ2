"""Generate the defense answer-sheet charts from ml/reports/metrics.json.

Every number plotted comes from the JSON that ml/evaluate.py wrote. Nothing is
typed by hand. Re-run after any re-evaluation:

    python -I docs/draft/diagrams/gen_charts.py

Outputs (PNG, 150 dpi) next to this script:
  chart_confusion_matrix.png   severity Random Forest confusion matrix
  chart_baselines.png          accuracy + macro-F1, all models, both tasks
  chart_per_class.png          per-class precision / recall / F1, severity RF
  chart_anomaly_recovery.png   Part B Isolation Forest recovery outcomes
"""

from __future__ import annotations

import json
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np

HERE = Path(__file__).parent
REPORT = HERE / ".." / ".." / ".." / "ml" / "reports" / "metrics.json"

# PamojaView palette (green minimalist, matches the console restyle).
GREEN = "#2e7d4f"
GREEN_LIGHT = "#8bc7a5"
GREEN_PALE = "#ddefe4"
INK = "#26312b"
GREY = "#666b66"
RED = "#b3552e"

plt.rcParams.update(
    {
        "font.family": "DejaVu Sans",
        "font.size": 10,
        "text.color": INK,
        "axes.edgecolor": GREY,
        "axes.labelcolor": INK,
        "xtick.color": INK,
        "ytick.color": INK,
        "axes.titlecolor": INK,
        "figure.facecolor": "white",
    }
)

report = json.loads(REPORT.read_text(encoding="utf-8"))
data = report["data"]
part_a = report["part_a"]
part_b = report["part_b"]


def confusion_heatmap() -> None:
    cm = part_a["severity"]["random_forest"]["confusion_matrix"]
    labels = cm["labels"]
    matrix = np.array(cm["matrix"])
    fig, ax = plt.subplots(figsize=(6.2, 5.2))
    im = ax.imshow(matrix, cmap=matplotlib.colors.LinearSegmentedColormap.from_list("pv", [GREEN_PALE, GREEN]))
    ax.set_xticks(range(len(labels)), labels)
    ax.set_yticks(range(len(labels)), labels)
    ax.set_xlabel("Predicted label")
    ax.set_ylabel("True label")
    ax.set_title(
        "Severity confusion matrix - Random Forest (test set, n = "
        f"{data['n_test']})\nrows = true, columns = predicted"
    )
    thresh = matrix.max() / 2.0
    for i in range(len(labels)):
        for j in range(len(labels)):
            share = matrix[i, j] / matrix[i].sum()
            ax.text(
                j,
                i,
                f"{matrix[i, j]}\n({share:.0%} of row)",
                ha="center",
                va="center",
                fontsize=10,
                color="white" if matrix[i, j] > thresh else INK,
            )
    fig.colorbar(im, ax=ax, shrink=0.85, label="Flags")
    fig.tight_layout()
    fig.savefig(HERE / "chart_confusion_matrix.png", dpi=150)
    plt.close(fig)


def baselines_chart() -> None:
    models = ["random_forest", "logistic_regression", "keyword_rule_baseline", "majority_baseline"]
    names = ["Random Forest", "Logistic Regression", "Keyword rule", "Majority class"]
    colors = [GREEN, GREEN_LIGHT, "#c9c9c9", "#e4e4e4"]
    fig, axes = plt.subplots(1, 2, figsize=(11, 4.2))
    for ax, task, title in [
        (axes[0], "severity", "Severity (Low / Medium / High)"),
        (axes[1], "suggested_action", "Suggested action (approve / reject / escalate)"),
    ]:
        acc = [part_a[task][m]["accuracy"] for m in models]
        f1 = [part_a[task][m]["macro_f1"] for m in models]
        x = np.arange(len(models))
        ax.bar(x - 0.2, acc, 0.38, label="Accuracy", color=GREEN)
        ax.bar(x + 0.2, f1, 0.38, label="Macro-F1", color=GREEN_LIGHT)
        for xi, (a, f) in enumerate(zip(acc, f1)):
            ax.text(xi - 0.2, a + 0.012, f"{a:.3f}", ha="center", fontsize=8)
            ax.text(xi + 0.2, f + 0.012, f"{f:.3f}", ha="center", fontsize=8)
        ax.set_xticks(x, names, fontsize=8.5)
        ax.set_ylim(0, 0.8)
        ax.set_title(title, fontsize=10)
        ax.set_ylabel("Score on the 800-row test set")
        ax.grid(axis="y", color=GREEN_PALE)
        ax.set_axisbelow(True)
    axes[0].legend(frameon=False, loc="upper right")
    fig.suptitle("Model vs baselines - ml/reports/metrics.json (ml/evaluate.py)", fontsize=11)
    fig.tight_layout(rect=(0, 0, 1, 0.94))
    fig.savefig(HERE / "chart_baselines.png", dpi=150)
    plt.close(fig)


def per_class_chart() -> None:
    pc = part_a["severity"]["random_forest"]["per_class"]
    classes = list(pc.keys())
    metrics = ["precision", "recall", "f1"]
    labels = ["Precision", "Recall", "F1"]
    shades = [GREEN, GREEN_LIGHT, "#4d9e70"]
    fig, ax = plt.subplots(figsize=(8.2, 4.4))
    x = np.arange(len(classes))
    width = 0.24
    for k, (m, lab, c) in enumerate(zip(metrics, labels, shades)):
        vals = [pc[cl][m] for cl in classes]
        bars = ax.bar(x + (k - 1) * width, vals, width, label=lab, color=c)
        for b, v in zip(bars, vals):
            ax.text(b.get_x() + b.get_width() / 2, v + 0.015, f"{v:.2f}", ha="center", fontsize=8)
    for k, cl in enumerate(classes):
        ax.text(k, -0.09, f"support = {pc[cl]['support']}", ha="center", fontsize=8, color=GREY)
    ax.set_xticks(x, classes)
    ax.set_ylim(0, 1.0)
    ax.set_ylabel("Score")
    ax.set_title("Severity Random Forest - per-class precision, recall, F1 (test set)")
    ax.legend(frameon=False, ncols=3, loc="upper left")
    ax.grid(axis="y", color=GREEN_PALE)
    ax.set_axisbelow(True)
    fig.tight_layout()
    fig.savefig(HERE / "chart_per_class.png", dpi=150)
    plt.close(fig)


def anomaly_chart() -> None:
    total = part_b["total_windows"]
    injected = part_b["injected_anomalies"]
    recovered = part_b["recovered"]
    fp = part_b["false_positives"]
    missed = part_b["missed"]
    fig, ax = plt.subplots(figsize=(7.6, 4.0))
    cats = [
        f"Clean windows\n(correctly ignored)",
        f"Injected anomalies\nrecovered",
        f"Injected anomalies\nmissed",
        f"Clean windows\nraised as anomalies",
    ]
    vals = [total - injected - fp, recovered, missed, fp]
    cols = [GREEN_PALE, GREEN, RED, "#c9c9c9"]
    bars = ax.bar(cats, vals, color=cols, edgecolor=GREY, linewidth=0.6)
    for b, v in zip(bars, vals):
        ax.text(b.get_x() + b.get_width() / 2, v + total * 0.012, str(v), ha="center", fontsize=10)
    ax.set_ylabel("Operator-hour windows")
    ax.set_title(
        f"Part B - Isolation Forest recovery on {total} windows "
        f"(contamination {part_b['contamination']})\n"
        f"precision {part_b['precision']:.4f}, recall {part_b['recall']:.4f}"
    )
    ax.grid(axis="y", color=GREEN_PALE)
    ax.set_axisbelow(True)
    fig.tight_layout()
    fig.savefig(HERE / "chart_anomaly_recovery.png", dpi=150)
    plt.close(fig)


if __name__ == "__main__":
    confusion_heatmap()
    baselines_chart()
    per_class_chart()
    anomaly_chart()
    print(f"wrote 4 charts to {HERE} from {REPORT}")
