from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, JSON, Float
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database.session import Base


class MLModel(Base):
    __tablename__ = "ml_models"

    id = Column(Integer, primary_key=True, index=True)
    dataset_id = Column(Integer, ForeignKey("datasets.id"), nullable=False)
    owner_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    target_column = Column(String(150), nullable=False)
    problem_type = Column(String(30), nullable=False)  # regression, classification, clustering
    best_model_name = Column(String(80))
    model_file_path = Column(String(500))
    metrics = Column(JSON, default=dict)
    all_models_comparison = Column(JSON, default=dict)
    feature_importance = Column(JSON, default=dict)
    feature_columns = Column(JSON, default=list)
    encoders_meta = Column(JSON, default=dict)
    status = Column(String(30), default="trained")
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    dataset = relationship("Dataset", back_populates="ml_models")
    owner = relationship("User", back_populates="ml_models")
    predictions = relationship("Prediction", back_populates="model", cascade="all, delete-orphan")


class Prediction(Base):
    __tablename__ = "predictions"

    id = Column(Integer, primary_key=True, index=True)
    model_id = Column(Integer, ForeignKey("ml_models.id"), nullable=False)
    input_data = Column(JSON, default=dict)
    output_result = Column(JSON, default=dict)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    model = relationship("MLModel", back_populates="predictions")
