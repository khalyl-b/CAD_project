from uuid import UUID
from pathlib import Path

from fastapi.testclient import TestClient

from app.core.config import settings
from app.db.session import SessionLocal
from app.models.model_file import ModelFile


def create_account(
    client: TestClient,
    *,
    email: str = "owner@example.com",
) -> dict[str, str]:
    payload = {
        "email": email,
        "display_name": email.split("@")[0],
        "password": "StrongPassword123!",
    }
    assert client.post("/api/auth/register", json=payload).status_code == 201
    token_response = client.post(
        "/api/auth/login",
        json={"email": email, "password": payload["password"]},
    )
    assert token_response.status_code == 200
    return {"Authorization": f"Bearer {token_response.json()['access_token']}"}


def create_project(
    client: TestClient,
    headers: dict[str, str],
    name: str = "PCB Enclosure Review",
):
    return client.post(
        "/api/projects",
        headers=headers,
        json={"name": name, "description": "Review of enclosure revision three"},
    )


def upload_glb(client: TestClient, project_id: str, headers: dict[str, str], content=b"glTFdemo"):
    return client.post(
        f"/api/projects/{project_id}/models",
        headers=headers,
        files={"file": ("enclosure.glb", content, "model/gltf-binary")},
    )


def test_create_project(client: TestClient):
    headers = create_account(client)
    response = create_project(client, headers)

    assert response.status_code == 201
    body = response.json()
    assert body["name"] == "PCB Enclosure Review"
    assert body["description"] == "Review of enclosure revision three"
    assert body["model"] is None
    assert body["issue_count"] == 0


def test_list_only_owned_projects(client: TestClient):
    owner_headers = create_account(client, email="owner@example.com")
    other_headers = create_account(client, email="other@example.com")
    create_project(client, owner_headers, "Owner project")
    create_project(client, other_headers, "Other project")

    response = client.get("/api/projects", headers=owner_headers)

    assert response.status_code == 200
    assert [project["name"] for project in response.json()] == ["Owner project"]


def test_get_project_as_owner(client: TestClient):
    headers = create_account(client)
    project_id = create_project(client, headers).json()["id"]

    response = client.get(f"/api/projects/{project_id}", headers=headers)

    assert response.status_code == 200
    assert response.json()["id"] == project_id


def test_get_project_as_other_user_fails(client: TestClient):
    owner_headers = create_account(client, email="owner@example.com")
    other_headers = create_account(client, email="other@example.com")
    project_id = create_project(client, owner_headers).json()["id"]

    response = client.get(f"/api/projects/{project_id}", headers=other_headers)

    assert response.status_code == 404


def test_update_project(client: TestClient):
    headers = create_account(client)
    project_id = create_project(client, headers).json()["id"]

    response = client.patch(
        f"/api/projects/{project_id}",
        headers=headers,
        json={"name": "Updated enclosure", "description": None},
    )

    assert response.status_code == 200
    assert response.json()["name"] == "Updated enclosure"
    assert response.json()["description"] is None


def test_delete_project(client: TestClient):
    headers = create_account(client)
    project_id = create_project(client, headers).json()["id"]

    response = client.delete(f"/api/projects/{project_id}", headers=headers)

    assert response.status_code == 204
    assert client.get(f"/api/projects/{project_id}", headers=headers).status_code == 404


def test_upload_glb_success(client: TestClient):
    headers = create_account(client)
    project_id = create_project(client, headers).json()["id"]

    response = upload_glb(client, project_id, headers)

    assert response.status_code == 201
    body = response.json()
    assert body["original_filename"] == "enclosure.glb"
    assert body["file_size_bytes"] == len(b"glTFdemo")
    assert body["version_number"] == 1

    with SessionLocal() as session:
        stored = session.get(ModelFile, UUID(body["id"]))
        assert stored is not None
        assert stored.storage_filename != "enclosure.glb"
        assert stored.storage_filename.endswith(".glb")
        assert Path(stored.file_path).is_file()


def test_upload_invalid_extension_fails(client: TestClient):
    headers = create_account(client)
    project_id = create_project(client, headers).json()["id"]

    response = client.post(
        f"/api/projects/{project_id}/models",
        headers=headers,
        files={"file": ("enclosure.stl", b"solid", "model/stl")},
    )

    assert response.status_code == 400


def test_upload_to_unowned_project_fails(client: TestClient):
    owner_headers = create_account(client, email="owner@example.com")
    other_headers = create_account(client, email="other@example.com")
    project_id = create_project(client, owner_headers).json()["id"]

    response = upload_glb(client, project_id, other_headers)

    assert response.status_code == 404


def test_get_model_metadata_success(client: TestClient):
    headers = create_account(client)
    project_id = create_project(client, headers).json()["id"]
    model_id = upload_glb(client, project_id, headers).json()["id"]

    response = client.get(f"/api/models/{model_id}", headers=headers)

    assert response.status_code == 200
    assert response.json()["project_id"] == project_id


def test_get_model_file_success(client: TestClient):
    headers = create_account(client)
    project_id = create_project(client, headers).json()["id"]
    content = b"valid-glb-placeholder"
    model_id = upload_glb(client, project_id, headers, content=content).json()["id"]

    response = client.get(f"/api/models/{model_id}/file", headers=headers)

    assert response.status_code == 200
    assert response.content == content
    assert "enclosure.glb" in response.headers["content-disposition"]


def test_other_user_cannot_get_model_file(client: TestClient):
    owner_headers = create_account(client, email="owner@example.com")
    other_headers = create_account(client, email="other@example.com")
    project_id = create_project(client, owner_headers).json()["id"]
    model_id = upload_glb(client, project_id, owner_headers).json()["id"]

    response = client.get(f"/api/models/{model_id}/file", headers=other_headers)

    assert response.status_code == 404


