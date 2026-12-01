from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models.user import User
from app.models.dataset import Dataset, AnalysisResult
from app.api.deps import get_current_user
from app.api.datasets import _get_owned_dataset
from app.services.dataset_service import read_dataset
from app.services.stats_service import numeric_statistics, categorical_statistics, correlation_matrix, strong_correlations
from app.services.insight_service import generate_insights

router = APIRouter(prefix="/api/analysis", tags=["Analysis"])


@router.get("/{dataset_id}/statistics")
def get_statistics(dataset_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    ds = _get_owned_dataset(dataset_id, db, user)
    df = read_dataset(ds.file_path)
    result = {
        "numeric_statistics": numeric_statistics(df),
        "categorical_statistics": categorical_statistics(df),
    }
    _save_result(db, dataset_id, "statistics", result)
    return result


@router.get("/{dataset_id}/correlation")
def get_correlation(dataset_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    ds = _get_owned_dataset(dataset_id, db, user)
    df = read_dataset(ds.file_path)
    result = {
        "matrix": correlation_matrix(df),
        "strong_correlations": strong_correlations(df),
    }
    _save_result(db, dataset_id, "correlation", result)
    return result


@router.get("/{dataset_id}/insights")
def get_insights(dataset_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    ds = _get_owned_dataset(dataset_id, db, user)
    df = read_dataset(ds.file_path)
    result = {"insights": generate_insights(df)}
    _save_result(db, dataset_id, "insights", result)
    return result


def _save_result(db: Session, dataset_id: int, analysis_type: str, result: dict):
    record = AnalysisResult(dataset_id=dataset_id, analysis_type=analysis_type, result_json=result)
    db.add(record)
    db.commit()
