import pandas as pd
from app.services.eda import infer_column_types


def compute_data_quality_score(df: pd.DataFrame) -> dict:
    """
    Computes a 0-100 Data Quality Score based on:
    - Missing values (30 pts)
    - Duplicate rows (20 pts)
    - Constant / empty columns (15 pts)
    - Outliers (20 pts)
    - Data type consistency (15 pts)
    """
    n_rows, n_cols = df.shape
    reasons = []

    total_cells = n_rows * n_cols if n_rows and n_cols else 1
    missing_cells = int(df.isnull().sum().sum())
    missing_ratio = missing_cells / total_cells
    missing_penalty = min(30, missing_ratio * 100 * 0.6)
    if missing_penalty > 0:
        reasons.append(f"-{missing_penalty:.1f} pts for {missing_ratio*100:.1f}% missing values")

    dup_ratio = df.duplicated().sum() / n_rows if n_rows else 0
    dup_penalty = min(20, dup_ratio * 100 * 0.8)
    if dup_penalty > 0:
        reasons.append(f"-{dup_penalty:.1f} pts for {dup_ratio*100:.1f}% duplicate rows")

    constant_cols = [c for c in df.columns if df[c].nunique(dropna=True) <= 1]
    empty_cols = [c for c in df.columns if df[c].isnull().all()]
    bad_col_ratio = (len(constant_cols) + len(empty_cols)) / n_cols if n_cols else 0
    structure_penalty = min(15, bad_col_ratio * 100 * 0.5)
    if structure_penalty > 0:
        reasons.append(f"-{structure_penalty:.1f} pts for {len(constant_cols)} constant / {len(empty_cols)} empty column(s)")

    types = infer_column_types(df)
    numeric_cols = types["numeric"]
    total_outliers = 0
    total_numeric_values = 0
    for col in numeric_cols:
        series = df[col].dropna()
        if series.empty:
            continue
        q1, q3 = series.quantile([0.25, 0.75])
        iqr = q3 - q1
        lower, upper = q1 - 1.5 * iqr, q3 + 1.5 * iqr
        outliers = series[(series < lower) | (series > upper)]
        total_outliers += outliers.shape[0]
        total_numeric_values += series.shape[0]
    outlier_ratio = (total_outliers / total_numeric_values) if total_numeric_values else 0
    outlier_penalty = min(20, outlier_ratio * 100 * 1.2)
    if outlier_penalty > 0:
        reasons.append(f"-{outlier_penalty:.1f} pts for {outlier_ratio*100:.1f}% outlier values in numeric columns")

    # Data type consistency: object columns that are actually mostly numeric strings
    inconsistent_cols = 0
    for col in types["categorical"]:
        series = df[col].dropna().astype(str)
        if series.empty:
            continue
        numeric_like = pd.to_numeric(series, errors="coerce").notna().mean()
        if 0.3 < numeric_like < 0.95:
            inconsistent_cols += 1
    consistency_penalty = min(15, (inconsistent_cols / n_cols * 100 * 0.6)) if n_cols else 0
    if consistency_penalty > 0:
        reasons.append(f"-{consistency_penalty:.1f} pts for {inconsistent_cols} column(s) with inconsistent data types")

    total_penalty = missing_penalty + dup_penalty + structure_penalty + outlier_penalty + consistency_penalty
    score = max(0, round(100 - total_penalty, 1))

    if not reasons:
        reasons.append("No significant data quality issues detected.")

    if score >= 85:
        grade = "Excellent"
    elif score >= 70:
        grade = "Good"
    elif score >= 50:
        grade = "Fair"
    else:
        grade = "Poor"

    return {
        "score": score,
        "grade": grade,
        "reasons": reasons,
        "breakdown": {
            "missing_values_penalty": round(missing_penalty, 1),
            "duplicates_penalty": round(dup_penalty, 1),
            "structure_penalty": round(structure_penalty, 1),
            "outliers_penalty": round(outlier_penalty, 1),
            "consistency_penalty": round(consistency_penalty, 1),
        },
    }
