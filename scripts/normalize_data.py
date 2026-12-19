#!/usr/bin/env python3
"""Normalize the Phase 7 public family-tree archive into app JSON files."""

from __future__ import annotations

import json
import re
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "data" / "source-public-family-tree.json"
OUT = ROOT / "data"

MONTHS = {
    "jan": 1, "january": 1, "feb": 2, "february": 2, "mar": 3, "march": 3,
    "apr": 4, "april": 4, "may": 5, "jun": 6, "june": 6, "jul": 7, "july": 7,
    "aug": 8, "august": 8, "sep": 9, "sept": 9, "september": 9, "oct": 10,
    "october": 10, "nov": 11, "november": 11, "dec": 12, "december": 12,
}

HERITAGE_RULES = [
    ("flanders", "Belgian Flanders", [
        "donckers", "de roover", "impens", "cavens", "van broeck", "beeldens",
        "moenssens", "hey", "van damme", "deckers", "kieldrecht", "beveren",
        "lokeren", "mechelen", "malines", "kallo", "melsele", "verrebroek",
    ]),
    ("sicily", "Sicily & Omaha Little Italy", [
        "nigro", "finocchiaro", "failla", "inno", "carlentini", "sicily", "omaha",
    ]),
    ("scotland-ireland", "Scotland, Ireland & Toronto", [
        "gallagher", "gallacher", "galagher", "neeson", "nieson", "greenan", "docherty",
        "docharty", "brown", "coulter", "currie", "reilly", "mccann", "mcgurk",
        "motherwell", "scotland", "toronto",
    ]),
    ("german-midwest", "German Midwest (Trier / Baden / Erie)", [
        "lang", "hecker", "trier", "erie",
    ]),
    ("appalachia", "Appalachian & Revolutionary War", [
        "stover", "holden", "hughes", "lindsay", "stiles", "mcconnell", "clore",
        "cloer", "johnson", "mathis", "mason", "macon", "fannin", "ellijay",
        "haywood", "cowee", "gilmer",
    ]),
    ("german-russian", "German-Russian Württemberg → Odessa → Dakotas", [
        "quenzer", "klingman", "klingmann", "klingmännin", "wolfer", "ebinger", "lautermilch",
        "güldendorf", "gueldendorf", "odessa", "russia", "campbell", "herreid",
    ]),
    ("overland", "Overland Trail & Biddle Line", [
        "biddle", "stone", "stonehouse", "pruitt", "maxfield", "vanlandingham",
        "luce", "pearce", "ogden", "walsall",
    ]),
]


def slug_id(branch: str, ahnentafel: int | None, gedcom: str) -> str:
    if ahnentafel:
        return f"{branch}-{ahnentafel}"
    return gedcom.strip("@").lower()


def confidence_tag(score: int | None) -> str:
    if score is None:
        return "[Unverified]"
    if score >= 85:
        return "[Confirmed]"
    if score >= 50:
        return "[Likely]"
    return "[Unverified]"


def parse_year_token(text: str) -> int | None:
    m = re.search(r"\b(1[5-9]\d{2}|20[0-1]\d)\b", text)
    return int(m.group(1)) if m else None


def parse_full_date(text: str) -> dict | None:
    text = text.strip()
    # 14 Feb 1923 / 4 Nov 1653 / 30/31 Jan 1663
    m = re.search(
        r"(?:(?P<qual>abt|about|ca\.?|circa|bef(?:ore)?|after|prob\.?)\s+)?"
        r"(?:(?P<d1>\d{1,2})(?:/(?P<d2>\d{1,2}))?\s+)?"
        r"(?:(?P<mon>Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|"
        r"Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|"
        r"Dec(?:ember)?)\s+)?"
        r"(?P<year>1[5-9]\d{2}|20[0-1]\d)s?",
        text,
        re.I,
    )
    if not m:
        year = parse_year_token(text)
        if not year:
            return None
        return {"year": year, "display": str(year), "precision": "year"}
    year = int(m.group("year"))
    month = MONTHS.get((m.group("mon") or "").lower()[:3]) if m.group("mon") else None
    day = int(m.group("d1")) if m.group("d1") else None
    precision = "day" if day and month else "month" if month else "year"
    if m.group("qual"):
        precision = "approx"
    display_parts = []
    if day and month:
        display_parts.append(f"{day} {m.group('mon')}")
    elif month:
        display_parts.append(m.group("mon"))
    display_parts.append(str(year) + ("s" if text[m.end() - 1 : m.end()] == "s" or "1850s" in text else ""))
    display = " ".join(display_parts)
    if m.group("qual"):
        display = f"{m.group('qual')} {display}"
    iso = f"{year:04d}"
    if month:
        iso += f"-{month:02d}"
        if day:
            iso += f"-{day:02d}"
    return {"year": year, "month": month, "day": day, "iso": iso, "display": display, "precision": precision}


