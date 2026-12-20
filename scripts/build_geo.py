#!/usr/bin/env python3
"""Build locations.json and migrations.json from verified place strings."""

from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"

# Documented family places. Coordinates are town or county centroids.
GAZETTEER: list[tuple[str, str, float, float, str, str]] = [
    ("antwerp", "Antwerp, Belgium", 51.2194, 4.4025, "Belgium", "Flanders"),
    ("anvers", "Antwerp, Belgium", 51.2194, 4.4025, "Belgium", "Flanders"),
    ("sint-jacobskerk", "Sint-Jacobskerk, Antwerp, Belgium", 51.2194, 4.4025, "Belgium", "Flanders"),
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
    ("beigem", "Beigem, Belgium", 50.9530, 4.3650, "Belgium", "Flanders"),
    ("grimbergen", "Grimbergen, Belgium", 50.9340, 4.3720, "Belgium", "Flanders"),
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
    ("cherokee county", "Cherokee County, North Carolina", 35.1400, -84.0600, "United States", "North Carolina"),
    ("cherokee co", "Cherokee County, North Carolina", 35.1400, -84.0600, "United States", "North Carolina"),
    ("hunting creek", "Hunting Creek / Wilkesboro, Wilkes County, North Carolina", 36.1457, -81.1606, "United States", "North Carolina"),
    ("wilkesboro", "Wilkesboro, Wilkes County, North Carolina", 36.1457, -81.1606, "United States", "North Carolina"),
    ("wilkes county", "Wilkes County, North Carolina", 36.2060, -81.1630, "United States", "North Carolina"),
    ("wilkes co", "Wilkes County, North Carolina", 36.2060, -81.1630, "United States", "North Carolina"),
    ("rowan county", "Rowan County, North Carolina", 35.6394, -80.5246, "United States", "North Carolina"),
    ("rowan co", "Rowan County, North Carolina", 35.6394, -80.5246, "United States", "North Carolina"),
    ("bladen county", "Bladen County, North Carolina", 34.6140, -78.5630, "United States", "North Carolina"),
    ("bladen co", "Bladen County, North Carolina", 34.6140, -78.5630, "United States", "North Carolina"),
    ("iredell county", "Iredell County, North Carolina", 35.8070, -80.8870, "United States", "North Carolina"),
    ("iredell co", "Iredell County, North Carolina", 35.8070, -80.8870, "United States", "North Carolina"),
    ("franklin, macon", "Franklin, Macon County, North Carolina", 35.1823, -83.3815, "United States", "North Carolina"),
    ("franklin, macon co", "Franklin, Macon County, North Carolina", 35.1823, -83.3815, "United States", "North Carolina"),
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
    ("weber county", "Weber County, Utah", 41.2690, -111.9120, "United States", "Utah"),
    ("weber co", "Weber County, Utah", 41.2690, -111.9120, "United States", "Utah"),
    ("utah", "Utah", 39.3210, -111.0937, "United States", "Utah"),
    ("walsall", "Walsall, Staffordshire, England", 52.5860, -1.9820, "United Kingdom", "England"),
    ("wednesbury", "Wednesbury, Staffordshire, England", 52.5514, -2.0236, "United Kingdom", "England"),
    ("staffordshire", "Staffordshire, England", 52.8000, -2.0000, "United Kingdom", "England"),
    ("limehouse", "Limehouse, London, England", 51.5117, -0.0390, "United Kingdom", "England"),
    ("stepney", "Stepney, London, England", 51.5152, -0.0462, "United Kingdom", "England"),
    ("old hackney church", "Old Hackney Church, London, England", 51.5465, -0.0553, "United Kingdom", "England"),
    ("hackney", "Hackney, London, England", 51.5450, -0.0553, "United Kingdom", "England"),
    ("london", "London, England", 51.5074, -0.1278, "United Kingdom", "England"),
    ("llangynwyd", "Llangynwyd, Glamorganshire, South Wales", 51.5764, -3.6417, "United Kingdom", "Wales"),
    ("glamorganshire", "Glamorganshire, South Wales", 51.5800, -3.6400, "United Kingdom", "Wales"),
    ("glamorgan", "Glamorganshire, South Wales", 51.5800, -3.6400, "United Kingdom", "Wales"),
    ("south wales", "South Wales", 51.6500, -3.7000, "United Kingdom", "Wales"),
    ("wales", "Wales", 52.1307, -3.7837, "United Kingdom", "Wales"),
    ("england", "England", 52.3555, -1.1743, "United Kingdom", "England"),
    ("missouri", "American Plains near Missouri", 38.5767, -92.1735, "United States", "Missouri"),
    ("florence, ne", "Florence, Nebraska", 41.3367, -95.9747, "United States", "Nebraska"),
    ("florence", "Florence, Nebraska", 41.3367, -95.9747, "United States", "Nebraska"),
    ("horton d. haight", "Florence, Nebraska (Horton D. Haight Company)", 41.3367, -95.9747, "United States", "Nebraska"),
    ("haight", "Florence, Nebraska (Horton D. Haight Company)", 41.3367, -95.9747, "United States", "Nebraska"),
    ("wyoming, otoe", "Wyoming, Otoe County, Nebraska", 40.6672, -95.7389, "United States", "Nebraska"),
    ("otoe", "Otoe County, Nebraska", 40.6500, -95.8500, "United States", "Nebraska"),
    ("salt lake", "Salt Lake City, Utah", 40.7608, -111.8910, "United States", "Utah"),
    ("hoffenheim", "Hoffenheim, Sinsheim, Baden, Germany", 49.2667, 8.8333, "Germany", "Baden"),
    ("sinsheim", "Sinsheim, Baden, Germany", 49.2528, 8.8786, "Germany", "Baden"),
    ("gauangelloch", "Gauangelloch, Bammental, Baden, Germany", 49.3333, 8.7500, "Germany", "Baden"),
    ("gau angelloch", "Gauangelloch, Bammental, Baden, Germany", 49.3333, 8.7500, "Germany", "Baden"),
    ("bammental", "Bammental, Baden, Germany", 49.3560, 8.7790, "Germany", "Baden"),
    ("bonlanden", "Bonlanden, Stuttgart, Württemberg, Germany", 48.6667, 9.2167, "Germany", "Württemberg"),
    ("oberstenfeld", "Oberstenfeld, Ludwigsburg, Württemberg, Germany", 49.0236, 9.3189, "Germany", "Württemberg"),
    ("ludwigsburg", "Ludwigsburg, Württemberg, Germany", 48.8974, 9.1919, "Germany", "Württemberg"),
    ("stuttgart", "Stuttgart, Württemberg, Germany", 48.7758, 9.1829, "Germany", "Württemberg"),
    ("baden", "Baden, Germany", 48.9990, 8.4000, "Germany", "Baden"),
    ("oley", "Oley Township, Berks County, Pennsylvania", 40.3865, -75.7899, "United States", "Pennsylvania"),
    ("berks", "Berks County, Pennsylvania", 40.4160, -75.9260, "United States", "Pennsylvania"),
    ("chartier's landing", "Chartier's Landing, Cumberland County, Pennsylvania", 40.4650, -80.0630, "United States", "Pennsylvania"),
    ("chartiers landing", "Chartier's Landing, Cumberland County, Pennsylvania", 40.4650, -80.0630, "United States", "Pennsylvania"),
    ("chartier's landing, pa", "Chartier's Landing, Cumberland County, Pennsylvania", 40.4650, -80.0630, "United States", "Pennsylvania"),
    ("somerset, province of pennsylvania", "Somerset, Pennsylvania", 40.0084, -79.0781, "United States", "Pennsylvania"),
    ("somerset", "Somerset, Pennsylvania", 40.0084, -79.0781, "United States", "Pennsylvania"),
    ("cumberland, province of pennsylvania", "Cumberland County, Pennsylvania", 40.1630, -77.2650, "United States", "Pennsylvania"),
    ("pennsylvania", "Pennsylvania", 41.2033, -77.1945, "United States", "Pennsylvania"),
    ("botetourt", "Botetourt County, Virginia", 37.5500, -79.8100, "United States", "Virginia"),
    ("lumpkin", "Lumpkin County, Georgia", 34.5720, -84.0030, "United States", "Georgia"),
    ("gilmer", "Gilmer County, Georgia", 34.6900, -84.4600, "United States", "Georgia"),
    ("white county", "White County, Georgia", 34.6460, -83.7470, "United States", "Georgia"),
    ("white co", "White County, Georgia", 34.6460, -83.7470, "United States", "Georgia"),
    ("cleveland, white", "Cleveland, White County, Georgia", 34.5970, -83.7632, "United States", "Georgia"),
    ("forsyth", "Forsyth County, Georgia", 34.2070, -84.1400, "United States", "Georgia"),
    ("cornwall", "Cornwall, Litchfield County, Connecticut", 41.8430, -73.3290, "United States", "Connecticut"),
    ("litchfield", "Litchfield County, Connecticut", 41.7470, -73.2450, "United States", "Connecticut"),
    ("connecticut", "Connecticut", 41.6032, -73.0877, "United States", "Connecticut"),
    ("north carolina", "North Carolina", 35.7596, -79.0193, "United States", "North Carolina"),
    ("sylva", "Sylva, Jackson County, North Carolina", 35.3737, -83.2257, "United States", "North Carolina"),
    ("dills cemetery", "Dills Cemetery, Sylva, North Carolina", 35.3737, -83.2257, "United States", "North Carolina"),
    ("minneapolis", "Minneapolis, Minnesota", 44.9778, -93.2650, "United States", "Minnesota"),
    ("yakima", "Yakima, Washington", 46.6021, -120.5059, "United States", "Washington"),
    ("spokane", "Spokane, Washington", 47.6588, -117.4260, "United States", "Washington"),
    ("nc", "North Carolina", 35.7596, -79.0193, "United States", "North Carolina"),
]

