from decimal import Decimal
from uuid import UUID, uuid4

from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.greenhouse import Greenhouse, GreenhouseBlock

GREENHOUSE_PAYLOAD = {
    "name": "Sera A",
    "location": "Antalya, Kumluca",
    "area": "12500.50",
    "crop_type": "Domates",
    "growth_stage": "Meyve baglama",
    "status": "optimal",
}

BLOCK_PAYLOAD = {
    "name": "Blok 1",
    "area": "2500.25",
    "crop_type": "Domates",
    "status": "normal",
}


def _register(client: TestClient, email: str, full_name: str = "Test User") -> dict[str, str]:
    response = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": full_name,
            "email": email,
            "password": "StrongPass123",
        },
    )
    assert response.status_code == 201
    token = response.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def _create_greenhouse(client: TestClient, headers: dict[str, str], **overrides) -> dict:
    payload = {**GREENHOUSE_PAYLOAD, **overrides}
    response = client.post("/api/v1/greenhouses", json=payload, headers=headers)
    assert response.status_code == 201
    return response.json()


def _create_block(
    client: TestClient,
    headers: dict[str, str],
    greenhouse_id: str,
    **overrides,
) -> dict:
    payload = {**BLOCK_PAYLOAD, **overrides}
    response = client.post(
        f"/api/v1/greenhouses/{greenhouse_id}/blocks",
        json=payload,
        headers=headers,
    )
    assert response.status_code == 201
    return response.json()


def test_greenhouse_endpoints_require_auth(client: TestClient) -> None:
    greenhouse_id = uuid4()
    block_id = uuid4()
    requests = [
        client.post("/api/v1/greenhouses", json=GREENHOUSE_PAYLOAD),
        client.get("/api/v1/greenhouses"),
        client.get(f"/api/v1/greenhouses/{greenhouse_id}"),
        client.patch(f"/api/v1/greenhouses/{greenhouse_id}", json={"name": "X"}),
        client.delete(f"/api/v1/greenhouses/{greenhouse_id}"),
        client.post(f"/api/v1/greenhouses/{greenhouse_id}/blocks", json=BLOCK_PAYLOAD),
        client.get(f"/api/v1/greenhouses/{greenhouse_id}/blocks"),
        client.patch(
            f"/api/v1/greenhouses/{greenhouse_id}/blocks/{block_id}",
            json={"name": "X"},
        ),
        client.delete(f"/api/v1/greenhouses/{greenhouse_id}/blocks/{block_id}"),
    ]

    for response in requests:
        assert response.status_code == 401


def test_create_greenhouse(client: TestClient) -> None:
    headers = _register(client, "owner@example.com")
    payload = _create_greenhouse(client, headers)

    assert payload["name"] == "Sera A"
    assert payload["location"] == "Antalya, Kumluca"
    assert Decimal(str(payload["area"])) == Decimal("12500.50")
    assert payload["crop_type"] == "Domates"
    assert payload["growth_stage"] == "Meyve baglama"
    assert payload["status"] == "optimal"
    assert payload["id"]
    assert payload["user_id"]
    assert "created_at" in payload


def test_list_greenhouses(client: TestClient) -> None:
    headers = _register(client, "owner@example.com")
    created = _create_greenhouse(client, headers)
    _create_greenhouse(client, headers, name="Sera B")

    response = client.get("/api/v1/greenhouses", headers=headers)

    assert response.status_code == 200
    payload = response.json()
    assert len(payload) == 2
    assert {item["id"] for item in payload} >= {created["id"]}


def test_get_greenhouse_detail(client: TestClient) -> None:
    headers = _register(client, "owner@example.com")
    created = _create_greenhouse(client, headers)

    response = client.get(f"/api/v1/greenhouses/{created['id']}", headers=headers)

    assert response.status_code == 200
    assert response.json()["id"] == created["id"]
    assert response.json()["name"] == "Sera A"


def test_update_greenhouse(client: TestClient) -> None:
    headers = _register(client, "owner@example.com")
    created = _create_greenhouse(client, headers)

    response = client.patch(
        f"/api/v1/greenhouses/{created['id']}",
        json={"name": "Sera A Guncel", "status": "warning"},
        headers=headers,
    )

    assert response.status_code == 200
    payload = response.json()
    assert payload["name"] == "Sera A Guncel"
    assert payload["status"] == "warning"
    assert payload["location"] == "Antalya, Kumluca"
    assert payload["crop_type"] == "Domates"


def test_delete_greenhouse(client: TestClient, db_session: Session) -> None:
    headers = _register(client, "owner@example.com")
    created = _create_greenhouse(client, headers)
    block = _create_block(client, headers, created["id"])

    response = client.delete(f"/api/v1/greenhouses/{created['id']}", headers=headers)

    assert response.status_code == 204
    assert client.get(f"/api/v1/greenhouses/{created['id']}", headers=headers).status_code == 404
    db_session.expire_all()
    remaining_block = db_session.scalar(
        select(GreenhouseBlock).where(GreenhouseBlock.id == UUID(block["id"]))
    )
    assert remaining_block is None


