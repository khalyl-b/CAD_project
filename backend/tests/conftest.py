import os
from pathlib import Path

TEST_DATABASE_PATH = Path(__file__).parent / "test.db"
os.environ["DATABASE_URL"] = f"sqlite+pysqlite:///{TEST_DATABASE_PATH}"
os.environ["JWT_SECRET"] = "test-secret-that-is-longer-than-thirty-two-characters"
os.environ["JWT_ALGORITHM"] = "HS256"
os.environ["ACCESS_TOKEN_EXPIRE_MINUTES"] = "60"
os.environ["FRONTEND_URL"] = "http://localhost:5173"

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import delete

from app.db.base import Base
from app.db.session import SessionLocal, engine
from app.main import app
from app.models.user import User


@pytest.fixture(scope="session", autouse=True)
def database_schema():
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)
    engine.dispose()
    TEST_DATABASE_PATH.unlink(missing_ok=True)


@pytest.fixture(autouse=True)
def clean_database():
    with SessionLocal() as session:
        session.execute(delete(User))
        session.commit()
    yield


@pytest.fixture
def client() -> TestClient:
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture
def registration_payload() -> dict[str, str]:
    return {
        "email": "engineer@example.com",
        "display_name": "Test Engineer",
        "password": "StrongPassword123!",
    }
