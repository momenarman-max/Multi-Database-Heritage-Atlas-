"""Stable identifiers and fictional catalogue entries for the classroom demonstration."""
import json
from pathlib import Path
from uuid import UUID

KINDS = "city site guide guesthouse tour visitor booking event review".split()


def uid(kind, number):
    return str(UUID(int=(KINDS.index(kind) + 1) * 10**6 + number))


CITIES = ["الخليل", "بيت لحم", "نابلس", "القدس"]
_snapshot = json.loads((Path(__file__).resolve().parents[2] / "hosted-site" / "catalog.json").read_text(encoding="utf-8-sig"))
SITES = _snapshot["catalog"]["sites"]
NEAR = _snapshot["near"]
GUIDES = [("ريم", [1, 2]), ("سليم", [1, 2, 3, 9]), ("ليلى", [4, 5, 6]), ("أمير", [7, 8, 10, 11, 12]), ("سلمى", [13, 14, 15, 16])]
HOUSES = [("دار الساحة", 1), ("بيت الرواق", 2), ("دار النجمة", 5), ("نُزل الخان", 8), ("دار الياسمين", 14)]
VISITORS = [("نور", ["عمارة"]), ("رنا", ["عمارة", "حرف"]), ("آدم", ["حرف"])]


def catalog():
    # Keep the same public records and stable booking IDs as the hosted worker.
    for collection in ("sites", "guides", "guesthouses", "tours"):
        for record in _snapshot["catalog"][collection]:
            yield collection, record.copy()