def test_create_block(client: TestClient) -> None:
    headers = _register(client, "owner@example.com")
    greenhouse = _create_greenhouse(client, headers)
    payload = _create_block(client, headers, greenhouse["id"])

    assert payload["name"] == "Blok 1"
    assert Decimal(str(payload["area"])) == Decimal("2500.25")
    assert payload["greenhouse_id"] == greenhouse["id"]
    assert payload["crop_type"] == "Domates"


def test_list_blocks(client: TestClient) -> None:
    headers = _register(client, "owner@example.com")
    greenhouse = _create_greenhouse(client, headers)
    first = _create_block(client, headers, greenhouse["id"])
    _create_block(client, headers, greenhouse["id"], name="Blok 2")

    response = client.get(
        f"/api/v1/greenhouses/{greenhouse['id']}/blocks",
        headers=headers,
    )

    assert response.status_code == 200
    payload = response.json()
    assert len(payload) == 2
    assert first["id"] in {item["id"] for item in payload}


def test_update_block(client: TestClient) -> None:
    headers = _register(client, "owner@example.com")
    greenhouse = _create_greenhouse(client, headers)
    block = _create_block(client, headers, greenhouse["id"])

    response = client.patch(
        f"/api/v1/greenhouses/{greenhouse['id']}/blocks/{block['id']}",
        json={"status": "critical"},
        headers=headers,
    )

    assert response.status_code == 200
    payload = response.json()
    assert payload["status"] == "critical"
    assert payload["name"] == "Blok 1"
    assert Decimal(str(payload["area"])) == Decimal("2500.25")


def test_delete_block(client: TestClient) -> None:
    headers = _register(client, "owner@example.com")
    greenhouse = _create_greenhouse(client, headers)
    block = _create_block(client, headers, greenhouse["id"])

    response = client.delete(
        f"/api/v1/greenhouses/{greenhouse['id']}/blocks/{block['id']}",
        headers=headers,
    )

    assert response.status_code == 204
    listed = client.get(
        f"/api/v1/greenhouses/{greenhouse['id']}/blocks",
        headers=headers,
    )
    assert listed.status_code == 200
    assert listed.json() == []


def test_users_cannot_see_each_others_greenhouses(client: TestClient) -> None:
    owner_headers = _register(client, "owner@example.com", "Owner")
    other_headers = _register(client, "other@example.com", "Other")
    owner_greenhouse = _create_greenhouse(client, owner_headers)
    _create_greenhouse(client, other_headers, name="Other Sera")

    owner_list = client.get("/api/v1/greenhouses", headers=owner_headers)
    other_list = client.get("/api/v1/greenhouses", headers=other_headers)

    assert owner_list.status_code == 200
    assert other_list.status_code == 200
    assert [item["id"] for item in owner_list.json()] == [owner_greenhouse["id"]]
    assert owner_greenhouse["id"] not in {item["id"] for item in other_list.json()}


def test_other_user_greenhouse_id_returns_404(client: TestClient) -> None:
    owner_headers = _register(client, "owner@example.com", "Owner")
    other_headers = _register(client, "other@example.com", "Other")
    greenhouse = _create_greenhouse(client, owner_headers)

    get_response = client.get(
        f"/api/v1/greenhouses/{greenhouse['id']}",
        headers=other_headers,
    )
    patch_response = client.patch(
        f"/api/v1/greenhouses/{greenhouse['id']}",
        json={"name": "Hacked"},
        headers=other_headers,
    )
    delete_response = client.delete(
        f"/api/v1/greenhouses/{greenhouse['id']}",
        headers=other_headers,
    )

    assert get_response.status_code == 404
    assert patch_response.status_code == 404
    assert delete_response.status_code == 404
    owner_detail = client.get(
        f"/api/v1/greenhouses/{greenhouse['id']}",
        headers=owner_headers,
    )
    assert owner_detail.status_code == 200
    assert owner_detail.json()["name"] == "Sera A"


def test_other_user_cannot_access_blocks(client: TestClient) -> None:
    owner_headers = _register(client, "owner@example.com", "Owner")
    other_headers = _register(client, "other@example.com", "Other")
    greenhouse = _create_greenhouse(client, owner_headers)
    block = _create_block(client, owner_headers, greenhouse["id"])

    create_response = client.post(
        f"/api/v1/greenhouses/{greenhouse['id']}/blocks",
        json=BLOCK_PAYLOAD,
        headers=other_headers,
    )
    list_response = client.get(
        f"/api/v1/greenhouses/{greenhouse['id']}/blocks",
        headers=other_headers,
    )
    patch_response = client.patch(
        f"/api/v1/greenhouses/{greenhouse['id']}/blocks/{block['id']}",
        json={"name": "Hacked"},
        headers=other_headers,
    )
    delete_response = client.delete(
        f"/api/v1/greenhouses/{greenhouse['id']}/blocks/{block['id']}",
        headers=other_headers,
    )

    assert create_response.status_code == 404
    assert list_response.status_code == 404
    assert patch_response.status_code == 404
    assert delete_response.status_code == 404


