from datetime import UTC, datetime, timedelta

from fastapi.testclient import TestClient

GREENHOUSE_PAYLOAD = {
    "name": "Sera A",
    "location": "Antalya",
    "area": "1000.00",
    "crop_type": "Domates",
    "growth_stage": "Vegetatif",
    "status": "normal",
}

BLOCK_PAYLOAD = {
    "name": "Blok A",
    "area": "250.00",
    "crop_type": "Domates",
    "status": "normal",
}

TARIFF_PAYLOAD = {
    "tariff_name": "Stage11 Tarife",
    "day_price": "2.5000",
    "peak_price": "3.8000",
    "night_price": "1.4000",
    "currency": "TRY",
}


def _register(client: TestClient, email: str, full_name: str) -> dict[str, str]:
    response = client.post(
        "/api/v1/auth/register",
        json={"full_name": full_name, "email": email, "password": "StrongPass123"},
    )
    assert response.status_code == 201
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


def _create_greenhouse(client: TestClient, headers: dict[str, str], name: str) -> dict:
    response = client.post(
        "/api/v1/greenhouses",
        json={**GREENHOUSE_PAYLOAD, "name": name},
        headers=headers,
    )
    assert response.status_code == 201
    return response.json()


def _create_block(client: TestClient, headers: dict[str, str], greenhouse_id: str, name: str) -> dict:
    response = client.post(
        f"/api/v1/greenhouses/{greenhouse_id}/blocks",
        json={**BLOCK_PAYLOAD, "name": name},
        headers=headers,
    )
    assert response.status_code == 201
    return response.json()


def _fresh_time() -> str:
    return (datetime.now(UTC) - timedelta(hours=1)).isoformat()


def _setup_pair(client: TestClient) -> dict:
    headers_a = _register(client, "stage11.a@example.com", "Stage11 User A")
    headers_b = _register(client, "stage11.b@example.com", "Stage11 User B")
    gh_a = _create_greenhouse(client, headers_a, "STAGE11-A-SERA")
    gh_b = _create_greenhouse(client, headers_b, "STAGE11-B-SERA")
    block_a = _create_block(client, headers_a, gh_a["id"], "STAGE11-A-BLOK")
    block_b = _create_block(client, headers_b, gh_b["id"], "STAGE11-B-BLOK")
    return {
        "headers_a": headers_a,
        "headers_b": headers_b,
        "gh_a": gh_a,
        "gh_b": gh_b,
        "block_a": block_a,
        "block_b": block_b,
    }


def test_two_users_can_see_their_own_greenhouses(client: TestClient) -> None:
    pair = _setup_pair(client)

    list_a = client.get("/api/v1/greenhouses", headers=pair["headers_a"])
    list_b = client.get("/api/v1/greenhouses", headers=pair["headers_b"])
    detail_a = client.get(f"/api/v1/greenhouses/{pair['gh_a']['id']}", headers=pair["headers_a"])
    detail_b = client.get(f"/api/v1/greenhouses/{pair['gh_b']['id']}", headers=pair["headers_b"])

    assert list_a.status_code == 200
    assert list_b.status_code == 200
    assert [item["id"] for item in list_a.json()] == [pair["gh_a"]["id"]]
    assert [item["id"] for item in list_b.json()] == [pair["gh_b"]["id"]]
    assert detail_a.status_code == 200
    assert detail_b.status_code == 200
    assert detail_a.json()["name"] == "STAGE11-A-SERA"
    assert detail_b.json()["name"] == "STAGE11-B-SERA"


def test_user_a_cannot_read_update_or_delete_user_b_greenhouse(client: TestClient) -> None:
    pair = _setup_pair(client)
    gh_b = pair["gh_b"]["id"]

    read = client.get(f"/api/v1/greenhouses/{gh_b}", headers=pair["headers_a"])
    update = client.patch(
        f"/api/v1/greenhouses/{gh_b}",
        json={"name": "Hacked"},
        headers=pair["headers_a"],
    )
    delete = client.delete(f"/api/v1/greenhouses/{gh_b}", headers=pair["headers_a"])
    still_there = client.get(f"/api/v1/greenhouses/{gh_b}", headers=pair["headers_b"])

    assert read.status_code == 404
    assert update.status_code == 404
    assert delete.status_code == 404
    assert read.json()["detail"] == "Greenhouse not found"
    assert still_there.status_code == 200
    assert still_there.json()["name"] == "STAGE11-B-SERA"


