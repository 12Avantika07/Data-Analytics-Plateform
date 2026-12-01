from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.database.session import get_db
from app.models.user import User
from app.models.dataset import Dataset
from app.models.ml_model import MLModel
from app.api.deps import get_current_user

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])


@router.get("/summary")
def dashboard_summary(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    datasets = db.query(Dataset).filter(Dataset.owner_id == user.id).all()
    models = db.query(MLModel).filter(MLModel.owner_id == user.id).all()

    total_records = sum(d.n_rows for d in datasets)
    total_columns = sum(d.n_columns for d in datasets)
    total_missing = sum(d.missing_values for d in datasets)
    total_duplicates = sum(d.duplicate_rows for d in datasets)
    avg_quality = round(sum(d.data_quality_score for d in datasets) / len(datasets), 2) if datasets else 0

    recent_datasets = sorted(datasets, key=lambda d: d.created_at, reverse=True)[:5]
    recent_models = sorted(models, key=lambda m: m.created_at, reverse=True)[:5]

    return {
        "total_datasets": len(datasets),
        "total_records": total_records,
        "total_columns": total_columns,
        "total_missing_values": total_missing,
        "total_duplicate_records": total_duplicates,
        "average_data_quality_score": avg_quality,
        "total_ml_models_trained": len(models),
        "recent_datasets": [
            {"id": d.id, "name": d.name, "n_rows": d.n_rows, "n_columns": d.n_columns,
             "data_quality_score": d.data_quality_score, "created_at": d.created_at}
            for d in recent_datasets
        ],
        "recent_models": [
            {"id": m.id, "problem_type": m.problem_type, "best_model_name": m.best_model_name,
             "target_column": m.target_column, "created_at": m.created_at}
            for m in recent_models
        ],
    }
