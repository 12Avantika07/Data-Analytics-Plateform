def _upload(client, auth_headers, sample_csv_path):
    with open(sample_csv_path, "rb") as f:
        up = client.post("/api/datasets/upload", headers=auth_headers, files={"file": ("sample.csv", f, "text/csv")})
    return up.json()["id"]


def test_statistics_endpoint(client, auth_headers, sample_csv_path):
    ds_id = _upload(client, auth_headers, sample_csv_path)
    resp = client.get(f"/api/analysis/{ds_id}/statistics", headers=auth_headers)
    assert resp.status_code == 200
    data = resp.json()
    assert "value1" in data["numeric_statistics"]
    assert "category" in data["categorical_statistics"]


def test_correlation_endpoint(client, auth_headers, sample_csv_path):
    ds_id = _upload(client, auth_headers, sample_csv_path)
    resp = client.get(f"/api/analysis/{ds_id}/correlation", headers=auth_headers)
    assert resp.status_code == 200
    assert "matrix" in resp.json()


def test_insights_endpoint(client, auth_headers, sample_csv_path):
    ds_id = _upload(client, auth_headers, sample_csv_path)
    resp = client.get(f"/api/analysis/{ds_id}/insights", headers=auth_headers)
    assert resp.status_code == 200
    assert isinstance(resp.json()["insights"], list)
    assert len(resp.json()["insights"]) > 0


def test_auto_visualize(client, auth_headers, sample_csv_path):
    ds_id = _upload(client, auth_headers, sample_csv_path)
    resp = client.get(f"/api/datasets/{ds_id}/auto-visualize", headers=auth_headers)
    assert resp.status_code == 200
    assert len(resp.json()["suggested_charts"]) > 0


def test_chart_bar(client, auth_headers, sample_csv_path):
    ds_id = _upload(client, auth_headers, sample_csv_path)
    resp = client.post(f"/api/datasets/{ds_id}/chart", headers=auth_headers, json={
        "chart_type": "bar", "x_column": "category", "y_column": "value1"
    })
    assert resp.status_code == 200
