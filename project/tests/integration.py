"""Run against a seeded classroom database. Fixtures are removed after each test."""
import json
import sys
import unittest
from pathlib import Path
from uuid import uuid4
from unittest.mock import patch

from psycopg import errors
from redis import Redis
from pymongo import MongoClient
from pymongo.errors import ServerSelectionTimeoutError

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "app"))
import service
import stores
from audit import audit
from seed import seed, seed_catalog
from sample import SITES, uid

SITE = uid("site", 1)


class Integration(unittest.TestCase):
    def visitor(self):
        key = service.register("Test visitor", f"{uuid4()}@example.invalid", ["test"], ["ar"])
        self.addCleanup(self.remove_visitor, key)
        return key

    @staticmethod
    def remove_visitor(key):
        with stores.sql() as c:
            for table in ("reviews","visit_events"):
                c.execute(f"DELETE FROM {table} WHERE booking_id IN (SELECT id FROM bookings WHERE visitor_id=%s)", (key,))
            c.execute("DELETE FROM bookings WHERE visitor_id=%s", (key,))
            c.execute("DELETE FROM visitors WHERE id=%s", (key,))
        stores.cypher("MATCH (v:Visitor {id:$id}) DETACH DELETE v", id=key)
        stores.invalidate(SITE)

    def test_page_and_invalidation(self):
        stores.invalidate(SITE)
        first = service.site(SITE)
        self.assertEqual(first["cache_status"], "miss")
        self.assertEqual(len(first["MongoDB"]["tours"]), 2)
        self.assertEqual(len(first["Neo4j"]["nearby"]), 2)
        self.assertEqual(len(first["PostgreSQL"]["reviews"]), 3)
        self.assertEqual(service.site(SITE)["cache_status"], "hit")
        original = first["MongoDB"]["site"]["description_ar"]
        self.addCleanup(service.edit_site, SITE, original)
        service.edit_site(SITE, "وصف مؤقت للاختبار")
        fresh = service.site(SITE)
        self.assertEqual((fresh["cache_status"],fresh["MongoDB"]["site"]["description_ar"]), ("miss","وصف مؤقت للاختبار"))

    def test_booking_lifecycle(self):
        # The seeded site has three visits and ratings of 5, 4 and 3.
        def assert_stats(page, visits, mean_rating):
            stats = page["PostgreSQL"]["stats"]
            self.assertEqual(stats["visits"], visits)
            self.assertEqual(stats["mean_rating"], mean_rating)

        assert_stats(service.site(SITE), 3, 4.00)
        v = self.visitor()
        b = service.request(v, "tours", uid("tour",1))
        with self.assertRaises(ValueError):
            service.review(b,4,"Too early")
        with self.assertRaises(ValueError):
            service.transition(b,"completed")
        service.transition(b,"confirmed")
        assert_stats(service.site(SITE), 3, 4.00)
        service.transition(b,"completed")
        page = service.site(SITE)
        self.assertEqual(page["cache_status"], "miss")
        assert_stats(page, 4, 4.00)
        with self.assertRaises(ValueError):
            service.transition(b,"completed")
        with self.assertRaises(errors.CheckViolation):
            service.review(b,9,"Invalid rating")
        service.review(b,5,"Integration check")
        page = service.site(SITE)
        self.assertEqual(page["cache_status"], "miss")
        assert_stats(page, 4, 4.25)
        with self.assertRaises(errors.UniqueViolation):
            service.review(b,4,"Duplicate")
        stores.invalidate(SITE)
        assert_stats(service.site(SITE), 4, 4.25)
        self.assertEqual(service.sync()["visits_projected"],0)
        self.assertEqual(audit()["references"],"ok")

    def test_cancel_stay_and_invalid_offer(self):
        v = self.visitor()
        with self.assertRaises(ValueError):
            service.request(v,"guesthouses",str(uuid4()))
        b = service.request(v,"guesthouses",uid("guesthouse",1))
        service.transition(b,"cancelled")
        with self.assertRaisesRegex(ValueError, "^Booking cannot transition to completed$"):
            service.transition(b,"completed")
        with self.assertRaisesRegex(ValueError, "^Complete the visit before reviewing$"):
            service.review(b,3,"Cancelled")
        with stores.sql() as c:
            result = c.execute("""
                SELECT status,
                       (SELECT count(*) FROM visit_events WHERE booking_id = bookings.id) AS visits,
                       (SELECT count(*) FROM reviews WHERE booking_id = bookings.id) AS reviews
                FROM bookings WHERE id = %s
            """, (b,)).fetchone()
        self.assertEqual(result, {"status": "cancelled", "visits": 0, "reviews": 0})

    def test_analytics(self):
        data = service.analytics()
        rows = {r["month"]: r for r in data["monthly"] if str(r["site_id"]) == SITE}
        self.assertEqual((rows["2026-03"]["visits"],float(rows["2026-03"]["mean_rating"]),
                          float(rows["2026-03"]["lead_days"])), (2,4.5,3))
        self.assertEqual(float(rows["2026-04"]["lead_days"]),5)
        with stores.sql() as c:
            top = c.execute("SELECT count(*) AS n FROM visit_events GROUP BY site_id ORDER BY n DESC LIMIT 1").fetchone()
        self.assertEqual(data["most_visited"][0]["visits"],top["n"])
        self.assertEqual(int(data["busiest_weekdays"][0]["weekday"]),4)
        self.assertEqual(float(data["site_ratings"][-1]["rating"]),4)

    def test_graph_and_document_queries(self):
        guides = stores.cypher(stores.source("neo4j/coverage.cypher"), id=SITE)
        self.assertEqual([(r["id"],r["covered"]) for r in guides], [(uid("guide",2),3),(uid("guide",1),2)])
        results = stores.cypher(stores.source("neo4j/recommend.cypher"), id=uid("visitor",1))
        self.assertEqual([r["id"] for r in results],[uid("site",2)])
        self.assertEqual(stores.cypher(stores.source("neo4j/recommend.cypher"),id=uid("visitor",2)),[])
        matches = service.search(uid("city",1),"عمارة","ar")
        self.assertEqual([(r["_id"],r["tours"]) for r in matches], [(SITE,2),(uid("site",3),1)])

    def test_missing_reference(self):
        key = str(uuid4())
        stores.docs.tours.insert_one({"_id":key,"site_ids":[key],"guide_id":uid("guide",1)})
        self.addCleanup(stores.docs.tours.delete_one, {"_id":key})
        with self.assertRaisesRegex(ValueError,"tour site"):
            audit()

    def test_redis_outage(self):
        expected = service.site(SITE)["PostgreSQL"]["stats"]
        offline = Redis(host="127.0.0.1", port=1, socket_connect_timeout=.2)
        # The outage opens a short skip window for the page cache; later tests start with Redis trusted again.
        self.addCleanup(setattr, stores, "_redis_skip_until", 0.0)
        with patch.object(stores,"cache",offline):
            result = service.site(SITE)
            self.assertGreater(stores._redis_skip_until, 0)
        self.assertEqual(result["cache_status"], "bypass")
        self.assertEqual(result["PostgreSQL"]["stats"],expected)

    def test_stale_page_version_is_refused(self):
        # A reader notes the page version, a writer invalidates the page, then the reader tries to store
        # what it assembled. store.lua must refuse the old version and accept only the current one.
        site = str(uuid4())
        key, version_key = stores.page_key(site), stores.page_key(site)+":version"
        self.addCleanup(stores.cache.delete, key, version_key)
        store = stores.source("redis/store.lua")
        stores.invalidate(site)
        old = stores.cache.get(version_key)
        stores.invalidate(site)
        new = stores.cache.get(version_key)
        self.assertEqual(int(new), int(old)+1)
        self.assertEqual(stores.cache.eval(store, 2, key, version_key, old, '{"page": "stale"}'), 0)
        self.assertIsNone(stores.cache.get(key))
        self.assertTrue(stores.cache.eval(store, 2, key, version_key, new, '{"page": "current"}'))
        self.assertEqual(stores.cache.get(key), '{"page": "current"}')
        self.assertTrue(0 < stores.cache.ttl(key) <= 90)

    def test_required_database_outage(self):
        client = MongoClient("mongodb://127.0.0.1:1",serverSelectionTimeoutMS=200)
        self.addCleanup(client.close)
        key = str(uuid4())
        with patch.object(service,"docs",client.heritage), self.assertRaises(ServerSelectionTimeoutError):
            service.site(key)
        self.assertIsNone(stores.cache.get(stores.page_key(key)))

    def test_sessions_and_listing(self):
        token = service.session(uid("visitor",1))["session"]
        key = "session:"+token
        self.addCleanup(stores.cache.delete,key)
        self.assertEqual(stores.cache.get(key),uid("visitor",1))
        self.assertTrue(0 < stores.cache.ttl(key) <= 1200)
        stores.cache.delete("listing:"+SITE)
        self.assertEqual(service.listings(SITE)["cache_status"],"miss")
        self.assertEqual(service.listings(SITE)["cache_status"],"hit")
        values = stores.cache.eval(stores.source("redis/inspect.lua"),2,stores.page_key(SITE),"listing:"+SITE)
        self.assertGreater(values[1][1],0)

    def test_listing_expiry_after_two_reads(self):
        # A throwaway site gives the listing its own Redis key, so the demo site's cache is never touched.
        site = str(uuid4())
        key = "listing:"+site
        stores.docs.sites.insert_one({"_id": site, "name_ar": "موقع اختبار", "city_id": uid("city",1),
                                      "tags": [], "description_ar": "سجل مؤقت للاختبار"})
        self.addCleanup(stores.docs.sites.delete_one, {"_id": site})
        self.addCleanup(stores.cache.delete, key)
        self.assertEqual(service.listings(site)["cache_status"], "miss")
        self.assertEqual(service.listings(site)["cache_status"], "hit")
        ttl = stores.cache.ttl(key)
        self.assertGreater(ttl, 0)
        self.assertLessEqual(ttl, 60)

    def test_reseed_preserves_counts(self):
        before = service.site(SITE)["PostgreSQL"]["stats"]["visits"]
        seed()
        first_ids = set(stores.docs.sites.distinct("_id"))
        self.assertEqual(first_ids, {site["_id"] for site in SITES})
        seed()
        self.assertEqual(set(stores.docs.sites.distinct("_id")), first_ids)
        self.assertEqual(audit()["sites"], len(SITES))
        self.assertEqual(service.site(SITE)["PostgreSQL"]["stats"]["visits"],before)

    def test_catalog_matches_hosted_release(self):
        client = stores.docs.client
        database = client["atlas_test_catalog_" + uuid4().hex]
        self.addCleanup(client.drop_database, database.name)
        path = Path(__file__).resolve().parents[2] / "hosted-site" / "catalog.json"
        expected = json.loads(path.read_text(encoding="utf-8"))["catalog"]
        seed_catalog(database)
        database.sites.update_one({"_id": uid("site", 4)}, {"$unset": {"aliases": ""}})
        database.sites.update_one({"_id": uid("site", 13)}, {"$unset": {"worship_type": ""}})
        database.sites.update_one({"_id": uid("site", 8)}, {"$unset": {"archived": ""}})
        seed_catalog(database)
        for collection in ("sites", "tours", "guides", "guesthouses"):
            self.assertEqual(list(database[collection].find().sort("_id", 1)), expected[collection])

    def test_legacy_manger_square_is_renamed_in_place(self):
        client = stores.docs.client
        database = client["atlas_test_catalog_" + uuid4().hex]
        self.addCleanup(client.drop_database, database.name)
        site_id = uid("site", 4)
        database.sites.insert_one({
            "_id": site_id,
            "name_ar": "ساحة المهد",
            "operator_note": "Keep the original record",
        })

        seed_catalog(database)

        current = list(database.sites.find({"name_ar": "كنيسة المهد"}))
        self.assertEqual([site["_id"] for site in current], [site_id])
        self.assertEqual(current[0]["operator_note"], "Keep the original record")
        self.assertEqual(database.sites.count_documents({"name_ar": "ساحة المهد"}), 0)


if __name__ == "__main__":
    unittest.main(verbosity=2)
