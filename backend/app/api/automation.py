"""
AI AutoPilot — one-click automation.

Chains the platform's existing, individually-tested services (cleaning, statistics,
correlation, insights, AutoML) into a single guided pipeline so a user can go from a raw
upload to a trained model and a plain-English summary in one click, instead of visiting
five separate pages. Every number returned here comes from the same real computations
used elsewhere in the app — nothing is fabricated for this endpoint.
"""
import pandas as pd
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.user import User
from app.models.ml_model import MLModel
from app.schemas.automation import AutoPilotRequest, AutoPilotResult
from app.api.deps import get_current_user
from app.api.datasets import _get_owned_dataset
from app.services.dataset_service import (
    read_dataset, save_dataset, get_columns_metadata, compute_data_quality_score,
)
from app.services.cleaning_service import clean_dataset, profile_dataset
from app.services.stats_service import numeric_statistics, strong_correlations
from app.services.insight_service import generate_insights
from app.ml.automl import train_automl
from app.schemas.dataset import DatasetOut

router = APIRouter(prefix="/api/automation", tags=["AI Automation"])


def _auto_pick_target(df: pd.DataFrame) -> str | None:
    """Heuristic target-column picker: prefers a non-ID numeric column with the
    strongest overall correlation to the rest of the dataset; falls back to the
    highest-cardinality numeric column. Returns None if no usable column exists."""
    numeric_cols = [
        c for c in df.select_dtypes(include="number").columns
        if "id" not in c.lower() and df[c].nunique() > 5
    ]
    if not numeric_cols:
        return None
    if len(numeric_cols) == 1:
        return numeric_cols[0]
    corr = df[numeric_cols].corr(numeric_only=True).abs()
    avg_corr = (corr.sum() - 1) / max(1, len(numeric_cols) - 1)
    return avg_corr.idxmax()


@router.post("/run/{dataset_id}", response_model=AutoPilotResult)
def run_autopilot(
    dataset_id: int,
    req: AutoPilotRequest = AutoPilotRequest(),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    ds = _get_owned_dataset(dataset_id, db, user)
    df = read_dataset(ds.file_path)
    steps = []

    # Step 1 — clean with sensible defaults (safe, non-destructive: imputes rather than drops)
    cleaning_report = None
    if req.apply_cleaning:
        options = {
            "fill_numeric_strategy": "median",
            "fill_categorical_strategy": "mode",
            "remove_duplicates": True,
            "remove_missing_rows": False,
            "outlier_strategy": "none",
        }
        df, cleaning_report = clean_dataset(df, options)
        save_dataset(df, ds.file_path)
        ds.n_rows, ds.n_columns = df.shape[0], df.shape[1]
        ds.columns_meta = get_columns_metadata(df)
        ds.missing_values = int(df.isna().sum().sum())
        ds.duplicate_rows = int(df.duplicated().sum())
        ds.data_quality_score = compute_data_quality_score(df)
        ds.status = "cleaned"
        db.commit()
        db.refresh(ds)
    steps.append("cleaning")

    # Step 2 — statistics, correlation, insights (same services the manual pages use)
    profile = profile_dataset(df)
    stats = numeric_statistics(df)
    correlations = strong_correlations(df)
    insights = generate_insights(df)
    steps += ["statistics", "correlation", "insights"]

    # Step 3 — pick a target column (user-supplied wins) and train/compare models
    target_column = req.target_column or _auto_pick_target(df)
    model_summary = None
    if target_column:
        try:
            result = train_automl(df, target_column=target_column, problem_type=req.problem_type, dataset_id=ds.id)
            model = MLModel(
                dataset_id=ds.id,
                owner_id=user.id,
                target_column=target_column,
                problem_type=result["problem_type"],
                best_model_name=result["best_model_name"],
                model_file_path=result["model_file_path"],
                metrics=result["metrics"],
                all_models_comparison=result["all_models_comparison"],
                feature_importance=result["feature_importance"],
                feature_columns=result["feature_columns"],
                encoders_meta=result["encoders_meta"],
                status="trained",
            )
            db.add(model)
            db.commit()
            db.refresh(model)
            model_summary = {
                "model_id": model.id,
                "target_column": target_column,
                "problem_type": model.problem_type,
                "best_model_name": model.best_model_name,
                "metrics": model.metrics,
                "all_models_comparison": model.all_models_comparison,
                "feature_importance": model.feature_importance,
                "auto_selected_target": req.target_column is None,
            }
            steps.append("ml_training")
        except HTTPException:
            # Dataset too small / unsuitable for ML — automation still returns everything else
            model_summary = None

    return AutoPilotResult(
        dataset=DatasetOut.model_validate(ds),
        steps_completed=steps,
        cleaning_report=cleaning_report,
        data_quality_score=ds.data_quality_score,
        profile=profile,
        statistics=stats,
        correlations=correlations,
        insights=insights,
        model=model_summary,
    )
