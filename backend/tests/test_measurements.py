from decimal import Decimal
from io import BytesIO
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

BLOCK_PAYLOAD = {
    "name": "Blok 1",
    "area": "2500.25",
    "crop_type": "Domates",
    "status": "normal",
}

MEASUREMENT_PAYLOAD = {
    "sensor_type": "temperature",
    "value": "24.5000",
    "unit": "°C",
    "recorded_at": "2026-12-27T10:00:00Z",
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


def _create_block(client: TestClient, headers: dict[str, str], greenhouse_id: str) -> dict:
    response = client.post(
        f"/api/v1/greenhouses/{greenhouse_id}/blocks",
        json=BLOCK_PAYLOAD,
        headers=headers,
    )
    assert response.status_code == 201
    return response.json()


def _create_measurement(
    client: TestClient,
    headers: dict[str, str],
    greenhouse_id: str,
    **overrides,
) -> dict:
    response = client.post(
        f"/api/v1/greenhouses/{greenhouse_id}/measurements",
        json={**MEASUREMENT_PAYLOAD, **overrides},
        headers=headers,
    )
    assert response.status_code == 201
    return response.json()


def _csv_file(content: str | bytes, filename: str = "measurements.csv") -> dict:
    data = content.encode("utf-8") if isinstance(content, str) else content
    return {"file": (filename, BytesIO(data), "text/csv")}


def test_measurement_endpoints_require_auth(client: TestClient) -> None:
    greenhouse_id = uuid4()
    requests = [
        client.get(f"/api/v1/greenhouses/{greenhouse_id}/measurements"),
        client.post(
            f"/api/v1/greenhouses/{greenhouse_id}/measurements",
            json=MEASUREMENT_PAYLOAD,
        ),
        client.post(
            f"/api/v1/greenhouses/{greenhouse_id}/measurements/import-csv",
            files=_csv_file("sensor_type,value,unit,recorded_at\n"),
        ),
    ]

    for response in requests:
        assert response.status_code == 401


def test_create_and_list_measurements(client: TestClient) -> None:
    headers = _register(client, "owner@example.com")
    greenhouse = _create_greenhouse(client, headers)
    created = _create_measurement(client, headers, greenhouse["id"])

    listed = client.get(
        f"/api/v1/greenhouses/{greenhouse['id']}/measurements",
        headers=headers,
    )

    assert created["source"] == "manual"
    assert created["sensor_type"] == "temperature"
    assert Decimal(str(created["value"])) == Decimal("24.5000")
    assert created["unit"] == "°C"
    assert created["greenhouse_id"] == greenhouse["id"]
    assert listed.status_code == 200
    assert len(listed.json()) == 1
    assert listed.json()[0]["id"] == created["id"]


def test_users_cannot_see_each_others_measurements(client: TestClient) -> None:
    owner_headers = _register(client, "owner@example.com", "Owner")
    other_headers = _register(client, "other@example.com", "Other")
    owner_greenhouse = _create_greenhouse(client, owner_headers)
    other_greenhouse = _create_greenhouse(client, other_headers, name="Other Sera")
    _create_measurement(client, owner_headers, owner_greenhouse["id"])
    _create_measurement(
        client,
        other_headers,
        other_greenhouse["id"],
        sensor_type="humidity",
        value="68",
        unit="%",
    )

    owner_list = client.get(
        f"/api/v1/greenhouses/{owner_greenhouse['id']}/measurements",
        headers=owner_headers,
    )
    other_list = client.get(
        f"/api/v1/greenhouses/{other_greenhouse['id']}/measurements",
        headers=other_headers,
    )

    assert owner_list.status_code == 200
    assert other_list.status_code == 200
    assert len(owner_list.json()) == 1
    assert owner_list.json()[0]["sensor_type"] == "temperature"
    assert len(other_list.json()) == 1
    assert other_list.json()[0]["sensor_type"] == "humidity"


def test_other_user_greenhouse_measurements_return_404(client: TestClient) -> None:
    owner_headers = _register(client, "owner@example.com", "Owner")
    other_headers = _register(client, "other@example.com", "Other")
    greenhouse = _create_greenhouse(client, owner_headers)
    _create_measurement(client, owner_headers, greenhouse["id"])

    listed = client.get(
        f"/api/v1/greenhouses/{greenhouse['id']}/measurements",
        headers=other_headers,
    )
    created = client.post(
        f"/api/v1/greenhouses/{greenhouse['id']}/measurements",
        json=MEASUREMENT_PAYLOAD,
        headers=other_headers,
    )
    imported = client.post(
        f"/api/v1/greenhouses/{greenhouse['id']}/measurements/import-csv",
        headers=other_headers,
        files=_csv_file(
            "sensor_type,value,unit,recorded_at\n"
            "temperature,24.5,C,2026-12-27T10:00:00Z\n"
        ),
    )

    assert listed.status_code == 404
    assert created.status_code == 404
    assert imported.status_code == 404


def test_block_id_from_another_greenhouse_is_rejected(client: TestClient) -> None:
    headers = _register(client, "owner@example.com")
    greenhouse_a = _create_greenhouse(client, headers, name="Sera A")
    greenhouse_b = _create_greenhouse(client, headers, name="Sera B")
    foreign_block = _create_block(client, headers, greenhouse_b["id"])

    created = client.post(
        f"/api/v1/greenhouses/{greenhouse_a['id']}/measurements",
        json={**MEASUREMENT_PAYLOAD, "block_id": foreign_block["id"]},
        headers=headers,
    )
    imported = client.post(
        f"/api/v1/greenhouses/{greenhouse_a['id']}/measurements/import-csv",
        headers=headers,
        files=_csv_file(
            "sensor_type,value,unit,recorded_at,block_id\n"
            f"soil_moisture,38,%,2026-12-27T10:00:00Z,{foreign_block['id']}\n"
        ),
    )

    assert created.status_code == 404
    assert imported.status_code == 200
    assert imported.json()["imported"] == 0
    assert imported.json()["failed"] == 1


def test_measurement_filters(client: TestClient) -> None:
    headers = _register(client, "owner@example.com")
    greenhouse = _create_greenhouse(client, headers)
    block = _create_block(client, headers, greenhouse["id"])
    _create_measurement(
        client,
        headers,
        greenhouse["id"],
        recorded_at="2026-12-26T08:00:00Z",
    )
    humidity = _create_measurement(
        client,
        headers,
        greenhouse["id"],
        sensor_type="humidity",
        value="68",
        unit="%",
        recorded_at="2026-12-27T12:00:00Z",
        block_id=block["id"],
    )
    _create_measurement(
        client,
        headers,
        greenhouse["id"],
        sensor_type="co2",
        value="850",
        unit="ppm",
        recorded_at="2026-12-28T09:00:00Z",
    )

    by_type = client.get(
        f"/api/v1/greenhouses/{greenhouse['id']}/measurements",
        params={"sensor_type": "humidity"},
        headers=headers,
    )
    by_block = client.get(
        f"/api/v1/greenhouses/{greenhouse['id']}/measurements",
        params={"block_id": block["id"]},
        headers=headers,
    )
    by_date = client.get(
        f"/api/v1/greenhouses/{greenhouse['id']}/measurements",
        params={
            "start_date": "2026-12-27T00:00:00Z",
            "end_date": "2026-12-27T23:59:59Z",
        },
        headers=headers,
    )

    assert by_type.status_code == 200
    assert [item["id"] for item in by_type.json()] == [humidity["id"]]
    assert by_block.status_code == 200
    assert [item["id"] for item in by_block.json()] == [humidity["id"]]
    assert by_date.status_code == 200
    assert [item["id"] for item in by_date.json()] == [humidity["id"]]


def test_rejects_invalid_measurement_value(client: TestClient) -> None:
    headers = _register(client, "owner@example.com")
    greenhouse = _create_greenhouse(client, headers)

    response = client.post(
        f"/api/v1/greenhouses/{greenhouse['id']}/measurements",
        json={**MEASUREMENT_PAYLOAD, "value": "not-a-number"},
        headers=headers,
    )

    assert response.status_code == 422


def test_rejects_invalid_csv_header(client: TestClient) -> None:
    headers = _register(client, "owner@example.com")
    greenhouse = _create_greenhouse(client, headers)

    response = client.post(
        f"/api/v1/greenhouses/{greenhouse['id']}/measurements/import-csv",
        headers=headers,
        files=_csv_file("type,value,unit,timestamp\ntemperature,24.5,C,2026-12-27T10:00:00Z\n"),
    )

    assert response.status_code == 400
    assert response.json()["detail"] == "CSV header is invalid"


def test_rejects_empty_csv(client: TestClient) -> None:
    headers = _register(client, "owner@example.com")
    greenhouse = _create_greenhouse(client, headers)

    empty_file = client.post(
        f"/api/v1/greenhouses/{greenhouse['id']}/measurements/import-csv",
        headers=headers,
        files=_csv_file(""),
    )
    header_only = client.post(
        f"/api/v1/greenhouses/{greenhouse['id']}/measurements/import-csv",
        headers=headers,
        files=_csv_file("sensor_type,value,unit,recorded_at\n"),
    )

    assert empty_file.status_code == 400
    assert header_only.status_code == 400


def test_csv_reports_invalid_date_and_numeric_values(client: TestClient) -> None:
    headers = _register(client, "owner@example.com")
    greenhouse = _create_greenhouse(client, headers)

    response = client.post(
        f"/api/v1/greenhouses/{greenhouse['id']}/measurements/import-csv",
        headers=headers,
        files=_csv_file(
            "sensor_type,value,unit,recorded_at\n"
            "temperature,abc,C,2026-12-27T10:00:00Z\n"
            "humidity,68,%,not-a-date\n"
        ),
    )
    listed = client.get(
        f"/api/v1/greenhouses/{greenhouse['id']}/measurements",
        headers=headers,
    )

    assert response.status_code == 200
    payload = response.json()
    assert payload["imported"] == 0
    assert payload["failed"] == 2
    assert listed.json() == []


def test_rejects_csv_larger_than_5mb(client: TestClient) -> None:
    headers = _register(client, "owner@example.com")
    greenhouse = _create_greenhouse(client, headers)
    oversized = b"sensor_type,value,unit,recorded_at\n" + (b"a" * (5 * 1024 * 1024))

    response = client.post(
        f"/api/v1/greenhouses/{greenhouse['id']}/measurements/import-csv",
        headers=headers,
        files=_csv_file(oversized),
    )

    assert response.status_code == 413


def test_valid_csv_import(client: TestClient) -> None:
    headers = _register(client, "owner@example.com")
    greenhouse = _create_greenhouse(client, headers)
    block = _create_block(client, headers, greenhouse["id"])
    csv_text = (
        "sensor_type,value,unit,recorded_at,block_id\n"
        "temperature,24.5,°C,2026-12-27T10:00:00Z,\n"
        f"soil_moisture,38,%,2026-12-27T10:05:00+00:00,{block['id']}\n"
    )
    bom_csv = ("\ufeff" + csv_text).encode("utf-8")

    response = client.post(
        f"/api/v1/greenhouses/{greenhouse['id']}/measurements/import-csv",
        headers=headers,
        files=_csv_file(bom_csv),
    )
    listed = client.get(
        f"/api/v1/greenhouses/{greenhouse['id']}/measurements",
        headers=headers,
    )

    assert response.status_code == 200
    assert response.json()["imported"] == 2
    assert response.json()["failed"] == 0
    assert listed.status_code == 200
    assert len(listed.json()) == 2
    assert {item["source"] for item in listed.json()} == {"csv"}
    assert listed.json()[1]["block_id"] == block["id"]


def test_mixed_csv_rows_are_reported(client: TestClient) -> None:
    headers = _register(client, "owner@example.com")
    greenhouse = _create_greenhouse(client, headers)

    response = client.post(
        f"/api/v1/greenhouses/{greenhouse['id']}/measurements/import-csv",
        headers=headers,
        files=_csv_file(
            "sensor_type,value,unit,recorded_at\n"
            "temperature,24.5,C,2026-12-27T10:00:00Z\n"
            "humidity,bad,%,2026-12-27T10:01:00Z\n"
            "co2,850,ppm,2026-12-27T10:02:00Z\n"
        ),
    )
    listed = client.get(
        f"/api/v1/greenhouses/{greenhouse['id']}/measurements",
        headers=headers,
    )

    assert response.status_code == 200
    payload = response.json()
    assert payload["imported"] == 2
    assert payload["failed"] == 1
    assert payload["errors"][0]["row"] == 3
    assert len(listed.json()) == 2
    assert [item["sensor_type"] for item in listed.json()] == ["temperature", "co2"]
