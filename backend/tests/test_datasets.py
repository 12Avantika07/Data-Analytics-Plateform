def test_upload_csv_dataset(client, auth_headers, sample_csv_path):
    with open(sample_csv_path, "rb") as f:
        resp = client.post(
            "/api/datasets/upload",
            headers=auth_headers,
            files={"file": ("sample.csv", f, "text/csv")},
            data={"name": "My Dataset"},
        )
    assert resp.status_code == 201
    data = resp.json()
    assert data["n_rows"] == 60
    assert data["name"] == "My Dataset"


def test_upload_invalid_extension(client, auth_headers, tmp_path):
    bad_file = tmp_path / "bad.txt"
    bad_file.write_text("not a dataset")
    with open(bad_file, "rb") as f:
        resp = client.post(
            "/api/datasets/upload", headers=auth_headers,
            files={"file": ("bad.txt", f, "text/plain")},
        )
    assert resp.status_code == 400


def test_upload_requires_auth(client, sample_csv_path):
    with open(sample_csv_path, "rb") as f:
        resp = client.post("/api/datasets/upload", files={"file": ("sample.csv", f, "text/csv")})
    assert resp.status_code == 401


def test_list_datasets(client, auth_headers, sample_csv_path):
    with open(sample_csv_path, "rb") as f:
        client.post("/api/datasets/upload", headers=auth_headers, files={"file": ("sample.csv", f, "text/csv")})
    resp = client.get("/api/datasets", headers=auth_headers)
    assert resp.status_code == 200
    assert len(resp.json()) >= 1


def test_dataset_preview(client, auth_headers, sample_csv_path):
    with open(sample_csv_path, "rb") as f:
        up = client.post("/api/datasets/upload", headers=auth_headers, files={"file": ("sample.csv", f, "text/csv")})
    ds_id = up.json()["id"]
    resp = client.get(f"/api/datasets/{ds_id}/preview?rows=5", headers=auth_headers)
    assert resp.status_code == 200
    assert len(resp.json()["rows"]) == 5


def test_dataset_cleaning(client, auth_headers, sample_csv_path):
    with open(sample_csv_path, "rb") as f:
        up = client.post("/api/datasets/upload", headers=auth_headers, files={"file": ("sample.csv", f, "text/csv")})
    ds_id = up.json()["id"]
    resp = client.post(f"/api/datasets/{ds_id}/clean", headers=auth_headers, json={
        "remove_duplicates": True, "fill_numeric_strategy": "mean"
    })
    assert resp.status_code == 200
    assert "cleaning_report" in resp.json()


def test_dataset_not_found(client, auth_headers):
    resp = client.get("/api/datasets/999999", headers=auth_headers)
    assert resp.status_code == 404
