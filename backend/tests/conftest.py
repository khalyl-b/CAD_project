import os
import shutil
from pathlib import Path

TEST_DATABASE_PATH = Path(__file__).parent / "test.db"
TEST_UPLOAD_DIRECTORY = Path(__file__).parent / "test-uploads"
os.environ.setdefault("DATABASE_URL", f"sqlite+pysqlite:///{TEST_DATABASE_PATH}")
os.environ["JWT_SECRET"] = "test-secret-that-is-longer-than-thirty-two-characters"
os.environ["JWT_ALGORITHM"] = "HS256"
os.environ["ACCESS_TOKEN_EXPIRE_MINUTES"] = "60"
os.environ["FRONTEND_URL"] = "http://localhost:5173"
os.environ["UPLOAD_DIRECTORY"] = str(TEST_UPLOAD_DIRECTORY)
os.environ["MAX_UPLOAD_SIZE_BYTES"] = str(50 * 1024 * 1024)

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import delete

from app import models  # noqa: F401
from app.db.base import Base
from app.db.session import SessionLocal, engine
from app.main import app
from app.models.design_document import DesignDocument
from app.models.issue import Issue
from app.models.model_file import ModelFile
from app.models.project import Project
from app.models.share_link import ShareLink
from app.models.user import User


@pytest.fixture(scope="session", autouse=True)
def database_schema():
    TEST_UPLOAD_DIRECTORY.mkdir(parents=True, exist_ok=True)
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)
    engine.dispose()
    if os.environ["DATABASE_URL"].startswith("sqlite"):
        TEST_DATABASE_PATH.unlink(missing_ok=True)
    shutil.rmtree(TEST_UPLOAD_DIRECTORY, ignore_errors=True)


@pytest.fixture(autouse=True)
def clean_database():
    with SessionLocal() as session:
        session.execute(delete(ShareLink))
        session.execute(delete(DesignDocument))
        session.execute(delete(Issue))
        session.execute(delete(ModelFile))
        session.execute(delete(Project))
        session.execute(delete(User))
        session.commit()

    shutil.rmtree(TEST_UPLOAD_DIRECTORY, ignore_errors=True)
    TEST_UPLOAD_DIRECTORY.mkdir(parents=True, exist_ok=True)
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
