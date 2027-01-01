#!/usr/bin/env python3
"""Fail if public JSON is missing, malformed, or includes living people."""

from __future__ import annotations

import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
MEDIA = ROOT / "public" / "media"

REQUIRED = [
    "people.json",
    "lineages.json",
    "timeline.json",
    "pruned-branches.json",
    "locations.json",
    "migrations.json",
    "source-public-family-tree.json",
    "media-manifest.json",
]

MEDIA_CATEGORIES = {"portrait", "photo", "monument", "family_arms", "civic_arms"}
MEDIA_CONFIDENCE = {"Confirmed", "Likely"}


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
    source_non_tree = source.get("non_tree_persons") or []
    if len(source_non_tree) != 47:
        raise SystemExit(f"Expected 47 non-tree persons, found {len(source_non_tree)}")
    non_tree_living = []
    non_tree_missing_death = []
    for rec in source_non_tree:
        status = str(rec.get("living_status") or "").lower()
        if status and status != "deceased":
            non_tree_living.append(rec.get("name"))
        if not rec.get("death"):
            non_tree_missing_death.append(rec.get("name"))
        if rec.get("related_to") and rec.get("confidence") not in {"[Confirmed]", "[Likely]"}:
            raise SystemExit(f"Non-tree confidence must be Confirmed or Likely: {rec.get('name')}")
        if rec.get("related_to") and rec.get("related_to") not in (source.get("people") or {}):
            raise SystemExit(f"Non-tree related_to is not a source person: {rec.get('name')} -> {rec.get('related_to')}")
    if non_tree_living:
        raise SystemExit(f"Source archive contains non-deceased non-tree persons: {non_tree_living}")
    if non_tree_missing_death:
        raise SystemExit(f"Non-tree persons missing death date/year: {non_tree_missing_death}")
    source_blob = json.dumps(source)
    living_mention = "Joseph " + "Valentino"
    if living_mention in source_blob:
        raise SystemExit("Source archive still mentions a potentially living Nigro child")
    sibling_total = 0
    sibling_hosts = 0
    for rec in (source.get("people") or {}).values():
        siblings = rec.get("siblings") or []
        if not siblings:
            continue
        sibling_hosts += 1
        for sibling in siblings:
            sibling_total += 1
            if str(sibling.get("living_status", "")).lower() != "deceased":
                raise SystemExit(f"Non-deceased sibling on {rec.get('name')}: {sibling.get('name')}")
            if sibling.get("confidence") not in {"[Confirmed]", "[Likely]"}:
                raise SystemExit(f"Sibling confidence must be Confirmed or Likely: {sibling.get('name')}")
    if sibling_total != 176 or sibling_hosts != 38:
        raise SystemExit(f"Expected 176 deceased siblings across 38 ancestors, found {sibling_total} across {sibling_hosts}")
    if len(source.get("people") or {}) != 381:
        raise SystemExit(f"Expected 381 source people, found {len(source.get('people') or {})}")
    source_keys = [
        (rec.get("branch"), rec.get("ahnentafel"))
        for rec in (source.get("people") or {}).values()
    ]
    duplicate_keys = sorted({key for key in source_keys if source_keys.count(key) > 1})
    if duplicate_keys:
        raise SystemExit(f"Duplicate (branch, ahnentafel) keys: {duplicate_keys}")
    if str(source.get("schema_version")) != "10.0":
        raise SystemExit(f"Expected source schema_version 10.0, found {source.get('schema_version')}")

    people = people_doc["people"]
    ancestors = [p for p in people if not p.get("is_anchor")]
    if len(ancestors) != 381:
        raise SystemExit(f"Expected 381 verified ancestors, found {len(ancestors)}")
    if sum(1 for p in ancestors if p.get("branch") == "donckers") != 158:
        raise SystemExit("Expected 158 Donckers ancestors")
    if sum(1 for p in ancestors if p.get("branch") == "stover") != 223:
        raise SystemExit("Expected 223 Stover ancestors")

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
    derived_siblings = [
        sibling
        for person in ancestors
        for sibling in (person.get("siblings") or [])
    ]
    if len(derived_siblings) != 176:
        raise SystemExit(f"Expected 176 derived siblings, found {len(derived_siblings)}")
    living_siblings = [s.get("name") for s in derived_siblings if str(s.get("living_status", "")).lower() != "deceased"]
    if living_siblings:
        raise SystemExit(f"Living or unknown-status siblings present: {living_siblings}")
    unverified_siblings = [s.get("name") for s in derived_siblings if s.get("confidence") not in {"[Confirmed]", "[Likely]"}]
    if unverified_siblings:
        raise SystemExit(f"Unverified siblings present: {unverified_siblings}")
    if living_mention in json.dumps(people_doc):
        raise SystemExit("Derived people.json still mentions a potentially living Nigro child")

    ids = {p["id"] for p in people}
    ancestor_ids = {p["id"] for p in ancestors}
    for edge in lineages["parent_child"]:
        if edge["parent"] not in ids or edge["child"] not in ids:
            raise SystemExit(f"Broken parent-child edge: {edge}")
    for edge in lineages["spouses"]:
        if edge["a"] not in ids or edge["b"] not in ids:
            raise SystemExit(f"Broken spouse edge: {edge}")

    if len(pruned["pruned_branches"]) != 19:
        raise SystemExit("Expected 19 pruned branches")
    if len(pruned["non_tree_spouses"]) != 47:
        raise SystemExit("Expected 47 historical non-tree spouses and extended relatives")
    derived_non_tree_living = [
        rec.get("name")
        for rec in pruned["non_tree_spouses"]
        if str(rec.get("living_status", "")).lower() != "deceased" or not rec.get("death")
    ]
    if derived_non_tree_living:
        raise SystemExit(f"Living, unknown-status, or undated non-tree persons present: {derived_non_tree_living}")
    missing_related = [rec.get("name") for rec in pruned["non_tree_spouses"] if not rec.get("related_to")]
    if missing_related:
        raise SystemExit(f"Non-tree persons missing related_to host: {missing_related}")

    if timeline["span"]["start"] != 1405 or timeline["span"]["end"] != 2013:
        raise SystemExit("Timeline span must be 1405–2013")

    ahn_donckers = {(p.get("ahnentafel"), p.get("generation")) for p in ancestors if p.get("branch") == "donckers"}
    for ahn, gen in (
        (135168, 17), (135170, 17), (135171, 17),
        (67584, 16), (67585, 16),
        (33792, 15), (33793, 15),
        (16386, 14), (16387, 14),
        (8192, 13), (8193, 13), (4096, 12), (4097, 12), (2048, 11), (2049, 11),
        (1024, 10), (1025, 10), (512, 9), (513, 9), (256, 8), (257, 8),
    ):
        if (ahn, gen) not in ahn_donckers:
            raise SystemExit(f"Expected Donckers Ahnentafel {ahn} in generation {gen}")

    ahn_stover = {(p.get("ahnentafel"), p.get("generation")) for p in ancestors if p.get("branch") == "stover"}
    for ahn, gen in ((25776, 14), (25616, 14), (9304, 13), (9305, 13), (3488, 11), (1748, 10), (1692, 10)):
        if (ahn, gen) not in ahn_stover:
            raise SystemExit(f"Expected Stover Ahnentafel {ahn} in generation {gen}")

    by_id = {p["id"]: p for p in ancestors}
    for person_id, year in (
        ("donckers-135168", 1405),
        ("donckers-16386", 1500),
        ("stover-25776", 1538),
        ("stover-9304", 1585),
        ("stover-25616", 1570),
    ):
        person = by_id.get(person_id)
        if not person or not person.get("birth") or person["birth"].get("year") != year:
            raise SystemExit(f"Expected {person_id} birth year {year}, found {None if not person else person.get('birth')}")
        if not person.get("birth_place"):
            raise SystemExit(f"Expected birth place for {person_id}")
        if not person.get("confidence_rationale"):
            raise SystemExit(f"Expected confidence rationale for {person_id}")
        if person.get("confidence_score") is None:
            raise SystemExit(f"Expected confidence score for {person_id}")

    missing_rationale = [p["name"] for p in ancestors if not p.get("confidence_rationale")]
    if missing_rationale:
        raise SystemExit(f"Missing confidence rationale: {missing_rationale[:8]}")
    missing_score = [p["name"] for p in ancestors if p.get("confidence_score") is None]
    if missing_score:
        raise SystemExit(f"Missing confidence score: {missing_score[:8]}")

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
        "lokeren": (51.1036, 3.9934),
        "eksaarde": (51.1481, 3.9681),
        "jamestown": (37.2090, -76.7769),
        "isle-of-wight": (36.9054, -76.7077),
        "surry-county": (37.1168, -76.8880),
        "walsall": (52.5860, -1.9820),
        "plymouth": (50.3755, -4.1427),
        "carlentini": (37.2740, 15.0160),
        "bernhausen": (48.6783, 9.2197),
        "bonlanden": (48.6667, 9.2167),
        "plattenhardt": (48.6497, 9.2097),
        "nürtingen": (48.6256, 9.3420),
        "sternenfels": (49.0514, 8.8508),
        "kirchardt": (49.2050, 8.9917),
        "gauangelloch": (49.3333, 8.7500),
        "binau": (49.3683, 9.0581),
        "schefflenz": (49.3939, 9.2783),
        "hoffenheim": (49.2667, 8.8333),
        "oberkochen": (48.7839, 10.1053),
        "gundelsheim": (49.2833, 9.1603),
        "wichtrach": (46.8472, 7.5778),
        "frutigen": (46.5875, 7.6486),
        "kirrberg": (48.8231, 7.0650),
        "rauweiler": (48.8122, 7.1086),
        "hirschland": (48.8378, 7.1125),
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
    for place_id in ("lokeren", "eksaarde", "antwerp", "mechelen", "melsbroek", "beveren", "verrebroek", "kieldrecht", "kallo"):
        if place_id not in paternal_stops:
            raise SystemExit(f"Paternal Donckers route missing {place_id}")
    if "jamestown-bennett" not in route_ids or "swiss-wurttemberg-alsace" not in route_ids:
        raise SystemExit("Expected Jamestown Bennett and Swiss/Württemberg/Alsace routes")

    for route in migrations["routes"]:
        for stop in route["stops"]:
            if not valid_coord(stop["lat"], stop["lng"]):
                raise SystemExit(f"Invalid route stop: {stop}")
            if stop.get("place_id") and stop["place_id"] not in place_ids:
                raise SystemExit(f"Unknown route place_id: {stop}")

    verify_media(people)

    for name in REQUIRED:
        print(f"OK {name}")
    print("Privacy check passed: no living individuals.")
    print(f"Geo check passed: {len(locations['places'])} places, {len(migrations['people'])} person paths.")