def test_user_a_cannot_write_measurements_or_use_foreign_block(client: TestClient) -> None:
    pair = _setup_pair(client)
    payload = {
        "sensor_type": "temperature",
        "value": "24.5",
        "unit": "C",
        "recorded_at": _fresh_time(),
    }

    foreign_greenhouse = client.post(
        f"/api/v1/greenhouses/{pair['gh_b']['id']}/measurements",
        json=payload,
        headers=pair["headers_a"],
    )
    foreign_block = client.post(
        f"/api/v1/greenhouses/{pair['gh_a']['id']}/measurements",
        json={**payload, "block_id": pair["block_b"]["id"]},
        headers=pair["headers_a"],
    )
    listed_foreign = client.get(
        f"/api/v1/greenhouses/{pair['gh_b']['id']}/measurements",
        headers=pair["headers_a"],
    )

    assert foreign_greenhouse.status_code == 404
    assert foreign_block.status_code == 404
    assert listed_foreign.status_code == 404


def test_user_a_cannot_read_or_change_user_b_tariff(client: TestClient) -> None:
    pair = _setup_pair(client)
    created = client.post(
        "/api/v1/tariffs",
        json={**TARIFF_PAYLOAD, "greenhouse_id": pair["gh_b"]["id"]},
        headers=pair["headers_b"],
    )
    assert created.status_code == 201
    tariff_id = created.json()["id"]

    listed = client.get("/api/v1/tariffs", headers=pair["headers_a"])
    read = client.get(f"/api/v1/tariffs/{tariff_id}", headers=pair["headers_a"])
    update = client.patch(
        f"/api/v1/tariffs/{tariff_id}",
        json={"tariff_name": "Hacked"},
        headers=pair["headers_a"],
    )
    delete = client.delete(f"/api/v1/tariffs/{tariff_id}", headers=pair["headers_a"])
    attach_foreign = client.post(
        "/api/v1/tariffs",
        json={**TARIFF_PAYLOAD, "greenhouse_id": pair["gh_b"]["id"]},
        headers=pair["headers_a"],
    )
    owner_read = client.get(f"/api/v1/tariffs/{tariff_id}", headers=pair["headers_b"])

    assert listed.status_code == 200
    assert listed.json() == []
    assert read.status_code == 404
    assert update.status_code == 404
    assert delete.status_code == 404
    assert attach_foreign.status_code == 404
    assert owner_read.status_code == 200
    assert owner_read.json()["tariff_name"] == "Stage11 Tarife"


def test_user_a_cannot_read_or_change_user_b_recommendations(client: TestClient) -> None:
    pair = _setup_pair(client)
    measurement = client.post(
        f"/api/v1/greenhouses/{pair['gh_b']['id']}/measurements",
        json={
            "sensor_type": "soil_moisture",
            "value": "30",
            "unit": "%",
            "recorded_at": _fresh_time(),
            "block_id": pair["block_b"]["id"],
        },
        headers=pair["headers_b"],
    )
    assert measurement.status_code == 201
    generated = client.post(
        f"/api/v1/greenhouses/{pair['gh_b']['id']}/recommendations/generate",
        headers=pair["headers_b"],
    )
    assert generated.status_code == 200
    rec_id = generated.json()["recommendations"][0]["id"]

    listed = client.get(
        f"/api/v1/greenhouses/{pair['gh_b']['id']}/recommendations",
        headers=pair["headers_a"],
    )
    generated_foreign = client.post(
        f"/api/v1/greenhouses/{pair['gh_b']['id']}/recommendations/generate",
        headers=pair["headers_a"],
    )
    detail = client.get(
        f"/api/v1/greenhouses/{pair['gh_b']['id']}/recommendations/{rec_id}",
        headers=pair["headers_a"],
    )
    patched = client.patch(
        f"/api/v1/greenhouses/{pair['gh_b']['id']}/recommendations/{rec_id}",
        json={"status": "approved"},
        headers=pair["headers_a"],
    )
    savings = client.get(
        f"/api/v1/greenhouses/{pair['gh_b']['id']}/savings/summary",
        headers=pair["headers_a"],
    )
    owner_detail = client.get(
        f"/api/v1/greenhouses/{pair['gh_b']['id']}/recommendations/{rec_id}",
        headers=pair["headers_b"],
    )

    assert listed.status_code == 404
    assert generated_foreign.status_code == 404
    assert detail.status_code == 404
    assert patched.status_code == 404
    assert savings.status_code == 404
    assert owner_detail.status_code == 200
    assert owner_detail.json()["status"] == "pending"


def test_protected_endpoints_reject_missing_and_invalid_tokens(client: TestClient) -> None:
    pair = _setup_pair(client)
    paths = [
        ("GET", "/api/v1/users/me"),
        ("GET", "/api/v1/greenhouses"),
        ("GET", f"/api/v1/greenhouses/{pair['gh_a']['id']}"),
        ("GET", f"/api/v1/greenhouses/{pair['gh_a']['id']}/measurements"),
        ("GET", "/api/v1/tariffs"),
        ("GET", f"/api/v1/greenhouses/{pair['gh_a']['id']}/savings/summary"),
        ("GET", f"/api/v1/greenhouses/{pair['gh_a']['id']}/recommendations"),
    ]

    for method, path in paths:
        missing = client.request(method, path)
        invalid = client.request(method, path, headers={"Authorization": "Bearer invalid.token.value"})
        assert missing.status_code == 401
        assert invalid.status_code == 401
        assert "password" not in str(missing.json()).lower()
        assert "secret" not in str(invalid.json()).lower()


