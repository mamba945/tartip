"""add telegram_username to teachers

Revision ID: 002
Revises: 001
Create Date: 2026-03-21 00:00:00.000000

"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "002"
down_revision: Union[str, None] = "001"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "teachers",
        sa.Column("telegram_username", sa.String(length=100), nullable=True),
    )
    op.create_unique_constraint("uq_teachers_telegram_username", "teachers", ["telegram_username"])


def downgrade() -> None:
    op.drop_constraint("uq_teachers_telegram_username", "teachers", type_="unique")
    op.drop_column("teachers", "telegram_username")
