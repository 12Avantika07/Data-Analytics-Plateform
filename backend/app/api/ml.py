from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models.user import User
from app.models.ml_model import MLModel, Prediction
from app.schemas.ml import TrainRequest, PredictRequest, MLModelOut
from app.api.deps import get_current_user
from app.api.datasets import _get_owned_dataset
from app.services.dataset_service import read_dataset
from app.ml.automl import train_automl, predict_with_model

router = APIRouter(prefix="/api/ml", tags=["Machine Learning"])


@router.post("/train", response_model=MLModelOut, status_code=201)
def train_model(req: TrainRequest, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    ds = _get_owned_dataset(req.dataset_id, db, user)
    df = read_dataset(ds.file_path)

    result = train_automl(
        df,
        target_column=req.target_column,
        problem_type=req.problem_type,
        feature_columns=req.feature_columns,
        n_clusters=req.n_clusters or 3,
        dataset_id=ds.id,
    )

    model = MLModel(
        dataset_id=ds.id,
        owner_id=user.id,
        target_column=req.target_column or "cluster",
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
    return model


@router.get("/models", response_model=list[MLModelOut])
def list_models(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return db.query(MLModel).filter(MLModel.owner_id == user.id).order_by(MLModel.created_at.desc()).all()


@router.get("/models/{model_id}", response_model=MLModelOut)
def get_model(model_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    model = db.query(MLModel).filter(MLModel.id == model_id, MLModel.owner_id == user.id).first()
    if not model:
        raise HTTPException(status_code=404, detail="Model not found")
    return model


@router.post("/predict")
def predict(req: PredictRequest, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    model = db.query(MLModel).filter(MLModel.id == req.model_id, MLModel.owner_id == user.id).first()
    if not model:
        raise HTTPException(status_code=404, detail="Model not found")
    result = predict_with_model(model.model_file_path, req.input_data)

    pred = Prediction(model_id=model.id, input_data=req.input_data, output_result=result)
    db.add(pred)
    db.commit()

    return {
        "model_used": model.best_model_name,
        "problem_type": model.problem_type,
        "result": result,
        "feature_importance": model.feature_importance,
    }


@router.post("/batch-predict")
async def batch_predict(model_id: int, file: UploadFile = File(...), db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    import pandas as pd
    import io
    model = db.query(MLModel).filter(MLModel.id == model_id, MLModel.owner_id == user.id).first()
    if not model:
        raise HTTPException(status_code=404, detail="Model not found")

    contents = await file.read()
    try:
        if file.filename.endswith(".csv"):
            df = pd.read_csv(io.BytesIO(contents))
        else:
            df = pd.read_excel(io.BytesIO(contents))
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Could not parse batch file: {str(e)}")

    results = []
    for _, row in df.iterrows():
        try:
            r = predict_with_model(model.model_file_path, row.to_dict())
            results.append({**row.to_dict(), "prediction_result": r})
        except HTTPException as e:
            results.append({**row.to_dict(), "error": e.detail})

    return {"count": len(results), "results": results}


@router.get("/{model_id}/feature-importance")
def feature_importance(model_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    model = db.query(MLModel).filter(MLModel.id == model_id, MLModel.owner_id == user.id).first()
    if not model:
        raise HTTPException(status_code=404, detail="Model not found")
    return {"feature_importance": model.feature_importance}
