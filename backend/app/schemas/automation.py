from typing import Optional, Any, Dict, List
from pydantic import BaseModel
from app.schemas.dataset import DatasetOut


class AutoPilotRequest(BaseModel):
    target_column: Optional[str] = None
    problem_type: Optional[str] = None
    apply_cleaning: bool = True


class AutoPilotResult(BaseModel):
    dataset: DatasetOut
    steps_completed: List[str]
    cleaning_report: Optional[Dict[str, Any]] = None
    data_quality_score: Optional[float] = None
    profile: Dict[str, Any]
    statistics: Dict[str, Any]
    correlations: List[Any]
    insights: List[Any]
    model: Optional[Dict[str, Any]] = None