def test_second_model_upload_is_rejected(client: TestClient):
    headers = create_account(client)
    project_id = create_project(client, headers).json()["id"]
    assert upload_glb(client, project_id, headers).status_code == 201

    response = upload_glb(client, project_id, headers, content=b"second")

    assert response.status_code == 409


def test_upload_over_size_limit_is_rejected(client: TestClient, monkeypatch):
    headers = create_account(client)
    project_id = create_project(client, headers).json()["id"]
    monkeypatch.setattr(settings, "max_upload_size_bytes", 4)

    response = upload_glb(client, project_id, headers, content=b"12345")

    assert response.status_code == 413
    assert not any(Path(settings.upload_directory).iterdir())


def test_project_response_includes_uploaded_model(client: TestClient):
    headers = create_account(client)
    project_id = create_project(client, headers).json()["id"]
    upload_glb(client, project_id, headers)

    response = client.get(f"/api/projects/{project_id}", headers=headers)

    assert response.status_code == 200
    assert response.json()["model"]["original_filename"] == "enclosure.glb"


def test_delete_project_removes_stored_file(client: TestClient):
    headers = create_account(client)
    project_id = create_project(client, headers).json()["id"]
    model_id = upload_glb(client, project_id, headers).json()["id"]

    with SessionLocal() as session:
        model = session.get(ModelFile, UUID(model_id))
        assert model is not None
        stored_path = Path(model.file_path)
    assert stored_path.exists()

    response = client.delete(f"/api/projects/{project_id}", headers=headers)

    assert response.status_code == 204
    assert not stored_path.exists()


def test_empty_upload_is_rejected(client: TestClient):
    headers = create_account(client)
    project_id = create_project(client, headers).json()["id"]

    response = upload_glb(client, project_id, headers, content=b"")

    assert response.status_code == 400
    assert not any(Path(settings.upload_directory).iterdir())


def test_delete_model_removes_record_and_file(client: TestClient):
    headers = create_account(client)
    project_id = create_project(client, headers).json()["id"]
    model_id = upload_glb(client, project_id, headers).json()["id"]

    with SessionLocal() as session:
        model = session.get(ModelFile, UUID(model_id))
        assert model is not None
        stored_path = Path(model.file_path)

    response = client.delete(f"/api/models/{model_id}", headers=headers)

    assert response.status_code == 204
    assert not stored_path.exists()
    assert client.get(f"/api/models/{model_id}", headers=headers).status_code == 404


def test_included_demo_model_uploads(client: TestClient):
    headers = create_account(client)
    project_id = create_project(client, headers).json()["id"]
    demo_path = (
        Path(__file__).resolve().parents[2]
        / "frontend"
        / "public"
        / "demo-models"
        / "collabcad-enclosure.glb"
    )

    response = upload_glb(client, project_id, headers, content=demo_path.read_bytes())

    assert response.status_code == 201
    assert response.json()["file_size_bytes"] == demo_path.stat().st_size


def test_project_defaults_to_millimetres(client: TestClient):
    headers = create_account(client)
    response = create_project(client, headers)

    assert response.status_code == 201
    assert response.json()["model_unit"] == "millimetres"
    assert response.json()["unit_scale_to_metres"] == 0.001


def test_update_project_model_units(client: TestClient):
    headers = create_account(client)
    project_id = create_project(client, headers).json()["id"]

    response = client.patch(
        f"/api/projects/{project_id}",
        headers=headers,
        json={"model_unit": "inches"},
    )

    assert response.status_code == 200
    assert response.json()["model_unit"] == "inches"
    assert response.json()["unit_scale_to_metres"] == 0.0254


def test_reject_invalid_project_model_unit(client: TestClient):
    headers = create_account(client)
    project_id = create_project(client, headers).json()["id"]

    response = client.patch(
        f"/api/projects/{project_id}",
        headers=headers,
        json={"model_unit": "feet"},
    )

    assert response.status_code == 422


def test_upload_rejects_mismatched_mime_type(client: TestClient):
    headers = create_account(client)
    project_id = create_project(client, headers).json()["id"]

    response = client.post(
        f"/api/projects/{project_id}/models",
        headers=headers,
        files={"file": ("enclosure.glb", b"glTFdemo", "image/png")},
    )

    assert response.status_code == 400


def test_replace_model_removes_old_model_and_increments_version(client: TestClient):
    headers = create_account(client)
    project_id = create_project(client, headers).json()["id"]
    first = upload_glb(client, project_id, headers, content=b"first-model")
    assert first.status_code == 201
    first_id = first.json()["id"]

    replacement = client.put(
        f"/api/projects/{project_id}/models",
        headers=headers,
        files={"file": ("designed-model.glb", b"second-model", "model/gltf-binary")},
    )

    assert replacement.status_code == 200
    assert replacement.json()["version_number"] == 2
    assert replacement.json()["original_filename"] == "designed-model.glb"
    assert client.get(f"/api/models/{first_id}", headers=headers).status_code == 404


def test_replace_model_for_unowned_project_fails(client: TestClient):
    owner_headers = create_account(client, email="owner@example.com")
    other_headers = create_account(client, email="other@example.com")
    project_id = create_project(client, owner_headers).json()["id"]

    response = client.put(
        f"/api/projects/{project_id}/models",
        headers=other_headers,
        files={"file": ("designed-model.glb", b"second-model", "model/gltf-binary")},
    )

    assert response.status_code == 404
