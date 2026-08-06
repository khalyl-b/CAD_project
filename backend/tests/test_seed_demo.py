from pathlib import Path

from sqlalchemy import func, select

from app.db.session import SessionLocal
from app.models.issue import Issue
from app.models.model_file import ModelFile
from app.models.project import Project
from app.models.share_link import ShareLink
from app.models.user import User
from app.scripts.seed_demo import DEMO_PROJECT_NAME, seed_demo

DEMO_TOKEN = "demo-share-token-that-is-long-enough-1234567890"


def test_seed_demo_creates_portfolio_content():
    email, token = seed_demo(
        email="demo@example.com",
        password="StrongDemoPassword123!",
        display_name="Demo Engineer",
        share_token=DEMO_TOKEN,
        reset=False,
    )

    assert email == "demo@example.com"
    assert token == DEMO_TOKEN

    with SessionLocal() as db:
        user = db.scalar(select(User).where(User.email == email))
        project = db.scalar(select(Project).where(Project.name == DEMO_PROJECT_NAME))
        model = db.scalar(select(ModelFile).where(ModelFile.project_id == project.id))

        assert user is not None
        assert project is not None
        assert model is not None
        assert Path(model.file_path).is_file()
        assert db.scalar(select(func.count()).select_from(Issue)) == 3
        assert db.scalar(select(func.count()).select_from(ShareLink)) == 1
        assert db.scalar(
            select(func.count()).select_from(Issue).where(Issue.status == "resolved")
        ) == 1


def test_seed_demo_is_idempotent():
    arguments = {
        "email": "demo@example.com",
        "password": "StrongDemoPassword123!",
        "display_name": "Demo Engineer",
        "share_token": DEMO_TOKEN,
        "reset": False,
    }

    seed_demo(**arguments)
    seed_demo(**arguments)

    with SessionLocal() as db:
        assert db.scalar(select(func.count()).select_from(User)) == 1
        assert db.scalar(select(func.count()).select_from(Project)) == 1
        assert db.scalar(select(func.count()).select_from(ModelFile)) == 1
        assert db.scalar(select(func.count()).select_from(Issue)) == 3
        assert db.scalar(select(func.count()).select_from(ShareLink)) == 1
