from datetime import UTC, datetime, timedelta
from decimal import Decimal
from uuid import uuid4
from zoneinfo import ZoneInfo

from fastapi.testclient import TestClient

ISTANBUL = ZoneInfo("Europe/Istanbul")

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


def _recent_peak_time() -> str:
    now = datetime.now(ISTANBUL)
    peak = now.replace(hour=18, minute=0, second=0, microsecond=0)
    if peak > now:
        peak -= timedelta(days=1)
    return peak.isoformat()


def _fresh_time() -> str:
    return (datetime.now(UTC) - timedelta(hours=1)).isoformat()


def _stale_time() -> str:
    return (datetime.now(UTC) - timedelta(hours=48)).isoformat()


def _add_measurement(
    client: TestClient,
    headers: dict[str, str],
    greenhouse_id: str,
    sensor_type: str,
    value: str,
    unit: str,
    recorded_at: str | None = None,
) -> dict:
    response = client.post(
        f"/api/v1/greenhouses/{greenhouse_id}/measurements",
        json={
            "sensor_type": sensor_type,
            "value": value,
            "unit": unit,
            "recorded_at": recorded_at or _fresh_time(),
        },
        headers=headers,
    )
    assert response.status_code == 201
    return response.json()


def _generate(client: TestClient, headers: dict[str, str], greenhouse_id: str):
    return client.post(
        f"/api/v1/greenhouses/{greenhouse_id}/recommendations/generate",
        headers=headers,
    )


def test_recommendation_endpoints_require_auth(client: TestClient) -> None:
    greenhouse_id = uuid4()
    recommendation_id = uuid4()
    requests = [
        client.post(f"/api/v1/greenhouses/{greenhouse_id}/recommendations/generate"),
        client.get(f"/api/v1/greenhouses/{greenhouse_id}/recommendations"),
        client.get(f"/api/v1/greenhouses/{greenhouse_id}/recommendations/{recommendation_id}"),
        client.patch(
            f"/api/v1/greenhouses/{greenhouse_id}/recommendations/{recommendation_id}",
            json={"status": "approved"},
        ),
    ]
    for response in requests:
        assert response.status_code == 401


def test_users_cannot_see_each_others_recommendations(client: TestClient) -> None:
    owner_headers = _register(client, "owner@example.com", "Owner")
    other_headers = _register(client, "other@example.com", "Other")
    owner_gh = _create_greenhouse(client, owner_headers)
    other_gh = _create_greenhouse(client, other_headers, name="Other Sera")
    _add_measurement(client, owner_headers, owner_gh["id"], "soil_moisture", "30", "%")
    _add_measurement(client, other_headers, other_gh["id"], "co2", "1500", "ppm")
    owner_generated = _generate(client, owner_headers, owner_gh["id"]).json()
    _generate(client, other_headers, other_gh["id"])

    owner_list = client.get(
        f"/api/v1/greenhouses/{owner_gh['id']}/recommendations",
        headers=owner_headers,
    )
    other_list = client.get(
        f"/api/v1/greenhouses/{other_gh['id']}/recommendations",
        headers=other_headers,
    )

    assert owner_list.status_code == 200
    assert other_list.status_code == 200
    assert {item["id"] for item in owner_list.json()} == {
        item["id"] for item in owner_generated["recommendations"]
    }
    assert owner_generated["recommendations"][0]["id"] not in {
        item["id"] for item in other_list.json()
    }


def test_other_users_greenhouse_recommendations_return_404(client: TestClient) -> None:
    owner_headers = _register(client, "owner@example.com", "Owner")
    other_headers = _register(client, "other@example.com", "Other")
    greenhouse = _create_greenhouse(client, owner_headers)
    _add_measurement(client, owner_headers, greenhouse["id"], "soil_moisture", "30", "%")
    generated = _generate(client, owner_headers, greenhouse["id"]).json()
    recommendation_id = generated["recommendations"][0]["id"]

    listed = client.get(
        f"/api/v1/greenhouses/{greenhouse['id']}/recommendations",
        headers=other_headers,
    )
    generated_other = _generate(client, other_headers, greenhouse["id"])
    detail = client.get(
        f"/api/v1/greenhouses/{greenhouse['id']}/recommendations/{recommendation_id}",
        headers=other_headers,
    )
    patched = client.patch(
        f"/api/v1/greenhouses/{greenhouse['id']}/recommendations/{recommendation_id}",
        json={"status": "approved"},
        headers=other_headers,
    )

    assert listed.status_code == 404
    assert generated_other.status_code == 404
    assert detail.status_code == 404
    assert patched.status_code == 404


