import uuid
from datetime import datetime, timezone
from typing import TYPE_CHECKING, Any

from sqlalchemy import CheckConstraint, DateTime, Float, ForeignKey, JSON, String, Text, func
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base

if TYPE_CHECKING:
    from app.models.model_file import ModelFile
    from app.models.project import Project
    from app.models.user import User


JSON_VALUE = JSON().with_variant(JSONB, "postgresql")


class Issue(Base):
    __tablename__ = "issues"
    __table_args__ = (
        CheckConstraint(
            "status IN ('open', 'in_review', 'resolved')",
            name="ck_issues_status",
        ),
        CheckConstraint(
            "priority IN ('low', 'medium', 'high', 'critical')",
            name="ck_issues_priority",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    project_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("projects.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    model_file_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("model_files.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    author_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    title: Mapped[str] = mapped_column(String(220), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    status: Mapped[str] = mapped_column(String(30), default="open", nullable=False)
    priority: Mapped[str] = mapped_column(String(30), default="medium", nullable=False)
    component_path: Mapped[str | None] = mapped_column(String(1200), nullable=True)
    component_name: Mapped[str | None] = mapped_column(String(255), nullable=True)
    position_x: Mapped[float] = mapped_column(Float, nullable=False)
    position_y: Mapped[float] = mapped_column(Float, nullable=False)
    position_z: Mapped[float] = mapped_column(Float, nullable=False)
    normal_x: Mapped[float | None] = mapped_column(Float, nullable=True)
    normal_y: Mapped[float | None] = mapped_column(Float, nullable=True)
    normal_z: Mapped[float | None] = mapped_column(Float, nullable=True)
    camera_position: Mapped[list[float] | None] = mapped_column(JSON_VALUE, nullable=True)
    camera_target: Mapped[list[float] | None] = mapped_column(JSON_VALUE, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        server_default=func.now(),
        nullable=False,
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )
    resolved_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    project: Mapped["Project"] = relationship(back_populates="issues")
    model_file: Mapped["ModelFile"] = relationship(back_populates="issues")
    author: Mapped["User"] = relationship(back_populates="authored_issues")

    @property
    def position(self) -> dict[str, float]:
        return {"x": self.position_x, "y": self.position_y, "z": self.position_z}

    @property
    def normal(self) -> dict[str, float] | None:
        if self.normal_x is None or self.normal_y is None or self.normal_z is None:
            return None
        return {"x": self.normal_x, "y": self.normal_y, "z": self.normal_z}

    @property
    def camera(self) -> dict[str, Any] | None:
        if self.camera_position is None or self.camera_target is None:
            return None
        return {
            "position": self.camera_position,
            "target": self.camera_target,
        }
