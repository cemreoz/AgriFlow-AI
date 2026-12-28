from decimal import Decimal
from uuid import uuid4

from fastapi.testclient import TestClient

GREENHOUSE_PAYLOAD = {
    "name": "Sera A",
    "location": "Antalya, Kumluca",
    "area": "12500.50",
    "crop_type": "Domates",
    "growth_stage": "Meyve baglama",
    "status": "optimal",
}

TARIFF_PAYLOAD = {
    "tariff_name": "Standart TOU",
    "tariff_type": "time_of_use",
    "day_price": "3.2000",
    "peak_price": "4.8000",
    "night_price": "2.1000",
    "currency": "TRY",
    "day_start": 6,
    "day_end": 17,
    "peak_start": 17,
    "peak_end": 22,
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
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


def _create_greenhouse(client: TestClient, headers: dict[str, str], **overrides) -> dict:
    response = client.post(
        "/api/v1/greenhouses",
        json={**GREENHOUSE_PAYLOAD, **overrides},
        headers=headers,
    )
    assert response.status_code == 201
    return response.json()


def _create_tariff(client: TestClient, headers: dict[str, str], **overrides) -> dict:
    response = client.post(
        "/api/v1/tariffs",
        json={**TARIFF_PAYLOAD, **overrides},
        headers=headers,
    )
    assert response.status_code == 201
    return response.json()


def test_tariff_endpoints_require_auth(client: TestClient) -> None:
    tariff_id = uuid4()
    requests = [
        client.get("/api/v1/tariffs"),
        client.post("/api/v1/tariffs", json=TARIFF_PAYLOAD),
        client.get(f"/api/v1/tariffs/{tariff_id}"),
        client.patch(f"/api/v1/tariffs/{tariff_id}", json={"tariff_name": "X"}),
        client.delete(f"/api/v1/tariffs/{tariff_id}"),
    ]

    for response in requests:
        assert response.status_code == 401


def test_create_and_list_tariffs(client: TestClient) -> None:
    headers = _register(client, "owner@example.com")
    created = _create_tariff(client, headers)
    listed = client.get("/api/v1/tariffs", headers=headers)

    assert created["tariff_name"] == "Standart TOU"
    assert Decimal(str(created["day_price"])) == Decimal("3.2000")
    assert Decimal(str(created["peak_price"])) == Decimal("4.8000")
    assert Decimal(str(created["night_price"])) == Decimal("2.1000")
    assert created["day_start"] == 6
    assert created["peak_end"] == 22
    assert created["user_id"]
    assert listed.status_code == 200
    assert len(listed.json()) == 1
    assert listed.json()[0]["id"] == created["id"]


def test_get_tariff_detail(client: TestClient) -> None:
    headers = _register(client, "owner@example.com")
    created = _create_tariff(client, headers)

    response = client.get(f"/api/v1/tariffs/{created['id']}", headers=headers)

    assert response.status_code == 200
    assert response.json()["id"] == created["id"]
    assert response.json()["tariff_name"] == "Standart TOU"


def test_partial_update_tariff(client: TestClient) -> None:
    headers = _register(client, "owner@example.com")
    created = _create_tariff(client, headers)

    response = client.patch(
        f"/api/v1/tariffs/{created['id']}",
        json={"peak_price": "5.1000", "peak_end": 21},
        headers=headers,
    )

    assert response.status_code == 200
    payload = response.json()
    assert Decimal(str(payload["peak_price"])) == Decimal("5.1000")
    assert payload["peak_end"] == 21
    assert payload["tariff_name"] == "Standart TOU"
    assert Decimal(str(payload["day_price"])) == Decimal("3.2000")
    assert payload["day_start"] == 6


def test_delete_tariff(client: TestClient) -> None:
    headers = _register(client, "owner@example.com")
    created = _create_tariff(client, headers)

    response = client.delete(f"/api/v1/tariffs/{created['id']}", headers=headers)

    assert response.status_code == 204
    assert client.get(f"/api/v1/tariffs/{created['id']}", headers=headers).status_code == 404
    assert client.get("/api/v1/tariffs", headers=headers).json() == []


def test_users_cannot_see_each_others_tariffs(client: TestClient) -> None:
    owner_headers = _register(client, "owner@example.com", "Owner")
    other_headers = _register(client, "other@example.com", "Other")
    owner_tariff = _create_tariff(client, owner_headers)
    _create_tariff(client, other_headers, tariff_name="Other Tariff")

    owner_list = client.get("/api/v1/tariffs", headers=owner_headers)
    other_list = client.get("/api/v1/tariffs", headers=other_headers)

    assert [item["id"] for item in owner_list.json()] == [owner_tariff["id"]]
    assert owner_tariff["id"] not in {item["id"] for item in other_list.json()}


def test_other_user_tariff_id_returns_404(client: TestClient) -> None:
    owner_headers = _register(client, "owner@example.com", "Owner")
    other_headers = _register(client, "other@example.com", "Other")
    tariff = _create_tariff(client, owner_headers)

    get_response = client.get(f"/api/v1/tariffs/{tariff['id']}", headers=other_headers)
    patch_response = client.patch(
        f"/api/v1/tariffs/{tariff['id']}",
        json={"tariff_name": "Hacked"},
        headers=other_headers,
    )
    delete_response = client.delete(f"/api/v1/tariffs/{tariff['id']}", headers=other_headers)

    assert get_response.status_code == 404
    assert patch_response.status_code == 404
    assert delete_response.status_code == 404
    owner_detail = client.get(f"/api/v1/tariffs/{tariff['id']}", headers=owner_headers)
    assert owner_detail.status_code == 200
    assert owner_detail.json()["tariff_name"] == "Standart TOU"


def test_cannot_attach_another_users_greenhouse(client: TestClient) -> None:
    owner_headers = _register(client, "owner@example.com", "Owner")
    other_headers = _register(client, "other@example.com", "Other")
    foreign_greenhouse = _create_greenhouse(client, other_headers, name="Other Sera")

    response = client.post(
        "/api/v1/tariffs",
        json={**TARIFF_PAYLOAD, "greenhouse_id": foreign_greenhouse["id"]},
        headers=owner_headers,
    )

    assert response.status_code == 404


def test_rejects_negative_price(client: TestClient) -> None:
    headers = _register(client, "owner@example.com")

    response = client.post(
        "/api/v1/tariffs",
        json={**TARIFF_PAYLOAD, "day_price": "-1.0000"},
        headers=headers,
    )

    assert response.status_code == 422


def test_rejects_invalid_hour(client: TestClient) -> None:
    headers = _register(client, "owner@example.com")

    too_high = client.post(
        "/api/v1/tariffs",
        json={**TARIFF_PAYLOAD, "day_start": 24},
        headers=headers,
    )
    negative = client.post(
        "/api/v1/tariffs",
        json={**TARIFF_PAYLOAD, "peak_end": -1},
        headers=headers,
    )

    assert too_high.status_code == 422
    assert negative.status_code == 422


def test_client_cannot_set_user_id_or_id(client: TestClient) -> None:
    headers = _register(client, "owner@example.com")
    created = _create_tariff(client, headers)

    create_with_ids = client.post(
        "/api/v1/tariffs",
        json={**TARIFF_PAYLOAD, "id": str(uuid4()), "user_id": str(uuid4())},
        headers=headers,
    )
    patch_with_ids = client.patch(
        f"/api/v1/tariffs/{created['id']}",
        json={"user_id": str(uuid4()), "id": str(uuid4())},
        headers=headers,
    )

    assert create_with_ids.status_code == 422
    assert patch_with_ids.status_code == 422
    detail = client.get(f"/api/v1/tariffs/{created['id']}", headers=headers)
    assert detail.json()["user_id"] == created["user_id"]
    assert detail.json()["id"] == created["id"]