def test_generates_energy_recommendation(client: TestClient) -> None:
    headers = _register(client, "owner@example.com")
    greenhouse = _create_greenhouse(client, headers)
    _create_tariff(client, headers, greenhouse_id=greenhouse["id"])
    _add_measurement(
        client,
        headers,
        greenhouse["id"],
        "energy_kwh",
        "25.0000",
        "kWh",
        recorded_at=_recent_peak_time(),
    )

    payload = _generate(client, headers, greenhouse["id"]).json()
    energy = [item for item in payload["recommendations"] if item["category"] == "energy"]

    assert payload["created_count"] >= 1
    assert len(energy) == 1
    assert energy[0]["priority"] == "yüksek"
    assert "energy_kwh" in energy[0]["sensor_inputs"]
    assert Decimal(str(energy[0]["estimated_savings"])) == Decimal("67.50")


def test_generates_irrigation_recommendation(client: TestClient) -> None:
    headers = _register(client, "owner@example.com")
    greenhouse = _create_greenhouse(client, headers)
    _add_measurement(client, headers, greenhouse["id"], "soil_moisture", "32", "%")

    payload = _generate(client, headers, greenhouse["id"]).json()
    irrigation = [item for item in payload["recommendations"] if item["category"] == "irrigation"]

    assert len(irrigation) == 1
    assert irrigation[0]["status"] == "pending"
    assert Decimal(str(irrigation[0]["estimated_savings"])) == Decimal("0")


def test_generates_climate_recommendations(client: TestClient) -> None:
    headers = _register(client, "owner@example.com")
    greenhouse = _create_greenhouse(client, headers)
    _add_measurement(client, headers, greenhouse["id"], "temperature", "31.5", "C")
    _add_measurement(client, headers, greenhouse["id"], "humidity", "90", "%")
    _add_measurement(client, headers, greenhouse["id"], "vpd", "1.6", "kPa")

    payload = _generate(client, headers, greenhouse["id"]).json()
    climate = [item for item in payload["recommendations"] if item["category"] == "climate"]
    titles = {item["title"] for item in climate}

    assert "Sera sıcaklığını kontrol edin" in titles
    assert "Sera nemini kontrol edin" in titles
    assert "VPD değerini kontrol edin" in titles


def test_generates_co2_recommendation(client: TestClient) -> None:
    headers = _register(client, "owner@example.com")
    greenhouse = _create_greenhouse(client, headers)
    _add_measurement(client, headers, greenhouse["id"], "co2", "1500", "ppm")

    payload = _generate(client, headers, greenhouse["id"]).json()
    co2 = [item for item in payload["recommendations"] if "co2" in item["sensor_inputs"]]

    assert len(co2) == 1
    assert "kesin" in co2[0]["description"].lower() or "kontrol" in co2[0]["description"].lower()


def test_does_not_generate_without_measurements(client: TestClient) -> None:
    headers = _register(client, "owner@example.com")
    greenhouse = _create_greenhouse(client, headers)
    _create_tariff(client, headers)

    payload = _generate(client, headers, greenhouse["id"]).json()

    assert payload["created_count"] == 0
    assert payload["recommendations"] == []
    listed = client.get(
        f"/api/v1/greenhouses/{greenhouse['id']}/recommendations",
        headers=headers,
    )
    assert listed.json() == []


def test_stale_measurements_are_ignored(client: TestClient) -> None:
    headers = _register(client, "owner@example.com")
    greenhouse = _create_greenhouse(client, headers)
    _add_measurement(
        client,
        headers,
        greenhouse["id"],
        "soil_moisture",
        "20",
        "%",
        recorded_at=_stale_time(),
    )
    _add_measurement(
        client,
        headers,
        greenhouse["id"],
        "temperature",
        "35",
        "C",
        recorded_at=_stale_time(),
    )

    payload = _generate(client, headers, greenhouse["id"]).json()
    assert payload["created_count"] == 0


def test_generate_does_not_duplicate_open_recommendations(client: TestClient) -> None:
    headers = _register(client, "owner@example.com")
    greenhouse = _create_greenhouse(client, headers)
    _add_measurement(client, headers, greenhouse["id"], "soil_moisture", "30", "%")

    first = _generate(client, headers, greenhouse["id"]).json()
    second = _generate(client, headers, greenhouse["id"]).json()
    listed = client.get(
        f"/api/v1/greenhouses/{greenhouse['id']}/recommendations",
        headers=headers,
    )

    assert first["created_count"] == 1
    assert second["created_count"] == 0
    assert second["existing_count"] == 1
    assert len(listed.json()) == 1


