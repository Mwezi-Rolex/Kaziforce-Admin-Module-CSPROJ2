"""Regenerate the Appendix Gantt chart with the project timeline extended to
December 2026 (Semester 2: July - December), matching the style of the original
chart shipped in the student's document. Output: media/gantt-new.png
"""
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch

MONTHS = ["Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
# month index boundaries 0..9 (Apr=0 ... Dec=8, end=9)
# each bar: (row, start_month_float, end_month_float, color)
# month fractional positions: treat each month as one unit; 0.5 = mid-month
BARS = [
    # (row, start, end, color, label, label_dy)
    (0, 0.15, 0.55, "#5b7fa6", "Problem Set Sub.", 0.27),
    (0, 0.55, 1.55, "#5b7fa6", "Concept Note", -0.42),
    (1, 1.0, 2.0, "#7a9d6f", "Chapter 1", 0.27),
    (1, 1.5, 2.5, "#7a9d6f", "Chapter 2", -0.42),
    (1, 2.4, 3.0, "#7a9d6f", "Chapter 3", 0.27),
    (2, 2.85, 3.05, "#a65b32", "Proposal Submission", 0.27),
    (2, 3.05, 4.0, "#a65b32", "Design Diagrams", -0.42),
    (3, 3.4, 3.7, "#7b6ba8", "Progress Presentation", 0.27),
    (3, 3.7, 8.4, "#7b6ba8", "Development & Documentation", -0.42),
    (4, 7.75, 8.0, "#b02328", "Final Presentation", -0.42),
    (4, 8.4, 9.0, "#b02328", "Final Documentation Submission", 0.27),
]

ROW_LABELS = ["Preliminary", "Proposal Draft", "Design & Defense", "Implementation", "Finalization"]
ROW_COLORS = ["#41608a", "#5a7d4f", "#7d3d1e", "#5a4a80", "#7d1518"]

fig, ax = plt.subplots(figsize=(13.75, 4.03), dpi=200)
ax.set_xlim(0, 9)
ax.set_ylim(-0.5, 4.9)

# month grid
for i in range(10):
    ax.axvline(i, color="#d9d9d9", lw=1, zorder=0)
for m in range(9):
    ax.text(m + 0.5, 4.55, MONTHS[m], ha="center", va="center", fontsize=11,
            fontweight="bold", color="#222222")

# phase label column
for r, (label, color) in enumerate(zip(ROW_LABELS, ROW_COLORS)):
    ax.text(-0.08, r, label, ha="right", va="center", fontsize=10.5,
            fontweight="bold", color=color)

# task labels (small, above each bar)
TASK_LABEL_COLOR = "#444444"
for r, s, e, color, label, dy in BARS:
    ax.text((s + e) / 2, r + dy, label, ha="center", va="center", fontsize=7.6,
            color=TASK_LABEL_COLOR, zorder=4)
    ax.add_patch(FancyBboxPatch((s, r - 0.14), e - s, 0.28,
                                boxstyle="round,pad=0.008,rounding_size=0.04",
                                fc=color, ec="none", zorder=3))

ax.axis("off")
plt.tight_layout(pad=0.4)
plt.savefig("media/gantt-new.png", dpi=200, bbox_inches="tight", facecolor="white")
print("saved media/gantt-new.png")
