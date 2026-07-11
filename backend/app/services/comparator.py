"""Backward-compatible exports for older imports."""

from app.services.comparison_engine import (
    ObservedBehavior,
    ComparisonWarning,
    behavior_from_scan,
    compare_policy_to_behavior,
)

__all__ = [
    "ObservedBehavior",
    "ComparisonWarning",
    "behavior_from_scan",
    "compare_policy_to_behavior",
]