# Longer / more specific needles first.
NEEDLES = sorted(GAZETTEER, key=lambda row: len(row[0]), reverse=True)

# Keep company/outfitting aliases on the same map point as the town centroid.
PLACE_ID_ALIASES = {
    "horton-d.-haight": "florence",
    "haight": "florence",
    "florence-ne": "florence",
    "anvers": "antwerp",
    "sint-jacobskerk": "antwerp",
}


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
    place_id = needle.replace(" ", "-").replace(",", "")
    place_id = PLACE_ID_ALIASES.get(place_id, place_id)
    return {
        "id": place_id,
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


def year_from_text(text: str | None) -> int | None:
    if not text:
        return None
    import re
    match = re.search(r"\b(1[5-9]\d{2}|20[0-1]\d)\b", text)
    return int(match.group(1)) if match else None


def places_from_text(text: str | None) -> list[dict]:
    if not text:
        return []
    normalized = text.replace("→", "->").replace(" / ", "->")
    parts = [part.strip() for part in normalized.split("->") if part.strip()]
    found = []
    for part in parts or [text]:
        place = resolve_place(part)
        if place:
            found.append(place)
    return found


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
        notes_preview = " ".join(str(n) for n in person.get("notes") or []).lower()
        if death_place and death_place["id"] == "missouri" and "salt lake" in notes_preview:
            death_place = None

        add_event(events, "born", year_of(person, "birth"), birth_place, f"{person['name']} born")
        if marriage_place:
            add_event(events, "married", year_of(person, "marriage"), marriage_place, f"{person['name']} married")

        for life in person.get("life_events") or []:
            if not isinstance(life, dict):
                continue
            kind_raw = str(life.get("event") or "").lower()
            year = year_from_text(str(life.get("date") or "")) or year_of(person, "birth")
            mapped = {
                "origin": "lived",
                "birth": "born",
                "residence": "lived",
                "migration": "traveled",
                "immigration": "traveled",
                "marriage": "married",
                "military": "military",
                "memorial": "lived",
                "burial": "died",
                "death": "died",
            }.get(kind_raw, "lived")
            for place in places_from_text(life.get("place")):
                add_event(events, mapped, year, place, life.get("place") or person["name"])

        notes_blob = " ".join(
            [str(n) for n in person.get("notes") or []]
            + [person.get("confidence_rationale") or ""]
            + [h.get("detail", "") if isinstance(h, dict) else str(h) for h in person.get("historical_links") or []]
        ).lower()
        if "haight" in notes_blob or "horton" in notes_blob:
            add_event(events, "traveled", 1862, resolve_place("Florence"), "Crossed with the 1862 Horton D. Haight Overland Trail Company")
            add_event(events, "traveled", 1862, resolve_place("Salt Lake City"), "Arrived Salt Lake City with the 1862 Horton D. Haight Company")
            add_event(events, "lived", 1862, resolve_place("Ogden"), "Settled in Ogden, Utah after the 1862 crossing")
        elif "henson walker" in notes_blob or ("salt lake" in notes_blob and "1865" in notes_blob):
            add_event(events, "traveled", 1865, resolve_place("Salt Lake City"), "Arrived Salt Lake City with the 1865 Henson Walker Company")
        elif "salt lake" in notes_blob:
            add_event(events, "traveled", 1865, resolve_place("Salt Lake City"), "Arrived Salt Lake City with the 1865 overland company")
        if "güldendorf" in notes_blob or "gueldendorf" in notes_blob or "gueld-" in notes_blob:
            colony_year = 1820 if "oberstenfeld" in notes_blob else 1819
            birth_year = year_of(person, "birth")
            if birth_year and birth_year > colony_year:
                colony_year = birth_year
            add_event(events, "lived", colony_year, resolve_place("Güldendorf"), "Black Sea colony residence at Güldendorf")
        for village in ("Hoffenheim", "Gauangelloch", "Bonlanden", "Oberstenfeld"):
            if village.lower() in notes_blob:
                add_event(events, "lived", 1819 if village != "Oberstenfeld" else 1820, resolve_place(village), f"Documented origin village: {village}")
        if "dills cemetery" in notes_blob or "sylva, jackson" in notes_blob or "sylva, nc" in notes_blob:
            add_event(events, "died", year_of(person, "death"), resolve_place("Sylva"), "Burial at Dills Cemetery, Sylva, NC")
        if "hunting creek" in notes_blob or "wilkesboro" in notes_blob or "wilkes co" in notes_blob:
            add_event(events, "died", year_of(person, "death") or 1807, resolve_place("Hunting Creek"), "Wilkes County probate / Old Hunting Creek Cemetery, Wilkesboro, NC")
        if "franklin, macon" in notes_blob:
            add_event(events, "died", year_of(person, "death"), resolve_place("Franklin, Macon"), "Documented death at Franklin, Macon Co., NC")
        if "cherokee co" in notes_blob:
            add_event(events, "died", year_of(person, "death"), resolve_place("Cherokee County"), "Later residence / death in Cherokee County, NC")
        if "chartier" in notes_blob:
            add_event(events, "died", year_of(person, "death"), resolve_place("Chartier's Landing"), "Chartier's Landing, Cumberland County, Pennsylvania")
        if "iredell" in notes_blob:
            add_event(events, "married", year_of(person, "marriage"), resolve_place("Iredell County"), "Marriage in Iredell County, NC")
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
            if "virginia" in (mil.get("detail") or "").lower() or "botetourt" in (mil.get("detail") or "").lower():
                mil_place = mil_place or resolve_place("Virginia")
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
        kind_order = {"born": 0, "lived": 1, "married": 2, "worked": 3, "military": 4, "traveled": 5, "died": 6}
        cleaned.sort(key=lambda e: (e["year"] is None, e["year"] or 0, kind_order.get(e["kind"], 9)))
        person_events[person["id"]] = cleaned

        for field in ("birth_place", "death_place", "burial_place", "marriage_place"):
            raw = person.get(field)
            if raw and not resolve_place(raw):
                unresolved.append(f"{person['id']} {field}: {raw}")
        for life in person.get("life_events") or []:
            raw = life.get("place") if isinstance(life, dict) else None
            if raw and not places_from_text(raw):
                unresolved.append(f"{person['id']} life_event: {raw}")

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
            "id": "donckers-paternal-1530",
            "name": "Antwerp → Mechelen → Waasland → Chicago",
            "years": [1530, 2013],
            "branch": "donckers",
            "summary": "Direct paternal Donckers chain: Joannes (Jan) Doncker(s) and Magdalena Hockaert in Antwerp (ca. 1530), Franciscus Donckers from Antwerp to Mechelen, the Mechelen physician household and Melsbroek, then Beveren, Verrebroek, Kieldrecht, and Kallo before the 20th-century move to Superior and Chicago.",
            "stops": [
                {"label": "Antwerp", "place_id": "antwerp", "lat": 51.2194, "lng": 4.4025},
                {"label": "Mechelen", "place_id": "mechelen", "lat": 51.0259, "lng": 4.4776},
                {"label": "Melsbroek", "place_id": "melsbroek", "lat": 50.9140, "lng": 4.4780},
                {"label": "Beveren", "place_id": "beveren", "lat": 51.2119, "lng": 4.2564},
                {"label": "Verrebroek", "place_id": "verrebroek", "lat": 51.2700, "lng": 4.1930},
                {"label": "Kieldrecht", "place_id": "kieldrecht", "lat": 51.2890, "lng": 4.1750},
                {"label": "Kallo", "place_id": "kallo", "lat": 51.2520, "lng": 4.2750},
                {"label": "Superior, WI", "place_id": "superior", "lat": 46.7208, "lng": -92.1041},
                {"label": "Chicago", "place_id": "chicago", "lat": 41.8781, "lng": -87.6298},
            ],
        },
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
            "id": "overland-1862",
            "name": "London / South Wales → Florence, NE → Salt Lake City → Ogden, 1862",
            "years": [1841, 1863],
            "branch": "stover",
            "summary": "William Pearce (Limehouse, 1841), Edward Pearce (Stepney, 1801), and Elizabeth Bennett crossed in the Horton D. Haight Company (10 Aug–19 Oct 1862; Deseret News 24 Sep 1862). Margaret Jenkins of Llangynwyd, South Wales, married William Pearce in Ogden on 24 Dec 1863.",
            "stops": [
                {"label": "Limehouse, London", "place_id": "limehouse", "lat": 51.5117, "lng": -0.0390},
                {"label": "Stepney, London", "place_id": "stepney", "lat": 51.5152, "lng": -0.0462},
                {"label": "Hackney, London", "place_id": "hackney", "lat": 51.5450, "lng": -0.0553},
                {"label": "Llangynwyd, South Wales", "place_id": "llangynwyd", "lat": 51.5764, "lng": -3.6417},
                {"label": "Florence, NE", "place_id": "florence", "lat": 41.3367, "lng": -95.9747},
                {"label": "Salt Lake City", "place_id": "salt-lake", "lat": 40.7608, "lng": -111.8910},
                {"label": "Ogden, UT", "place_id": "ogden", "lat": 41.2230, "lng": -111.9738},
            ],
        },
        {
            "id": "overland-1865",
            "name": "Wednesbury → Wyoming, NE → Salt Lake City, 1865",
            "years": [1832, 1865],
            "branch": "stover",
            "summary": "Thomas Biddle married Harriet Westley in Wednesbury in 1832. The 20 Sep 1865 Deseret News roster places the family in Capt. Henson Walker's Company from Wyoming, Otoe Co., NE (12 Aug 1865) to Salt Lake City (9 Nov 1865).",
            "stops": [
                {"label": "Wednesbury", "place_id": "wednesbury", "lat": 52.5514, "lng": -2.0236},
                {"label": "Wyoming, Otoe Co., NE", "place_id": "wyoming-otoe", "lat": 40.6672, "lng": -95.7389},
                {"label": "Salt Lake City", "place_id": "salt-lake", "lat": 40.7608, "lng": -111.8910},
                {"label": "Ogden, UT", "place_id": "ogden", "lat": 41.2230, "lng": -111.9738},
            ],
        },
        {
            "id": "cloer-haywood-macon",
            "name": "Haywood / Macon Co., NC → north Georgia Clore line",
            "years": [1825, 1897],
            "branch": "stover",
            "summary": "Humphrey Posey Cloer of Haywood and Macon Counties, NC married Elizabeth McGaughey on 29 Apr 1849 in Macon County. Their son Elijah Berton Clore married Sarah Louise \"Louisa\" Matthews, closing Stover Generation 4.",
            "stops": [
                {"label": "Haywood Co., NC", "place_id": "haywood", "lat": 35.5500, "lng": -82.9800},
                {"label": "Macon Co., NC", "place_id": "macon-co", "lat": 35.1500, "lng": -83.4200},
                {"label": "Gilmer Co., GA", "place_id": "gilmer", "lat": 34.6900, "lng": -84.4600},
            ],
        },
        {
            "id": "quenzer-hoffenheim",
            "name": "Hoffenheim → Güldendorf → Dakotas",
            "years": [1819, 1922],
            "branch": "stover",
            "summary": "Quenzer origin village Hoffenheim, Sinsheim, Baden, then Güldendorf near Odessa (1819), then Campbell County, South Dakota.",
            "stops": [
                {"label": "Hoffenheim", "place_id": "hoffenheim", "lat": 49.2667, "lng": 8.8333},
                {"label": "Güldendorf", "place_id": "güldendorf", "lat": 46.5500, "lng": 30.5500},
                {"label": "Campbell Co., SD", "place_id": "campbell-co", "lat": 45.7700, "lng": -100.0500},
            ],
        },
        {
            "id": "klingmann-gauangelloch",
            "name": "Gauangelloch → Güldendorf → Dakotas",
            "years": [1819, 1921],
            "branch": "stover",
            "summary": "Klingmann origin village Gauangelloch, Bammental, Baden, then Güldendorf near Odessa (1819), then Herreid, South Dakota.",
            "stops": [
                {"label": "Gauangelloch", "place_id": "gauangelloch", "lat": 49.3333, "lng": 8.7500},
                {"label": "Güldendorf", "place_id": "güldendorf", "lat": 46.5500, "lng": 30.5500},
                {"label": "Herreid, SD", "place_id": "herreid", "lat": 45.8380, "lng": -100.0720},
            ],
        },
        {
            "id": "wolfer-bonlanden",
            "name": "Bonlanden → Güldendorf → Dakotas",
            "years": [1819, 1916],
            "branch": "stover",
            "summary": "Wolfer origin village Bonlanden, Stuttgart, Württemberg, then Güldendorf near Odessa (1819), then the Dakotas.",
            "stops": [
                {"label": "Bonlanden", "place_id": "bonlanden", "lat": 48.6667, "lng": 9.2167},
                {"label": "Güldendorf", "place_id": "güldendorf", "lat": 46.5500, "lng": 30.5500},
                {"label": "Campbell Co., SD", "place_id": "campbell-co", "lat": 45.7700, "lng": -100.0500},
            ],
        },
        {
            "id": "hepperle-oberstenfeld",
            "name": "Oberstenfeld → Güldendorf → Dakotas",
            "years": [1820, 1921],
            "branch": "stover",
            "summary": "Hepperle origin village Oberstenfeld, Ludwigsburg, Württemberg, then Güldendorf near Odessa (1820), then the Dakotas.",
            "stops": [
                {"label": "Oberstenfeld", "place_id": "oberstenfeld", "lat": 49.0236, "lng": 9.3189},
                {"label": "Güldendorf", "place_id": "güldendorf", "lat": 46.5500, "lng": 30.5500},
                {"label": "Herreid, SD", "place_id": "herreid", "lat": 45.8380, "lng": -100.0720},
            ],
        },
        {
            "id": "stover-pa-va-ga",
            "name": "Oley, PA → Botetourt, VA → White / Gilmer, GA",
            "years": [1720, 1901],
            "branch": "stover",
            "summary": "Direct paternal Stover trail: Abraham Stover in Oley Township, Berks Co., PA; Jeremiah in Botetourt Co., VA and Hunting Creek, Wilkes Co., NC; Jacob and Elisha into White and Gilmer Counties, Georgia.",
            "stops": [
                {"label": "Oley Twp., PA", "place_id": "oley", "lat": 40.3865, "lng": -75.7899},
                {"label": "Botetourt Co., VA", "place_id": "botetourt", "lat": 37.5500, "lng": -79.8100},
                {"label": "Hunting Creek / Wilkesboro, NC", "place_id": "hunting-creek", "lat": 36.1457, "lng": -81.1606},
                {"label": "White Co., GA", "place_id": "white-county", "lat": 34.6460, "lng": -83.7470},
                {"label": "Gilmer Co., GA", "place_id": "gilmer", "lat": 34.6900, "lng": -84.4600},
            ],
        },
        {
            "id": "mcconnell-pa-nc",
            "name": "Chartier's Landing, PA → Rowan / Bladen, NC → Macon / Cherokee, NC",
            "years": [1720, 1850],
            "branch": "stover",
            "summary": "McConnell line: William McConnell (abt 1720) at Chartier's Landing, Cumberland Co., PA; Nancy Jane Coles later in Somerset, PA; Philip McConnell and Sarah McClelland married 18 Feb 1763 in Rowan Co., NC; William Philip McConnell Sr. and Rachel Adams in Iredell, Macon/Franklin, and Cherokee Counties, NC.",
            "stops": [
                {"label": "Chartier's Landing, PA", "place_id": "chartier's-landing", "lat": 40.4650, "lng": -80.0630},
                {"label": "Somerset, PA", "place_id": "somerset", "lat": 40.0084, "lng": -79.0781},
                {"label": "Bladen Co., NC", "place_id": "bladen-county", "lat": 34.6140, "lng": -78.5630},
                {"label": "Rowan Co., NC", "place_id": "rowan-county", "lat": 35.6394, "lng": -80.5246},
                {"label": "Iredell Co., NC", "place_id": "iredell-county", "lat": 35.8070, "lng": -80.8870},
                {"label": "Franklin, Macon Co., NC", "place_id": "franklin-macon", "lat": 35.1823, "lng": -83.3815},
                {"label": "Cherokee Co., NC", "place_id": "cherokee-county", "lat": 35.1400, "lng": -84.0600},
            ],
        },
        {
            "id": "holden-va-sc-ga",
            "name": "Virginia → South Carolina → Gilmer Co., GA",
            "years": [1742, 1866],
            "branch": "stover",
            "summary": "Holden line: Richard Holden Sr. born in Virginia (1742), later South Carolina; Uriah Holden died in Gilmer County, Georgia. Bearden and Johnson families also settled Gilmer County.",
            "stops": [
                {"label": "Virginia", "place_id": "virginia", "lat": 37.4316, "lng": -78.6569},
                {"label": "South Carolina", "place_id": "south-carolina", "lat": 33.8361, "lng": -81.1637},
                {"label": "Pickens Co., SC", "place_id": "pickens-sc", "lat": 34.8830, "lng": -82.7070},
                {"label": "Gilmer Co., GA", "place_id": "gilmer", "lat": 34.6900, "lng": -84.4600},
            ],
        },
        {
            "id": "stiles-va-ga-nc",
            "name": "Virginia → Savannah → Haywood / Jackson, NC",
            "years": [1757, 1833],
            "branch": "stover",
            "summary": "Sgt. John Stiles Sr. born in Virginia, enlisted 4 Mar 1776 in Savannah, GA, and died in Haywood/Jackson County, NC, buried at Dills Cemetery, Sylva.",
            "stops": [
                {"label": "Virginia", "place_id": "virginia", "lat": 37.4316, "lng": -78.6569},
                {"label": "Savannah, GA", "place_id": "savannah", "lat": 32.0809, "lng": -81.0912},
                {"label": "Haywood Co., NC", "place_id": "haywood", "lat": 35.5500, "lng": -82.9800},
                {"label": "Sylva, NC", "place_id": "sylva", "lat": 35.3737, "lng": -83.2257},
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
