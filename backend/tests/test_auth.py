def test_register_user(client):
    resp = client.post("/api/auth/register", json={
        "full_name": "Alice", "email": "alice@example.com", "password": "secret123"
    })
    assert resp.status_code == 201
    data = resp.json()
    assert "access_token" in data
    assert data["user"]["email"] == "alice@example.com"


def test_register_duplicate_email(client):
    client.post("/api/auth/register", json={
        "full_name": "Bob", "email": "bob@example.com", "password": "secret123"
    })
    resp = client.post("/api/auth/register", json={
        "full_name": "Bob2", "email": "bob@example.com", "password": "secret123"
    })
    assert resp.status_code == 400


def test_login_success(client):
    client.post("/api/auth/register", json={
        "full_name": "Carl", "email": "carl@example.com", "password": "secret123"
    })
    resp = client.post("/api/auth/login", json={"email": "carl@example.com", "password": "secret123"})
    assert resp.status_code == 200
    assert "access_token" in resp.json()


def test_login_wrong_password(client):
    client.post("/api/auth/register", json={
        "full_name": "Dana", "email": "dana@example.com", "password": "secret123"
    })
    resp = client.post("/api/auth/login", json={"email": "dana@example.com", "password": "wrongpass"})
    assert resp.status_code == 401


def test_me_requires_auth(client):
    resp = client.get("/api/auth/me")
    assert resp.status_code == 401


def test_me_with_token(client, auth_headers):
    resp = client.get("/api/auth/me", headers=auth_headers)
    assert resp.status_code == 200
    assert resp.json()["email"] == "pytest@example.com"
