import os
import uuid
import numpy as np
import pandas as pd
import joblib
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler, LabelEncoder
from sklearn.linear_model import LinearRegression, LogisticRegression
from sklearn.tree import DecisionTreeRegressor, DecisionTreeClassifier
from sklearn.ensemble import RandomForestRegressor, RandomForestClassifier
from sklearn.neighbors import KNeighborsClassifier
from sklearn.cluster import KMeans
from sklearn.metrics import (
    mean_absolute_error, mean_squared_error, r2_score,
    accuracy_score, precision_score, recall_score, f1_score,
    confusion_matrix, silhouette_score
)
from fastapi import HTTPException
from app.core.config import settings


def detect_problem_type(df: pd.DataFrame, target_column: str) -> str:
    if target_column not in df.columns:
        raise HTTPException(status_code=400, detail=f"Target column '{target_column}' not found in dataset")
    series = df[target_column].dropna()
    if pd.api.types.is_numeric_dtype(series):
        if series.nunique() <= max(10, int(0.05 * len(series))) and series.nunique() < 20:
            return "classification"
        return "regression"
    return "classification"


def preprocess_features(df: pd.DataFrame, feature_columns: list, target_column: str = None):
    X = df[feature_columns].copy()
    encoders = {}

    for col in X.columns:
        if X[col].dtype == object or str(X[col].dtype).startswith("category"):
            if X[col].isna().any():
                mode = X[col].mode()
                X[col] = X[col].fillna(mode[0] if not mode.empty else "missing")
            le = LabelEncoder()
            X[col] = le.fit_transform(X[col].astype(str))
            encoders[col] = {"classes": le.classes_.tolist()}
        else:
            if X[col].isna().any():
                X[col] = X[col].fillna(X[col].median())

    y = None
    target_encoder = None
    if target_column:
        y = df[target_column].copy()
        if y.dtype == object:
            le_target = LabelEncoder()
            y = pd.Series(le_target.fit_transform(y.astype(str)), index=y.index)
            target_encoder = {"classes": le_target.classes_.tolist()}

    return X, y, encoders, target_encoder


def train_automl(df: pd.DataFrame, target_column: str = None, problem_type: str = None,
                  feature_columns: list = None, n_clusters: int = 3, dataset_id: int = 0):
    if df.shape[0] < 10:
        raise HTTPException(status_code=400, detail="Dataset has too few records (minimum 10 required) for ML training")

    if problem_type == "clustering":
        return _train_clustering(df, feature_columns, n_clusters, dataset_id)

    if not target_column:
        raise HTTPException(status_code=400, detail="target_column is required for regression/classification")

    if target_column not in df.columns:
        raise HTTPException(status_code=400, detail=f"Target column '{target_column}' not found in dataset")

    if not problem_type:
        problem_type = detect_problem_type(df, target_column)

    if feature_columns is None:
        feature_columns = [c for c in df.columns if c != target_column]
    feature_columns = [c for c in feature_columns if c in df.columns and c != target_column]

    if len(feature_columns) == 0:
        raise HTTPException(status_code=400, detail="No valid feature columns available for training")

    work_df = df.dropna(subset=[target_column]).copy()
    if work_df.shape[0] < 10:
        raise HTTPException(status_code=400, detail="Too few non-missing target rows for ML training")

    X, y, encoders, target_encoder = preprocess_features(work_df, feature_columns, target_column)

    scaler = StandardScaler()
    X_scaled = pd.DataFrame(scaler.fit_transform(X), columns=X.columns)

    stratify = y if (problem_type == "classification" and y.nunique() > 1 and y.value_counts().min() >= 2) else None
    try:
        X_train, X_test, y_train, y_test = train_test_split(
            X_scaled, y, test_size=0.2, random_state=42, stratify=stratify
        )
    except ValueError:
        X_train, X_test, y_train, y_test = train_test_split(X_scaled, y, test_size=0.2, random_state=42)

    if problem_type == "regression":
        models = {
            "Linear Regression": LinearRegression(),
            "Decision Tree Regressor": DecisionTreeRegressor(random_state=42, max_depth=8),
            "Random Forest Regressor": RandomForestRegressor(random_state=42, n_estimators=100, max_depth=10),
        }
    elif problem_type == "classification":
        models = {
            "Logistic Regression": LogisticRegression(max_iter=1000),
            "Decision Tree Classifier": DecisionTreeClassifier(random_state=42, max_depth=8),
            "Random Forest Classifier": RandomForestClassifier(random_state=42, n_estimators=100, max_depth=10),
            "KNN": KNeighborsClassifier(n_neighbors=min(5, max(1, len(X_train) - 1))),
        }
    else:
        raise HTTPException(status_code=400, detail=f"Unsupported problem_type: {problem_type}")

    results = {}
    trained_models = {}
    for name, model in models.items():
        try:
            model.fit(X_train, y_train)
            preds = model.predict(X_test)
            if problem_type == "regression":
                metrics = {
                    "MAE": round(float(mean_absolute_error(y_test, preds)), 4),
                    "MSE": round(float(mean_squared_error(y_test, preds)), 4),
                    "RMSE": round(float(np.sqrt(mean_squared_error(y_test, preds))), 4),
                    "R2": round(float(r2_score(y_test, preds)), 4),
                }
                score = metrics["R2"]
            else:
                metrics = {
                    "Accuracy": round(float(accuracy_score(y_test, preds)), 4),
                    "Precision": round(float(precision_score(y_test, preds, average="weighted", zero_division=0)), 4),
                    "Recall": round(float(recall_score(y_test, preds, average="weighted", zero_division=0)), 4),
                    "F1": round(float(f1_score(y_test, preds, average="weighted", zero_division=0)), 4),
                    "ConfusionMatrix": confusion_matrix(y_test, preds).tolist(),
                }
                score = metrics["F1"]
            results[name] = {"metrics": metrics, "score": score}
            trained_models[name] = model
        except Exception as e:
            results[name] = {"metrics": {"error": str(e)}, "score": -999}

    best_name = max(results, key=lambda n: results[n]["score"])
    best_model = trained_models[best_name]

    feature_importance = {}
    if hasattr(best_model, "feature_importances_"):
        feature_importance = dict(sorted(
            zip(X.columns.tolist(), [round(float(v), 4) for v in best_model.feature_importances_]),
            key=lambda x: x[1], reverse=True
        ))
    elif hasattr(best_model, "coef_"):
        coefs = best_model.coef_
        coefs = coefs[0] if coefs.ndim > 1 else coefs
        feature_importance = dict(sorted(
            zip(X.columns.tolist(), [round(float(abs(v)), 4) for v in coefs]),
            key=lambda x: x[1], reverse=True
        ))

    model_id_str = uuid.uuid4().hex[:12]
    model_filename = f"model_ds{dataset_id}_{model_id_str}.joblib"
    model_path = os.path.join(settings.MODEL_DIR, model_filename)
    joblib.dump({
        "model": best_model,
        "scaler": scaler,
        "encoders": encoders,
        "target_encoder": target_encoder,
        "feature_columns": feature_columns,
        "problem_type": problem_type,
    }, model_path)

    return {
        "problem_type": problem_type,
        "best_model_name": best_name,
        "model_file_path": model_path,
        "metrics": results[best_name]["metrics"],
        "all_models_comparison": {name: r["metrics"] for name, r in results.items()},
        "feature_importance": feature_importance,
        "feature_columns": feature_columns,
        "encoders_meta": encoders,
    }