def verify_media(people: list) -> None:
    manifest = load("media-manifest.json")
    assets = manifest.get("assets") or []
    if len(assets) != 60:
        raise SystemExit(f"Expected 60 media assets, found {len(assets)}")
    if manifest.get("counts", {}).get("total_assets") != 60:
        raise SystemExit("media-manifest.json counts.total_assets must be 60")

    gedcom_ids = {p.get("gedcom_id") for p in people if p.get("gedcom_id")}
    living_gedcom = {
        p.get("gedcom_id")
        for p in people
        if str(p.get("living_status", "")).lower() not in {"deceased", "anchor"}
    }
    files = []
    seen_ids = set()
    category_counts = {key: 0 for key in MEDIA_CATEGORIES}

    for asset in assets:
        asset_id = asset.get("id")
        if not asset_id or asset_id in seen_ids:
            raise SystemExit(f"Duplicate or missing media id: {asset_id}")
        seen_ids.add(asset_id)
        category = asset.get("category")
        if category not in MEDIA_CATEGORIES:
            raise SystemExit(f"Unknown media category for {asset_id}: {category}")
        category_counts[category] += 1
        if asset.get("confidence") not in MEDIA_CONFIDENCE:
            raise SystemExit(f"Media {asset_id} must be Confirmed or Likely")
        rel = asset.get("file") or ""
        if not rel or rel.startswith("/") or ".." in Path(rel).parts:
            raise SystemExit(f"Unsafe media path for {asset_id}: {rel}")
        path = MEDIA / rel
        if not path.is_file():
            raise SystemExit(f"Missing media file for {asset_id}: {path}")
        files.append(rel)
        digest = hashlib.sha256(path.read_bytes()).hexdigest()
        expected = (asset.get("integrity_check") or {}).get("sha256")
        if expected and digest != expected:
            raise SystemExit(f"SHA-256 mismatch for {asset_id}: {digest} != {expected}")
        expected_bytes = (asset.get("integrity_check") or {}).get("bytes")
        if expected_bytes is not None and path.stat().st_size != expected_bytes:
            raise SystemExit(f"Byte-size mismatch for {asset_id}")
        for person_id in asset.get("person_ids") or []:
            if person_id not in gedcom_ids:
                raise SystemExit(f"Media {asset_id} links unknown person {person_id}")
            if person_id in living_gedcom:
                raise SystemExit(f"Media {asset_id} links a living person {person_id}")
        identifications = asset.get("identifications") or []
        if identifications and not isinstance(identifications, list):
            raise SystemExit(f"Media {asset_id} identifications must be a list")
        for row in identifications:
            if not isinstance(row, dict):
                raise SystemExit(f"Media {asset_id} has a malformed identification")
            if row.get("confidence") not in MEDIA_CONFIDENCE:
                raise SystemExit(f"Media {asset_id} identification must be Confirmed or Likely")
            name = str(row.get("name") or "")
            if not name or "unidentified" in name.lower() or "possibly living" in name.lower():
                raise SystemExit(f"Media {asset_id} identification is not a named deceased person")
        media_blob = " ".join(
            [
                str(asset.get("title") or ""),
                str(asset.get("caption") or ""),
                str(asset.get("notes") or ""),
                json.dumps(identifications),
            ]
        )
        if "[Unverified]" in media_blob:
            raise SystemExit(f"Media {asset_id} contains an [Unverified] entry")
        for forbidden in ("Mary Hennessy", "Leo Hennessy"):
            if forbidden in media_blob:
                raise SystemExit(f"Media {asset_id} names a potentially living person")
        if category == "civic_arms":
            blob = " ".join(
                str(asset.get(key) or "")
                for key in ("title", "caption", "notes")
            ).lower()
            if "ancestral town arms" not in blob and "civic" not in blob:
                raise SystemExit(f"Civic arms {asset_id} must be labelled as ancestral town arms")
            if "never" not in blob and "not a personal" not in blob:
                raise SystemExit(f"Civic arms {asset_id} must state they are not personal crests")

    unique_files = set(files)
    if len(unique_files) != 59:
        raise SystemExit(f"Expected 59 unique media files, found {len(unique_files)}")
    disk_files = {str(path.relative_to(MEDIA)).replace("\\", "/") for path in MEDIA.rglob("*") if path.is_file()}
    missing_on_disk = unique_files - disk_files
    extra_on_disk = disk_files - unique_files
    if missing_on_disk:
        raise SystemExit(f"Manifest files missing on disk: {sorted(missing_on_disk)}")
    if extra_on_disk:
        raise SystemExit(f"Unlisted files in public/media: {sorted(extra_on_disk)}")

    expected_counts = {
        "portrait": 3,
        "photo": 30,
        "monument": 5,
        "family_arms": 5,
        "civic_arms": 17,
    }
    for key, value in expected_counts.items():
        if category_counts[key] != value:
            raise SystemExit(f"Expected {value} {key} assets, found {category_counts[key]}")
        if manifest.get("counts", {}).get(key) != value:
            raise SystemExit(f"Manifest counts.{key} must be {value}")

    listed_bytes = sum((MEDIA / asset["file"]).stat().st_size for asset in assets)
    if manifest.get("counts", {}).get("total_bytes_listed_files") != listed_bytes:
        raise SystemExit(
            f"Manifest counts.total_bytes_listed_files must be {listed_bytes}"
        )

    print(f"Media check passed: {len(assets)} assets, {len(unique_files)} files, 0 living links.")


if __name__ == "__main__":
    main()
