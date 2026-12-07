"""Exercise a temporary, loopback-only three-member MongoDB replica set."""
import argparse
import json
import socket
import subprocess
import tempfile
import time
from contextlib import ExitStack
from pathlib import Path

from pymongo import MongoClient, WriteConcern
from pymongo.errors import AutoReconnect, OperationFailure, ServerSelectionTimeoutError


def wait_for(check, label, timeout=90):
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        try:
            result = check()
            if result:
                return result
        except (AutoReconnect, ServerSelectionTimeoutError):
            pass
        time.sleep(0.5)
    raise RuntimeError("Timed out waiting for " + label)


def free_ports():
    with ExitStack() as stack:
        sockets = [stack.enter_context(socket.socket()) for _ in range(3)]
        for sock in sockets:
            sock.bind(("127.0.0.1", 0))
        return [sock.getsockname()[1] for sock in sockets]


def stop(process, client):
    if process.poll() is None:
        try:
            client.admin.command("shutdown", force=True, timeoutSecs=2)
        except (AutoReconnect, OperationFailure):
            pass
        try:
            process.wait(timeout=15)
        except subprocess.TimeoutExpired:
            process.terminate()
            process.wait(timeout=15)


def run(binary, catalog):
    records = [s for s in catalog["catalog"]["sites"] if not s.get("archived")]
    with tempfile.TemporaryDirectory(prefix="atlas-replica-") as temp, ExitStack() as stack:
        ports = free_ports()
        hosts = [f"localhost:{p}" for p in ports]
        nodes = {}
        for port, host in zip(ports, hosts):
            path = Path(temp) / str(port)
            path.mkdir()
            proc = subprocess.Popen([binary, "--replSet", "atlasBonus", "--bind_ip", "127.0.0.1",
                    "--port", str(port), "--dbpath", str(path), "--logpath", str(path / "mongo.log"),
                    "--oplogSize", "32", "--wiredTigerCacheSizeGB", "0.25"],
                    stdout=subprocess.DEVNULL, stderr=subprocess.STDOUT)
            client = stack.enter_context(MongoClient(host, directConnection=True,
                                        serverSelectionTimeoutMS=700, connectTimeoutMS=700))
            stack.callback(stop, proc, client)
            nodes[host] = (proc, client)
            def check_started():
                if proc.poll() is not None:
                    raise RuntimeError("mongod failed to start on " + host)
                return client.admin.command("ping")
            wait_for(check_started, host)
        config = {"_id":"atlasBonus","members":[{"_id":i,"host":h} for i,h in enumerate(hosts)]}
        nodes[hosts[0]][1].admin.command("replSetInitiate", config)
        cluster = stack.enter_context(MongoClient("mongodb://" + ",".join(hosts) + "/?replicaSet=atlasBonus",
                                                 serverSelectionTimeoutMS=2000))
        def topology():
            return cluster.admin.command("replSetGetStatus")["members"]
        def all_ready():
            members = topology()
            return members if sum(m["stateStr"]=="SECONDARY" for m in members)==2 else None
        ready = wait_for(all_ready, "one primary and two secondaries")
        primary = next(m["name"] for m in ready if m["stateStr"]=="PRIMARY")
        collection = cluster.atlas_bonus.sites.with_options(write_concern=WriteConcern(w="majority", wtimeout=10000))
        collection.insert_many(records)
        expected = sorted(records, key=lambda site: site["_id"])
        for member in ready:
            host = member["name"]
            sites = nodes[host][1].atlas_bonus.sites
            wait_for(lambda: list(sites.find().sort("_id", 1)) == expected,
                     "matching catalogue on " + host)
            print(host, member["stateStr"], "-", len(expected), "matching site documents")
        stop(*nodes[primary])
        def new_primary():
            return next((m["name"] for m in topology() if m["stateStr"]=="PRIMARY" and m["name"]!=primary),None)
        elected = wait_for(new_primary, "replacement primary")
        if list(collection.find().sort("_id", 1)) != expected:
            raise RuntimeError("Replacement primary has a different catalogue")
        site_id = records[0]["_id"]
        result = collection.update_one({"_id": site_id}, {"$set": {"replica_demo": True}})
        if result.modified_count != 1:
            raise RuntimeError("Expected one modified site after the election")
        secondary = next(host for host in hosts if host not in (primary, elected))
        surviving_sites = nodes[secondary][1].atlas_bonus.sites
        wait_for(lambda: surviving_sites.find_one({"_id": site_id, "replica_demo": True}),
                 "post-election write on " + secondary)
        print("Original primary", primary, "stopped; replacement", elected,
              "accepted a majority write; update read back on", secondary)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--mongod", default="mongod", help="installed mongod executable")
    parser.add_argument("--catalog", type=Path, default=Path(__file__).resolve().parents[1]/"catalog.json")
    args = parser.parse_args()
    run(args.mongod, json.loads(args.catalog.read_text(encoding="utf-8-sig")))

