import os
import uuid
import pandas as pd
from fastapi import UploadFile, HTTPException

from app.core.config import settings

ALLOWED_EXTENSIONS = {"csv", "xlsx", "xls"}


def get_extension(filename: str) -> str:
    return filename.rsplit(".", 1)[-1].lower() if "." in filename else ""


def validate_file(file: UploadFile, size_bytes: int):
    ext = get_extension(file.filename)
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type '.{ext}'. Only CSV and Excel (.xlsx/.xls) are allowed.",
        )
    max_bytes = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024
    if size_bytes > max_bytes:
        raise HTTPException(
            status_code=400,
            detail=f"File too large. Maximum allowed size is {settings.MAX_UPLOAD_SIZE_MB}MB.",
        )


def save_upload_file(file_bytes: bytes, original_filename: str) -> tuple[str, str]:
    ext = get_extension(original_filename)
    stored_filename = f"{uuid.uuid4().hex}.{ext}"
    file_path = os.path.join(settings.UPLOAD_DIR, stored_filename)
    with open(file_path, "wb") as f:
        f.write(file_bytes)
    return stored_filename, file_path


def load_dataframe(file_path: str) -> pd.DataFrame:
    ext = get_extension(file_path)
    try:
        if ext == "csv":
            df = pd.read_csv(file_path)
        elif ext in ("xlsx", "xls"):
            df = pd.read_excel(file_path)
        else:
            raise HTTPException(status_code=400, detail="Unsupported file type")
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=400, detail=f"Could not parse file. It may be corrupted. ({exc})"
        )

    if df.empty or df.shape[1] == 0:
        raise HTTPException(status_code=400, detail="The uploaded dataset is empty.")

    # Normalize column names (strip whitespace)
    df.columns = [str(c).strip() for c in df.columns]
    return df


def save_dataframe(df: pd.DataFrame, file_path: str):
    ext = get_extension(file_path)
    if ext == "csv":
        df.to_csv(file_path, index=False)
    else:
        df.to_excel(file_path, index=False)
