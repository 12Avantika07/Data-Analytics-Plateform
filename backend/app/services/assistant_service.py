import re
import numpy as np
import pandas as pd
from app.core.config import settings


def _find_column(df: pd.DataFrame, text: str):
    text_lower = text.lower()
    best = None
    for col in df.columns:
        if col.lower() in text_lower:
            if best is None or len(col) > len(best):
                best = col
    return best


def rule_based_answer(df: pd.DataFrame, question: str) -> str:
    q = question.lower().strip()
    numeric_cols = df.select_dtypes(include=[np.number]).columns.tolist()
    cat_cols = df.select_dtypes(exclude=[np.number]).columns.tolist()

    target_col = _find_column(df, q)

    # average / mean
    if any(w in q for w in ["average", "mean"]):
        col = target_col if target_col in numeric_cols else (numeric_cols[0] if numeric_cols else None)
        if col:
            return f"The average {col} is {round(df[col].mean(), 2)}."

    # sum / total
    if any(w in q for w in ["sum", "total"]):
        col = target_col if target_col in numeric_cols else (numeric_cols[0] if numeric_cols else None)
        if col:
            return f"The total {col} is {round(df[col].sum(), 2)}."

    # max / highest
    if any(w in q for w in ["max", "highest", "maximum", "largest", "top"]):
        # "which X has highest Y" pattern -- checked first since it mentions both a
        # categorical column (to group by) and a numeric column (to rank)
        group_col = next((c for c in cat_cols if c.lower() in q), None)
        value_col = next((c for c in numeric_cols if c.lower() in q), None)
        if group_col and value_col and ("which" in q or "who" in q):
            grouped = df.groupby(group_col)[value_col].mean().sort_values(ascending=False)
            if len(grouped) > 0:
                return f"'{grouped.index[0]}' has the highest average {value_col} at {round(grouped.iloc[0], 2)}."
        if target_col and target_col in numeric_cols:
            return f"The highest {target_col} is {round(df[target_col].max(), 2)}."
        if group_col and value_col:
            grouped = df.groupby(group_col)[value_col].mean().sort_values(ascending=False)
            if len(grouped) > 0:
                return f"'{grouped.index[0]}' has the highest average {value_col} at {round(grouped.iloc[0], 2)}."
        if numeric_cols:
            col = numeric_cols[0]
            return f"The highest {col} is {round(df[col].max(), 2)}."

    # min / lowest
    if any(w in q for w in ["min", "lowest", "minimum", "smallest"]):
        col = target_col if target_col in numeric_cols else (numeric_cols[0] if numeric_cols else None)
        if col:
            return f"The lowest {col} is {round(df[col].min(), 2)}."

    # count / how many rows
    if any(w in q for w in ["how many rows", "how many records", "count", "number of rows"]):
        if target_col and target_col in cat_cols:
            vc = df[target_col].value_counts()
            top_lines = ", ".join([f"{k}: {v}" for k, v in vc.head(5).items()])
            return f"Value counts for '{target_col}' (top 5): {top_lines}."
        return f"The dataset contains {df.shape[0]} rows and {df.shape[1]} columns."

    # missing values
    if "missing" in q:
        col = target_col
        if col:
            n = int(df[col].isna().sum())
            return f"Column '{col}' has {n} missing values ({round(n/len(df)*100,1)}% of rows)."
        n = int(df.isna().sum().sum())
        return f"The dataset has {n} missing values in total."

    # correlation
    if "correlat" in q:
        found = [c for c in numeric_cols if c.lower() in q]
        if len(found) >= 2:
            val = df[found[0]].corr(df[found[1]])
            return f"The correlation between '{found[0]}' and '{found[1]}' is {round(val,3)}."
        return "Please mention two numeric column names to check their correlation, e.g. 'correlation between age and income'."

    # unique values
    if "unique" in q and target_col:
        return f"Column '{target_col}' has {int(df[target_col].nunique())} unique values."

    # median
    if "median" in q:
        col = target_col if target_col in numeric_cols else (numeric_cols[0] if numeric_cols else None)
        if col:
            return f"The median {col} is {round(df[col].median(), 2)}."

    # fallback
    if target_col:
        if target_col in numeric_cols:
            s = df[target_col]
            return (f"Summary for '{target_col}': mean={round(s.mean(),2)}, min={round(s.min(),2)}, "
                    f"max={round(s.max(),2)}, missing={int(s.isna().sum())}.")
        else:
            s = df[target_col]
            return f"Column '{target_col}' has {int(s.nunique())} unique values. Most common: {s.mode().iloc[0] if not s.mode().empty else 'N/A'}."

    return ("I couldn't map that question to a specific column or metric. Try asking things like "
            "'What is the average <column>?', 'Which <category column> has the highest <numeric column>?', "
            "or 'How many missing values in <column>?'.")


def answer_question(df: pd.DataFrame, question: str) -> dict:
    """Answers using an external LLM if configured, otherwise falls back to the
    deterministic rule-based engine so the assistant always works and never
    invents numbers that aren't in the dataset."""
    answer = rule_based_answer(df, question)
    return {"answer": answer, "source": "rule_based"}
