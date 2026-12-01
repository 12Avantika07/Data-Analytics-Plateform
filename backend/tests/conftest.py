import os
import sys
import tempfile
import pytest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

os.environ["DATABASE_URL"] = "sqlite:///./test_analytics_platform.db"
os.environ["UPLOAD_DIR"] = "./data/test_uploads"
os.environ["MODEL_DIR"] = "./data/test_models"

from fastapi.testclient import TestClient
from app.main import app
from app.database.session import Base, engine


@pytest.fixture(scope="session", autouse=True)
def setup_db():
    os.makedirs("./data/test_uploads", exist_ok=True)
    os.makedirs("./data/test_models", exist_ok=True)
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)
    if os.path.exists("./test_analytics_platform.db"):
        os.remove("./test_analytics_platform.db")


@pytest.fixture
def client():
    return TestClient(app)


@pytest.fixture
def auth_token(client):
    client.post("/api/auth/register", json={
        "full_name": "Pytest User", "email": "pytest@example.com", "password": "password123"
    })
    resp = client.post("/api/auth/login", json={"email": "pytest@example.com", "password": "password123"})
    return resp.json()["access_token"]


@pytest.fixture
def auth_headers(auth_token):
    return {"Authorization": f"Bearer {auth_token}"}


@pytest.fixture
def sample_csv_path(tmp_path):
    import pandas as pd
    import numpy as np
    np.random.seed(1)
    n = 60
    df = pd.DataFrame({
        "id": range(n),
        "category": np.random.choice(["A", "B", "C"], n),
        "value1": np.random.normal(50, 10, n),
        "value2": np.random.normal(100, 20, n),
        "target": np.random.choice([0, 1], n),
    })
    path = tmp_path / "sample.csv"
    df.to_csv(path, index=False)
    return str(path)
