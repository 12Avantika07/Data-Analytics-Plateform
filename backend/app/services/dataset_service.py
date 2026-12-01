import os
import uuid
import pandas as pd
from fastapi import UploadFile, HTTPException
from app.core.config import settings


def validate_file(file: UploadFile):
    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in settings.ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=400, detail=f"Unsupported file type '{ext}'. Allowed: {settings.ALLOWED_EXTENSIONS}")
    return ext


def save_upload_file(file: UploadFile, owner_id: int) -> str:
    ext = validate_file(file)
    contents = file.file.read()
    size_mb = len(contents) / (1024 * 1024)
    if size_mb > settings.MAX_UPLOAD_SIZE_MB:
        raise HTTPException(status_code=400, detail=f"File too large ({size_mb:.1f}MB). Max is {settings.MAX_UPLOAD_SIZE_MB}MB")
    if len(contents) == 0:
        raise HTTPException(status_code=400, detail="Uploaded file is empty")

    filename = f"user{owner_id}_{uuid.uuid4().hex[:10]}{ext}"
    path = os.path.join(settings.UPLOAD_DIR, filename)
    with open(path, "wb") as f:
        f.write(contents)
    return path


def read_dataset(file_path: str) -> pd.DataFrame:
    ext = os.path.splitext(file_path)[1].lower()
    try:
        if ext == ".csv":
            df = pd.read_csv(file_path)
        elif ext in (".xlsx", ".xls"):
            df = pd.read_excel(file_path)
        else:
            raise HTTPException(status_code=400, detail="Unsupported file type")
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Could not parse file. It may be corrupted. Details: {str(e)}")

    if df.empty or df.shape[1] == 0:
        raise HTTPException(status_code=400, detail="Dataset is empty or has no columns")
    return df


def save_dataset(df: pd.DataFrame, file_path: str):
    ext = os.path.splitext(file_path)[1].lower()
    if ext == ".csv":
        df.to_csv(file_path, index=False)
    else:
        df.to_excel(file_path, index=False)


def get_columns_metadata(df: pd.DataFrame) -> dict:
    meta = {}
    for col in df.columns:
        dtype = str(df[col].dtype)
        if pd.api.types.is_numeric_dtype(df[col]):
            col_type = "numeric"
        elif pd.api.types.is_datetime64_any_dtype(df[col]):
            col_type = "datetime"
        else:
            col_type = "categorical"
        meta[col] = {
            "dtype": dtype,
            "inferred_type": col_type,
            "missing_count": int(df[col].isna().sum()),
            "unique_count": int(df[col].nunique()),
        }
    return meta


def compute_data_quality_score(df: pd.DataFrame) -> float:
    total_cells = df.shape[0] * df.shape[1]
    if total_cells == 0:
        return 0.0
    missing_ratio = df.isna().sum().sum() / total_cells
    dup_ratio = df.duplicated().sum() / max(df.shape[0], 1)
    empty_cols = sum(1 for c in df.columns if df[c].isna().all())
    constant_cols = sum(1 for c in df.columns if df[c].nunique(dropna=True) <= 1)
    empty_ratio = empty_cols / df.shape[1]
    constant_ratio = constant_cols / df.shape[1]

    score = 100
    score -= missing_ratio * 40
    score -= dup_ratio * 20
    score -= empty_ratio * 20
    score -= constant_ratio * 20
    return round(max(0.0, min(100.0, score)), 2)
