import numpy as np
import pandas as pd
from app.services.dataset_service import compute_data_quality_score, get_columns_metadata


def profile_dataset(df: pd.DataFrame) -> dict:
    numeric_cols = df.select_dtypes(include=[np.number]).columns.tolist()
    outlier_counts = {}
    for col in numeric_cols:
        series = df[col].dropna()
        if len(series) < 4:
            continue
        q1, q3 = series.quantile(0.25), series.quantile(0.75)
        iqr = q3 - q1
        if iqr == 0:
            continue
        lower, upper = q1 - 1.5 * iqr, q3 + 1.5 * iqr
        outliers = series[(series < lower) | (series > upper)]
        if len(outliers) > 0:
            outlier_counts[col] = int(len(outliers))

    empty_columns = [c for c in df.columns if df[c].isna().all()]
    constant_columns = [c for c in df.columns if df[c].nunique(dropna=True) <= 1]

    return {
        "n_rows": int(df.shape[0]),
        "n_columns": int(df.shape[1]),
        "missing_values_total": int(df.isna().sum().sum()),
        "missing_by_column": {c: int(v) for c, v in df.isna().sum().items() if v > 0},
        "duplicate_rows": int(df.duplicated().sum()),
        "empty_columns": empty_columns,
        "constant_columns": constant_columns,
        "outliers_by_column": outlier_counts,
        "data_quality_score": compute_data_quality_score(df),
        "columns_meta": get_columns_metadata(df),
    }


def clean_dataset(df: pd.DataFrame, options: dict) -> tuple[pd.DataFrame, dict]:
    before = profile_dataset(df)
    df = df.copy()

    if options.get("drop_empty_columns"):
        df = df.drop(columns=[c for c in df.columns if df[c].isna().all()])

    if options.get("drop_constant_columns"):
        df = df.drop(columns=[c for c in df.columns if df[c].nunique(dropna=True) <= 1])

    if options.get("remove_duplicates"):
        df = df.drop_duplicates()

    numeric_cols = df.select_dtypes(include=[np.number]).columns.tolist()
    categorical_cols = df.select_dtypes(exclude=[np.number]).columns.tolist()

    fill_num = options.get("fill_numeric_strategy")
    if fill_num in ("mean", "median"):
        for col in numeric_cols:
            if df[col].isna().any():
                value = df[col].mean() if fill_num == "mean" else df[col].median()
                df[col] = df[col].fillna(value)

    fill_cat = options.get("fill_categorical_strategy")
    if fill_cat == "mode":
        for col in categorical_cols:
            if df[col].isna().any() and not df[col].mode().empty:
                df[col] = df[col].fillna(df[col].mode()[0])

    if options.get("remove_missing_rows"):
        df = df.dropna()

    if options.get("treat_outliers"):
        for col in numeric_cols:
            if col not in df.columns:
                continue
            series = df[col].dropna()
            if len(series) < 4:
                continue
            q1, q3 = series.quantile(0.25), series.quantile(0.75)
            iqr = q3 - q1
            if iqr == 0:
                continue
            lower, upper = q1 - 1.5 * iqr, q3 + 1.5 * iqr
            df[col] = df[col].clip(lower=lower, upper=upper)

    after = profile_dataset(df)
    return df, {"before": before, "after": after}
