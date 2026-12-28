from datetime import UTC, datetime, timedelta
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


def _add_measurement(
    client: TestClient,
    headers: dict[str, str],
    greenhouse_id: str,
    sensor_type: str,
    value: str,
    recorded_at: str,
    unit: str,
) -> dict:
    response = client.post(
        f"/api/v1/greenhouses/{greenhouse_id}/measurements",
        json={
            "sensor_type": sensor_type,
            "value": value,
            "unit": unit,
            "recorded_at": recorded_at,
        },
        headers=headers,
    )
    assert response.status_code == 201
    return response.json()


def _summary(client: TestClient, headers: dict[str, str], greenhouse_id: str, **params):
    return client.get(
        f"/api/v1/greenhouses/{greenhouse_id}/savings/summary",
        params=params,
        headers=headers,
    )


def test_savings_requires_auth(client: TestClient) -> None:
    greenhouse_id = uuid4()
    summary = client.get(f"/api/v1/greenhouses/{greenhouse_id}/savings/summary")
    daily = client.get(f"/api/v1/greenhouses/{greenhouse_id}/savings/daily")
    assert summary.status_code == 401
    assert daily.status_code == 401


def test_other_users_greenhouse_savings_return_404(client: TestClient) -> None:
    owner_headers = _register(client, "owner@example.com", "Owner")
    other_headers = _register(client, "other@example.com", "Other")
    greenhouse = _create_greenhouse(client, owner_headers)

    response = _summary(client, other_headers, greenhouse["id"])
    assert response.status_code == 404


def test_energy_consumption_and_day_price(client: TestClient) -> None:
    headers = _register(client, "owner@example.com")
    greenhouse = _create_greenhouse(client, headers)
    _create_tariff(client, headers, greenhouse_id=greenhouse["id"])
    _add_measurement(
        client,
        headers,
        greenhouse["id"],
        "energy_kwh",
        "10.0000",
        "2026-12-20T10:00:00+03:00",
        "kWh",
    )

    response = _summary(
        client,
        headers,
        greenhouse["id"],
        start_date="2026-12-01T00:00:00+03:00",
        end_date="2026-12-27T00:00:00+03:00",
    )

    assert response.status_code == 200
    payload = response.json()
    assert Decimal(str(payload["energy_consumption_kwh"])) == Decimal("10.0000")
    assert Decimal(str(payload["energy_cost"])) == Decimal("32.0000")
    assert payload["energy_currency"] == "TRY"
    assert payload["data_source"] == "manual"


def test_peak_price(client: TestClient) -> None:
    headers = _register(client, "owner@example.com")
    greenhouse = _create_greenhouse(client, headers)
    _create_tariff(client, headers)
    _add_measurement(
        client,
        headers,
        greenhouse["id"],
        "energy_kwh",
        "10.0000",
        "2026-12-20T18:00:00+03:00",
        "kWh",
    )

    payload = _summary(
        client,
        headers,
        greenhouse["id"],
        start_date="2026-12-01T00:00:00+03:00",
        end_date="2026-12-27T00:00:00+03:00",
    ).json()

    assert Decimal(str(payload["energy_cost"])) == Decimal("48.0000")


def test_night_price(client: TestClient) -> None:
    headers = _register(client, "owner@example.com")
    greenhouse = _create_greenhouse(client, headers)
    _create_tariff(client, headers)
    _add_measurement(
        client,
        headers,
        greenhouse["id"],
        "energy_kwh",
        "10.0000",
        "2026-12-20T23:00:00+03:00",
        "kWh",
    )

    payload = _summary(
        client,
        headers,
        greenhouse["id"],
        start_date="2026-12-01T00:00:00+03:00",
        end_date="2026-12-27T00:00:00+03:00",
    ).json()

    assert Decimal(str(payload["energy_cost"])) == Decimal("21.0000")


def test_midnight_crossing_tariff_window(client: TestClient) -> None:
    headers = _register(client, "owner@example.com")
    greenhouse = _create_greenhouse(client, headers)
    _create_tariff(
        client,
        headers,
        day_start=6,
        day_end=17,
        peak_start=22,
        peak_end=6,
    )
    _add_measurement(
        client,
        headers,
        greenhouse["id"],
        "energy_kwh",
        "4.0000",
        "2026-12-20T23:30:00+03:00",
        "kWh",
    )
    _add_measurement(
        client,
        headers,
        greenhouse["id"],
        "energy_kwh",
        "6.0000",
        "2026-12-21T02:00:00+03:00",
        "kWh",
    )

    payload = _summary(
        client,
        headers,
        greenhouse["id"],
        start_date="2026-12-01T00:00:00+03:00",
        end_date="2026-12-27T00:00:00+03:00",
    ).json()

    assert Decimal(str(payload["energy_consumption_kwh"])) == Decimal("10.0000")
    assert Decimal(str(payload["energy_cost"])) == Decimal("48.0000")


