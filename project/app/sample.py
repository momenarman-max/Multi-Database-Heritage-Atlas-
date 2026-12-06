"""Stable identifiers and fictional catalogue entries for the classroom demonstration."""
import json
from pathlib import Path
from uuid import UUID

KINDS = "city site guide guesthouse tour visitor booking event review".split()


def uid(kind, number):
    return str(UUID(int=(KINDS.index(kind) + 1) * 10**6 + number))


CITIES = ["الخليل", "بيت لحم", "نابلس"]
_snapshot = json.loads((Path(__file__).resolve().parents[2] / "hosted-site" / "catalog.json").read_text(encoding="utf-8-sig"))
SITES = _snapshot["catalog"]["sites"]
NEAR = _snapshot["near"]
GUIDES = [("ريم", [1, 2]), ("سليم", [1, 2, 3, 9]), ("ليلى", [4, 5, 6]), ("أمير", [7, 8, 10, 11, 12])]
# Stable tour number, site number, guide number and price from the published catalogue.
TOURS = [
    (1, 1, 1, 45),
    (2, 1, 2, 50),
    (3, 2, 1, 55),
    (4, 4, 3, 60),
    (5, 6, 3, 65),
    (6, 7, 4, 70),
    (7, 9, 2, 75),
    (10, 10, 4, 75),
    (11, 11, 4, 75),
    (12, 12, 4, 75),
]
HOUSES = [("دار الساحة", 1), ("بيت الرواق", 2), ("دار النجمة", 5), ("نُزل الخان", 8)]
VISITORS = [("نور", ["عمارة"]), ("رنا", ["عمارة", "حرف"]), ("آدم", ["حرف"])]


def catalog():
    def photo(label):
        return [{"caption_ar": label, "kind": "وصف صورة مقترحة"}]
    for site in SITES:
        yield "sites", site.copy()
    for i, (name, _) in enumerate(GUIDES, 1):
        yield "guides", dict(_id=uid("guide", i), name_ar=name, languages=["ar", "en"],
                             services=["جولات مشي"], description_ar="مرشد محلي تجريبي",
                             photo_metadata=photo("صورة تعريفية للمرشد"))
    for i, (name, site) in enumerate(HOUSES, 1):
        yield "guesthouses", dict(_id=uid("guesthouse", i), name_ar=name, site_id=uid("site", site),
                                  rooms=["غرفة مزدوجة"], amenities=["إفطار", "إنترنت"],
                                  description_ar="بيت ضيافة تجريبي قريب من مسار الزيارة",
                                  photo_metadata=photo("فناء البيت"))
    for i, site, guide, price in TOURS:
        yield "tours", dict(_id=uid("tour", i), name_ar=f"مسار {SITES[site-1]['name_ar']} مع {GUIDES[guide-1][0]}",
                            site_ids=[uid("site", site)], guide_id=uid("guide", guide),
                            price_ils=price, languages=["ar", "en"])
