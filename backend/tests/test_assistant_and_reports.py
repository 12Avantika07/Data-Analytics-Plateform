def _upload(client, auth_headers, sample_csv_path):
    with open(sample_csv_path, "rb") as f:
        up = client.post("/api/datasets/upload", headers=auth_headers, files={"file": ("sample.csv", f, "text/csv")})
    return up.json()["id"]


def test_assistant_average_question(client, auth_headers, sample_csv_path):
    ds_id = _upload(client, auth_headers, sample_csv_path)
    resp = client.post("/api/assistant/query", headers=auth_headers, json={
        "dataset_id": ds_id, "question": "What is the average value1?"
    })
    assert resp.status_code == 200
    assert "average" in resp.json()["answer"].lower()


def test_assistant_missing_values_question(client, auth_headers, sample_csv_path):
    ds_id = _upload(client, auth_headers, sample_csv_path)
    resp = client.post("/api/assistant/query", headers=auth_headers, json={
        "dataset_id": ds_id, "question": "How many missing values in value1?"
    })
    assert resp.status_code == 200


def test_generate_report(client, auth_headers, sample_csv_path):
    ds_id = _upload(client, auth_headers, sample_csv_path)
    resp = client.post(f"/api/reports/generate?dataset_id={ds_id}", headers=auth_headers)
    assert resp.status_code == 200
    assert "download_url" in resp.json()


def test_dashboard_summary(client, auth_headers, sample_csv_path):
    _upload(client, auth_headers, sample_csv_path)
    resp = client.get("/api/dashboard/summary", headers=auth_headers)
    assert resp.status_code == 200
    assert resp.json()["total_datasets"] >= 1
