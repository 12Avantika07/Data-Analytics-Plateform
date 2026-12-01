import numpy as np
import pandas as pd
from fastapi import HTTPException


def _clean_records(records):
    return records


def build_chart_data(df: pd.DataFrame, chart_type: str, x_column: str = None, y_column: str = None, color_column: str = None) -> dict:
    chart_type = chart_type.lower()

    if chart_type in ("bar", "line", "area", "scatter"):
        if not x_column or x_column not in df.columns:
            raise HTTPException(status_code=400, detail="A valid x_column is required")
        if not y_column or y_column not in df.columns:
            raise HTTPException(status_code=400, detail="A valid y_column is required")
        sub = df[[x_column, y_column]].dropna()
        if chart_type in ("bar", "line", "area") and not pd.api.types.is_numeric_dtype(sub[x_column]):
            grouped = sub.groupby(x_column)[y_column].mean().reset_index().sort_values(y_column, ascending=False).head(50)
            data = grouped.rename(columns={x_column: "x", y_column: "y"}).to_dict(orient="records")
        else:
            sub = sub.head(500)
            data = sub.rename(columns={x_column: "x", y_column: "y"}).to_dict(orient="records")
        return {"chart_type": chart_type, "x_label": x_column, "y_label": y_column, "data": data}

    if chart_type == "pie":
        col = x_column or color_column
        if not col or col not in df.columns:
            raise HTTPException(status_code=400, detail="A valid column is required for pie chart")
        vc = df[col].value_counts().head(12)
        data = [{"name": str(k), "value": int(v)} for k, v in vc.items()]
        return {"chart_type": "pie", "label": col, "data": data}

    if chart_type == "histogram":
        col = x_column
        if not col or col not in df.columns:
            raise HTTPException(status_code=400, detail="A valid numeric column is required")
        series = df[col].dropna()
        counts, bin_edges = np.histogram(series, bins=min(20, max(5, series.nunique())))
        data = [{"bin": f"{round(bin_edges[i],2)}-{round(bin_edges[i+1],2)}", "count": int(counts[i])} for i in range(len(counts))]
        return {"chart_type": "histogram", "label": col, "data": data}

    if chart_type == "box":
        col = x_column or y_column
        if not col or col not in df.columns:
            raise HTTPException(status_code=400, detail="A valid numeric column is required")
        series = df[col].dropna()
        q1, q2, q3 = series.quantile(0.25), series.quantile(0.5), series.quantile(0.75)
        iqr = q3 - q1
        return {
            "chart_type": "box",
            "label": col,
            "data": {
                "min": float(series.min()), "q1": float(q1), "median": float(q2),
                "q3": float(q3), "max": float(series.max()),
                "lower_whisker": float(max(series.min(), q1 - 1.5 * iqr)),
                "upper_whisker": float(min(series.max(), q3 + 1.5 * iqr)),
                "outliers": series[(series < q1 - 1.5 * iqr) | (series > q3 + 1.5 * iqr)].tolist()[:50],
            }
        }

    if chart_type in ("heatmap", "correlation", "correlation_matrix"):
        numeric_df = df.select_dtypes(include=[np.number])
        corr = numeric_df.corr(numeric_only=True).round(3).fillna(0)
        return {"chart_type": "heatmap", "columns": corr.columns.tolist(), "matrix": corr.values.tolist()}

    raise HTTPException(status_code=400, detail=f"Unsupported chart_type: {chart_type}")


def auto_visualize_suggestions(df: pd.DataFrame) -> dict:
    numeric_cols = df.select_dtypes(include=[np.number]).columns.tolist()
    cat_cols = df.select_dtypes(exclude=[np.number]).columns.tolist()
    suggestions = []

    if len(numeric_cols) >= 2:
        suggestions.append({"chart_type": "scatter", "x_column": numeric_cols[0], "y_column": numeric_cols[1],
                             "reason": "Two numeric columns detected — scatter plot reveals their relationship."})
        suggestions.append({"chart_type": "heatmap", "reason": "Correlation heatmap across all numeric columns."})

    if numeric_cols:
        suggestions.append({"chart_type": "histogram", "x_column": numeric_cols[0],
                             "reason": f"Distribution of '{numeric_cols[0]}'."})
        suggestions.append({"chart_type": "box", "x_column": numeric_cols[0],
                             "reason": f"Outlier detection for '{numeric_cols[0]}'."})

    if cat_cols:
        suggestions.append({"chart_type": "pie", "x_column": cat_cols[0],
                             "reason": f"Category distribution of '{cat_cols[0]}'."})

    if cat_cols and numeric_cols:
        suggestions.append({"chart_type": "bar", "x_column": cat_cols[0], "y_column": numeric_cols[0],
                             "reason": f"Average '{numeric_cols[0]}' grouped by '{cat_cols[0]}'."})

    return {"numeric_columns": numeric_cols, "categorical_columns": cat_cols, "suggested_charts": suggestions}
