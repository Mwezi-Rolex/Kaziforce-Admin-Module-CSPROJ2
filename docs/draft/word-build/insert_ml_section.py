"""Insert the model-development equations and Colab-figure placeholders into the
final documentation (D-126).

Edits the unpacked v4 document in word-build/v4work (backup v4_backup.docx made
by the caller). Adds:
  * Equations 5.1-5.2 (model components) in 5.3.1, as rendered images from
    docs/draft/ml-figures/, with the notebook pointer sentence;
  * Equations 5.3-5.7 (evaluation metrics) in 5.5, before Table 5.8;
  * Equation 5.8 (Isolation Forest score) after the results discussion;
  * figure placeholders + captions Figure 5.11-5.17 (screenshots the student
    pastes from the Colab notebook), at the end of 5.5;
  * matching entries in the front-matter List of Figures.

Run:  PYTHONPATH=<docx skill root> python insert_ml_section.py
"""
from __future__ import annotations

import os
import shutil
import sys
from pathlib import Path

from PIL import Image

SKILL_ROOT = Path(os.environ["DOCX_SKILL_ROOT"])
sys.path.insert(0, str(SKILL_ROOT))
from scripts.document import Document  # noqa: E402

ROOT = Path(__file__).resolve().parents[3]
WORK = ROOT / "docs" / "draft" / "word-build" / "v4work"
FIGS = ROOT / "docs" / "draft" / "ml-figures"

BODY = '<w:pPr><w:jc w:val="both"/></w:pPr>'
CAPTION = '<w:pPr><w:spacing w:after="240"/><w:jc w:val="center"/></w:pPr>'
PLACEHOLDER = (
    '<w:pPr><w:spacing w:after="60"/><w:jc w:val="center"/></w:pPr>'
    '<w:r><w:rPr><w:i/><w:color w:val="808080"/></w:rPr>'
)
doc = Document(str(WORK))

# --- media + relationships ---------------------------------------------------
media = WORK / "word" / "media"
rels = doc["word/_rels/document.xml.rels"]
rids = {}
for n in range(1, 9):
    src = FIGS / f"equation-5.{n}.png"
    dst = media / f"eq5{n}.png"
    shutil.copy(src, dst)
    rid = rels.get_next_rid()
    rels.append_to(
        rels.dom.documentElement,
        f'<Relationship Id="{rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" '
        f'Target="media/eq5{n}.png"/>',
    )
    rids[n] = rid


def img_para(n: int) -> str:
    """Centered equation image at natural 300-dpi size, capped to the text width."""
    path = media / f"eq5{n}.png"
    w_px, h_px = Image.open(path).size
    w_in = min(w_px / 300, 5.7)
    h_in = w_in * h_px / w_px
    cx, cy = int(w_in * 914400), int(h_in * 914400)
    doc_pr = 2105406000 + n
    return (
        f'<w:p><w:pPr><w:keepNext/><w:spacing w:before="120"/><w:jc w:val="center"/></w:pPr><w:r><w:drawing>'
        f'<wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="{cx}" cy="{cy}"/>'
        f'<wp:docPr id="{doc_pr}" name="equation-5.{n}"/>'
        f'<a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">'
        f'<a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">'
        f'<pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">'
        f'<pic:nvPicPr><pic:cNvPr id="{doc_pr}" name="eq5{n}.png"/><pic:cNvPicPr/></pic:nvPicPr>'
        f'<pic:blipFill><a:blip r:embed="{rids[n]}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>'
        f'<pic:spPr><a:xfrm><a:ext cx="{cx}" cy="{cy}"/></a:xfrm>'
        f'<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr>'
        f"</pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>"
    )


def body(text_: str) -> str:
    return f"<w:p>{BODY}<w:r><w:t xml:space=\"preserve\">{text_}</w:t></w:r></w:p>"


def caption(text_: str) -> str:
    return f"<w:p>{CAPTION}<w:r><w:t>{text_}</w:t></w:r></w:p>"


def placeholder(text_: str) -> str:
    return f"<w:p>{PLACEHOLDER}<w:t xml:space=\"preserve\">{text_}</w:t></w:r></w:p>"


def list_entry(text_: str) -> str:
    return f"<w:p><w:r><w:t>{text_}</w:t></w:r></w:p>"


def find_para(contains: str, last: bool = False) -> object:
    """A w:p whose visible text contains the needle; first or last occurrence.

    get_node raises on multiple matches, so the DOM is scanned directly; the
    List of Figures and the body captions share several caption strings."""
    editor = doc["word/document.xml"]
    matches = []
    for p in editor.dom.getElementsByTagName("w:p"):
        text = "".join(
            t.firstChild.data if t.firstChild else "" for t in p.getElementsByTagName("w:t")
        )
        if contains in text:
            matches.append(p)
    if not matches:
        raise ValueError(f"no paragraph contains: {contains}")
    return matches[-1] if last else matches[0]


