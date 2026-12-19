#!/usr/bin/env python3
"""Build locations.json and migrations.json from verified place strings."""

from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"

# Documented family places. Coordinates are town or county centroids.
GAZETTEER: list[tuple[str, str, float, float, str, str]] = [
    ("lokeren", "Lokeren, Belgium", 51.1036, 3.9934, "Belgium", "Flanders"),
    ("mechelen", "Mechelen, Belgium", 51.0259, 4.4776, "Belgium", "Flanders"),
    ("malines", "Mechelen, Belgium", 51.0259, 4.4776, "Belgium", "Flanders"),
    ("beveren-waas", "Beveren-Waas, Belgium", 51.2119, 4.2564, "Belgium", "Flanders"),
    ("beveren", "Beveren, Belgium", 51.2119, 4.2564, "Belgium", "Flanders"),
    ("kieldrecht", "Kieldrecht, Belgium", 51.2890, 4.1750, "Belgium", "Flanders"),
    ("kallo", "Kallo, Belgium", 51.2520, 4.2750, "Belgium", "Flanders"),
    ("melsele", "Melsele, Belgium", 51.2410, 4.2820, "Belgium", "Flanders"),
    ("verrebroek", "Verrebroek, Belgium", 51.2700, 4.1930, "Belgium", "Flanders"),
    ("melsbroek", "Melsbroek, Belgium", 50.9140, 4.4780, "Belgium", "Flanders"),
    ("carlentini", "Carlentini, Sicily", 37.2740, 15.0160, "Italy", "Sicily"),
    ("sicily", "Sicily, Italy", 37.5000, 14.0000, "Italy", "Sicily"),
    ("omaha", "Omaha, Nebraska", 41.2565, -95.9345, "United States", "Nebraska"),
    ("chicago", "Chicago, Illinois", 41.8781, -87.6298, "United States", "Illinois"),
    ("superior", "Superior, Wisconsin", 46.7208, -92.1041, "United States", "Wisconsin"),
    ("wheaton", "Wheaton, Illinois", 41.8661, -88.1070, "United States", "Illinois"),
    ("evergreen park", "Evergreen Park, Illinois", 41.7206, -87.7017, "United States", "Illinois"),
    ("northbrook", "Northbrook, Illinois", 42.1275, -87.8290, "United States", "Illinois"),
    ("alsip", "Alsip, Illinois", 41.6689, -87.7387, "United States", "Illinois"),
    ("toronto", "Toronto, Ontario", 43.6532, -79.3832, "Canada", "Ontario"),
    ("motherwell", "Motherwell, Scotland", 55.7890, -3.9910, "United Kingdom", "Scotland"),
    ("scotland", "Scotland", 56.4907, -4.2026, "United Kingdom", "Scotland"),
    ("trier", "Trier, Germany", 49.7490, 6.6371, "Germany", "Rhineland"),
    ("eden, erie", "Eden, Erie County, New York", 42.6520, -78.8960, "United States", "New York"),
    ("winamac", "Winamac, Indiana", 41.0514, -86.6031, "United States", "Indiana"),
    ("indiana", "Indiana", 39.7684, -86.1581, "United States", "Indiana"),
    ("macon co", "Macon County, North Carolina", 35.1500, -83.4200, "United States", "North Carolina"),
    ("cowee", "Cowee, Macon County, North Carolina", 35.2700, -83.4300, "United States", "North Carolina"),
    ("haywood", "Haywood County, North Carolina", 35.5500, -82.9800, "United States", "North Carolina"),
    ("jackson co", "Jackson County, North Carolina", 35.2800, -83.1400, "United States", "North Carolina"),
    ("lincoln co., nc", "Lincoln County, North Carolina", 35.4800, -81.2200, "United States", "North Carolina"),
    ("cherokee co", "Cherokee County, North Carolina", 35.1400, -84.0600, "United States", "North Carolina"),
    ("ellijay", "Ellijay, Georgia", 34.6948, -84.4821, "United States", "Georgia"),
    ("gilmer co", "Gilmer County, Georgia", 34.6900, -84.4600, "United States", "Georgia"),
    ("cobb co", "Cobb County, Georgia", 33.9400, -84.5800, "United States", "Georgia"),
    ("acworth", "Acworth, Georgia", 34.0660, -84.6780, "United States", "Georgia"),
    ("bartow co", "Bartow County, Georgia", 34.2400, -84.8400, "United States", "Georgia"),
    ("georgia", "Georgia", 32.1656, -82.9001, "United States", "Georgia"),
    ("savannah", "Savannah, Georgia", 32.0809, -81.0912, "United States", "Georgia"),
    ("polk co", "Polk County, Tennessee", 35.1200, -84.5200, "United States", "Tennessee"),
    ("pickens sc", "Pickens County, South Carolina", 34.8830, -82.7070, "United States", "South Carolina"),
    ("south carolina", "South Carolina", 33.8361, -81.1637, "United States", "South Carolina"),
    ("virginia", "Virginia", 37.4316, -78.6569, "United States", "Virginia"),
    ("güldendorf", "Güldendorf / Gueldendorf, near Odessa", 46.5500, 30.5500, "Ukraine", "Black Sea German colonies"),
    ("gueldendorf", "Güldendorf / Gueldendorf, near Odessa", 46.5500, 30.5500, "Ukraine", "Black Sea German colonies"),
    ("south russia", "South Russia / Black Sea colonies", 46.4800, 30.7300, "Ukraine", "Black Sea German colonies"),
    ("odessa", "Odessa", 46.4825, 30.7233, "Ukraine", "Black Sea German colonies"),
    ("russia", "Black Sea German colonies, South Russia", 46.5500, 30.5500, "Ukraine", "Black Sea German colonies"),
    ("ulm", "Ulm, Württemberg", 48.4011, 9.9876, "Germany", "Württemberg"),
    ("württemberg", "Württemberg, Germany", 48.6616, 9.3501, "Germany", "Württemberg"),
    ("mclaughlin", "McLaughlin, South Dakota", 45.8130, -100.8110, "United States", "South Dakota"),
    ("corson co", "Corson County, South Dakota", 45.8500, -101.2000, "United States", "South Dakota"),
    ("campbell co", "Campbell County, South Dakota", 45.7700, -100.0500, "United States", "South Dakota"),
    ("herreid", "Herreid, South Dakota", 45.8380, -100.0720, "United States", "South Dakota"),
    ("manteca", "Manteca, California", 37.7974, -121.2161, "United States", "California"),
    ("lodi", "Lodi, California", 38.1341, -121.2722, "United States", "California"),
    ("stockton", "Stockton, California", 37.9577, -121.2908, "United States", "California"),
    ("national city", "National City, California", 32.6781, -117.0992, "United States", "California"),
    ("san diego", "San Diego, California", 32.7157, -117.1611, "United States", "California"),
    ("vallejo", "Vallejo, California", 38.1041, -122.2566, "United States", "California"),
    ("san francisco", "San Francisco, California", 37.7749, -122.4194, "United States", "California"),
    ("ogden", "Ogden, Utah", 41.2230, -111.9738, "United States", "Utah"),
    ("walsall", "Walsall, Staffordshire, England", 52.5860, -1.9820, "United Kingdom", "England"),
    ("staffordshire", "Staffordshire, England", 52.8000, -2.0000, "United Kingdom", "England"),
    ("missouri", "American Plains near Missouri", 38.5767, -92.1735, "United States", "Missouri"),
    ("yakima", "Yakima, Washington", 46.6021, -120.5059, "United States", "Washington"),
    ("spokane", "Spokane, Washington", 47.6588, -117.4260, "United States", "Washington"),
    ("nc", "North Carolina", 35.7596, -79.0193, "United States", "North Carolina"),
]

