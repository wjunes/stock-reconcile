"""
StockReconcile Engine — Comparator

Compares two normalised inventory datasets and returns the differences.

Difference types (to be extended in future stages):
    - QUANTITY_CHANGED   : same SKU, different quantity
    - NEW_PRODUCT        : SKU in current but not in previous
    - REMOVED_PRODUCT    : SKU in previous but not in current
    - UNCHANGED          : same SKU, same quantity (optionally included)

Stage 1: Interface defined, implementation pending (Stage 2).
"""

from __future__ import annotations

from dataclasses import dataclass, field
from enum import Enum
from typing import Any

from ..utils.logger import get_logger

logger = get_logger(__name__)


class DiffType(str, Enum):
    QUANTITY_CHANGED  = "QUANTITY_CHANGED"
    NEW_PRODUCT       = "NEW_PRODUCT"
    REMOVED_PRODUCT   = "REMOVED_PRODUCT"
    UNCHANGED         = "UNCHANGED"


@dataclass
class DiffRecord:
    """Represents a single difference between the two inventories."""
    key:              str
    diff_type:        DiffType
    previous_qty:     Any  = None
    current_qty:      Any  = None
    description:      str  = ""
    extra:            dict = field(default_factory=dict)


class Comparator:
    """
    Compares two lists of inventory records.

    Configuration keys used:
        comparison.includeUnchanged — whether to include unchanged rows in output
    """

    def __init__(self, config: dict) -> None:
        self.config           = config
        self.include_unchanged = config.get("includeUnchanged", False)

    def compare(
        self,
        previous: list[dict[str, Any]],
        current:  list[dict[str, Any]],
    ) -> list[DiffRecord]:
        """
        Compare *previous* and *current* inventory lists.

        Returns:
            Ordered list of DiffRecord objects.

        TODO (Stage 2): implement full comparison logic.
        """
        logger.info(
            f"Comparing {len(previous)} previous vs {len(current)} current records"
        )
        raise NotImplementedError("Comparator.compare() will be implemented in Stage 2")
