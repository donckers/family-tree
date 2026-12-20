#!/usr/bin/env python3
"""Fail if public JSON is missing, malformed, or includes living people."""

from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"

REQUIRED = [
    "people.json",
    "lineages.json",
    "timeline.json",
    "pruned-branches.json",
    "locations.json",
    "migrations.json",
    "source-public-family-tree.json",
]


def load(name: str):
    path = DATA / name
    if not path.exists():
        raise SystemExit(f"Missing {path}")
    return json.loads(path.read_text())


def valid_coord(lat: float, lng: float) -> bool:
    return -90 <= lat <= 90 and -180 <= lng <= 180


def main() -> None:
    people_doc = load("people.json")
    lineages = load("lineages.json")
    timeline = load("timeline.json")
    pruned = load("pruned-branches.json")
    locations = load("locations.json")
    migrations = load("migrations.json")

    source = load("source-public-family-tree.json")
    source_living = [
        rec.get("name")
        for rec in source.get("people", {}).values()
        if str(rec.get("living_status", "")).lower() != "deceased"
    ]
    if source_living:
        raise SystemExit(f"Source archive contains non-deceased people: {source_living}")
    if len(source.get("people") or {}) != 156:
        raise SystemExit(f"Expected 156 source people, found {len(source.get('people') or {})}")

    people = people_doc["people"]
    ancestors = [p for p in people if not p.get("is_anchor")]
    if len(ancestors) != 156:
        raise SystemExit(f"Expected 156 verified ancestors, found {len(ancestors)}")

    for branch in ("donckers", "stover"):
        gen4 = [p for p in ancestors if p.get("branch") == branch and p.get("generation") == 4]
        ahn = sorted(p.get("ahnentafel") for p in gen4)
        if ahn != list(range(16, 32)):
            raise SystemExit(f"Expected {branch} Generation 4 Ahnentafel 16–31, found {ahn}")

    living = [
        p["name"]
        for p in people
        if str(p.get("living_status", "")).lower() not in {"deceased", "anchor"}
    ]
    if living:
        raise SystemExit(f"Living or unknown-status people present: {living}")

    ids = {p["id"] for p in people}
    ancestor_ids = {p["id"] for p in ancestors}
    for edge in lineages["parent_child"]:
        if edge["parent"] not in ids or edge["child"] not in ids:
            raise SystemExit(f"Broken parent-child edge: {edge}")
    for edge in lineages["spouses"]:
        if edge["a"] not in ids or edge["b"] not in ids:
            raise SystemExit(f"Broken spouse edge: {edge}")

    if len(pruned["pruned_branches"]) != 10:
        raise SystemExit("Expected 10 pruned branches")
    if len(pruned["non_tree_spouses"]) != 4:
        raise SystemExit("Expected 4 historical non-tree spouses")

    if timeline["span"]["start"] != 1530 or timeline["span"]["end"] != 2013:
        raise SystemExit("Timeline span must be 1530–2013")

    ahn_donckers = {(p.get("ahnentafel"), p.get("generation")) for p in ancestors if p.get("branch") == "donckers"}
    for ahn, gen in ((8192, 13), (8193, 13), (4096, 12), (4097, 12), (2048, 11), (2049, 11), (1024, 10), (1025, 10), (512, 9), (513, 9), (256, 8), (257, 8)):
        if (ahn, gen) not in ahn_donckers:
            raise SystemExit(f"Expected Donckers Ahnentafel {ahn} in generation {gen}")

    place_ids = set()
    places_by_id = {}
    for place in locations["places"]:
        if not valid_coord(place["lat"], place["lng"]):
            raise SystemExit(f"Invalid coordinates for {place}")
        place_ids.add(place["id"])
        places_by_id[place["id"]] = place

    required_flemish = {
        "antwerp": (51.2194, 4.4025),
        "mechelen": (51.0259, 4.4776),
        "melsbroek": (50.9140, 4.4780),
        "beveren": (51.2119, 4.2564),
        "verrebroek": (51.2700, 4.1930),
        "kieldrecht": (51.2890, 4.1750),
        "kallo": (51.2520, 4.2750),
    }
    for place_id, (lat, lng) in required_flemish.items():
        place = places_by_id.get(place_id)
        if not place:
            raise SystemExit(f"Missing Flemish location: {place_id}")
        if abs(place["lat"] - lat) > 0.02 or abs(place["lng"] - lng) > 0.02:
            raise SystemExit(f"Unexpected coordinates for {place_id}: {place}")

    kinds = {"born", "lived", "married", "traveled", "worked", "military", "died"}
    mapped = {row["person_id"] for row in migrations["people"]}
    if mapped != ancestor_ids:
        raise SystemExit("migrations.json must cover every verified ancestor and no extras")

    for row in migrations["people"]:
        if row["person_id"] not in ancestor_ids:
            raise SystemExit(f"Unknown person in migrations: {row['person_id']}")
        for event in row["events"]:
            if event["kind"] not in kinds:
                raise SystemExit(f"Unknown event kind: {event}")
            if event["place_id"] not in place_ids:
                raise SystemExit(f"Unknown place_id: {event}")
            if not valid_coord(event["lat"], event["lng"]):
                raise SystemExit(f"Invalid event coordinates: {event}")

    route_ids = {route["id"] for route in migrations["routes"]}
    if "overland-1862" not in route_ids or "overland-1865" not in route_ids:
        raise SystemExit("Expected both 1862 Horton D. Haight and 1865 Henson Walker overland routes")
    if "donckers-paternal-1530" not in route_ids:
        raise SystemExit("Expected Antwerp → Mechelen → Waasland → Chicago paternal Donckers route")
    paternal = next(route for route in migrations["routes"] if route["id"] == "donckers-paternal-1530")
    paternal_stops = [stop["place_id"] for stop in paternal["stops"]]
    for place_id in ("antwerp", "mechelen", "melsbroek", "beveren", "verrebroek", "kieldrecht", "kallo"):
        if place_id not in paternal_stops:
            raise SystemExit(f"Paternal Donckers route missing {place_id}")

    for route in migrations["routes"]:
        for stop in route["stops"]:
            if not valid_coord(stop["lat"], stop["lng"]):
                raise SystemExit(f"Invalid route stop: {stop}")
            if stop.get("place_id") and stop["place_id"] not in place_ids:
                raise SystemExit(f"Unknown route place_id: {stop}")

    for name in REQUIRED:
        print(f"OK {name}")
    print("Privacy check passed: no living individuals.")
    print(f"Geo check passed: {len(locations['places'])} places, {len(migrations['people'])} person paths.")


if __name__ == "__main__":
    main()
