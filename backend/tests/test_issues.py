from fastapi.testclient import TestClient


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
    name: str = "Enclosure review",
) -> tuple[str, str]:
    project = client.post(
        "/api/projects",
        headers=headers,
        json={"name": name, "description": "Spatial issue test"},
    )
    assert project.status_code == 201
    project_id = project.json()["id"]
    model = client.post(
        f"/api/projects/{project_id}/models",
        headers=headers,
        files={"file": ("assembly.glb", b"glTFissue-demo", "model/gltf-binary")},
    )
    assert model.status_code == 201
    return project_id, model.json()["id"]


def issue_payload(model_id: str) -> dict:
    return {
        "model_file_id": model_id,
        "title": "Insufficient connector clearance",
        "description": "Increase clearance around the connector by 2 mm.",
        "priority": "high",
        "component_path": "/Assembly/FrontPanel/USBOpening",
        "component_name": "USBOpening",
        "position": {"x": 1.82, "y": 0.44, "z": -2.11},
        "normal": {"x": 0.0, "y": 1.0, "z": 0.0},
        "camera": {
            "position": [4.2, 2.8, 6.1],
            "target": [0.4, 0.8, 0.0],
        },
    }


def create_issue(
    client: TestClient,
    headers: dict[str, str],
    project_id: str,
    model_id: str,
):
    return client.post(
        f"/api/projects/{project_id}/issues",
        headers=headers,
        json=issue_payload(model_id),
    )


def test_create_issue(client: TestClient):
    headers = create_account(client, "owner@example.com")
    project_id, model_id = create_project_with_model(client, headers)

    response = create_issue(client, headers, project_id, model_id)

    assert response.status_code == 201
    body = response.json()
    assert body["title"] == "Insufficient connector clearance"
    assert body["status"] == "open"
    assert body["priority"] == "high"
    assert body["position"] == {"x": 1.82, "y": 0.44, "z": -2.11}
    assert body["normal"] == {"x": 0.0, "y": 1.0, "z": 0.0}
    assert body["camera"]["position"] == [4.2, 2.8, 6.1]


def test_list_project_issues(client: TestClient):
    headers = create_account(client, "owner@example.com")
    project_id, model_id = create_project_with_model(client, headers)
    first = create_issue(client, headers, project_id, model_id)
    assert first.status_code == 201
    second_payload = issue_payload(model_id)
    second_payload["title"] = "Fastener cannot be reached"
    second = client.post(
        f"/api/projects/{project_id}/issues",
        headers=headers,
        json=second_payload,
    )
    assert second.status_code == 201

    response = client.get(f"/api/projects/{project_id}/issues", headers=headers)

    assert response.status_code == 200
    assert [issue["title"] for issue in response.json()] == [
        "Insufficient connector clearance",
        "Fastener cannot be reached",
    ]


def test_create_issue_for_unowned_project_fails(client: TestClient):
    owner_headers = create_account(client, "owner@example.com")
    other_headers = create_account(client, "other@example.com")
    project_id, model_id = create_project_with_model(client, owner_headers)

    response = create_issue(client, other_headers, project_id, model_id)

    assert response.status_code == 404


def test_create_issue_rejects_model_from_another_project(client: TestClient):
    headers = create_account(client, "owner@example.com")
    project_id, _ = create_project_with_model(client, headers, "First")
    _, other_model_id = create_project_with_model(client, headers, "Second")

    response = create_issue(client, headers, project_id, other_model_id)

    assert response.status_code == 400


def test_invalid_issue_position_fails(client: TestClient):
    headers = create_account(client, "owner@example.com")
    project_id, model_id = create_project_with_model(client, headers)
    payload = issue_payload(model_id)
    payload["position"]["x"] = "NaN"

    response = client.post(
        f"/api/projects/{project_id}/issues",
        headers=headers,
        json=payload,
    )

    assert response.status_code == 422


def test_update_issue_status_and_priority(client: TestClient):
    headers = create_account(client, "owner@example.com")
    project_id, model_id = create_project_with_model(client, headers)
    issue_id = create_issue(client, headers, project_id, model_id).json()["id"]

    response = client.patch(
        f"/api/issues/{issue_id}",
        headers=headers,
        json={"status": "in_review", "priority": "critical"},
    )

    assert response.status_code == 200
    assert response.json()["status"] == "in_review"
    assert response.json()["priority"] == "critical"
    assert response.json()["resolved_at"] is None


def test_resolve_issue_sets_resolved_at_and_reopen_clears_it(client: TestClient):
    headers = create_account(client, "owner@example.com")
    project_id, model_id = create_project_with_model(client, headers)
    issue_id = create_issue(client, headers, project_id, model_id).json()["id"]

    resolved = client.patch(
        f"/api/issues/{issue_id}",
        headers=headers,
        json={"status": "resolved"},
    )
    assert resolved.status_code == 200
    assert resolved.json()["resolved_at"] is not None

    reopened = client.patch(
        f"/api/issues/{issue_id}",
        headers=headers,
        json={"status": "open"},
    )
    assert reopened.status_code == 200
    assert reopened.json()["resolved_at"] is None


def test_edit_issue_title_and_description(client: TestClient):
    headers = create_account(client, "owner@example.com")
    project_id, model_id = create_project_with_model(client, headers)
    issue_id = create_issue(client, headers, project_id, model_id).json()["id"]

    response = client.patch(
        f"/api/issues/{issue_id}",
        headers=headers,
        json={"title": "Updated title", "description": "Updated details"},
    )

    assert response.status_code == 200
    assert response.json()["title"] == "Updated title"
    assert response.json()["description"] == "Updated details"


def test_other_user_cannot_update_issue(client: TestClient):
    owner_headers = create_account(client, "owner@example.com")
    other_headers = create_account(client, "other@example.com")
    project_id, model_id = create_project_with_model(client, owner_headers)
    issue_id = create_issue(client, owner_headers, project_id, model_id).json()["id"]

    response = client.patch(
        f"/api/issues/{issue_id}",
        headers=other_headers,
        json={"status": "resolved"},
    )

    assert response.status_code == 404


def test_delete_issue(client: TestClient):
    headers = create_account(client, "owner@example.com")
    project_id, model_id = create_project_with_model(client, headers)
    issue_id = create_issue(client, headers, project_id, model_id).json()["id"]

    response = client.delete(f"/api/issues/{issue_id}", headers=headers)

    assert response.status_code == 204
    assert client.get(f"/api/issues/{issue_id}", headers=headers).status_code == 404


def test_project_issue_count_updates(client: TestClient):
    headers = create_account(client, "owner@example.com")
    project_id, model_id = create_project_with_model(client, headers)
    assert create_issue(client, headers, project_id, model_id).status_code == 201

    response = client.get(f"/api/projects/{project_id}", headers=headers)

    assert response.status_code == 200
    assert response.json()["issue_count"] == 1
