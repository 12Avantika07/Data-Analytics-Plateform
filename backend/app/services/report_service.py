import os
import uuid
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import cm
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak
from app.core.config import settings

REPORT_DIR = os.path.join("data", "reports")
os.makedirs(REPORT_DIR, exist_ok=True)


def generate_pdf_report(dataset_name: str, profile: dict, insights: list,
                         numeric_stats: dict, correlations: list, ml_summary: dict = None) -> str:
    filename = f"report_{uuid.uuid4().hex[:10]}.pdf"
    path = os.path.join(REPORT_DIR, filename)

    doc = SimpleDocTemplate(path, pagesize=A4, topMargin=2*cm, bottomMargin=2*cm)
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle("TitleCustom", parent=styles["Title"], fontSize=20)
    h2 = styles["Heading2"]
    body = styles["BodyText"]

    story = []
    story.append(Paragraph("Data Analytics Platform - Analysis Report", title_style))
    story.append(Paragraph(f"Dataset: {dataset_name}", body))
    story.append(Spacer(1, 12))

    story.append(Paragraph("1. Dataset Overview", h2))
    overview_data = [
        ["Rows", profile.get("n_rows")],
        ["Columns", profile.get("n_columns")],
        ["Missing Values", profile.get("missing_values_total")],
        ["Duplicate Rows", profile.get("duplicate_rows")],
        ["Data Quality Score", f"{profile.get('data_quality_score')}/100"],
    ]
    t = Table(overview_data, colWidths=[8*cm, 8*cm])
    t.setStyle(TableStyle([
        ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
        ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#f1f5f9")),
    ]))
    story.append(t)
    story.append(Spacer(1, 16))

    story.append(Paragraph("2. Numerical Statistics Summary", h2))
    if numeric_stats:
        header = ["Column", "Mean", "Median", "Std Dev", "Min", "Max"]
        rows = [header]
        for col, s in list(numeric_stats.items())[:15]:
            rows.append([col, round(s["mean"],2), round(s["median"],2), round(s["std"],2), round(s["min"],2), round(s["max"],2)])
        t2 = Table(rows, colWidths=[4*cm, 2.5*cm, 2.5*cm, 2.5*cm, 2.5*cm, 2.5*cm])
        t2.setStyle(TableStyle([
            ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#e2e8f0")),
            ("FONTSIZE", (0, 0), (-1, -1), 8),
        ]))
        story.append(t2)
    else:
        story.append(Paragraph("No numeric columns found.", body))
    story.append(Spacer(1, 16))

    story.append(Paragraph("3. Strong Correlations", h2))
    if correlations:
        for c in correlations[:10]:
            story.append(Paragraph(
                f"- {c['column_a']} & {c['column_b']}: {c['correlation']} ({c['strength']}, {c['direction']})", body))
    else:
        story.append(Paragraph("No strong correlations (>= 0.5) detected.", body))
    story.append(Spacer(1, 16))

    story.append(Paragraph("4. AI-Generated Insights", h2))
    for ins in insights[:20]:
        story.append(Paragraph(f"- {ins['message']}", body))
    story.append(Spacer(1, 16))

    if ml_summary:
        story.append(Paragraph("5. Machine Learning Results", h2))
        story.append(Paragraph(f"Problem type: {ml_summary.get('problem_type')}", body))
        story.append(Paragraph(f"Best model: {ml_summary.get('best_model_name')}", body))
        for k, v in ml_summary.get("metrics", {}).items():
            if not isinstance(v, (list, dict)):
                story.append(Paragraph(f"{k}: {v}", body))

    doc.build(story)
    return path
