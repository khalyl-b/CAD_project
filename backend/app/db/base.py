from sqlalchemy.orm import DeclarativeBase


class Base(DeclarativeBase):
    pass


# Import mapped classes so Alembic can discover Base.metadata.
from app.models.user import User  # noqa: E402,F401
