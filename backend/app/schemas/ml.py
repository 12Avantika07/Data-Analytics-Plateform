from pydantic import BaseModel
from typing import Optional, Any, Dict, List


class TrainRequest(BaseModel):
    dataset_id: int
    target_column: Optional[str] = None
    problem_type: Optional[str] = None  # regression, classification, clustering; auto-detected if None
    feature_columns: Optional[List[str]] = None
    n_clusters: Optional[int] = 3


class PredictRequest(BaseModel):
    model_config = {"protected_namespaces": ()}
    model_id: int
    input_data: Dict[str, Any]


class MLModelOut(BaseModel):
    id: int
    dataset_id: int
    target_column: str
    problem_type: str
    best_model_name: Optional[str]
    metrics: Dict[str, Any]
    all_models_comparison: Dict[str, Any]
    feature_importance: Dict[str, Any]
    feature_columns: List[str]
    status: str

    class Config:
        from_attributes = True


class AssistantQuery(BaseModel):
    dataset_id: int
    question: str
