import uuid
from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import CheckConstraint, DateTime, Float, ForeignKey, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base

if TYPE_CHECKING:
    from app.models.design_document import DesignDocument
    from app.models.issue import Issue
    from app.models.model_file import ModelFile
    from app.models.share_link import ShareLink
    from app.models.user import User


class Project(Base):
    __tablename__ = "projects"
    __table_args__ = (
        CheckConstraint(
            "model_unit IN ('millimetres', 'centimetres', 'metres', 'inches')",
            name="ck_projects_model_unit",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    owner_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    model_unit: Mapped[str] = mapped_column(
        String(30),
        nullable=False,
        default="millimetres",
        server_default="millimetres",
    )
    unit_scale_to_metres: Mapped[float] = mapped_column(
        Float,
        nullable=False,
        default=0.001,
        server_default="0.001",
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    owner: Mapped["User"] = relationship(back_populates="projects")
    model_files: Mapped[list["ModelFile"]] = relationship(
        back_populates="project",
        cascade="all, delete-orphan",
        passive_deletes=True,
        order_by="ModelFile.version_number",
    )
    issues: Mapped[list["Issue"]] = relationship(
        back_populates="project",
        cascade="all, delete-orphan",
        passive_deletes=True,
        order_by="Issue.created_at",
    )
    share_links: Mapped[list["ShareLink"]] = relationship(
        back_populates="project",
        cascade="all, delete-orphan",
        passive_deletes=True,
        order_by="ShareLink.created_at",
    )
    design_document: Mapped["DesignDocument | None"] = relationship(
        back_populates="project",
        cascade="all, delete-orphan",
        passive_deletes=True,
        uselist=False,
    )

    @property
    def model(self) -> "ModelFile | None":
        return self.model_files[-1] if self.model_files else None

    @property
    def issue_count(self) -> int:
        return len(self.issues)
