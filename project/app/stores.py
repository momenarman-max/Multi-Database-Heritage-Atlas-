import os
import time
from pathlib import Path
from contextlib import contextmanager

import psycopg
from psycopg.rows import dict_row
from pymongo import MongoClient
from neo4j import GraphDatabase
from redis import Redis
from redis.exceptions import RedisError

ROOT = Path(__file__).resolve().parents[1]


def source(name):
    return (ROOT / "db" / name).read_text(encoding="utf-8")


@contextmanager
def sql():
    with psycopg.connect(connect_timeout=4, row_factory=dict_row) as conn:
        yield conn


docs = MongoClient(os.getenv("MONGO_URI", "mongodb://localhost:27017"),
                   serverSelectionTimeoutMS=3500).heritage
password = os.getenv("GRAPH_PASSWORD")
graph = GraphDatabase.driver(os.getenv("GRAPH_URI", "bolt://localhost:7687"),
                             auth=("neo4j", password) if password else None,
                             connection_timeout=4, max_transaction_retry_time=4)
cache = Redis.from_url(os.getenv("REDIS_URL", "redis://localhost:6379"),
                       decode_responses=True, socket_connect_timeout=1, socket_timeout=1)


def cypher(query, **params):
    with graph.session(database="neo4j") as session:
        return session.run(query, params).data()


# After a failed call the page cache is skipped for a short while, so one request does not wait on Redis
# once per lookup. Each failure can cost a connect or DNS timeout; a page read makes three calls.
REDIS_RETRY_SECONDS = float(os.getenv("REDIS_RETRY_SECONDS", "5"))
_redis_skip_until = 0.0


def cached(action, *args, **kwargs):
    global _redis_skip_until
    if time.monotonic() < _redis_skip_until:
        return None
    try:
        return getattr(cache, action)(*args, **kwargs)
    except RedisError:
        _redis_skip_until = time.monotonic() + REDIS_RETRY_SECONDS
        return None


def page_key(site):
    return f"site:{site}:page"


def invalidate(site):
    # Never skipped: after a write, dropping the stored page matters more than answering quickly.
    try:
        cache.eval(source("redis/invalidate.lua"), 2, page_key(site), page_key(site)+":version")
    except RedisError:
        pass
