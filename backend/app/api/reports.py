from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models.user import User
from app.models.report import Report
from app.models.ml_model import MLModel
from app.api.deps import get_current_user
from app.api.datasets import _get_owned_dataset
from app.services.dataset_service import read_dataset
from app.services.cleaning_service import profile_dataset
from app.services.stats_service import numeric_statistics, strong_correlations
from app.services.insight_service import generate_insights
from app.services.report_service import generate_pdf_report

router = APIRouter(prefix="/api/reports", tags=["Reports"])


@router.post("/generate")
def generate_report(dataset_id: int, model_id: int = None, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    ds = _get_owned_dataset(dataset_id, db, user)
    df = read_dataset(ds.file_path)

    profile = profile_dataset(df)
    insights = generate_insights(df)
    numeric_stats = numeric_statistics(df)
    correlations = strong_correlations(df)

    ml_summary = None
    if model_id:
        model = db.query(MLModel).filter(MLModel.id == model_id, MLModel.owner_id == user.id).first()
        if model:
            ml_summary = {
                "problem_type": model.problem_type,
                "best_model_name": model.best_model_name,
                "metrics": model.metrics,
            }

    path = generate_pdf_report(ds.name, profile, insights, numeric_stats, correlations, ml_summary)

    report = Report(owner_id=user.id, dataset_id=dataset_id, file_path=path)
    db.add(report)
    db.commit()
    db.refresh(report)

    return {"report_id": report.id, "download_url": f"/api/reports/{report.id}/download"}


@router.get("/{report_id}/download")
def download_report(report_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    report = db.query(Report).filter(Report.id == report_id, Report.owner_id == user.id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    return FileResponse(report.file_path, filename=f"analytics_report_{report_id}.pdf", media_type="application/pdf")


@router.get("")
def list_reports(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    reports = db.query(Report).filter(Report.owner_id == user.id).order_by(Report.created_at.desc()).all()
    return [{"id": r.id, "dataset_id": r.dataset_id, "created_at": r.created_at} for r in reports]
