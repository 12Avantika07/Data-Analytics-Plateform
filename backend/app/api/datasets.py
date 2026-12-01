import os
import pandas as pd
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models.user import User
from app.models.dataset import Dataset
from app.schemas.dataset import DatasetOut, DatasetRename, CleaningOptions, ChartRequest
from app.api.deps import get_current_user
from app.services.dataset_service import save_upload_file, read_dataset, save_dataset, get_columns_metadata, compute_data_quality_score
from app.services.cleaning_service import clean_dataset, profile_dataset

router = APIRouter(prefix="/api/datasets", tags=["Datasets"])


def _get_owned_dataset(dataset_id: int, db: Session, user: User) -> Dataset:
    ds = db.query(Dataset).filter(Dataset.id == dataset_id, Dataset.owner_id == user.id).first()
    if not ds:
        raise HTTPException(status_code=404, detail="Dataset not found")
    return ds


@router.post("/upload", response_model=DatasetOut, status_code=201)
def upload_dataset(
    file: UploadFile = File(...),
    name: str = Form(None),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    path = save_upload_file(file, user.id)
    df = read_dataset(path)
    ext = os.path.splitext(path)[1].lower()

    dataset = Dataset(
        owner_id=user.id,
        name=name or file.filename,
        original_filename=file.filename,
        file_path=path,
        file_type=ext.replace(".", ""),
        n_rows=df.shape[0],
        n_columns=df.shape[1],
        columns_meta=get_columns_metadata(df),
        missing_values=int(df.isna().sum().sum()),
        duplicate_rows=int(df.duplicated().sum()),
        data_quality_score=compute_data_quality_score(df),
        status="uploaded",
    )
    db.add(dataset)
    db.commit()
    db.refresh(dataset)
    return dataset


@router.get("", response_model=list[DatasetOut])
def list_datasets(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return db.query(Dataset).filter(Dataset.owner_id == user.id).order_by(Dataset.created_at.desc()).all()


@router.get("/{dataset_id}", response_model=DatasetOut)
def get_dataset(dataset_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return _get_owned_dataset(dataset_id, db, user)


@router.get("/{dataset_id}/preview")
def preview_dataset(dataset_id: int, rows: int = 20, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    ds = _get_owned_dataset(dataset_id, db, user)
    df = read_dataset(ds.file_path)
    preview_df = df.head(rows).fillna("")
    return {
        "columns": df.columns.tolist(),
        "columns_meta": get_columns_metadata(df),
        "rows": preview_df.to_dict(orient="records"),
        "n_rows": df.shape[0],
        "n_columns": df.shape[1],
    }


@router.put("/{dataset_id}/rename", response_model=DatasetOut)
def rename_dataset(dataset_id: int, payload: DatasetRename, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    ds = _get_owned_dataset(dataset_id, db, user)
    ds.name = payload.name
    db.commit()
    db.refresh(ds)
    return ds


@router.delete("/{dataset_id}")
def delete_dataset(dataset_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    ds = _get_owned_dataset(dataset_id, db, user)
    try:
        if os.path.exists(ds.file_path):
            os.remove(ds.file_path)
    except OSError:
        pass
    db.delete(ds)
    db.commit()
    return {"detail": "Dataset deleted successfully"}


@router.get("/{dataset_id}/download")
def download_dataset(dataset_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    ds = _get_owned_dataset(dataset_id, db, user)
    if not os.path.exists(ds.file_path):
        raise HTTPException(status_code=404, detail="File not found on server")
    return FileResponse(ds.file_path, filename=ds.original_filename)


@router.post("/{dataset_id}/clean")
def clean_dataset_endpoint(dataset_id: int, options: CleaningOptions, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    ds = _get_owned_dataset(dataset_id, db, user)
    df = read_dataset(ds.file_path)
    cleaned_df, report = clean_dataset(df, options.model_dump())
    save_dataset(cleaned_df, ds.file_path)

    ds.n_rows = cleaned_df.shape[0]
    ds.n_columns = cleaned_df.shape[1]
    ds.columns_meta = get_columns_metadata(cleaned_df)
    ds.missing_values = int(cleaned_df.isna().sum().sum())
    ds.duplicate_rows = int(cleaned_df.duplicated().sum())
    ds.data_quality_score = compute_data_quality_score(cleaned_df)
    ds.status = "cleaned"
    db.commit()
    db.refresh(ds)

    return {"dataset": DatasetOut.model_validate(ds), "cleaning_report": report}


@router.get("/{dataset_id}/profile")
def dataset_profile(dataset_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    ds = _get_owned_dataset(dataset_id, db, user)
    df = read_dataset(ds.file_path)
    return profile_dataset(df)


@router.post("/{dataset_id}/chart")
def get_chart_data(dataset_id: int, req: ChartRequest, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    ds = _get_owned_dataset(dataset_id, db, user)
    df = read_dataset(ds.file_path)
    from app.services.chart_service import build_chart_data
    return build_chart_data(df, req.chart_type, req.x_column, req.y_column, req.color_column)


@router.get("/{dataset_id}/auto-visualize")
def auto_visualize(dataset_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    ds = _get_owned_dataset(dataset_id, db, user)
    df = read_dataset(ds.file_path)
    from app.services.chart_service import auto_visualize_suggestions
    return auto_visualize_suggestions(df)