# Longer / more specific needles first.
NEEDLES = sorted(GAZETTEER, key=lambda row: len(row[0]), reverse=True)


def resolve_place(text: str | None) -> dict | None:
    if not text:
        return None
    hay = text.lower()
    if hay in {"recorded", "tree 18 jun 1914", "tree 29 may 1901"}:
        return None
    best = None
    for needle, label, lat, lng, country, region in NEEDLES:
        if needle == "nc":
            idx = hay.find(" nc")
            if idx < 0 and not hay.endswith("nc") and hay != "nc":
                # Require a token-like NC mention, not a substring of another word.
                import re
                match = re.search(r"(^|[^a-z])nc([^a-z]|$)", hay)
                if not match:
                    continue
                idx = match.start()
        else:
            idx = hay.find(needle)
            if idx < 0:
                continue
        candidate = (idx, -len(needle), needle, label, lat, lng, country, region)
        if best is None or candidate < best:
            best = candidate
    if not best:
        return None
    _, _, needle, label, lat, lng, country, region = best
    return {
        "id": needle.replace(" ", "-").replace(",", ""),
        "label": label,
        "lat": lat,
        "lng": lng,
        "country": country,
        "region": region,
        "source_text": text,
    }


def year_of(person: dict, key: str) -> int | None:
    value = person.get(key) or {}
    return value.get("year")