def test_list_and_filter_recommendations(client: TestClient) -> None:
    headers = _register(client, "owner@example.com")
    greenhouse = _create_greenhouse(client, headers)
    _add_measurement(client, headers, greenhouse["id"], "soil_moisture", "30", "%")
    _add_measurement(client, headers, greenhouse["id"], "temperature", "32", "C")
    _generate(client, headers, greenhouse["id"])

    listed = client.get(
        f"/api/v1/greenhouses/{greenhouse['id']}/recommendations",
        headers=headers,
    )
    irrigation = client.get(
        f"/api/v1/greenhouses/{greenhouse['id']}/recommendations",
        params={"category": "irrigation"},
        headers=headers,
    )
    pending = client.get(
        f"/api/v1/greenhouses/{greenhouse['id']}/recommendations",
        params={"status": "pending", "priority": "orta"},
        headers=headers,
    )

    assert listed.status_code == 200
    assert len(listed.json()) == 2
    assert len(irrigation.json()) == 1
    assert irrigation.json()[0]["category"] == "irrigation"
    assert all(item["status"] == "pending" for item in pending.json())


def test_get_recommendation_detail(client: TestClient) -> None:
    headers = _register(client, "owner@example.com")
    greenhouse = _create_greenhouse(client, headers)
    _add_measurement(client, headers, greenhouse["id"], "soil_moisture", "30", "%")
    created = _generate(client, headers, greenhouse["id"]).json()["recommendations"][0]

    response = client.get(
        f"/api/v1/greenhouses/{greenhouse['id']}/recommendations/{created['id']}",
        headers=headers,
    )

    assert response.status_code == 200
    assert response.json()["id"] == created["id"]
    assert response.json()["reason"]
    assert response.json()["sensor_inputs"]


def test_update_recommendation_status(client: TestClient) -> None:
    headers = _register(client, "owner@example.com")
    greenhouse = _create_greenhouse(client, headers)
    _add_measurement(client, headers, greenhouse["id"], "soil_moisture", "30", "%")
    created = _generate(client, headers, greenhouse["id"]).json()["recommendations"][0]

    response = client.patch(
        f"/api/v1/greenhouses/{greenhouse['id']}/recommendations/{created['id']}",
        json={"status": "approved"},
        headers=headers,
    )

    assert response.status_code == 200
    assert response.json()["status"] == "approved"


def test_rejects_invalid_status_transition(client: TestClient) -> None:
    headers = _register(client, "owner@example.com")
    greenhouse = _create_greenhouse(client, headers)
    _add_measurement(client, headers, greenhouse["id"], "soil_moisture", "30", "%")
    created = _generate(client, headers, greenhouse["id"]).json()["recommendations"][0]

    applied_from_pending = client.patch(
        f"/api/v1/greenhouses/{greenhouse['id']}/recommendations/{created['id']}",
        json={"status": "applied"},
        headers=headers,
    )
    client.patch(
        f"/api/v1/greenhouses/{greenhouse['id']}/recommendations/{created['id']}",
        json={"status": "rejected"},
        headers=headers,
    )
    reopen = client.patch(
        f"/api/v1/greenhouses/{greenhouse['id']}/recommendations/{created['id']}",
        json={"status": "approved"},
        headers=headers,
    )

    assert applied_from_pending.status_code == 409
    assert reopen.status_code == 409


def test_client_cannot_change_ownership_or_savings(client: TestClient) -> None:
    headers = _register(client, "owner@example.com")
    greenhouse = _create_greenhouse(client, headers)
    _add_measurement(client, headers, greenhouse["id"], "soil_moisture", "30", "%")
    created = _generate(client, headers, greenhouse["id"]).json()["recommendations"][0]

    response = client.patch(
        f"/api/v1/greenhouses/{greenhouse['id']}/recommendations/{created['id']}",
        json={
            "status": "approved",
            "greenhouse_id": str(uuid4()),
            "user_id": str(uuid4()),
            "estimated_savings": "999.00",
        },
        headers=headers,
    )

    assert response.status_code == 422
    detail = client.get(
        f"/api/v1/greenhouses/{greenhouse['id']}/recommendations/{created['id']}",
        headers=headers,
    )
    assert detail.json()["status"] == "pending"
    assert detail.json()["greenhouse_id"] == greenhouse["id"]
    assert Decimal(str(detail.json()["estimated_savings"])) == Decimal("0")
