"""Entrypoint Vercel: menyajikan aplikasi FastAPI dari backend/main.py."""
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent / "backend"
# Modul di backend/ saling mengimpor tanpa prefiks paket (mis. `from benchmark import ...`).
sys.path.insert(0, str(BACKEND_DIR))

from main import app  # noqa: E402,F401
