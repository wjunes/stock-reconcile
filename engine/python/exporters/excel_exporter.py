"""
StockReconcile Engine — Excel Exporter

Generates the output Excel file containing the inventory differences.

Output columns (configurable):
    - SKU / product key
    - Description
    - Previous quantity
    - Current quantity
    - Difference
    - Difference type

Stage 1: Interface defined, implementation pending (Stage 2).
"""

from __future__ import annotations

from ..comparison.comparator import DiffRecord
from ..utils.logger import get_logger

logger = get_logger(__name__)


class ExcelExporter:
    """
    Exports a list of DiffRecord objects to an Excel file.

    Configuration keys used:
        output.fileNameTemplate   — filename template
        output.includeUnchanged   — include unchanged rows
    """

    def __init__(self, config: dict) -> None:
        self.config = config

    def export(self, differences: list[DiffRecord], output_path: str) -> None:
        """
        Write *differences* to an Excel file at *output_path*.

        Raises:
            IOError: if the file cannot be written.

        TODO (Stage 2): implement using openpyxl with formatted output.
        """
        logger.info(f"Exporting {len(differences)} differences to: {output_path}")
        raise NotImplementedError("ExcelExporter.export() will be implemented in Stage 2")
