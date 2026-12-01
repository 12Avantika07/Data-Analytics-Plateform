import numpy as np
import pandas as pd


def numeric_statistics(df: pd.DataFrame) -> dict:
    numeric_cols = df.select_dtypes(include=[np.number]).columns.tolist()
    result = {}
    for col in numeric_cols:
        series = df[col].dropna()
        if series.empty:
            continue
        result[col] = {
            "mean": float(series.mean()),
            "median": float(series.median()),
            "mode": float(series.mode().iloc[0]) if not series.mode().empty else None,
            "std": float(series.std()) if len(series) > 1 else 0.0,
            "variance": float(series.var()) if len(series) > 1 else 0.0,
            "min": float(series.min()),
            "max": float(series.max()),
            "q1": float(series.quantile(0.25)),
            "q3": float(series.quantile(0.75)),
            "unique_count": int(series.nunique()),
        }
    return result


def categorical_statistics(df: pd.DataFrame) -> dict:
    cat_cols = df.select_dtypes(exclude=[np.number]).columns.tolist()
    result = {}
    for col in cat_cols:
        series = df[col].dropna()
        if series.empty:
            continue
        vc = series.value_counts().head(10)
        result[col] = {
            "unique_count": int(series.nunique()),
            "mode": str(vc.index[0]) if len(vc) > 0 else None,
            "frequency_distribution": {str(k): int(v) for k, v in vc.items()},
        }
    return result


def correlation_matrix(df: pd.DataFrame) -> dict:
    numeric_df = df.select_dtypes(include=[np.number])
    if numeric_df.shape[1] < 2:
        return {"columns": list(numeric_df.columns), "matrix": []}
    corr = numeric_df.corr(numeric_only=True).round(3)
    return {
        "columns": corr.columns.tolist(),
        "matrix": corr.values.tolist(),
    }


def strong_correlations(df: pd.DataFrame, threshold: float = 0.5) -> list:
    numeric_df = df.select_dtypes(include=[np.number])
    if numeric_df.shape[1] < 2:
        return []
    corr = numeric_df.corr(numeric_only=True)
    pairs = []
    cols = corr.columns.tolist()
    for i in range(len(cols)):
        for j in range(i + 1, len(cols)):
            val = corr.iloc[i, j]
            if pd.notna(val) and abs(val) >= threshold:
                pairs.append({
                    "column_a": cols[i],
                    "column_b": cols[j],
                    "correlation": round(float(val), 3),
                    "strength": "strong" if abs(val) >= 0.7 else "moderate",
                    "direction": "positive" if val > 0 else "negative",
                })
    pairs.sort(key=lambda x: abs(x["correlation"]), reverse=True)
    return pairs