# --- 1. model components in 5.3.1 --------------------------------------------
anchor = find_para("Four models are compared")
doc["word/document.xml"].insert_after(anchor, "".join([
    body(
        "The two learned classifiers take the forms below. The full development process "
        "\u2014 synthetic data generation with a fixed seed, the stratified split created "
        "before any model is fitted, model fitting and held-out evaluation, with a figure "
        "for every stage \u2014 is reproduced in the model-development notebook "
        "(ml/PamojaView_Model_Development.ipynb), which runs end to end in Google Colab and "
        "whose printed metrics reproduce Table 5.8 exactly."
    ),
    img_para(1),
    caption("Equation 5.1: Multinomial Logistic Regression Probability Function"),
    body(
        "where x is the flag's feature vector, K is the number of classes (three for each "
        "task) and \u03b2k is the learned coefficient vector of class k. The model estimates a "
        "probability for every class and picks the largest."
    ),
    img_para(2),
    caption("Equation 5.2: Random Forest Majority Voting"),
    body(
        "where Ti(x) is the class predicted by the i-th of the 300 trees. The most-voted "
        "class becomes the suggestion, which the queue presents as \u201cSuggestion only\u201d."
    ),
]))

# --- 2. metric formulas in 5.5, before Table 5.8 ------------------------------
anchor = find_para("Results are reported against the specific objectives")
doc["word/document.xml"].insert_after(anchor, "".join([
    body(
        "Table 5.8 scores every model on the held-out test partition with complementary "
        "metrics computed from each task's confusion matrix, in which rows are the true "
        "labels and columns the predicted ones:"
    ),
    img_para(3),
    caption("Equation 5.3: Accuracy Formula"),
    img_para(4),
    caption("Equation 5.4: Precision Formula"),
    img_para(5),
    caption("Equation 5.5: Recall Formula"),
    img_para(6),
    caption("Equation 5.6: Formula to Calculate F1-Score of the Models"),
    img_para(7),
    caption("Equation 5.7: Macro-averaged F1 over the K Classes"),
    body(
        "where TP, TN, FP and FN are the true-positive, true-negative, false-positive and "
        "false-negative counts. Macro-averaging weights every class equally, so the rare "
        "classes count as much as the frequent ones, and a model that only wins the frequent "
        "class scores a low macro-F1."
    ),
]))

# --- 3. Isolation Forest score after the results discussion -------------------
anchor = find_para("These figures are quoted from the metrics file")
doc["word/document.xml"].insert_after(anchor, "".join([
    img_para(8),
    caption("Equation 5.8: Isolation Forest Anomaly Score"),
    body(
        "where h(x) is the path length of a window x in one isolation tree, E[h(x)] its "
        "average over the forest and c(n) the average path length of an unsuccessful search "
        "in a binary tree of n samples. Windows scoring above the contamination cut are "
        "surfaced to a Super Admin in the audit explorer for review only."
    ),
]))

# --- 4. figure placeholders at the end of 5.5 ---------------------------------
FIGURE_SET = [
    ("Figure 5.11: Model Development Pipeline", 1),
    ("Figure 5.12: Random Forest Suggestion Structure", 4),
    ("Figure 5.13: Model and Baseline Comparison on the Held-out Test Partition", 5),
    ("Figure 5.14: Confusion Matrices for the Two Suggestion Tasks", 6),
    ("Figure 5.15: ROC and Precision\u2013Recall Curves, One-versus-Rest", "8 and 9"),
    ("Figure 5.16: Global Feature Importances of the Severity Random Forest", 10),
    ("Figure 5.17: Operator Activity Windows and Anomaly Scores", 12),
]
anchor = find_para("The system also fails safe")
blocks = [
    body(
        "The model-development notebook produces a figure for every stage of the process; "
        "the following figures are captured from the notebook's output in Google Colab and "
        "reproduce the numbers in Table 5.8."
    ),
]
for cap, nb_fig in FIGURE_SET:
    blocks.append(placeholder(f"[Paste the screenshot from the Colab notebook \u2014 notebook Figure {nb_fig} \u2014 before submission]"))
    blocks.append(caption(cap))
doc["word/document.xml"].insert_after(anchor, "".join(blocks))

# --- 5. List of Figures entries ----------------------------------------------
anchor = find_para("Figure 5.10: Not-found Page")  # first match = front-matter list
doc["word/document.xml"].insert_after(anchor, "".join(
    list_entry(cap) for cap, _ in FIGURE_SET
))

doc.save()
print("inserted equations 5.1-5.8, figure placeholders 5.11-5.17 and list entries; saved.")