def test_multiple_measurements_are_summed(client: TestClient) -> None:
    headers = _register(client, "owner@example.com")
    greenhouse = _create_greenhouse(client, headers)
    _create_tariff(client, headers)
    _add_measurement(
        client,
        headers,
        greenhouse["id"],
        "energy_kwh",
        "5.0000",
        "2026-12-20T10:00:00+03:00",
        "kWh",
    )
    _add_measurement(
        client,
        headers,
        greenhouse["id"],
        "energy_kwh",
        "7.5000",
        "2026-12-20T18:00:00+03:00",
        "kWh",
    )

    payload = _summary(
        client,
        headers,
        greenhouse["id"],
        start_date="2026-12-01T00:00:00+03:00",
        end_date="2026-12-27T00:00:00+03:00",
    ).json()

    assert Decimal(str(payload["energy_consumption_kwh"])) == Decimal("12.5000")
    assert Decimal(str(payload["energy_cost"])) == Decimal("52.0000")


def test_missing_tariff_does_not_invent_cost(client: TestClient) -> None:
    headers = _register(client, "owner@example.com")
    greenhouse = _create_greenhouse(client, headers)
    _add_measurement(
        client,
        headers,
        greenhouse["id"],
        "energy_kwh",
        "10.0000",
        "2026-12-20T10:00:00+03:00",
        "kWh",
    )

    payload = _summary(
        client,
        headers,
        greenhouse["id"],
        start_date="2026-12-01T00:00:00+03:00",
        end_date="2026-12-27T00:00:00+03:00",
    ).json()

    assert Decimal(str(payload["energy_consumption_kwh"])) == Decimal("10.0000")
    assert payload["energy_cost"] is None
    assert payload["energy_currency"] is None
    assert any("tariff" in note.lower() for note in payload["calculation_notes"])


def test_other_users_tariff_is_not_used(client: TestClient) -> None:
    owner_headers = _register(client, "owner@example.com", "Owner")
    other_headers = _register(client, "other@example.com", "Other")
    greenhouse = _create_greenhouse(client, owner_headers)
    _create_tariff(client, other_headers, day_price="9.9999", peak_price="9.9999", night_price="9.9999")
    _add_measurement(
        client,
        owner_headers,
        greenhouse["id"],
        "energy_kwh",
        "10.0000",
        "2026-12-20T10:00:00+03:00",
        "kWh",
    )

    payload = _summary(
        client,
        owner_headers,
        greenhouse["id"],
        start_date="2026-12-01T00:00:00+03:00",
        end_date="2026-12-27T00:00:00+03:00",
    ).json()

    assert payload["energy_cost"] is None
    assert payload["tariff_id"] is None


def test_water_consumption_and_null_cost(client: TestClient) -> None:
    headers = _register(client, "owner@example.com")
    greenhouse = _create_greenhouse(client, headers)
    _create_tariff(client, headers)
    _add_measurement(
        client,
        headers,
        greenhouse["id"],
        "water_m3",
        "3.2000",
        "2026-12-20T10:00:00+03:00",
        "m3",
    )

    payload = _summary(
        client,
        headers,
        greenhouse["id"],
        start_date="2026-12-01T00:00:00+03:00",
        end_date="2026-12-27T00:00:00+03:00",
    ).json()

    assert Decimal(str(payload["water_consumption_m3"])) == Decimal("3.2000")
    assert payload["water_cost"] is None
    assert any("water" in note.lower() for note in payload["calculation_notes"])


def test_empty_measurement_period(client: TestClient) -> None:
    headers = _register(client, "owner@example.com")
    greenhouse = _create_greenhouse(client, headers)
    _create_tariff(client, headers)

    payload = _summary(
        client,
        headers,
        greenhouse["id"],
        start_date="2026-12-01T00:00:00+03:00",
        end_date="2026-12-27T00:00:00+03:00",
    ).json()

    assert Decimal(str(payload["energy_consumption_kwh"])) == Decimal("0.0000")
    assert Decimal(str(payload["water_consumption_m3"])) == Decimal("0.0000")
    assert Decimal(str(payload["energy_cost"])) == Decimal("0.0000")
    assert payload["data_source"] == "none"
    assert Decimal(str(payload["estimated_savings"])) == Decimal("0.0000")


def test_future_measurements_are_excluded(client: TestClient) -> None:
    headers = _register(client, "owner@example.com")
    greenhouse = _create_greenhouse(client, headers)
    _create_tariff(client, headers)
    future = (datetime.now(UTC) + timedelta(days=2)).isoformat()
    past = (datetime.now(UTC) - timedelta(days=1)).isoformat()
    _add_measurement(client, headers, greenhouse["id"], "energy_kwh", "8.0000", past, "kWh")
    _add_measurement(client, headers, greenhouse["id"], "energy_kwh", "50.0000", future, "kWh")

    payload = _summary(client, headers, greenhouse["id"]).json()

    assert Decimal(str(payload["energy_consumption_kwh"])) == Decimal("8.0000")


def test_decimal_precision(client: TestClient) -> None:
    headers = _register(client, "owner@example.com")
    greenhouse = _create_greenhouse(client, headers)
    _create_tariff(client, headers, day_price="3.3333")
    _add_measurement(
        client,
        headers,
        greenhouse["id"],
        "energy_kwh",
        "1.2345",
        "2026-12-20T10:00:00+03:00",
        "kWh",
    )

    payload = _summary(
        client,
        headers,
        greenhouse["id"],
        start_date="2026-12-01T00:00:00+03:00",
        end_date="2026-12-27T00:00:00+03:00",
    ).json()

    expected = (Decimal("1.2345") * Decimal("3.3333")).quantize(Decimal("0.0001"))
    assert Decimal(str(payload["energy_consumption_kwh"])) == Decimal("1.2345")
    assert Decimal(str(payload["energy_cost"])) == expected