def add_event(events: list, kind: str, year: int | None, place: dict | None, detail: str) -> None:
    if not place:
        return
    events.append({
        "kind": kind,
        "year": year,
        "place_id": place["id"],
        "label": place["label"],
        "lat": place["lat"],
        "lng": place["lng"],
        "detail": detail,
        "source_text": place["source_text"],
    })


def main() -> None:
    people_doc = json.loads((DATA / "people.json").read_text())
    lineages = json.loads((DATA / "lineages.json").read_text())
    people = [p for p in people_doc["people"] if not p.get("is_anchor")]

    places: dict[str, dict] = {}
    for needle, label, lat, lng, country, region in GAZETTEER:
        pid = needle.replace(" ", "-").replace(",", "")
        places[pid] = {
            "id": pid,
            "label": label,
            "lat": lat,
            "lng": lng,
            "country": country,
            "region": region,
        }

    person_events: dict[str, list] = {}
    unresolved: list[str] = []

    for person in people:
        events: list[dict] = []
        birth_place = resolve_place(person.get("birth_place"))
        death_place = resolve_place(person.get("death_place"))
        burial_place = resolve_place(person.get("burial_place"))
        marriage_place = resolve_place(person.get("marriage_place"))

        add_event(events, "born", year_of(person, "birth"), birth_place, f"{person['name']} born")
        if marriage_place:
            add_event(events, "married", year_of(person, "marriage"), marriage_place, f"{person['name']} married")

        for job in person.get("occupations") or []:
            job_place = resolve_place(job.get("detail"))
            if not job_place and "superior" in (job.get("detail") or "").lower():
                job_place = resolve_place("Superior")
            if not job_place and "chicago" in (job.get("detail") or "").lower():
                job_place = resolve_place("Chicago")
            job_place = job_place or birth_place or death_place or burial_place
            if job_place and job.get("detail"):
                add_event(events, "worked", year_of(person, "birth"), job_place, job["detail"])

        for mil in person.get("military") or []:
            mil_place = resolve_place(mil.get("detail"))
            if "savannah" in (mil.get("detail") or "").lower() or "georgia" in (mil.get("detail") or "").lower():
                mil_place = mil_place or resolve_place("Savannah")
            if "omaha" in (mil.get("detail") or "").lower():
                mil_place = mil_place or resolve_place("Omaha")
            if mil_place:
                add_event(events, "military", year_of(person, "birth"), mil_place, mil.get("detail") or "Military service")

        # Lived / traveled inferred only from documented later places.
        if birth_place and death_place and birth_place["id"] != death_place["id"]:
            add_event(events, "lived", year_of(person, "death"), death_place, f"Later residence: {death_place['label']}")
            add_event(events, "traveled", year_of(person, "death"), death_place, f"Moved from {birth_place['label']} to {death_place['label']}")
        elif birth_place:
            add_event(events, "lived", year_of(person, "birth"), birth_place, f"Documented residence: {birth_place['label']}")

        add_event(events, "died", year_of(person, "death"), death_place or burial_place, f"{person['name']} died")

        # Deduplicate identical kind+place pairs, keep chronological order.
        seen = set()
        cleaned = []
        for event in events:
            key = (event["kind"], event["place_id"], event["year"])
            if key in seen:
                continue
            seen.add(key)
            cleaned.append(event)
        cleaned.sort(key=lambda e: (e["year"] is None, e["year"] or 0, e["kind"]))
        person_events[person["id"]] = cleaned

        for field in ("birth_place", "death_place", "burial_place"):
            raw = person.get(field)
            if raw and not resolve_place(raw):
                unresolved.append(f"{person['id']} {field}: {raw}")

    # Named heritage routes with coordinates.
    routes = []
    for lineage in lineages["heritage_lineages"]:
        stops = []
        for stop in lineage["path"]:
            place = resolve_place(stop)
            if place:
                stops.append({
                    "label": stop,
                    "place_id": place["id"],
                    "lat": place["lat"],
                    "lng": place["lng"],
                })
        routes.append({
            "id": lineage["id"],
            "name": lineage["name"],
            "years": lineage["years"],
            "branch": lineage["branch"],
            "summary": lineage["summary"],
            "stops": stops,
        })

    # Extra documented migration legs.
    routes.extend([
        {
            "id": "donckers-atlantic",
            "name": "Kallo / Beveren → Superior → Chicago",
            "years": [1920, 1938],
            "branch": "donckers",
            "summary": "Honore and Hortense Donckers emigrated in 1920, worked the Superior ore docks, then settled in Chicago.",
            "stops": [
                {"label": "Kallo", "place_id": "kallo", "lat": 51.2520, "lng": 4.2750},
                {"label": "Beveren", "place_id": "beveren", "lat": 51.2119, "lng": 4.2564},
                {"label": "Superior, WI", "place_id": "superior", "lat": 46.7208, "lng": -92.1041},
                {"label": "Chicago", "place_id": "chicago", "lat": 41.8781, "lng": -87.6298},
            ],
        },
        {
            "id": "overland-1865",
            "name": "Walsall → 1865 Plains → Ogden",
            "years": [1805, 1892],
            "branch": "stover",
            "summary": "Thomas Biddle died crossing the plains in 1865; the Stone line later appears in Ogden, Utah.",
            "stops": [
                {"label": "Walsall", "place_id": "walsall", "lat": 52.5860, "lng": -1.9820},
                {"label": "Plains near Missouri", "place_id": "missouri", "lat": 38.5767, "lng": -92.1735},
                {"label": "Ogden, UT", "place_id": "ogden", "lat": 41.2230, "lng": -111.9738},
                {"label": "San Diego", "place_id": "san-diego", "lat": 32.7157, "lng": -117.1611},
            ],
        },
    ])

    locations_doc = {
        "schema_version": "1.0",
        "privacy_note": people_doc["privacy_note"],
        "note": "Coordinates are town or county centroids for documented places. Living people are excluded.",
        "places": sorted(places.values(), key=lambda p: p["label"]),
        "unresolved_place_strings": unresolved,
    }
    migrations_doc = {
        "schema_version": "1.0",
        "privacy_note": people_doc["privacy_note"],
        "event_kinds": ["born", "lived", "married", "traveled", "worked", "military", "died"],
        "people": [
            {
                "person_id": person["id"],
                "name": person["name"],
                "branch": person["branch"],
                "generation": person["generation"],
                "events": person_events[person["id"]],
            }
            for person in people
        ],
        "routes": routes,
    }

    (DATA / "locations.json").write_text(json.dumps(locations_doc, indent=2, ensure_ascii=False) + "\n")
    (DATA / "migrations.json").write_text(json.dumps(migrations_doc, indent=2, ensure_ascii=False) + "\n")

    with_events = sum(1 for ev in person_events.values() if ev)
    print(f"places={len(places)} people_with_events={with_events}/{len(people)} unresolved={len(unresolved)}")
    for row in unresolved[:20]:
        print(" unresolved", row)


if __name__ == "__main__":
    main()
