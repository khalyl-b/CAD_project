from fastapi.testclient import TestClient


def create_account(client: TestClient, email: str = "designer@example.com") -> dict[str, str]:
    password = "StrongPassword123!"
    response = client.post(
        "/api/auth/register",
        json={"email": email, "display_name": "Designer", "password": password},
    )
    assert response.status_code == 201
    login = client.post("/api/auth/login", json={"email": email, "password": password})
    assert login.status_code == 200
    return {"Authorization": f"Bearer {login.json()['access_token']}"}


def create_project(client: TestClient, headers: dict[str, str]) -> str:
    response = client.post(
        "/api/projects",
        headers=headers,
        json={"name": "Editable enclosure", "model_unit": "millimetres"},
    )
    assert response.status_code == 201
    return response.json()["id"]


def sample_document() -> dict:
    return {
        "schema_version": 1,
        "nodes": [
            {
                "id": "base",
                "name": "Base",
                "node_type": "primitive",
                "primitive_type": "box",
                "parameters": {"width": 100, "height": 60, "depth": 30},
                "transform": {
                    "position": [0, 0, 0],
                    "rotation": [0, 0, 0],
                    "scale": [1, 1, 1],
                },
                "color": "#4f7cff",
                "visible": True,
            },
            {
                "id": "hole",
                "name": "Mounting hole",
                "node_type": "primitive",
                "primitive_type": "cylinder",
                "parameters": {"radius": 4, "height": 40, "segments": 32},
                "transform": {
                    "position": [20, 0, 0],
                    "rotation": [90, 0, 0],
                    "scale": [1, 1, 1],
                },
                "color": "#ff6b6b",
                "visible": True,
            },
            {
                "id": "cut",
                "name": "Base with hole",
                "node_type": "boolean",
                "operation": "difference",
                "left_id": "base",
                "right_id": "hole",
                "transform": {
                    "position": [0, 0, 0],
                    "rotation": [0, 0, 0],
                    "scale": [1, 1, 1],
                },
                "color": "#4f7cff",
                "visible": True,
            },
        ],
    }


def test_get_unsaved_design_returns_empty_revision_zero(client: TestClient):
    headers = create_account(client)
    project_id = create_project(client, headers)

    response = client.get(f"/api/projects/{project_id}/design", headers=headers)

    assert response.status_code == 200
    assert response.json()["revision"] == 0
    assert response.json()["document"] == {"schema_version": 1, "nodes": []}
    assert response.json()["updated_at"] is None


def test_save_and_reload_design(client: TestClient):
    headers = create_account(client)
    project_id = create_project(client, headers)

    saved = client.put(
        f"/api/projects/{project_id}/design",
        headers=headers,
        json={"expected_revision": 0, "document": sample_document()},
    )

    assert saved.status_code == 200
    assert saved.json()["revision"] == 1

    loaded = client.get(f"/api/projects/{project_id}/design", headers=headers)
    assert loaded.status_code == 200
    assert loaded.json()["revision"] == 1
    assert loaded.json()["document"]["nodes"][2]["operation"] == "difference"


def test_design_revision_prevents_stale_overwrite(client: TestClient):
    headers = create_account(client)
    project_id = create_project(client, headers)
    first = client.put(
        f"/api/projects/{project_id}/design",
        headers=headers,
        json={"expected_revision": 0, "document": sample_document()},
    )
    assert first.status_code == 200

    stale = client.put(
        f"/api/projects/{project_id}/design",
        headers=headers,
        json={"expected_revision": 0, "document": sample_document()},
    )

    assert stale.status_code == 409
    assert stale.json()["detail"]["code"] == "DESIGN_REVISION_CONFLICT"


def test_other_user_cannot_read_or_save_design(client: TestClient):
    owner_headers = create_account(client, "owner@example.com")
    other_headers = create_account(client, "other@example.com")
    project_id = create_project(client, owner_headers)

    assert client.get(f"/api/projects/{project_id}/design", headers=other_headers).status_code == 404
    assert client.put(
        f"/api/projects/{project_id}/design",
        headers=other_headers,
        json={"expected_revision": 0, "document": sample_document()},
    ).status_code == 404


def test_design_rejects_missing_boolean_source(client: TestClient):
    headers = create_account(client)
    project_id = create_project(client, headers)
    document = sample_document()
    document["nodes"][2]["right_id"] = "missing"

    response = client.put(
        f"/api/projects/{project_id}/design",
        headers=headers,
        json={"expected_revision": 0, "document": document},
    )

    assert response.status_code == 422


def test_design_rejects_duplicate_ids(client: TestClient):
    headers = create_account(client)
    project_id = create_project(client, headers)
    document = sample_document()
    document["nodes"][1]["id"] = "base"

    response = client.put(
        f"/api/projects/{project_id}/design",
        headers=headers,
        json={"expected_revision": 0, "document": document},
    )

    assert response.status_code == 422


def test_design_rejects_invalid_dimensions(client: TestClient):
    headers = create_account(client)
    project_id = create_project(client, headers)
    document = sample_document()
    document["nodes"][0]["parameters"]["width"] = 0

    response = client.put(
        f"/api/projects/{project_id}/design",
        headers=headers,
        json={"expected_revision": 0, "document": document},
    )

    assert response.status_code == 422