def _generate_pending(client: TestClient, headers: dict[str, str], greenhouse_id: str) -> dict:
    created = client.post(
        f"/api/v1/greenhouses/{greenhouse_id}/measurements",
        json={
            "sensor_type": "soil_moisture",
            "value": "30",
            "unit": "%",
            "recorded_at": _fresh_time(),
        },
        headers=headers,
    )
    assert created.status_code == 201
    generated = client.post(
        f"/api/v1/greenhouses/{greenhouse_id}/recommendations/generate",
        headers=headers,
    )
    assert generated.status_code == 200
    recs = generated.json()["recommendations"]
    assert recs
    return recs[0]


def _patch_status(
    client: TestClient,
    headers: dict[str, str],
    greenhouse_id: str,
    recommendation_id: str,
    status: str,
):
    return client.patch(
        f"/api/v1/greenhouses/{greenhouse_id}/recommendations/{recommendation_id}",
        json={"status": status},
        headers=headers,
    )


def test_allowed_recommendation_status_transitions(client: TestClient) -> None:
    headers = _register(client, "stage11.transitions@example.com", "Stage11 Transitions")
    greenhouse = _create_greenhouse(client, headers, "STAGE11-TRANS-SERA")

    pending_approved = _generate_pending(client, headers, greenhouse["id"])
    approved = _patch_status(client, headers, greenhouse["id"], pending_approved["id"], "approved")
    applied = _patch_status(client, headers, greenhouse["id"], pending_approved["id"], "applied")

    headers_b = _register(client, "stage11.transitions.b@example.com", "Stage11 Transitions B")
    greenhouse_b = _create_greenhouse(client, headers_b, "STAGE11-TRANS-B")
    pending_postponed = _generate_pending(client, headers_b, greenhouse_b["id"])
    postponed = _patch_status(client, headers_b, greenhouse_b["id"], pending_postponed["id"], "postponed")
    back_pending = _patch_status(client, headers_b, greenhouse_b["id"], pending_postponed["id"], "pending")

    headers_c = _register(client, "stage11.transitions.c@example.com", "Stage11 Transitions C")
    greenhouse_c = _create_greenhouse(client, headers_c, "STAGE11-TRANS-C")
    pending_rejected = _generate_pending(client, headers_c, greenhouse_c["id"])
    rejected = _patch_status(client, headers_c, greenhouse_c["id"], pending_rejected["id"], "rejected")

    assert approved.status_code == 200
    assert approved.json()["status"] == "approved"
    assert applied.status_code == 200
    assert applied.json()["status"] == "applied"
    assert postponed.status_code == 200
    assert postponed.json()["status"] == "postponed"
    assert back_pending.status_code == 200
    assert back_pending.json()["status"] == "pending"
    assert rejected.status_code == 200
    assert rejected.json()["status"] == "rejected"


def test_invalid_recommendation_status_transitions_are_rejected(client: TestClient) -> None:
    headers = _register(client, "stage11.invalid@example.com", "Stage11 Invalid")
    greenhouse = _create_greenhouse(client, headers, "STAGE11-INVALID-A")
    rec = _generate_pending(client, headers, greenhouse["id"])
    assert _patch_status(client, headers, greenhouse["id"], rec["id"], "approved").status_code == 200
    assert _patch_status(client, headers, greenhouse["id"], rec["id"], "applied").status_code == 200
    applied_to_pending = _patch_status(client, headers, greenhouse["id"], rec["id"], "pending")

    headers_b = _register(client, "stage11.invalid.b@example.com", "Stage11 Invalid B")
    greenhouse_b = _create_greenhouse(client, headers_b, "STAGE11-INVALID-B")
    rec_b = _generate_pending(client, headers_b, greenhouse_b["id"])
    assert _patch_status(client, headers_b, greenhouse_b["id"], rec_b["id"], "rejected").status_code == 200
    rejected_to_approved = _patch_status(client, headers_b, greenhouse_b["id"], rec_b["id"], "approved")

    headers_c = _register(client, "stage11.invalid.c@example.com", "Stage11 Invalid C")
    greenhouse_c = _create_greenhouse(client, headers_c, "STAGE11-INVALID-C")
    rec_c = _generate_pending(client, headers_c, greenhouse_c["id"])
    assert _patch_status(client, headers_c, greenhouse_c["id"], rec_c["id"], "expired").status_code == 200
    expired_to_applied = _patch_status(client, headers_c, greenhouse_c["id"], rec_c["id"], "applied")

    assert applied_to_pending.status_code == 409
    assert rejected_to_approved.status_code == 409
    assert expired_to_applied.status_code == 409
    assert applied_to_pending.json()["detail"] == "Invalid recommendation status transition"
