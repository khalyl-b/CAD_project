from datetime import datetime, timedelta, timezone
from uuid import UUID

from fastapi.testclient import TestClient
from sqlalchemy import select

from app.db.session import SessionLocal
from app.models.share_link import ShareLink


def create_account(client: TestClient, email: str) -> dict[str, str]:
    password = "StrongPassword123!"
    response = client.post(
        "/api/auth/register",
        json={
            "email": email,
            "display_name": email.split("@")[0],
            "password": password,
        },
    )
    assert response.status_code == 201
    login = client.post(
        "/api/auth/login",
        json={"email": email, "password": password},
    )
    assert login.status_code == 200
    return {"Authorization": f"Bearer {login.json()['access_token']}"}


def create_project_with_model(
    client: TestClient,
    headers: dict[str, str],
) -> tuple[str, str]:
    project = client.post(
        "/api/projects",
        headers=headers,
        json={"name": "Public enclosure review", "description": "Shared safely"},
    )
    assert project.status_code == 201
    project_id = project.json()["id"]
    model = client.post(
        f"/api/projects/{project_id}/models",
        headers=headers,
        files={"file": ("assembly.glb", b"glTFshared-model", "model/gltf-binary")},
    )
    assert model.status_code == 201
    return project_id, model.json()["id"]


def create_issue(
    client: TestClient,
    headers: dict[str, str],
    project_id: str,
    model_id: str,
) -> str:
    response = client.post(
        f"/api/projects/{project_id}/issues",
        headers=headers,
        json={
            "model_file_id": model_id,
            "title": "Connector clearance",
            "description": "Increase the clearance by 2 mm.",
            "priority": "high",
            "component_path": "/Model/Connector[0]",
            "component_name": "Connector",
            "position": {"x": 1.0, "y": 2.0, "z": 3.0},
            "normal": {"x": 0.0, "y": 1.0, "z": 0.0},
            "camera": {"position": [4.0, 5.0, 6.0], "target": [1.0, 2.0, 3.0]},
        },
    )
    assert response.status_code == 201
    return response.json()["id"]


def create_share_link(
    client: TestClient,
    headers: dict[str, str],
    project_id: str,
    payload: dict | None = None,
):
    return client.post(
        f"/api/projects/{project_id}/share-links",
        headers=headers,
        json=payload or {},
    )


def test_create_share_link_returns_raw_token_once(client: TestClient):
    headers = create_account(client, "owner@example.com")
    project_id, _ = create_project_with_model(client, headers)

    response = create_share_link(client, headers, project_id)

    assert response.status_code == 201
    body = response.json()
    assert len(body["token"]) >= 32
    assert body["path"] == f"/shared/{body['token']}"
    assert body["is_active"] is True

    with SessionLocal() as session:
        stored = session.scalar(select(ShareLink).where(ShareLink.id == UUID(body["id"])))
        assert stored is not None
        assert stored.token_hash != body["token"]
        assert len(stored.token_hash) == 64


def test_list_share_links_never_returns_raw_token(client: TestClient):
    headers = create_account(client, "owner@example.com")
    project_id, _ = create_project_with_model(client, headers)
    created = create_share_link(client, headers, project_id).json()

    response = client.get(f"/api/projects/{project_id}/share-links", headers=headers)

    assert response.status_code == 200
    assert len(response.json()) == 1
    assert response.json()[0]["id"] == created["id"]
    assert "token" not in response.json()[0]
    assert "token_hash" not in response.json()[0]


def test_open_valid_share_link_without_login(client: TestClient):
    headers = create_account(client, "owner@example.com")
    project_id, model_id = create_project_with_model(client, headers)
    create_issue(client, headers, project_id, model_id)
    token = create_share_link(client, headers, project_id).json()["token"]

    response = client.get(f"/api/shared/{token}")

    assert response.status_code == 200
    body = response.json()
    assert body["project"]["name"] == "Public enclosure review"
    assert body["model"]["original_filename"] == "assembly.glb"
    assert body["issues"][0]["title"] == "Connector clearance"


def test_public_response_excludes_private_fields(client: TestClient):
    headers = create_account(client, "owner@example.com")
    project_id, model_id = create_project_with_model(client, headers)
    create_issue(client, headers, project_id, model_id)
    token = create_share_link(client, headers, project_id).json()["token"]

    body = client.get(f"/api/shared/{token}").json()
    serialised = str(body)

    assert "owner@example.com" not in serialised
    assert "password" not in serialised
    assert "file_path" not in body["model"]
    assert "storage_filename" not in body["model"]
    assert "author_id" not in body["issues"][0]


