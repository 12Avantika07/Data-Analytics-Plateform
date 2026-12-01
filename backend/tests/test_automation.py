def _upload(client, auth_headers, sample_csv_path):
    with open(sample_csv_path, "rb") as f:
        up = client.post("/api/datasets/upload", headers=auth_headers, files={"file": ("sample.csv", f, "text/csv")})
    return up.json()["id"]


def test_autopilot_full_pipeline_with_explicit_target(client, auth_headers, sample_csv_path):
    ds_id = _upload(client, auth_headers, sample_csv_path)
    resp = client.post(
        f"/api/automation/run/{ds_id}",
        headers=auth_headers,
        json={"target_column": "value1", "problem_type": "regression"},
    )
    assert resp.status_code == 200
    data = resp.json()
    assert set(["cleaning", "statistics", "correlation", "insights", "ml_training"]).issubset(data["steps_completed"])
    assert data["model"]["target_column"] == "value1"
    assert data["model"]["problem_type"] == "regression"
    assert "R2" in data["model"]["metrics"]
    assert isinstance(data["insights"], list)
    assert data["data_quality_score"] is not None


def test_autopilot_auto_picks_target_when_not_supplied(client, auth_headers, sample_csv_path):
    ds_id = _upload(client, auth_headers, sample_csv_path)
    resp = client.post(f"/api/automation/run/{ds_id}", headers=auth_headers, json={})
    assert resp.status_code == 200
    data = resp.json()
    assert data["model"] is not None
    assert data["model"]["auto_selected_target"] is True
    assert data["model"]["target_column"] in ("value1", "value2", "target")


def test_autopilot_requires_ownership(client, auth_headers, sample_csv_path):
    resp = client.post("/api/automation/run/999999", headers=auth_headers, json={})
    assert resp.status_code == 404


def test_autopilot_requires_auth(sample_csv_path):
    from fastapi.testclient import TestClient
    from app.main import app
    unauth_client = TestClient(app)
    resp = unauth_client.post("/api/automation/run/1", json={})
    assert resp.status_code == 401
