"""
StockReconcile Engine — Logger Utility

Configures Python's standard logging for the engine.
Log messages go to stderr so they don't interfere with the
stdout JSON protocol used to communicate with Electron.
"""

from __future__ import annotations

import logging
import sys


def get_logger(name: str) -> logging.Logger:
    """
    Returns a configured logger for *name*.
    All engine loggers write to stderr at INFO level by default.
    """
    logger = logging.getLogger(name)

    if not logger.handlers:
        handler = logging.StreamHandler(sys.stderr)
        handler.setFormatter(
            logging.Formatter(
                fmt="[%(asctime)s] [%(levelname)s] %(name)s — %(message)s",
                datefmt="%Y-%m-%d %H:%M:%S",
            )
        )
        logger.addHandler(handler)
        logger.setLevel(logging.INFO)
        logger.propagate = False

    return logger
