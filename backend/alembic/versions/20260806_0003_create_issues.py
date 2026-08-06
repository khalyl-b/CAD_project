"""create issues

Revision ID: 20260806_0003
Revises: 20260806_0002
Create Date: 2026-08-06
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "20260806_0003"
down_revision: str | None = "20260806_0002"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    camera_json = sa.JSON().with_variant(postgresql.JSONB(), "postgresql")
    op.create_table(
        "issues",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("project_id", sa.Uuid(), nullable=False),
        sa.Column("model_file_id", sa.Uuid(), nullable=False),
        sa.Column("author_id", sa.Uuid(), nullable=False),
        sa.Column("title", sa.String(length=220), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("status", sa.String(length=30), nullable=False),
        sa.Column("priority", sa.String(length=30), nullable=False),
        sa.Column("component_path", sa.String(length=1200), nullable=True),
        sa.Column("component_name", sa.String(length=255), nullable=True),
        sa.Column("position_x", sa.Float(), nullable=False),
        sa.Column("position_y", sa.Float(), nullable=False),
        sa.Column("position_z", sa.Float(), nullable=False),
        sa.Column("normal_x", sa.Float(), nullable=True),
        sa.Column("normal_y", sa.Float(), nullable=True),
        sa.Column("normal_z", sa.Float(), nullable=True),
        sa.Column("camera_position", camera_json, nullable=True),
        sa.Column("camera_target", camera_json, nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column("resolved_at", sa.DateTime(timezone=True), nullable=True),
        sa.CheckConstraint(
            "priority IN ('low', 'medium', 'high', 'critical')",
            name="ck_issues_priority",
        ),
        sa.CheckConstraint(
            "status IN ('open', 'in_review', 'resolved')",
            name="ck_issues_status",
        ),
        sa.ForeignKeyConstraint(["author_id"], ["users.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(
            ["model_file_id"], ["model_files.id"], ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(["project_id"], ["projects.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_issues_author_id"), "issues", ["author_id"], unique=False)
    op.create_index(
        op.f("ix_issues_model_file_id"), "issues", ["model_file_id"], unique=False
    )
    op.create_index(op.f("ix_issues_project_id"), "issues", ["project_id"], unique=False)


def downgrade() -> None:
    op.drop_index(op.f("ix_issues_project_id"), table_name="issues")
    op.drop_index(op.f("ix_issues_model_file_id"), table_name="issues")
    op.drop_index(op.f("ix_issues_author_id"), table_name="issues")
    op.drop_table("issues")
