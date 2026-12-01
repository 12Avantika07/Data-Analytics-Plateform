def _upload(client, auth_headers, sample_csv_path):
    with open(sample_csv_path, "rb") as f:
        up = client.post("/api/datasets/upload", headers=auth_headers, files={"file": ("sample.csv", f, "text/csv")})
    return up.json()["id"]


def test_train_classification_model(client, auth_headers, sample_csv_path):
    ds_id = _upload(client, auth_headers, sample_csv_path)
    resp = client.post("/api/ml/train", headers=auth_headers, json={
        "dataset_id": ds_id, "target_column": "target", "problem_type": "classification"
    })
    assert resp.status_code == 201
    data = resp.json()
    assert data["problem_type"] == "classification"
    assert "Accuracy" in data["metrics"]
    assert data["best_model_name"] is not None


def test_train_regression_model(client, auth_headers, sample_csv_path):
    ds_id = _upload(client, auth_headers, sample_csv_path)
    resp = client.post("/api/ml/train", headers=auth_headers, json={
        "dataset_id": ds_id, "target_column": "value1", "problem_type": "regression"
    })
    assert resp.status_code == 201
    data = resp.json()
    assert "R2" in data["metrics"]


def test_train_clustering_model(client, auth_headers, sample_csv_path):
    ds_id = _upload(client, auth_headers, sample_csv_path)
    resp = client.post("/api/ml/train", headers=auth_headers, json={
        "dataset_id": ds_id, "problem_type": "clustering", "n_clusters": 3
    })
    assert resp.status_code == 201
    assert resp.json()["problem_type"] == "clustering"


def test_train_missing_target_column(client, auth_headers, sample_csv_path):
    ds_id = _upload(client, auth_headers, sample_csv_path)
    resp = client.post("/api/ml/train", headers=auth_headers, json={
        "dataset_id": ds_id, "target_column": "does_not_exist", "problem_type": "regression"
    })
    assert resp.status_code == 400


def test_predict_after_training(client, auth_headers, sample_csv_path):
    ds_id = _upload(client, auth_headers, sample_csv_path)
    train_resp = client.post("/api/ml/train", headers=auth_headers, json={
        "dataset_id": ds_id, "target_column": "target", "problem_type": "classification"
    })
    model_id = train_resp.json()["id"]
    resp = client.post("/api/ml/predict", headers=auth_headers, json={
        "model_id": model_id,
        "input_data": {"id": 1, "category": "A", "value1": 55.0, "value2": 102.0}
    })
    assert resp.status_code == 200
    assert "prediction" in resp.json()["result"]


def test_predict_missing_features(client, auth_headers, sample_csv_path):
    ds_id = _upload(client, auth_headers, sample_csv_path)
    train_resp = client.post("/api/ml/train", headers=auth_headers, json={
        "dataset_id": ds_id, "target_column": "target", "problem_type": "classification"
    })
    model_id = train_resp.json()["id"]
    resp = client.post("/api/ml/predict", headers=auth_headers, json={
        "model_id": model_id, "input_data": {"category": "A"}
    })
    assert resp.status_code == 400


def test_too_few_records_for_training(client, auth_headers, tmp_path):
    import pandas as pd
    df = pd.DataFrame({"a": [1, 2, 3], "b": [4, 5, 6]})
    path = tmp_path / "tiny.csv"
    df.to_csv(path, index=False)
    with open(path, "rb") as f:
        up = client.post("/api/datasets/upload", headers=auth_headers, files={"file": ("tiny.csv", f, "text/csv")})
    ds_id = up.json()["id"]
    resp = client.post("/api/ml/train", headers=auth_headers, json={
        "dataset_id": ds_id, "target_column": "b", "problem_type": "regression"
    })
    assert resp.status_code == 400