def test_invalid_greenhouse_and_block_ids_return_404(client: TestClient) -> None:
    headers = _register(client, "owner@example.com")
    greenhouse = _create_greenhouse(client, headers)
    missing_id = uuid4()

    greenhouse_response = client.get(f"/api/v1/greenhouses/{missing_id}", headers=headers)
    block_list_response = client.get(
        f"/api/v1/greenhouses/{missing_id}/blocks",
        headers=headers,
    )
    block_response = client.patch(
        f"/api/v1/greenhouses/{greenhouse['id']}/blocks/{missing_id}",
        json={"name": "Yok"},
        headers=headers,
    )

    assert greenhouse_response.status_code == 404
    assert block_list_response.status_code == 404
    assert block_response.status_code == 404


def test_rejects_zero_or_negative_area(client: TestClient) -> None:
    headers = _register(client, "owner@example.com")
    greenhouse = _create_greenhouse(client, headers)

    zero_greenhouse = client.post(
        "/api/v1/greenhouses",
        json={**GREENHOUSE_PAYLOAD, "area": "0"},
        headers=headers,
    )
    negative_greenhouse = client.post(
        "/api/v1/greenhouses",
        json={**GREENHOUSE_PAYLOAD, "area": "-10.00"},
        headers=headers,
    )
    zero_block = client.post(
        f"/api/v1/greenhouses/{greenhouse['id']}/blocks",
        json={**BLOCK_PAYLOAD, "area": "0"},
        headers=headers,
    )
    negative_block = client.post(
        f"/api/v1/greenhouses/{greenhouse['id']}/blocks",
        json={**BLOCK_PAYLOAD, "area": "-1"},
        headers=headers,
    )

    assert zero_greenhouse.status_code == 422
    assert negative_greenhouse.status_code == 422
    assert zero_block.status_code == 422
    assert negative_block.status_code == 422


def test_patch_updates_only_sent_fields(client: TestClient) -> None:
    headers = _register(client, "owner@example.com")
    greenhouse = _create_greenhouse(client, headers)
    block = _create_block(client, headers, greenhouse["id"])

    greenhouse_response = client.patch(
        f"/api/v1/greenhouses/{greenhouse['id']}",
        json={"location": "Mersin, Erdemli"},
        headers=headers,
    )
    block_response = client.patch(
        f"/api/v1/greenhouses/{greenhouse['id']}/blocks/{block['id']}",
        json={"name": "Blok Kuzey"},
        headers=headers,
    )

    assert greenhouse_response.status_code == 200
    greenhouse_payload = greenhouse_response.json()
    assert greenhouse_payload["location"] == "Mersin, Erdemli"
    assert greenhouse_payload["name"] == "Sera A"
    assert greenhouse_payload["crop_type"] == "Domates"
    assert greenhouse_payload["status"] == "optimal"

    assert block_response.status_code == 200
    block_payload = block_response.json()
    assert block_payload["name"] == "Blok Kuzey"
    assert block_payload["status"] == "normal"
    assert Decimal(str(block_payload["area"])) == Decimal("2500.25")


def test_client_cannot_change_ownership_fields(client: TestClient, db_session: Session) -> None:
    owner_headers = _register(client, "owner@example.com", "Owner")
    other = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Other",
            "email": "other@example.com",
            "password": "StrongPass123",
        },
    )
    other_user_id = other.json()["user"]["id"]
    greenhouse = _create_greenhouse(client, owner_headers)
    block = _create_block(client, owner_headers, greenhouse["id"])

    create_with_owner = client.post(
        "/api/v1/greenhouses",
        json={**GREENHOUSE_PAYLOAD, "user_id": other_user_id, "id": str(uuid4())},
        headers=owner_headers,
    )
    patch_owner = client.patch(
        f"/api/v1/greenhouses/{greenhouse['id']}",
        json={"user_id": other_user_id},
        headers=owner_headers,
    )
    create_block_with_fk = client.post(
        f"/api/v1/greenhouses/{greenhouse['id']}/blocks",
        json={**BLOCK_PAYLOAD, "greenhouse_id": str(uuid4()), "id": str(uuid4())},
        headers=owner_headers,
    )
    patch_block_fk = client.patch(
        f"/api/v1/greenhouses/{greenhouse['id']}/blocks/{block['id']}",
        json={"greenhouse_id": str(uuid4())},
        headers=owner_headers,
    )

    assert create_with_owner.status_code == 422
    assert patch_owner.status_code == 422
    assert create_block_with_fk.status_code == 422
    assert patch_block_fk.status_code == 422

    stored = db_session.scalar(
        select(Greenhouse).where(Greenhouse.id == UUID(greenhouse["id"]))
    )
    stored_block = db_session.scalar(
        select(GreenhouseBlock).where(GreenhouseBlock.id == UUID(block["id"]))
    )
    assert stored is not None
    assert stored_block is not None
    assert str(stored.user_id) == greenhouse["user_id"]
    assert str(stored_block.greenhouse_id) == greenhouse["id"]
