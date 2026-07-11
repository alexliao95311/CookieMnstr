"""upgrade databases created with the legacy schema

Revision ID: 0002
Revises: 0001
Create Date: 2026-07-11

The original 0001 migration changed during early development. Databases that
had already been stamped at 0001 therefore need a forward migration that can
handle both the legacy and current table layouts.
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "0002"
down_revision: Union[str, None] = "0001"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def _columns(table: str) -> dict[str, dict]:
    inspector = sa.inspect(op.get_bind())
    return {column["name"]: column for column in inspector.get_columns(table)}


def upgrade() -> None:
    website_columns = _columns("websites")
    if "current_score" not in website_columns:
        op.add_column("websites", sa.Column("current_score", sa.Integer(), nullable=True))
    if "current_grade" not in website_columns:
        op.add_column("websites", sa.Column("current_grade", sa.String(length=1), nullable=True))
    if "last_scanned_at" not in website_columns:
        op.add_column("websites", sa.Column("last_scanned_at", sa.DateTime(timezone=True), nullable=True))
    if "updated_at" not in website_columns:
        op.add_column("websites", sa.Column("updated_at", sa.DateTime(timezone=True), nullable=True))
        op.execute("UPDATE websites SET updated_at = COALESCE(created_at, CURRENT_TIMESTAMP)")
        op.alter_column("websites", "updated_at", nullable=False)

    scan_columns = _columns("scans")
    if "extension_version" not in scan_columns:
        op.add_column("scans", sa.Column("extension_version", sa.String(length=64), nullable=True))
    if "raw_summary" not in scan_columns:
        op.add_column("scans", sa.Column("raw_summary", sa.JSON(), nullable=True))
        if "cookie_summary" in scan_columns:
            op.execute(
                """
                UPDATE scans SET raw_summary = json_build_object(
                    'cookie_summary', COALESCE(cookie_summary, '{}'::json),
                    'trackers', COALESCE(trackers, '[]'::json),
                    'consent_banner', COALESCE(consent_banner, '{}'::json),
                    'policy_best', CASE WHEN policy_url IS NULL THEN NULL
                        ELSE json_build_object('url', policy_url) END
                )
                """
            )
        else:
            op.execute("UPDATE scans SET raw_summary = '{}'::json WHERE raw_summary IS NULL")
        op.alter_column("scans", "raw_summary", nullable=False)
    if "score" not in scan_columns:
        op.add_column("scans", sa.Column("score", sa.Integer(), nullable=True))
        if "final_score" in scan_columns:
            op.execute("UPDATE scans SET score = final_score")
        else:
            op.execute("UPDATE scans SET score = 0")
        op.alter_column("scans", "score", nullable=False)
    if "created_at" not in scan_columns:
        op.add_column("scans", sa.Column("created_at", sa.DateTime(timezone=True), nullable=True))
        if "scanned_at" in scan_columns:
            op.execute("UPDATE scans SET created_at = scanned_at")
        else:
            op.execute("UPDATE scans SET created_at = CURRENT_TIMESTAMP")
        op.alter_column("scans", "created_at", nullable=False)

    finding_columns = _columns("findings")
    additions = {
        "category": sa.Column("category", sa.String(length=64), nullable=True),
        "severity": sa.Column("severity", sa.String(length=16), nullable=True),
        "title": sa.Column("title", sa.String(length=255), nullable=True),
        "description": sa.Column("description", sa.Text(), nullable=True),
        "points_deducted": sa.Column("points_deducted", sa.Integer(), nullable=True),
        "created_at": sa.Column("created_at", sa.DateTime(timezone=True), nullable=True),
    }
    for name, column in additions.items():
        if name not in finding_columns:
            op.add_column("findings", column)

    op.execute("UPDATE findings SET category = COALESCE(category, 'privacy')")
    op.execute("UPDATE findings SET severity = COALESCE(severity, 'warning')")
    if "explanation" in finding_columns:
        op.execute("UPDATE findings SET title = COALESCE(title, LEFT(explanation, 255))")
        op.execute("UPDATE findings SET description = COALESCE(description, explanation)")
    else:
        op.execute("UPDATE findings SET title = COALESCE(title, rule_id)")
        op.execute("UPDATE findings SET description = COALESCE(description, title)")
    if "points" in finding_columns:
        op.execute("UPDATE findings SET points_deducted = COALESCE(points_deducted, ABS(points))")
    else:
        op.execute("UPDATE findings SET points_deducted = COALESCE(points_deducted, 0)")
    op.execute("UPDATE findings SET created_at = COALESCE(created_at, CURRENT_TIMESTAMP)")
    for name in additions:
        op.alter_column("findings", name, nullable=False)

    # Legacy evidence was text; the current API expects structured JSON.
    finding_columns = _columns("findings")
    if not isinstance(finding_columns["evidence"]["type"], sa.JSON):
        op.alter_column(
            "findings",
            "evidence",
            type_=sa.JSON(),
            postgresql_using="json_build_object('detail', evidence)",
        )

    policy_columns = _columns("policy_versions")
    renames = {
        "url": "policy_url",
        "raw_text_excerpt": "raw_text",
        "structured_data": "structured_analysis",
        "effective_at": "created_at",
    }
    for old_name, new_name in renames.items():
        if old_name in policy_columns and new_name not in policy_columns:
            op.alter_column("policy_versions", old_name, new_column_name=new_name)


def downgrade() -> None:
    # This compatibility migration intentionally preserves upgraded data and
    # columns; reverting to the inconsistent legacy layouts is unsafe.
    pass
