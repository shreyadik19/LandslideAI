from sqlalchemy import select

from app.database import SessionLocal
from app.models import User

VALID_USER = {
    "full_name": "Test User",
    "email": "test.user@example.com",
    "username": "testuser",
    "password": "StrongPass123",
}


def register(client, **overrides):
    payload = {**VALID_USER, **overrides}
    return client.post("/api/auth/register", json=payload)


def login(client, identifier, password):
    return client.post(
        "/api/auth/login",
        json={"identifier": identifier, "password": password},
    )


def test_register_success_returns_user_without_hash(client):
    response = register(client)

    assert response.status_code == 201
    body = response.json()
    assert body["email"] == VALID_USER["email"]
    assert body["username"] == VALID_USER["username"]
    assert body["role"] == "user"
    assert body["is_active"] is True
    assert "password" not in body
    assert "password_hash" not in body
    assert "id" in body


def test_register_duplicate_email_returns_409(client):
    assert register(client).status_code == 201

    response = register(client, username="anotheruser")

    assert response.status_code == 409
    assert "email" in response.json()["detail"].lower()


def test_register_duplicate_username_returns_409(client):
    assert register(client).status_code == 201

    response = register(client, email="another@example.com")

    assert response.status_code == 409
    assert "username" in response.json()["detail"].lower()


def test_register_rejects_short_password_and_bad_username(client):
    short_password = register(client, password="short")
    bad_username = register(client, username="bad name!")

    assert short_password.status_code == 422
    assert bad_username.status_code == 422


def test_login_success_with_username_and_email(client):
    register(client)

    by_username = login(client, VALID_USER["username"], VALID_USER["password"])
    by_email = login(client, VALID_USER["email"], VALID_USER["password"])

    for response in (by_username, by_email):
        assert response.status_code == 200
        body = response.json()
        assert body["token_type"] == "bearer"
        assert body["access_token"]
        assert body["user"]["username"] == VALID_USER["username"]


def test_login_wrong_password_returns_generic_401(client):
    register(client)

    wrong_password = login(client, VALID_USER["username"], "WrongPassword123")
    unknown_user = login(client, "missinguser", "WrongPassword123")

    assert wrong_password.status_code == 401
    assert unknown_user.status_code == 401
    assert wrong_password.json()["detail"] == unknown_user.json()["detail"]


def test_inactive_user_cannot_login(client):
    register(client)
    with SessionLocal() as db:
        user = db.scalar(select(User).where(User.username == VALID_USER["username"]))
        user.is_active = False
        db.commit()

    response = login(client, VALID_USER["username"], VALID_USER["password"])

    assert response.status_code == 401


def test_me_requires_token(client):
    response = client.get("/api/auth/me")

    assert response.status_code == 401


def test_me_rejects_invalid_token(client):
    response = client.get(
        "/api/auth/me", headers={"Authorization": "Bearer not-a-real-token"}
    )

    assert response.status_code == 401


def test_me_returns_current_user(client):
    register(client)
    token = login(client, VALID_USER["username"], VALID_USER["password"]).json()[
        "access_token"
    ]

    response = client.get(
        "/api/auth/me", headers={"Authorization": f"Bearer {token}"}
    )

    assert response.status_code == 200
    assert response.json()["username"] == VALID_USER["username"]
