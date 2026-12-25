import os
from pathlib import Path

os.environ["DATABASE_URL"] = "sqlite:///./test_landslideai.db"
os.environ["SECRET_KEY"] = "test-only-secret-key-not-for-production"
os.environ["ACCESS_TOKEN_EXPIRE_MINUTES"] = "30"

import pytest
from fastapi.testclient import TestClient

import app.models  # noqa: F401  (register all models)
from app.database import Base, engine
from app.main import app

TEST_DB_PATH = Path(__file__).resolve().parent.parent / "test_landslideai.db"


@pytest.fixture(autouse=True)
def reset_database():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)
    engine.dispose()
    if TEST_DB_PATH.exists():
        try:
            TEST_DB_PATH.unlink()
        except OSError:
            pass


@pytest.fixture
def client():
    with TestClient(app) as test_client:
        yield test_client
