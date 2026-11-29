"""Render docs/draft/ml-formulas.tex equation blocks to PNG images.

Single source of truth is ml-formulas.tex: each block starts with a
`% ---- Equation 5.N: title ----` comment; every non-comment line that follows
(up to the next block) is the LaTeX body. Rendered with matplotlib mathtext
(Computer Modern, 300 dpi) into docs/draft/ml-figures/eq-5-N.png for insertion
into the Word report. Run with any Python that has matplotlib:

    ml/.venv/Scripts/python.exe docs/draft/word-build/render_formulas.py
"""
from __future__ import annotations

import re
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt

ROOT = Path(__file__).resolve().parents[3]
TEX = ROOT / "docs" / "draft" / "ml-formulas.tex"
OUT = ROOT / "docs" / "draft" / "ml-figures"
OUT.mkdir(parents=True, exist_ok=True)

plt.rcParams["mathtext.fontset"] = "cm"

text = TEX.read_text(encoding="utf-8")
blocks = re.split(r"\n(?=% ---- Equation )", text)
rendered = 0
for block in blocks:
    header = re.match(r"% ---- (Equation [\d.]+): (.+?) -*\n", block)
    if not header:
        continue
    label, title = header.group(1), header.group(2).strip()
    body = "\n".join(
        line for line in block.splitlines()[1:] if line.strip() and not line.strip().startswith("%")
    ).strip()
    fig = plt.figure(figsize=(7, 2))
    fig.text(0.5, 0.5, f"${body}$", ha="center", va="center", fontsize=21)
    target = OUT / f"{label.replace(' ', '-').lower()}.png"
    fig.savefig(target, dpi=300, bbox_inches="tight", pad_inches=0.12, facecolor="white")
    plt.close(fig)
    rendered += 1
    print(f"{target.name}: {title} <- {body[:60]}...")
print(f"rendered {rendered} equations into {OUT}")
