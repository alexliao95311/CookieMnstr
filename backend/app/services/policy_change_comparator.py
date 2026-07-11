"""Compare consecutive structured policy analyses for meaningful changes."""

from app.schemas.policy_history import PolicyChangeType, PolicyFieldChange

WATCHED_FIELDS: dict[str, tuple[str, PolicyChangeType | None, PolicyChangeType | None]] = {
    "data_usage.ai_or_model_training": (
        "AI or model training",
        "ai_training_added",
        "field_removed",
    ),
    "data_usage.advertising": (
        "Advertising usage",
        "field_changed",
        "field_removed",
    ),
    "data_sharing.advertisers": (
        "Advertising sharing",
        "advertising_sharing_added",
        "field_removed",
    ),
    "data_sharing.sale_of_data": (
        "Sale of data",
        "sharing_category_added",
        "field_removed",
    ),
    "user_rights.deletion": (
        "Deletion right",
        "field_changed",
        "deletion_right_removed",
    ),
    "other.retention_period_clarity": (
        "Retention period clarity",
        "retention_wording_changed",
        "field_changed",
    ),
}

COLLECTED_PREFIX = "data_collected."
SHARING_PREFIX = "data_sharing."


def _get_nested(data: dict, path: str) -> dict | None:
    current: object = data
    for part in path.split("."):
        if not isinstance(current, dict):
            return None
        current = current.get(part)
    return current if isinstance(current, dict) else None


def _claim_value(claim: dict | None) -> str:
    if not claim:
        return "not_mentioned"
    return str(claim.get("value", "not_mentioned"))


def _claim_evidence(claim: dict | None) -> str:
    if not claim:
        return ""
    return str(claim.get("evidence", "")).strip()


def _is_disclosed(value: str) -> bool:
    return value in {"true", "false"}


def _is_absent(value: str) -> bool:
    return value in {"not_mentioned", "unclear"}


def compare_structured_policies(previous: dict, current: dict) -> list[PolicyFieldChange]:
    changes: list[PolicyFieldChange] = []

    for field_path, (label, added_type, removed_type) in WATCHED_FIELDS.items():
        old_claim = _get_nested(previous, field_path)
        new_claim = _get_nested(current, field_path)
        old_value = _claim_value(old_claim)
        new_value = _claim_value(new_claim)

        if old_value == new_value and _claim_evidence(old_claim) == _claim_evidence(new_claim):
            continue

        if field_path == "other.retention_period_clarity" and (
            old_value != new_value or _claim_evidence(old_claim) != _claim_evidence(new_claim)
        ):
            changes.append(
                PolicyFieldChange(
                    change_type="retention_wording_changed",
                    title="Retention wording changed",
                    description=(
                        f"{label} changed from {old_value} to {new_value}. "
                        "This comparison uses structured policy fields, not raw text diffing."
                    ),
                    field_path=field_path,
                    previous_value=old_value,
                    new_value=new_value,
                )
            )
            continue

        if _is_absent(old_value) and new_value == "true" and added_type:
            changes.append(
                PolicyFieldChange(
                    change_type=added_type,
                    title=f"{label} added",
                    description=f"The newer policy version discloses {label.lower()} where the prior version did not.",
                    field_path=field_path,
                    previous_value=old_value,
                    new_value=new_value,
                )
            )
            continue

        if old_value == "true" and _is_absent(new_value) and removed_type:
            changes.append(
                PolicyFieldChange(
                    change_type=removed_type,
                    title=f"{label} removed or no longer clear",
                    description=f"The newer policy version no longer clearly identifies {label.lower()}.",
                    field_path=field_path,
                    previous_value=old_value,
                    new_value=new_value,
                )
            )
            continue

        if old_value != new_value:
            changes.append(
                PolicyFieldChange(
                    change_type="field_changed",
                    title=f"{label} changed",
                    description=f"{label} changed from {old_value} to {new_value}.",
                    field_path=field_path,
                    previous_value=old_value,
                    new_value=new_value,
                )
            )

    changes.extend(_compare_collection_fields(previous, current, COLLECTED_PREFIX, "collected_data_category_added"))
    changes.extend(_compare_collection_fields(previous, current, SHARING_PREFIX, "sharing_category_added"))
    return changes


def _compare_collection_fields(
    previous: dict,
    current: dict,
    prefix: str,
    added_type: PolicyChangeType,
) -> list[PolicyFieldChange]:
    section_key = prefix.rstrip(".")
    old_section = previous.get(section_key, {})
    new_section = current.get(section_key, {})
    if not isinstance(old_section, dict) or not isinstance(new_section, dict):
        return []

    changes: list[PolicyFieldChange] = []
    for field_name, new_claim in new_section.items():
        if not isinstance(new_claim, dict):
            continue
        old_claim = old_section.get(field_name, {})
        old_value = _claim_value(old_claim if isinstance(old_claim, dict) else None)
        new_value = _claim_value(new_claim)
        field_path = f"{section_key}.{field_name}"
        if field_path in WATCHED_FIELDS:
            continue
        if _is_absent(old_value) and new_value == "true":
            label = field_name.replace("_", " ")
            changes.append(
                PolicyFieldChange(
                    change_type=added_type,
                    title=f"New {prefix.replace('_', ' ').strip()} category: {label}",
                    description=f"The newer policy version adds a disclosed {label} category.",
                    field_path=field_path,
                    previous_value=old_value,
                    new_value=new_value,
                )
            )
    return changes


def has_meaningful_changes(changes: list[PolicyFieldChange]) -> bool:
    return len(changes) > 0