def extract_place(fragment: str) -> str | None:
    fragment = fragment.strip(" ;,.")
    fragment = re.sub(
        r"^(?:b\.|d\.|m\.|born|died|married|death|burial)\s*",
        "",
        fragment,
        flags=re.I,
    )
    # drop leading date
    fragment = re.sub(
        r"^(?:abt|about|ca\.?|circa|bef(?:ore)?|after|prob\.?)?\s*"
        r"(?:\d{1,2}(?:/\d{1,2})?\s+)?"
        r"(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|"
        r"Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|"
        r"Dec(?:ember)?)?\s*"
        r"(?:/\s*)?(?:\d{1,2}\s+)?"
        r"(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|"
        r"Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|"
        r"Dec(?:ember)?)?\s*"
        r"(?:1[5-9]\d{2}|20[0-1]\d)s?\s*",
        "",
        fragment,
        flags=re.I,
    ).strip(" ;,.")
    fragment = re.split(r",\s*d\.", fragment, flags=re.I)[0].strip(" ;,.")
    fragment = re.sub(r"^\((.*)\)$", r"\1", fragment).strip()
    if not fragment or fragment.lower() in {"no death recorded", "no open record matched this pass"}:
        return None
    if len(fragment) > 90:
        fragment = fragment[:90].rsplit(" ", 1)[0]
    return fragment or None


