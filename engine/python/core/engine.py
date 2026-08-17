"""
StockReconcile Engine — Core Orchestrator

This module is the entry point for the Python processing engine.
It receives a comparison request (via stdin JSON or CLI args in Stage 2),
orchestrates the reader → comparison → export pipeline, and reports
progress back to Electron via stdout JSON messages.

Architecture:
    Electron IPC
        ↓
    ProcessingService (Node.js)
        ↓ spawns
    engine.py  ← YOU ARE HERE
        ↓
    ExcelReader → ComparisonEngine → ExcelExporter

Communication protocol (stdout, one JSON object per line):
    {"type": "progress", "percent": 0-100, "message": "..."}
    {"type": "complete", "outputPath": "...", "stats": {...}}
    {"type": "error",    "code": "ERROR_CODE", "detail": "..."}

Stage 1: Scaffold only — no live processing yet.
Stage 2: Wire up the full pipeline.
"""

from __future__ import annotations

import json
import sys
from dataclasses import dataclass
from typing import Optional

from ..readers.excel_reader import ExcelReader
from ..comparison.comparator import Comparator
from ..exporters.excel_exporter import ExcelExporter
from ..utils.logger import get_logger

logger = get_logger(__name__)


@dataclass
class ComparisonRequest:
    """Parameters for a comparison job, passed from Electron."""
    previous_path: str
    current_path: str
    output_path: str
    config: dict


class Engine:
    """
    Orchestrates a full inventory comparison job.
    Reports progress via the emit_* helpers.
    """

    def __init__(self, request: ComparisonRequest) -> None:
        self.request = request

    def run(self) -> None:
        """Execute the comparison pipeline."""
        try:
            self._emit_progress(5, "Leyendo inventario anterior...")
            reader = ExcelReader(self.request.config)
            previous_data = reader.read(self.request.previous_path)

            self._emit_progress(35, "Leyendo inventario actual...")
            current_data = reader.read(self.request.current_path)

            self._emit_progress(55, "Comparando inventarios...")
            comparator = Comparator(self.request.config)
            differences = comparator.compare(previous_data, current_data)

            self._emit_progress(80, "Generando archivo de diferencias...")
            exporter = ExcelExporter(self.request.config)
            exporter.export(differences, self.request.output_path)

            stats = {
                "totalPrevious": len(previous_data),
                "totalCurrent":  len(current_data),
                "differences":   len(differences),
            }

            self._emit_progress(100, "Completado.")
            self._emit_complete(self.request.output_path, stats)

        except Exception as exc:  # pylint: disable=broad-except
            logger.exception("Engine error")
            self._emit_error("PROCESSING_ERROR", str(exc))

    # ── IPC Communication ────────────────────────────────────────────────────

    @staticmethod
    def _emit(payload: dict) -> None:
        """Write a single-line JSON message to stdout for Electron to read."""
        print(json.dumps(payload, ensure_ascii=False), flush=True)

    def _emit_progress(self, percent: int, message: str) -> None:
        self._emit({"type": "progress", "percent": percent, "message": message})

    def _emit_complete(self, output_path: str, stats: dict) -> None:
        self._emit({"type": "complete", "outputPath": output_path, "stats": stats})

    def _emit_error(self, code: str, detail: str) -> None:
        self._emit({"type": "error", "code": code, "detail": detail})


# ── CLI entry point ───────────────────────────────────────────────────────────

def main() -> None:
    """
    Read a JSON-encoded ComparisonRequest from stdin and run the engine.
    Called by the Node.js ProcessingService via child_process.spawn.
    """
    try:
        raw   = sys.stdin.read()
        data  = json.loads(raw)
        req   = ComparisonRequest(**data)
        Engine(req).run()
    except json.JSONDecodeError as exc:
        print(json.dumps({"type": "error", "code": "INVALID_ARGUMENT", "detail": str(exc)}))
        sys.exit(1)
    except Exception as exc:  # pylint: disable=broad-except
        print(json.dumps({"type": "error", "code": "UNKNOWN_ERROR", "detail": str(exc)}))
        sys.exit(1)


if __name__ == "__main__":
    main()
