from pydantic import BaseModel
from typing import Optional, Any, Dict, List
from datetime import datetime


class DatasetOut(BaseModel):
    id: int
    name: str
    original_filename: str
    file_type: str
    n_rows: int
    n_columns: int
    missing_values: int
    duplicate_rows: int
    data_quality_score: float
    status: str
    created_at: datetime

    class Config:
        from_attributes = True


class DatasetRename(BaseModel):
    name: str


class CleaningOptions(BaseModel):
    remove_missing_rows: bool = False
    fill_numeric_strategy: Optional[str] = None  # mean, median, none
    fill_categorical_strategy: Optional[str] = None  # mode, none
    remove_duplicates: bool = False
    treat_outliers: bool = False
    drop_empty_columns: bool = False
    drop_constant_columns: bool = False


class ChartRequest(BaseModel):
    chart_type: str
    x_column: Optional[str] = None
    y_column: Optional[str] = None
    color_column: Optional[str] = None