def test_shared_model_download_works(client: TestClient):
    headers = create_account(client, "owner@example.com")
    project_id, _ = create_project_with_model(client, headers)
    token = create_share_link(client, headers, project_id).json()["token"]

    response = client.get(f"/api/shared/{token}/model")

    assert response.status_code == 200
    assert response.content == b"glTFshared-model"
    assert response.headers["cache-control"] == "private, no-store"


def test_other_user_cannot_create_or_list_project_share_links(client: TestClient):
    owner_headers = create_account(client, "owner@example.com")
    other_headers = create_account(client, "other@example.com")
    project_id, _ = create_project_with_model(client, owner_headers)

    created = create_share_link(client, other_headers, project_id)
    listed = client.get(f"/api/projects/{project_id}/share-links", headers=other_headers)

    assert created.status_code == 404
    assert listed.status_code == 404


def test_other_user_cannot_revoke_share_link(client: TestClient):
    owner_headers = create_account(client, "owner@example.com")
    other_headers = create_account(client, "other@example.com")
    project_id, _ = create_project_with_model(client, owner_headers)
    created = create_share_link(client, owner_headers, project_id).json()

    response = client.delete(f"/api/share-links/{created['id']}", headers=other_headers)

    assert response.status_code == 404
    assert client.get(f"/api/shared/{created['token']}").status_code == 200


def test_revoked_share_link_cannot_be_opened(client: TestClient):
    headers = create_account(client, "owner@example.com")
    project_id, _ = create_project_with_model(client, headers)
    created = create_share_link(client, headers, project_id).json()

    revoked = client.delete(f"/api/share-links/{created['id']}", headers=headers)
    opened = client.get(f"/api/shared/{created['token']}")

    assert revoked.status_code == 204
    assert opened.status_code == 404
    assert opened.json()["detail"]["code"] == "SHARE_LINK_UNAVAILABLE"


def test_expired_share_link_cannot_be_opened(client: TestClient):
    headers = create_account(client, "owner@example.com")
    project_id, _ = create_project_with_model(client, headers)
    created = create_share_link(client, headers, project_id).json()

    with SessionLocal() as session:
        share_link = session.get(ShareLink, UUID(created["id"]))
        assert share_link is not None
        share_link.expires_at = datetime.now(timezone.utc) - timedelta(minutes=1)
        session.commit()

    response = client.get(f"/api/shared/{created['token']}")

    assert response.status_code == 404


def test_create_share_link_rejects_past_expiry(client: TestClient):
    headers = create_account(client, "owner@example.com")
    project_id, _ = create_project_with_model(client, headers)

    response = create_share_link(
        client,
        headers,
        project_id,
        {"expires_at": (datetime.now(timezone.utc) - timedelta(hours=1)).isoformat()},
    )

    assert response.status_code == 422


def test_malformed_share_token_fails_safely(client: TestClient):
    response = client.get("/api/shared/not-a-valid-token")

    assert response.status_code == 404
    assert response.json()["detail"]["code"] == "SHARE_LINK_UNAVAILABLE"


def test_public_visitor_cannot_edit_issue(client: TestClient):
    headers = create_account(client, "owner@example.com")
    project_id, model_id = create_project_with_model(client, headers)
    issue_id = create_issue(client, headers, project_id, model_id)
    token = create_share_link(client, headers, project_id).json()["token"]
    assert client.get(f"/api/shared/{token}").status_code == 200

    response = client.patch(f"/api/issues/{issue_id}", json={"status": "resolved"})

    assert response.status_code == 401


def test_shared_project_without_model_has_safe_empty_state(client: TestClient):
    headers = create_account(client, "owner@example.com")
    project = client.post(
        "/api/projects",
        headers=headers,
        json={"name": "Empty project"},
    ).json()
    token = create_share_link(client, headers, project["id"]).json()["token"]

    response = client.get(f"/api/shared/{token}")
    model_response = client.get(f"/api/shared/{token}/model")

    assert response.status_code == 200
    assert response.json()["model"] is None
    assert model_response.status_code == 404


def test_share_token_is_not_an_editing_login_token(client: TestClient):
    owner_headers = create_account(client, "owner@example.com")
    project_id, _ = create_project_with_model(client, owner_headers)
    token = create_share_link(client, owner_headers, project_id).json()["token"]

    response = client.patch(
        f"/api/projects/{project_id}",
        headers={"Authorization": f"Bearer {token}"},
        json={"name": "Unauthorised change"},
    )

    assert response.status_code == 401
    assert client.get(f"/api/projects/{project_id}", headers=owner_headers).json()["name"] == "Public enclosure review"