def parse_vitals(facts: list, burial: dict | None, name: str) -> dict:
    claims = [f.get("claim", "") for f in facts if isinstance(f, dict)]
    blob = " ; ".join(claims)
    birth = death = marriage = None
    birth_place = death_place = marriage_place = None
    primary = claims[0] if claims else ""

    # Work claim-by-claim so a spouse's dates do not leak onto this person.
    for claim in claims:
        if not birth:
            b = re.search(r"\bb\.\s*([^;]+)", claim, re.I)
            if b:
                birth = parse_full_date(b.group(1))
                birth_place = extract_place(b.group(1))
            elif re.search(r"\bProbably\b.+\bb\.\s*", claim, re.I):
                b = re.search(r"\bb\.\s*([^;]+)", claim, re.I)
                if b:
                    birth = parse_full_date(b.group(1))
                    birth_place = extract_place(b.group(1))
        if not death:
            # Ignore parenthetical spouse deaths such as "(d. bef. 1837".
            if "wife of" in claim.lower() and re.search(r"\(d\.\s*", claim, re.I):
                d = None
            else:
                d = re.search(r"\bd\.\s*([^;]+)", claim, re.I)
            if d:
                death = parse_full_date(d.group(1))
                death_place = extract_place(d.group(1))
            if not death:
                d2 = re.search(r"\bdeath\s+([^;]+)", claim, re.I)
                if d2:
                    death = parse_full_date(d2.group(1))
                    death_place = extract_place(d2.group(1))
            if not death:
                d3 = re.search(r"\bd\.\s*(before|bef\.?)\s*([^;]+)", claim, re.I)
                if d3 and "wife of" not in claim.lower():
                    death = parse_full_date("before " + d3.group(2))
                    death_place = extract_place(d3.group(2))
        if not marriage:
            m = re.search(r"\bm\.\s*([^;]+)", claim, re.I)
            if m:
                marriage = parse_full_date(m.group(1))
                marriage_place = extract_place(m.group(1))
            else:
                m2 = re.search(r"married[^0-9]{0,48}(\d{1,2}\s+\w+\s+\d{4}|\d{4})", claim, re.I)
                if m2:
                    marriage = parse_full_date(m2.group(1))

        if (not birth or not death) and re.search(r"\b\d{4}\s*[-–]\s*\d{4}\b", claim):
            rng = re.search(r"\b(1[5-9]\d{2}|20[0-1]\d)\s*[-–]\s*(1[5-9]\d{2}|20[0-1]\d)\b", claim)
            if rng and "census" not in claim.lower():
                birth = birth or {"year": int(rng.group(1)), "display": rng.group(1), "precision": "year", "iso": rng.group(1)}
                death = death or {"year": int(rng.group(2)), "display": rng.group(2), "precision": "year", "iso": rng.group(2)}

        # Birth year only, e.g. "b. 1821 Güldendorf" already handled; also "Born at ..."
        if not birth:
            born = re.search(r"\bBorn(?:\s+at)?\s+([^;]+)", claim, re.I)
            if born:
                birth = parse_full_date(born.group(1) + " " + claim)
                birth_place = extract_place(born.group(1))

        # Year-only births such as "b. 1815 South Carolina"
    if not birth:
        b = re.search(r"\bb\.\s*((?:abt|ca\.?)?\s*(?:1[5-9]\d{2}|20[0-1]\d)[^;]*)", blob, re.I)
        if b:
            birth = parse_full_date(b.group(1))
            birth_place = extract_place(b.group(1))
    if not birth:
        listed = re.search(r"\b(?:Wolfer|Klingmann|Klingman)\s+(1[5-9]\d{2}|20[0-1]\d)\b", blob)
        if listed:
            birth = parse_full_date(listed.group(1))

    burial_place = None
    if isinstance(burial, dict):
        burial_place = burial.get("place")
    elif isinstance(burial, str):
        burial_place = burial

    # Clean noisy places
    if birth_place:
        birth_place = re.sub(r"\s*\(tree.*$", "", birth_place).strip(" ,")
        if birth_place.startswith("/"):
            birth_place = birth_place.lstrip("/ ").strip()

    return {
        "birth": birth,
        "death": death,
        "marriage": marriage,
        "birth_place": birth_place,
        "death_place": death_place,
        "marriage_place": marriage_place,
        "burial_place": burial_place,
        "vital_summary": primary or None,
    }


def classify_heritage(person: dict) -> list[str]:
    hay = " ".join(
        [
            person.get("name") or "",
            person.get("birth_place") or "",
            person.get("death_place") or "",
            person.get("burial_place") or "",
            person.get("vital_summary") or "",
            " ".join(o.get("detail", "") if isinstance(o, dict) else str(o) for o in person.get("occupations") or []),
            " ".join(h.get("detail", "") if isinstance(h, dict) else str(h) for h in person.get("historical_links") or []),
        ]
    ).lower()
    tags = []
    for key, _label, needles in HERITAGE_RULES:
        if any(n in hay for n in needles):
            tags.append(key)
    if not tags:
        tags.append("flanders" if person.get("branch") == "donckers" else "appalachia")
    return tags


def collect_citations(rec: dict) -> list[dict]:
    seen = set()
    citations = []

    def add(url: str, label: str | None = None, kind: str = "source"):
        if not url or url in seen:
            return
        seen.add(url)
        citations.append({"url": url, "label": label or url, "kind": kind})

    for bucket in ("verified_facts", "stories", "corrections", "conflicts", "occupations", "military", "historical_links"):
        for item in rec.get(bucket) or []:
            if not isinstance(item, dict):
                continue
            for src in item.get("sources") or []:
                if isinstance(src, str) and src.startswith("http"):
                    add(src)
                elif isinstance(src, str):
                    add(src, src, "note")
    burial = rec.get("burial")
    if isinstance(burial, dict):
        for src in burial.get("sources") or []:
            if isinstance(src, str) and src.startswith("http"):
                add(src, src, "burial")
    for media in rec.get("media_leads") or []:
        if isinstance(media, dict) and media.get("url"):
            add(media["url"], media.get("type") or media["url"], media.get("type") or "media")
    return citations


