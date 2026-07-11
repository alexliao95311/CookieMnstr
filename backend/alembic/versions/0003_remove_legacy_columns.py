"""remove obsolete columns after the legacy data migration

Revision ID: 0003
Revises: 0002
Create Date: 2026-07-11
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "0003"
down_revision: Union[str, None] = "0002"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def _column_names(table: str) -> set[str]:
    return {column["name"] for column in sa.inspect(op.get_bind()).get_columns(table)}


def upgrade() -> None:
    scan_columns = _column_names("scans")
    for column in (
        "scanned_at",
        "cookie_summary",
        "trackers",
        "consent_banner",
        "policy_url",
        "final_score",
    ):
        if column in scan_columns:
            op.drop_column("scans", column)

    finding_columns = _column_names("findings")
    for column in ("points", "explanation"):
        if column in finding_columns:
            op.drop_column("findings", column)


def downgrade() -> None:
    # The removed values are represented by raw_summary, score, description,
    # and points_deducted. Reintroducing the obsolete layout is unsupported.
    pass
