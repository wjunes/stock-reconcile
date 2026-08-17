"""
StockReconcile Engine — Excel Reader

Reads an inventory Excel file and returns a normalised list of records.
Column mapping is driven entirely by configuration — no column names
are hardcoded here.

Stage 1: Interface defined, implementation pending (Stage 2).
"""

from __future__ import annotations

from typing import Any
from ..utils.logger import get_logger

logger = get_logger(__name__)


class ExcelReader:
    """
    Reads inventory data from an Excel file.

    Configuration keys used:
        comparison.columns.key         — product identifier column header
        comparison.columns.quantity    — quantity column header
        comparison.columns.description — description column header
        comparison.worksheet           — sheet name or index (None = first sheet)
        comparison.ignoreCase          — normalise header case
        comparison.trimWhitespace      — strip cell whitespace
    """

    def __init__(self, config: dict) -> None:
        self.config = config
        self._col_key   = config.get("columns", {}).get("key", "SKU")
        self._col_qty   = config.get("columns", {}).get("quantity", "Cantidad")
        self._col_desc  = config.get("columns", {}).get("description", "Descripcion")
        self._worksheet = config.get("worksheet")

    def read(self, file_path: str) -> list[dict[str, Any]]:
        """
        Read inventory records from *file_path*.

        Returns:
            List of dicts, each representing one inventory row.
            Keys: 'key', 'quantity', 'description', plus any extra columns.

        Raises:
            FileNotFoundError: if *file_path* does not exist.
            ValueError: if required columns are missing.

        TODO (Stage 2): implement using openpyxl for streaming large files.
        """
        logger.info(f"Reading file: {file_path}")
        # Stage 2 implementation placeholder
        raise NotImplementedError("ExcelReader.read() will be implemented in Stage 2")
