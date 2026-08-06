from fastapi.testclient import TestClient


def register(client: TestClient, payload: dict[str, str]):
    return client.post("/api/auth/register", json=payload)


def login(client: TestClient, payload: dict[str, str]):
    return client.post(
        "/api/auth/login",
        json={"email": payload["email"], "password": payload["password"]},
    )


def test_register_user_success(client: TestClient, registration_payload: dict[str, str]):
    response = register(client, registration_payload)

    assert response.status_code == 201
    body = response.json()
    assert body["email"] == registration_payload["email"]
    assert body["display_name"] == registration_payload["display_name"]
    assert "password" not in body
    assert "password_hash" not in body
    assert body["id"]
    assert body["created_at"]


def test_register_duplicate_email_fails(client: TestClient, registration_payload: dict[str, str]):
    assert register(client, registration_payload).status_code == 201

    duplicate_payload = {**registration_payload, "email": registration_payload["email"].upper()}
    response = register(client, duplicate_payload)

    assert response.status_code == 409


def test_registration_rejects_short_password(client: TestClient, registration_payload: dict[str, str]):
    response = register(client, {**registration_payload, "password": "short"})

    assert response.status_code == 422


def test_login_success(client: TestClient, registration_payload: dict[str, str]):
    register(client, registration_payload)
    response = login(client, registration_payload)

    assert response.status_code == 200
    body = response.json()
    assert body["token_type"] == "bearer"
    assert body["access_token"]


def test_login_wrong_password_fails(client: TestClient, registration_payload: dict[str, str]):
    register(client, registration_payload)
    response = client.post(
        "/api/auth/login",
        json={"email": registration_payload["email"], "password": "WrongPassword123!"},
    )

    assert response.status_code == 401


def test_login_unknown_email_fails(client: TestClient, registration_payload: dict[str, str]):
    response = login(client, registration_payload)

    assert response.status_code == 401


def test_me_without_token_fails(client: TestClient):
    response = client.get("/api/auth/me")

    assert response.status_code == 401


def test_me_with_valid_token_succeeds(client: TestClient, registration_payload: dict[str, str]):
    register(client, registration_payload)
    token = login(client, registration_payload).json()["access_token"]

    response = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200
    assert response.json()["email"] == registration_payload["email"]


def test_me_with_malformed_token_fails(client: TestClient):
    response = client.get(
        "/api/auth/me",
        headers={"Authorization": "Bearer not-a-valid-token"},
    )

    assert response.status_code == 401


def test_health_check(client: TestClient):
    response = client.get("/api/health")

    assert response.status_code == 200
    assert response.json() == {"status": "healthy"}


def test_registered_password_is_hashed(
    client: TestClient,
    registration_payload: dict[str, str],
):
    from sqlalchemy import select

    from app.db.session import SessionLocal
    from app.models.user import User

    register(client, registration_payload)

    with SessionLocal() as session:
        user = session.scalar(select(User).where(User.email == registration_payload["email"]))

    assert user is not None
    assert user.password_hash != registration_payload["password"]
    assert user.password_hash.startswith("$argon2")