def _train_clustering(df: pd.DataFrame, feature_columns: list, n_clusters: int, dataset_id: int):
    if feature_columns is None:
        feature_columns = df.select_dtypes(include=[np.number]).columns.tolist()
    feature_columns = [c for c in feature_columns if c in df.columns]
    if len(feature_columns) < 1:
        raise HTTPException(status_code=400, detail="No numeric feature columns available for clustering")

    X, _, encoders, _ = preprocess_features(df, feature_columns)
    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)

    n_clusters = max(2, min(n_clusters, X_scaled.shape[0] - 1, 10))
    model = KMeans(n_clusters=n_clusters, random_state=42, n_init=10)
    labels = model.fit_predict(X_scaled)

    try:
        sil = round(float(silhouette_score(X_scaled, labels)), 4)
    except Exception:
        sil = None

    unique, counts = np.unique(labels, return_counts=True)
    distribution = {f"cluster_{int(u)}": int(c) for u, c in zip(unique, counts)}

    model_id_str = uuid.uuid4().hex[:12]
    model_filename = f"model_ds{dataset_id}_{model_id_str}.joblib"
    model_path = os.path.join(settings.MODEL_DIR, model_filename)
    joblib.dump({
        "model": model,
        "scaler": scaler,
        "encoders": encoders,
        "target_encoder": None,
        "feature_columns": feature_columns,
        "problem_type": "clustering",
    }, model_path)

    return {
        "problem_type": "clustering",
        "best_model_name": "K-Means",
        "model_file_path": model_path,
        "metrics": {"SilhouetteScore": sil, "NumClusters": n_clusters, "ClusterDistribution": distribution},
        "all_models_comparison": {"K-Means": {"SilhouetteScore": sil, "ClusterDistribution": distribution}},
        "feature_importance": {},
        "feature_columns": feature_columns,
        "encoders_meta": encoders,
    }


def predict_with_model(model_path: str, input_data: dict):
    bundle = joblib.load(model_path)
    model = bundle["model"]
    scaler = bundle["scaler"]
    encoders = bundle["encoders"]
    target_encoder = bundle["target_encoder"]
    feature_columns = bundle["feature_columns"]
    problem_type = bundle["problem_type"]

    missing = [c for c in feature_columns if c not in input_data]
    if missing:
        raise HTTPException(status_code=400, detail=f"Missing input values for: {missing}")

    row = {}
    for col in feature_columns:
        val = input_data[col]
        if col in encoders:
            classes = encoders[col]["classes"]
            if str(val) not in classes:
                val_idx = 0
            else:
                val_idx = classes.index(str(val))
            row[col] = val_idx
        else:
            try:
                row[col] = float(val)
            except (TypeError, ValueError):
                raise HTTPException(status_code=400, detail=f"Invalid numeric value for '{col}': {val}")

    X = pd.DataFrame([row])[feature_columns]
    X_scaled = scaler.transform(X)

    if problem_type == "clustering":
        cluster = int(model.predict(X_scaled)[0])
        return {"cluster": cluster}

    pred = model.predict(X_scaled)[0]
    result = {}
    if problem_type == "regression":
        result["prediction"] = round(float(pred), 4)
    else:
        if target_encoder:
            classes = target_encoder["classes"]
            pred_label = classes[int(pred)] if int(pred) < len(classes) else str(pred)
        else:
            pred_label = str(pred)
        result["prediction"] = pred_label
        if hasattr(model, "predict_proba"):
            proba = model.predict_proba(X_scaled)[0]
            result["confidence"] = round(float(max(proba)), 4)
            if target_encoder:
                classes = target_encoder["classes"]
                result["class_probabilities"] = {
                    classes[i] if i < len(classes) else str(i): round(float(p), 4)
                    for i, p in enumerate(proba)
                }
    return result
