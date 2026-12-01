import numpy as np
import pandas as pd
from app.services.stats_service import numeric_statistics, strong_correlations
from app.services.cleaning_service import profile_dataset


def generate_insights(df: pd.DataFrame) -> list:
    """Generate rule-based, data-driven insights. Every statement is calculated
    directly from the dataframe -- nothing is fabricated."""
    insights = []
    profile = profile_dataset(df)
    n_rows = profile["n_rows"]

    # Missing data insights
    for col, count in profile["missing_by_column"].items():
        pct = round((count / n_rows) * 100, 1) if n_rows else 0
        if pct >= 5:
            insights.append({
                "type": "missing_data",
                "severity": "warning" if pct < 20 else "critical",
                "message": f"Column '{col}' contains {pct}% missing values ({count} of {n_rows} rows) and may require cleaning."
            })

    # Duplicate rows
    if profile["duplicate_rows"] > 0:
        pct = round((profile["duplicate_rows"] / n_rows) * 100, 1) if n_rows else 0
        insights.append({
            "type": "duplicates",
            "severity": "warning",
            "message": f"The dataset contains {profile['duplicate_rows']} duplicate rows ({pct}% of total records)."
        })

    # Outliers
    for col, count in profile["outliers_by_column"].items():
        insights.append({
            "type": "outlier",
            "severity": "info",
            "message": f"Column '{col}' has {count} statistical outlier(s) detected using the IQR method."
        })

    # Numeric column insights: min/max/trend
    num_stats = numeric_statistics(df)
    for col, s in num_stats.items():
        insights.append({
            "type": "range",
            "severity": "info",
            "message": f"Column '{col}' ranges from {round(s['min'],2)} to {round(s['max'],2)}, with an average of {round(s['mean'],2)}."
        })
        if s["std"] > 0 and abs(s["mean"]) > 0:
            cv = s["std"] / abs(s["mean"])
            if cv > 1:
                insights.append({
                    "type": "variability",
                    "severity": "info",
                    "message": f"Column '{col}' shows high variability (coefficient of variation ≈ {round(cv, 2)}), indicating a widely spread distribution."
                })

    # Correlation insights
    correlations = strong_correlations(df, threshold=0.5)
    for c in correlations[:6]:
        insights.append({
            "type": "correlation",
            "severity": "info",
            "message": f"'{c['column_a']}' and '{c['column_b']}' show a {c['strength']} {c['direction']} correlation ({c['correlation']})."
        })

    # Categorical column with dominant category
    cat_cols = df.select_dtypes(exclude=[np.number]).columns.tolist()
    for col in cat_cols:
        series = df[col].dropna()
        if series.empty:
            continue
        vc = series.value_counts(normalize=True)
        top_val, top_pct = vc.index[0], vc.iloc[0] * 100
        if top_pct >= 60:
            insights.append({
                "type": "dominant_category",
                "severity": "info",
                "message": f"In column '{col}', the category '{top_val}' dominates, representing {round(top_pct,1)}% of records."
            })

    # Time-based trend if a datetime-like/numeric ordered column with a numeric target exists
    # (kept simple/robust): compare first half vs second half of a numeric column, if a plausible
    # ordering column such as 'date' exists this could be extended -- here we compare row-order halves.
    numeric_cols = list(num_stats.keys())
    if n_rows >= 10 and numeric_cols:
        for col in numeric_cols[:5]:
            series = df[col].dropna()
            if len(series) < 10:
                continue
            half = len(series) // 2
            first_half_mean = series.iloc[:half].mean()
            second_half_mean = series.iloc[half:].mean()
            if first_half_mean != 0:
                change_pct = ((second_half_mean - first_half_mean) / abs(first_half_mean)) * 100
                if abs(change_pct) >= 10:
                    direction = "increased" if change_pct > 0 else "decreased"
                    insights.append({
                        "type": "trend",
                        "severity": "info",
                        "message": f"'{col}' {direction} by approximately {round(abs(change_pct),1)}% between the first and second half of the dataset (row order)."
                    })

    # Data quality summary
    insights.append({
        "type": "quality_score",
        "severity": "info",
        "message": f"Overall data quality score is {profile['data_quality_score']}/100 based on missing values, duplicates, and column integrity."
    })

    return insights