def lifespan_years(person: dict) -> tuple[int | None, int | None]:
    birth = (person.get("birth") or {}).get("year")
    death = (person.get("death") or {}).get("year")
    if birth and not death:
        death = min(birth + 78, 2018)
    if death and not birth:
        birth = max(death - 72, 1587)
    return birth, death


def main() -> None:
    source = json.loads(SOURCE.read_text())
    raw_people = source["people"]

    people = []
    by_branch_ahn: dict[tuple[str, int], dict] = {}

    for gedcom, rec in raw_people.items():
        vitals = parse_vitals(rec.get("verified_facts") or [], rec.get("burial"), rec["name"])
        score = rec.get("confidence_score")
        person = {
            "id": slug_id(rec["branch"], rec.get("ahnentafel"), gedcom),
            "gedcom_id": gedcom,
            "name": rec["name"],
            "branch": rec["branch"],
            "ahnentafel": rec.get("ahnentafel"),
            "generation": rec.get("generation"),
            "living_status": "deceased",
            "sex": "male" if rec.get("ahnentafel") and rec["ahnentafel"] % 2 == 0 else "female",
            "confidence_score": score,
            "confidence_tag": confidence_tag(score),
            "confidence_rationale": rec.get("confidence_rationale"),
            "occupations": rec.get("occupations") or [],
            "stories": rec.get("stories") or [],
            "corrections": rec.get("corrections") or [],
            "conflicts": rec.get("conflicts") or [],
            "verified_facts": rec.get("verified_facts") or [],
            "historical_links": rec.get("historical_links") or [],
            "military": rec.get("military") or [],
            "missing_relatives": rec.get("missing_relatives") or [],
            "open_leads": rec.get("open_leads") or [],
            "media_leads": rec.get("media_leads") or [],
            "burial": rec.get("burial"),
            **vitals,
        }
        person["heritage"] = classify_heritage(person)
        person["citations"] = collect_citations(rec)
        people.append(person)
        if person["ahnentafel"]:
            by_branch_ahn[(person["branch"], person["ahnentafel"])] = person

    # Visual roots — living people remain excluded.
    roots = [
        {
            "id": "root-family",
            "gedcom_id": None,
            "name": "Donckers & Stover",
            "branch": "both",
            "ahnentafel": 1,
            "generation": 0,
            "living_status": "anchor",
            "sex": None,
            "confidence_score": 100,
            "confidence_tag": "[Confirmed]",
            "confidence_rationale": "Visual archive root. Living generations are omitted for privacy.",
            "occupations": [],
            "stories": [{
                "detail": "Public historical archive of the verified Donckers and Stover lines, 1587–2013. Generation 1 parents remain private.",
                "confidence": "[Confirmed]",
                "sources": [],
            }],
            "corrections": [],
            "conflicts": [],
            "verified_facts": [{"claim": "Privacy-safe branch anchors connect to Generation 2 grandparents.", "confidence": "[Confirmed]", "sources": []}],
            "historical_links": [],
            "military": [],
            "missing_relatives": [],
            "open_leads": [],
            "media_leads": [],
            "burial": None,
            "birth": None,
            "death": None,
            "marriage": None,
            "birth_place": None,
            "death_place": None,
            "marriage_place": None,
            "burial_place": None,
            "vital_summary": "Verified family archive, 1587–2013",
            "heritage": ["flanders", "appalachia"],
            "citations": [],
            "is_anchor": True,
        },
        {
            "id": "root-donckers",
            "gedcom_id": None,
            "name": "Donckers Line",
            "branch": "donckers",
            "ahnentafel": 1,
            "generation": 1,
            "living_status": "anchor",
            "sex": None,
            "confidence_score": 100,
            "confidence_tag": "[Confirmed]",
            "confidence_rationale": "Visual branch root connecting to the four Donckers-line grandparents.",
            "occupations": [],
            "stories": [{
                "detail": "Paternal and maternal grandparents of the Donckers line: August & Luciella Donckers, Francis & Rosina Brown.",
                "confidence": "[Confirmed]",
                "sources": [],
            }],
            "corrections": [],
            "conflicts": [],
            "verified_facts": [{"claim": "Connects Generation 2 Ahnentafel 4–7 on the Donckers branch.", "confidence": "[Confirmed]", "sources": []}],
            "historical_links": [],
            "military": [],
            "missing_relatives": [],
            "open_leads": [],
            "media_leads": [],
            "burial": None,
            "birth": {"year": 1922, "display": "1922", "precision": "year", "iso": "1922"},
            "death": {"year": 2018, "display": "2018", "precision": "year", "iso": "2018"},
            "marriage": None,
            "birth_place": "Chicago / Superior / Omaha",
            "death_place": None,
            "marriage_place": None,
            "burial_place": None,
            "vital_summary": "Branch anchor for Donckers Generation 2",
            "heritage": ["flanders", "sicily", "scotland-ireland"],
            "citations": [],
            "is_anchor": True,
        },
        {
            "id": "root-stover",
            "gedcom_id": None,
            "name": "Stover Line",
            "branch": "stover",
            "ahnentafel": 1,
            "generation": 1,
            "living_status": "anchor",
            "sex": None,
            "confidence_score": 100,
            "confidence_tag": "[Confirmed]",
            "confidence_rationale": "Visual branch root connecting to the four Stover-line grandparents.",
            "occupations": [],
            "stories": [{
                "detail": "Paternal and maternal grandparents of the Stover line: Arville & Cora Stover, Milton & Lucille Quenzer.",
                "confidence": "[Confirmed]",
                "sources": [],
            }],
            "corrections": [],
            "conflicts": [],
            "verified_facts": [{"claim": "Connects Generation 2 Ahnentafel 4–7 on the Stover branch.", "confidence": "[Confirmed]", "sources": []}],
            "historical_links": [],
            "military": [],
            "missing_relatives": [],
            "open_leads": [],
            "media_leads": [],
            "burial": None,
            "birth": {"year": 1912, "display": "1912", "precision": "year", "iso": "1912"},
            "death": {"year": 2010, "display": "2010", "precision": "year", "iso": "2010"},
            "marriage": None,
            "birth_place": "Georgia / Dakotas / California",
            "death_place": None,
            "marriage_place": None,
            "burial_place": None,
            "vital_summary": "Branch anchor for Stover Generation 2",
            "heritage": ["appalachia", "german-russian", "overland"],
            "citations": [],
            "is_anchor": True,
        },
    ]

    people_out = roots + people
    id_by_branch_ahn = {(p["branch"], p["ahnentafel"]): p["id"] for p in people if p.get("ahnentafel")}

    parent_child = []
    spouses = []

    # Branch roots to generation 2
    for branch, root_id in (("donckers", "root-donckers"), ("stover", "root-stover")):
        parent_child.append({"id": f"pc-family-{branch}", "parent": "root-family", "child": root_id, "relation": "branch"})
        for ahn in (4, 5, 6, 7):
            child = id_by_branch_ahn.get((branch, ahn))
            if child:
                parent_child.append({
                    "id": f"pc-{root_id}-{child}",
                    "parent": root_id,
                    "child": child,
                    "relation": "anchor-descendant",
                })

    for person in people:
        ahn = person.get("ahnentafel")
        branch = person["branch"]
        if not ahn:
            continue
        father = id_by_branch_ahn.get((branch, ahn * 2))
        mother = id_by_branch_ahn.get((branch, ahn * 2 + 1))
        if father:
            parent_child.append({
                "id": f"pc-{father}-{person['id']}",
                "parent": father,
                "child": person["id"],
                "relation": "father",
            })
        if mother:
            parent_child.append({
                "id": f"pc-{mother}-{person['id']}",
                "parent": mother,
                "child": person["id"],
                "relation": "mother",
            })
        if ahn % 2 == 0:
            spouse_id = id_by_branch_ahn.get((branch, ahn + 1))
            if spouse_id:
                spouses.append({
                    "id": f"sp-{person['id']}-{spouse_id}",
                    "a": person["id"],
                    "b": spouse_id,
                    "marriage": person.get("marriage") or next((p.get("marriage") for p in people if p["id"] == spouse_id), None),
                })

    lineages = {
        "schema_version": "1.0",
        "privacy_note": source["privacy_note"],
        "roots": [
            {"id": "root-family", "label": "Donckers & Stover", "generation": 0},
            {"id": "root-donckers", "label": "Donckers Line", "generation": 1, "branch": "donckers"},
            {"id": "root-stover", "label": "Stover Line", "generation": 1, "branch": "stover"},
        ],
        "parent_child": parent_child,
        "spouses": spouses,
        "heritage_lineages": [
            {
                "id": "flanders",
                "name": "Belgian Flanders 1587–1907",
                "years": [1587, 1907],
                "branch": "donckers",
                "summary": "Lokeren, Mechelen, Beveren-Waas, Kieldrecht and Kallo — from Jan de Roover (1587) through the Donckers, Impens, Cavens, De Roover and Van Broeck households.",
                "path": ["Lokeren", "Mechelen", "Beveren-Waas", "Kieldrecht", "Kallo", "Superior, WI", "Chicago"],
                "people_heritage": "flanders",
            },
            {
                "id": "appalachia",
                "name": "Appalachian & Revolutionary War 1757–1956",
                "years": [1757, 1956],
                "branch": "stover",
                "summary": "DAR Patriot John Stiles Sr. (#A204398), the 1837 Macon County McConnell deed, Cowee and Fannin County, and the Stover–Holden mountain families of north Georgia.",
                "path": ["Virginia", "Savannah, GA", "Haywood Co., NC", "Macon Co., NC", "Fannin Co., GA", "Ellijay, GA"],
                "people_heritage": "appalachia",
            },
            {
                "id": "german-russian",
                "name": "German-Russian Württemberg → Odessa → North Dakota 1804–1922",
                "years": [1804, 1922],
                "branch": "stover",
                "summary": "Black Sea German colonists after the 1804 manifesto: Ulm to Güldendorf near Odessa, then Campbell and Corson Counties, South Dakota, and later California.",
                "path": ["Württemberg", "Ulm", "Güldendorf / Odessa", "Campbell Co., SD", "McLaughlin, SD", "Lodi / Manteca, CA"],
                "people_heritage": "german-russian",
            },
            {
                "id": "overland",
                "name": "Overland Trail Biddle Line",
                "years": [1805, 1892],
                "branch": "stover",
                "summary": "Thomas Biddle of Walsall died crossing the plains in August 1865; Harriet Westley continued to Ogden, Utah, where the Stone family later appears.",
                "path": ["Walsall, England", "American Plains (1865)", "Ogden, UT", "San Diego, CA"],
                "people_heritage": "overland",
            },
            {
                "id": "sicily",
                "name": "Carlentini → Omaha Little Italy",
                "years": [1889, 1990],
                "branch": "donckers",
                "summary": "Nigro and Finocchiaro emigrants from Carlentini, Siracusa, who settled Omaha’s Little Italy.",
                "path": ["Carlentini, Sicily", "Omaha, NE"],
                "people_heritage": "sicily",
            },
            {
                "id": "scotland-ireland",
                "name": "Scotland, Ireland & the Chicago Browns",
                "years": [1884, 1978],
                "branch": "donckers",
                "summary": "Gallagher, Neeson, Docherty and Brown households linking Motherwell, Toronto and Chicago’s west and south sides.",
                "path": ["Motherwell", "Toronto", "Chicago"],
                "people_heritage": "scotland-ireland",
            },
        ],
    }

    # Timeline
    events = [
        {
            "id": "evt-1587",
            "year": 1587,
            "end_year": 1587,
            "title": "Jan de Roover born in Lokeren",
            "era": "1587–1700s Flanders",
            "kind": "life",
            "summary": "Deepest verified Donckers-line root: Jan de Roover, born 1587 in Lokeren, Spanish Netherlands.",
            "people": ["donckers-2112"],
        },
        {
            "id": "evt-80-years",
            "year": 1568,
            "end_year": 1648,
            "title": "Eighty Years' War & the Spanish Netherlands",
            "era": "1587–1700s Flanders",
            "kind": "era",
            "summary": "The de Roover and later Donckers households lived in the Spanish Netherlands during and after the Eighty Years' War.",
            "people": ["donckers-2112", "donckers-1056", "donckers-528", "donckers-512"],
        },
        {
            "id": "evt-1653",
            "year": 1653,
            "end_year": 1653,
            "title": "Physician line begins in Mechelen",
            "era": "1587–1700s Flanders",
            "kind": "life",
            "summary": "Joannes Franciscus Donckers Sr. born 4 Nov 1653 in Malines (Mechelen).",
            "people": ["donckers-512"],
        },
        {
            "id": "evt-revolution",
            "year": 1776,
            "end_year": 1783,
            "title": "American Revolution — DAR Patriot John Stiles Sr.",
            "era": "1750s–1830s Revolution & Frontier",
            "kind": "era",
            "summary": "John Stiles Sr., DAR Patriot Ancestor #A204398, served as a private in the Georgia Militia and sergeant in the Continental Army.",
            "people": ["stover-172", "stover-86", "stover-87"],
        },
        {
            "id": "evt-1804",
            "year": 1804,
            "end_year": 1817,
            "title": "Tsar Alexander I Manifesto & Ulm → Güldendorf migration",
            "era": "1817–1865 Migrations & Civil War",
            "kind": "era",
            "summary": "The 1804 manifesto invited German colonists to New Russia; Württemberg families moved via Ulm toward Güldendorf near Odessa, including the later Quenzer and Klingmann lines.",
            "people": ["stover-48", "stover-49", "stover-52", "stover-24", "stover-26"],
        },
        {
            "id": "evt-1830",
            "year": 1830,
            "end_year": 1831,
            "title": "Belgian Revolution",
            "era": "1750s–1830s Revolution & Frontier",
            "kind": "era",
            "summary": "Independence of Belgium. Egiedius Donckers was born in Kieldrecht in 1830; Flanders households continued under the new kingdom.",
            "people": ["donckers-32", "donckers-33", "donckers-64", "donckers-16"],
        },
        {
            "id": "evt-1837",
            "year": 1837,
            "end_year": 1838,
            "title": "Macon County, NC McConnell Deed",
            "era": "1750s–1830s Revolution & Frontier",
            "kind": "era",
            "summary": "William McConnell died before 27 Feb 1837; the Macon County deed names heirs including Kesiah (McConnell) Stiles. Rachael Stiles married Larkin Lindsay in 1838.",
            "people": ["stover-174", "stover-175", "stover-87", "stover-43", "stover-42"],
        },
        {
            "id": "evt-civil-war",
            "year": 1861,
            "end_year": 1865,
            "title": "American Civil War",
            "era": "1817–1865 Migrations & Civil War",
            "kind": "era",
            "summary": "Appalachian families lived through the war years. A Lindsay son, George J. Lindsay, died in Staunton, VA in December 1861.",
            "people": ["stover-42", "stover-43", "stover-40", "stover-20", "stover-16", "stover-18"],
        },
        {
            "id": "evt-1865",
            "year": 1865,
            "end_year": 1865,
            "title": "Overland Trail — Thomas Biddle dies on the Plains",
            "era": "1817–1865 Migrations & Civil War",
            "kind": "era",
            "summary": "Thomas Biddle died in August 1865 crossing the American Plains; Harriet Westley continued to Ogden, Utah.",
            "people": ["stover-114", "stover-57", "stover-56"],
        },
        {
            "id": "evt-immigration",
            "year": 1880,
            "end_year": 1920,
            "title": "Atlantic & Black Sea immigrations",
            "era": "1880–1945 Immigration & WWII",
            "kind": "era",
            "summary": "Sicilian, Scottish, Belgian and German-Russian households reached Omaha, Chicago, Superior, the Dakotas and California.",
            "people": ["donckers-8", "donckers-9", "donckers-10", "donckers-11", "stover-12", "stover-24", "stover-26"],
        },
        {
            "id": "evt-wwii",
            "year": 1941,
            "end_year": 1945,
            "title": "World War II — Army Purple Heart, Navy, Marines",
            "era": "1880–1945 Immigration & WWII",
            "kind": "era",
            "summary": "August Donckers (Army, Purple Heart), Francis Brown (Navy) and Milton Quenzer (Marine Corps, 1st Marine Division) served in WWII.",
            "people": ["donckers-4", "donckers-6", "stover-6"],
        },
        {
            "id": "evt-modern",
            "year": 1945,
            "end_year": 2013,
            "title": "Modern heritage years",
            "era": "1945–2013 Modern Heritage",
            "kind": "era",
            "summary": "The grandparents' generation lived into the late 20th and early 21st centuries in Illinois, Georgia, California and Nebraska.",
            "people": ["donckers-4", "donckers-5", "donckers-6", "donckers-7", "stover-4", "stover-5", "stover-6", "stover-7"],
        },
    ]

    milestones = []
    lifespans = []
    for person in people:
        birth_year, death_year = lifespan_years(person)
        if person.get("birth") and person["birth"].get("year"):
            milestones.append({
                "id": f"ms-b-{person['id']}",
                "year": person["birth"]["year"],
                "person_id": person["id"],
                "kind": "birth",
                "title": f"{person['name']} born",
                "place": person.get("birth_place"),
            })
        if person.get("death") and person["death"].get("year"):
            milestones.append({
                "id": f"ms-d-{person['id']}",
                "year": person["death"]["year"],
                "person_id": person["id"],
                "kind": "death",
                "title": f"{person['name']} died",
                "place": person.get("death_place"),
            })
        if birth_year and death_year:
            lifespans.append({
                "person_id": person["id"],
                "name": person["name"],
                "branch": person["branch"],
                "generation": person["generation"],
                "start": birth_year,
                "end": death_year,
                "estimated": not (person.get("birth") and person.get("death")),
            })

    timeline = {
        "schema_version": "1.0",
        "span": {"start": 1587, "end": 2013},
        "eras": [
            {"id": "flanders", "label": "1587–1700s Flanders", "start": 1587, "end": 1749},
            {"id": "revolution", "label": "1750s–1830s Revolution & Frontier", "start": 1750, "end": 1839},
            {"id": "migrations", "label": "1817–1865 Migrations & Civil War", "start": 1817, "end": 1865},
            {"id": "immigration", "label": "1880–1945 Immigration & WWII", "start": 1880, "end": 1945},
            {"id": "modern", "label": "1945–2013 Modern Heritage", "start": 1945, "end": 2013},
        ],
        "events": events,
        "milestones": sorted(milestones, key=lambda m: (m["year"], m["kind"])),
        "lifespans": sorted(lifespans, key=lambda x: (x["branch"], x["generation"], x["start"])),
        "journeys": lineages["heritage_lineages"],
    }

    pruned = {
        "schema_version": "1.0",
        "privacy_note": source["privacy_note"],
        "pruned_branches": source["pruned_branches"],
        "non_tree_spouses": source["non_tree_persons"],
        "confidence_legend": source["confidence_legend"],
    }

    people_doc = {
        "schema_version": "1.0",
        "generated": source.get("generated"),
        "privacy_note": source["privacy_note"],
        "scope": source["scope"],
        "confidence_legend": source["confidence_legend"],
        "counts": {
            "verified_ancestors": len(people),
            "anchors": len(roots),
            "donckers": sum(1 for p in people if p["branch"] == "donckers"),
            "stover": sum(1 for p in people if p["branch"] == "stover"),
        },
        "people": people_out,
    }

    (OUT / "people.json").write_text(json.dumps(people_doc, indent=2, ensure_ascii=False) + "\n")
    (OUT / "lineages.json").write_text(json.dumps(lineages, indent=2, ensure_ascii=False) + "\n")
    (OUT / "timeline.json").write_text(json.dumps(timeline, indent=2, ensure_ascii=False) + "\n")
    (OUT / "pruned-branches.json").write_text(json.dumps(pruned, indent=2, ensure_ascii=False) + "\n")

    living = [p for p in people_out if p.get("living_status") not in {"deceased", "anchor"}]
    print(f"Wrote {len(people)} ancestors + {len(roots)} anchors")
    print(f"parent_child={len(parent_child)} spouses={len(spouses)} milestones={len(milestones)} lifespans={len(lifespans)}")
    print(f"living_or_unknown={living}")
    missing_birth = [p["name"] for p in people if not p.get("birth")]
    print(f"missing birth ({len(missing_birth)}): {missing_birth[:12]}...")


if __name__ == "__main__":
    main()
