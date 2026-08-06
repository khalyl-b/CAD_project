"""add project units

Revision ID: 20260806_0004
Revises: 20260806_0003
Create Date: 2026-08-06
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "20260806_0004"
down_revision: str | None = "20260806_0003"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    with op.batch_alter_table("projects") as batch_op:
        batch_op.add_column(
            sa.Column(
                "model_unit",
                sa.String(length=30),
                server_default="millimetres",
                nullable=False,
            )
        )
        batch_op.add_column(
            sa.Column(
                "unit_scale_to_metres",
                sa.Float(),
                server_default="0.001",
                nullable=False,
            )
        )
        batch_op.create_check_constraint(
            "ck_projects_model_unit",
            "model_unit IN ('millimetres', 'centimetres', 'metres', 'inches')",
        )


def downgrade() -> None:
    with op.batch_alter_table("projects") as batch_op:
        batch_op.drop_constraint("ck_projects_model_unit", type_="check")
        batch_op.drop_column("unit_scale_to_metres")
        batch_op.drop_column("model_unit")
