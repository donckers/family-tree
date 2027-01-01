#!/usr/bin/env python3
"""Normalize the Phase 12 / v10.0 public family-tree archive into app JSON files."""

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

# Include 15th-century Renaissance years (ca. 1405) through the 2010s.
YEAR_RE = r"1[4-9]\d{2}|20[0-1]\d"

HERITAGE_RULES = [
    ("flanders", "Belgian Flanders", [
        "donckers", "de roover", "impens", "cavens", "van broeck", "beeldens",
        "moenssens", "hey", "van damme", "deckers", "kieldrecht", "beveren",
        "lokeren", "mechelen", "malines", "kallo", "melsele", "verrebroek",
        "melsbroek", "antwerp", "anvers", "hockaert", "greyns", "verhoeven",
        "viers", "woensel", "beigem", "grimbergen", "sint-jacobskerk",
        "eksaarde", "sinaai", "vrasene", "temse", "hulst", "lamswaarde",
        "hengstdijk", "koewacht", "waasland", "eppegem", "s rovers",
        "de roovere", "van ertborn", "ertborn", "onghenaets", "sappen",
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
    (        "appalachia", "Appalachian & Revolutionary War", [
        "stover", "holden", "hughes", "lindsay", "stiles", "mcconnell", "clore",
        "cloer", "mcgaughey", "matthews", "johnson", "mathis", "mason", "macon", "fannin", "ellijay",
        "haywood", "cowee", "gilmer", "bearden", "hulsey", "ralston", "rolston",
        "jewell", "fulmer", "oley", "berks", "botetourt", "lumpkin", "forsyth",
        "white county", "white co", "jamestown", "isle of wight", "surry",
        "nansemond", "charles city", "mulberry island", "lawne", "goochland",
        "loudoun", "granville", "chowan", "wiveliscombe", "heacham",
        "burgess", "burgesses", "jamestowne",
    ]),
    ("german-russian", "German-Russian Württemberg → Odessa → Dakotas", [
        "quenzer", "klingman", "klingmann", "klingmännin", "wolfer", "ebinger", "lautermilch",
        "güldendorf", "gueldendorf", "odessa", "russia", "campbell", "herreid",
        "hoffenheim", "gauangelloch", "bonlanden", "oberstenfeld", "hepperle",
        "bernhausen", "plattenhardt", "nürtingen", "nurtingen", "sternenfels",
        "kirchardt", "binau", "schefflenz", "oberkochen", "gundelsheim",
        "wichtrach", "frutigen", "kirrberg", "rauweiler", "rauwiller", "hirschland",
        "alsace", "bas-rhin", "schock", "stutzmann", "kuehner", "kühner", "bosch",
        "petersthal", "helenental", "aichtal", "grötzingen", "mössingen",
        "oberdiessbach", "konolfingen", "schützingen", "oberderdingen",
    ]),
    ("overland", "Overland Trail & Biddle / Pearce Lines", [
        "biddle", "stone", "stonehouse", "pruitt", "maxfield", "vanlandingham",
        "luce", "pearce", "jenkins", "chidark", "ogden", "walsall",
        "wednesbury", "henson walker", "horton", "haight", "limehouse", "stepney",
        "hackney", "llangynwyd", "glamorgan", "salt lake", "otoe",
        "plymouth", "devonport", "stoke damerel",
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
    m = re.search(rf"\b({YEAR_RE})\b", text)
    return int(m.group(1)) if m else None


def parse_full_date(text: str) -> dict | None:
    text = text.strip()
    text = re.sub(r"^(?:bap\.?|bapt(?:ized|ism)?|bur\.?|buried)\s+", "", text, flags=re.I)
    between = re.match(
        rf"^(?:bet(?:ween)?)\s+(?:(?:\d{{1,2}}\s+)?(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+)?({YEAR_RE})\s+and\s+",
        text,
        re.I,
    )
    if between:
        year = int(between.group(1))
        return {"year": year, "display": f"bet {year}", "precision": "approx", "iso": f"{year:04d}"}
    # 14 Feb 1923 / 4 Nov 1653 / 30/31 Jan 1663 / ca 1405
    m = re.search(
        r"(?:(?P<qual>on\s+or\s+about|abt\.?|about|ca\.?|circa|bef(?:ore)?|aft(?:er)?|prob\.?)\s+)?"
        r"(?:(?P<d1>\d{1,2})(?:/(?P<d2>\d{1,2}))?\s+)?"
        r"(?:(?P<mon>Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|"
        r"Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|"
        r"Dec(?:ember)?)\s+)?"
        rf"(?P<year>{YEAR_RE})s?",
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
        qual = m.group("qual")
        if re.fullmatch(r"on\s+or\s+about", qual, re.I):
            display = f"abt. {display}"
        else:
            display = f"{qual} {display}"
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
        r"^(?:abt|about|ca\.?|circa|bef(?:ore)?|aft(?:er)?|prob\.?)?\s*"
        r"(?:\d{1,2}(?:/\d{1,2})?\s+)?"
        r"(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|"
        r"Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|"
        r"Dec(?:ember)?)?\s*"
        r"(?:/\s*)?(?:\d{1,2}\s+)?"
        r"(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|"
        r"Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|"
        r"Dec(?:ember)?)?\s*"
        rf"(?:{YEAR_RE})s?\s*",
        "",
        fragment,
        flags=re.I,
    ).strip(" ;,.")
    fragment = re.split(r",\s*d\.", fragment, flags=re.I)[0].strip(" ;,.")
    fragment = re.sub(r"^\((.*)\)$", r"\1", fragment).strip()
    # Drop identity notes such as "(as Sebastiana Innao Finocchiaro)" that are not places.
    fragment = re.sub(r"\s*\((?:as|recorded as)\s+[^)]*\)\s*$", "", fragment, flags=re.I).strip(" ;,.")
    if re.fullmatch(r"(?:as|recorded as)\s+.+", fragment, flags=re.I):
        return None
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
            rng = re.search(rf"\b({YEAR_RE})\s*[-–]\s*({YEAR_RE})\b", claim)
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
        b = re.search(rf"\bb\.\s*((?:abt|ca\.?)?\s*(?:{YEAR_RE})[^;]*)", blob, re.I)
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


def _unknown(text: str | None) -> bool:
    return not text or text.strip().lower() in {"unknown", "none", "n/a", "not recorded"}


def parse_structured_date_place(obj: object) -> tuple[dict | None, str | None]:
    if not isinstance(obj, dict):
        return None, None
    date_text = str(obj.get("date") or "").strip()
    place = str(obj.get("place") or "").strip() or None
    parsed = None if _unknown(date_text) else parse_full_date(date_text)
    if _unknown(place):
        place = None
    return parsed, place


def marriage_from_notes(notes: list) -> tuple[dict | None, str | None]:
    for note in notes or []:
        text = str(note)
        # Ignore sibling or other-relative marriages copied into biographical notes.
        if re.search(r"\b(sister|brother|daughter|son|mother|father)\b.+\bmarried\b", text, re.I):
            continue
        match = re.search(
            r"[Mm]arried\s+.+?\s+(\d{1,2}\s+[A-Za-z]+\s+\d{4})(?:\s+in\s+([^.;]+))?",
            text,
        )
        if match:
            return parse_full_date(match.group(1)), (match.group(2).strip(" ,") if match.group(2) else None)
    return None, None


def vitals_from_record(rec: dict) -> dict:
    vitals = parse_vitals(rec.get("verified_facts") or [], rec.get("burial"), rec["name"])
    birth, birth_place = parse_structured_date_place(rec.get("birth"))
    death, death_place = parse_structured_date_place(rec.get("death"))
    if birth:
        vitals["birth"] = birth
    if birth_place:
        vitals["birth_place"] = birth_place
    if death:
        vitals["death"] = death
    if death_place:
        vitals["death_place"] = death_place

    notes = rec.get("notes") or []
    if not vitals.get("marriage"):
        marriage, marriage_place = marriage_from_notes(notes)
        if marriage:
            vitals["marriage"] = marriage
        if marriage_place and not vitals.get("marriage_place"):
            vitals["marriage_place"] = marriage_place

    for event in rec.get("life_events") or []:
        if not isinstance(event, dict):
            continue
        kind = str(event.get("event") or "").lower()
        place = str(event.get("place") or "").strip() or None
        date_text = str(event.get("date") or "").strip()
        parsed = None if _unknown(date_text) or date_text.lower().startswith("pre-") else parse_full_date(date_text)
        if kind == "birth":
            if parsed and not vitals.get("birth"):
                vitals["birth"] = parsed
            if place and not vitals.get("birth_place"):
                vitals["birth_place"] = place
        elif kind == "death":
            if parsed:
                vitals["death"] = vitals.get("death") or parsed
            if place:
                # Prefer the documented death/burial locality over a broader structured place.
                vitals["death_place"] = place
        elif kind == "marriage":
            vitals["marriage"] = vitals.get("marriage") or parsed
            if place:
                vitals["marriage_place"] = place
        elif kind == "burial" and place and not vitals.get("burial_place"):
            vitals["burial_place"] = place
        elif kind in {"migration", "immigration"} and place and not vitals.get("birth_place"):
            vitals["birth_place"] = place.split("->")[0].strip()

    # Compact personal vital notes such as "b. ca. 1773, d. aft. 1850 in Cherokee Co., NC".
    # Require a b./d. pair so another person's parenthetical dates are ignored.
    for note in notes or []:
        text = str(note)
        compact = re.search(
            r"(?<!\()b\.\s+((?:abt\.?|ca\.?|about)?\s*\d[^;]{0,40}?),\s*d\.\s+([^;]+?)(?=,\s*m\.|\s*;|$)",
            text,
            re.I,
        )
        if not compact:
            continue
        if not vitals.get("birth"):
            vitals["birth"] = parse_full_date(compact.group(1))
            place = extract_place(compact.group(1))
            if place and not re.match(r"^(?:d\.|m\.)", place, re.I):
                vitals["birth_place"] = vitals.get("birth_place") or place
        if not vitals.get("death"):
            vitals["death"] = parse_full_date(compact.group(2))
            vitals["death_place"] = vitals.get("death_place") or extract_place(compact.group(2))
        if not vitals.get("marriage"):
            married = re.search(
                r"(?<!\()m\.\s+((?:abt\.?|ca\.?|about)?\s*\d[^;]*)",
                text,
                re.I,
            )
            if married:
                vitals["marriage"] = parse_full_date(married.group(1))
                vitals["marriage_place"] = vitals.get("marriage_place") or extract_place(married.group(1))

    if not vitals.get("vital_summary"):
        parts = []
        if vitals.get("birth"):
            parts.append("b. " + vitals["birth"].get("display", "") + (f" {vitals['birth_place']}" if vitals.get("birth_place") else ""))
        if vitals.get("death"):
            parts.append("d. " + vitals["death"].get("display", "") + (f" {vitals['death_place']}" if vitals.get("death_place") else ""))
        elif vitals.get("death_place"):
            parts.append(f"d. {vitals['death_place']}")
        vitals["vital_summary"] = "; ".join(p.strip() for p in parts if p.strip()) or None
    return vitals


def synthesized_facts(rec: dict, vitals: dict) -> list[dict]:
    facts = list(rec.get("verified_facts") or [])
    if facts:
        return facts
    if vitals.get("vital_summary"):
        facts.append({
            "claim": vitals["vital_summary"],
            "confidence": rec.get("confidence") or confidence_tag(rec.get("confidence_score")),
            "sources": rec.get("sources") or [],
        })
    return facts


def synthesized_occupations(rec: dict) -> list[dict]:
    occupations = list(rec.get("occupations") or [])
    if occupations:
        return occupations
    for note in rec.get("notes") or []:
        text = str(note).strip()
        if text.lower().startswith("occupation:"):
            occupations.append({
                "detail": text.split(":", 1)[1].strip(),
                "confidence": rec.get("confidence") or confidence_tag(rec.get("confidence_score")),
                "sources": rec.get("sources") or [],
            })
    return occupations


def synthesized_military(rec: dict) -> list[dict]:
    military = list(rec.get("military") or [])
    if military:
        return military
    for event in rec.get("life_events") or []:
        if not isinstance(event, dict):
            continue
        if str(event.get("event") or "").lower() not in {"military", "military_muster"}:
            continue
        detail = " — ".join(
            part for part in (str(event.get("date") or "").strip(), str(event.get("place") or "").strip()) if part
        )
        military.append({
            "detail": detail or "Military service",
            "confidence": rec.get("confidence") or confidence_tag(rec.get("confidence_score")),
            "confidence_score": rec.get("confidence_score"),
            "sources": rec.get("sources") or [],
        })
    return military


def synthesized_stories(rec: dict) -> list[dict]:
    stories = []
    for item in rec.get("stories") or []:
        if not isinstance(item, dict):
            continue
        story = dict(item)
        title = str(story.get("title") or "").strip()
        text = str(story.get("text") or "").strip()
        detail = str(story.get("detail") or "").strip()
        if not detail:
            story["detail"] = " — ".join(part for part in (title, text) if part) or None
        stories.append(story)
    for note in rec.get("notes") or []:
        stories.append({
            "detail": note,
            "confidence": rec.get("confidence") or confidence_tag(rec.get("confidence_score")),
            "sources": rec.get("sources") or [],
        })
    return stories


def normalize_pruned_branch(item: dict) -> dict:
    return {
        "label": item.get("label") or item.get("pruned_label") or "Pruned branch",
        "gedcom_ids": item.get("gedcom_ids") or [],
        "branch": item.get("branch"),
        "generations": item.get("generations") or item.get("generation") or "",
        "confidence_score": item.get("confidence_score"),
        "reason": item.get("reason") or "",
        "replaced_by": item.get("replaced_by") or item.get("replacement") or "",
        "sources": item.get("sources") or [],
    }


# Historical non-tree spouses that predate related_to still belong on a host dossier.
HISTORICAL_NON_TREE_HOSTS = {
    "Maria Ludovica (Maria Louisa) van Megroot": "@I352539557489@",
    "Lydia M. (Scheidel, Maas) Brown": "@I75648802@",
    "Caroline (Karolina) Hepperle": "@I352539683185@",
    "Mary Elizabeth (Haywood) Stone": "@I352539681789@",
}


def normalize_non_tree_person(item: dict) -> dict:
    rec = dict(item)
    if not rec.get("related_to"):
        rec["related_to"] = HISTORICAL_NON_TREE_HOSTS.get(rec.get("name") or "")
    if not rec.get("living_status") and rec.get("death"):
        rec["living_status"] = "deceased"
    return rec


def _needle_hit(hay: str, needle: str) -> bool:
    if len(needle) <= 4:
        return re.search(rf"(^|[^a-z]){re.escape(needle)}([^a-z]|$)", hay) is not None
    return needle in hay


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
            " ".join(str(n) for n in person.get("notes") or []),
            " ".join(
                f"{e.get('event', '')} {e.get('place', '')}"
                for e in person.get("life_events") or []
                if isinstance(e, dict)
            ),
        ]
    ).lower()
    tags = []
    for key, _label, needles in HERITAGE_RULES:
        if any(_needle_hit(hay, n) for n in needles):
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

    for bucket in ("verified_facts", "stories", "corrections", "conflicts", "occupations", "military", "historical_links", "siblings"):
        for item in rec.get(bucket) or []:
            if not isinstance(item, dict):
                continue
            for src in item.get("sources") or []:
                if isinstance(src, str) and src.startswith("http"):
                    add(src)
                elif isinstance(src, str):
                    add(src, "GEDCOM family-tree export" if src.startswith("GEDCOM") else src, "note")
    burial = rec.get("burial")
    if isinstance(burial, dict):
        for src in burial.get("sources") or []:
            if isinstance(src, str) and src.startswith("http"):
                add(src, src, "burial")
    for vital_key in ("birth", "death"):
        vital = rec.get(vital_key)
        if isinstance(vital, dict):
            for src in vital.get("sources") or []:
                if isinstance(src, str) and src.startswith("http"):
                    add(src, src, vital_key)
    for media in rec.get("media_leads") or []:
        if isinstance(media, dict) and media.get("url"):
            add(media["url"], media.get("type") or media["url"], media.get("type") or "media")
    for src in rec.get("sources") or []:
        if isinstance(src, str) and src.startswith("http"):
            add(src)
        elif isinstance(src, str):
            add(src, "GEDCOM family-tree export" if src.startswith("GEDCOM") else src, "note")
    return citations


def lifespan_years(person: dict) -> tuple[int | None, int | None]:
    birth = (person.get("birth") or {}).get("year")
    death = (person.get("death") or {}).get("year")
    if birth and not death:
        death = min(birth + 78, 2018)
    if death and not birth:
        birth = max(death - 72, 1405)
    return birth, death


def main() -> None:
    source = json.loads(SOURCE.read_text())
    raw_people = source["people"]

    people = []
    by_branch_ahn: dict[tuple[str, int], dict] = {}

    for gedcom, rec in raw_people.items():
        ahnentafel = rec.get("ahnentafel")
        vitals = vitals_from_record(rec)
        score = rec.get("confidence_score")
        stories = synthesized_stories(rec)
        facts = synthesized_facts(rec, vitals)
        person = {
            "id": slug_id(rec["branch"], ahnentafel, gedcom),
            "gedcom_id": gedcom,
            "name": rec["name"],
            "branch": rec["branch"],
            "ahnentafel": ahnentafel,
            "generation": rec.get("generation"),
            "living_status": "deceased",
            "sex": "male" if ahnentafel and ahnentafel % 2 == 0 else "female",
            "confidence_score": score,
            "confidence_tag": rec.get("confidence") or confidence_tag(score),
            "confidence_rationale": rec.get("confidence_rationale"),
            "occupations": synthesized_occupations(rec),
            "stories": stories,
            "corrections": rec.get("corrections") or [],
            "conflicts": rec.get("conflicts") or [],
            "verified_facts": facts,
            "historical_links": rec.get("historical_links") or [],
            "military": synthesized_military(rec),
            "missing_relatives": rec.get("missing_relatives") or [],
            "siblings": rec.get("siblings") or [],
            "open_leads": rec.get("open_leads") or [],
            "media_leads": rec.get("media_leads") or [],
            "burial": rec.get("burial"),
            "notes": rec.get("notes") or [],
            "life_events": rec.get("life_events") or [],
            **vitals,
        }
        person["heritage"] = classify_heritage({**person, "notes": rec.get("notes") or [], "life_events": rec.get("life_events") or []})
        person["citations"] = collect_citations(rec)
        people.append(person)
        if person["ahnentafel"]:
            key = (person["branch"], person["ahnentafel"])
            if key in by_branch_ahn:
                raise SystemExit(
                    f"Ahnentafel collision in Phase 12 archive: {key} "
                    f"{by_branch_ahn[key]['name']} vs {person['name']}"
                )
            by_branch_ahn[key] = person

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
                "detail": "Public historical archive of 381 deceased verified Donckers and Stover ancestors, 1405–2013. The Donckers line reaches Generation 17 in Lokeren and Eksaarde (ca. 1405). The Stover line reaches Generation 14 in Bernhausen (1538) and colonial Virginia (ca. 1585). Both lines are complete through Generation 4. Generation 1 parents remain private.",
                "confidence": "[Confirmed]",
                "sources": [],
            }],
            "corrections": [],
            "conflicts": [],
            "verified_facts": [{"claim": "Privacy-safe branch anchors connect to Generation 2 grandparents.", "confidence": "[Confirmed]", "sources": []}],
            "historical_links": [],
            "military": [],
            "missing_relatives": [],
            "siblings": [],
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
            "vital_summary": "Verified family archive, 1405–2013",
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
            "siblings": [],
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
            "siblings": [],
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
                "name": "Belgian Flanders 1405–1907",
                "years": [1405, 1907],
                "branch": "donckers",
                "summary": "The Donckers archive now reaches Generation 17: Jan s Rovers and Zeger van Damme (ca. 1405, Lokeren and Eksaarde), documented on the 1433 tax list and 1480 Lokeren military muster. The de Roover line continues through Pieter de Roovere (ca. 1465) to Lokeren. Joannes Hockaert and Cornelia van Ertborn (ca. 1500, Antwerp) are the parents of Magdalena Hockaert. Joannes (Jan) Doncker(s) and Magdalena married 18 Aug 1551; the 1591 Abraham de Rijckere portrait diptych in Sint-Jacobskerk is documented at KIK-IRPA BALaT #61414 (https://balat.kikirpa.be/en/object/61414/). The chain then runs through Mechelen, Melsbroek, and Waasland to Chicago.",
                "path": ["Lokeren", "Eksaarde", "Antwerp", "Mechelen", "Melsbroek", "Beveren-Waas", "Verrebroek", "Kieldrecht", "Kallo", "Superior, WI", "Chicago"],
                "people_heritage": "flanders",
            },
            {
                "id": "appalachia",
                "name": "Jamestown, Colonial Virginia & Appalachia 1585–1956",
                "years": [1585, 1956],
                "branch": "stover",
                "summary": "Capt. Thomas Bennett (abt. 1585–1642) appears on the 1624/25 Jamestown Muster at Lawne's Creek and served as Burgess for Mulberry Island in the 1632 Virginia House of Burgesses. Alice (Snayle/Pierce) Bennett survived the 1622 Jamestown Massacre at Martin's Hundred. Their Isle of Wight and Surry County descendants join the paternal Stover line from Abraham Stover (1720, Oley Twp., Berks Co., PA) through Botetourt Co., VA into north Georgia. Four Revolutionary War Patriots are confirmed: DAR Sgt. John Stiles Sr. (#A204398), NSSAR Jeremiah Jacob Stover Sr. (#351359), DAR Philip McConnell (#A075505), and DAR Richard Daniel Bearden Sr. (#A008093).",
                "path": ["Jamestown, VA", "Isle of Wight Co., VA", "Surry Co., VA", "Chartier's Landing, PA", "Oley Twp., Berks Co., PA", "Botetourt Co., VA", "Hunting Creek, Wilkes Co., NC", "Rowan Co., NC", "Savannah, GA", "White Co., GA", "Gilmer Co., GA", "Ellijay, GA"],
                "people_heritage": "appalachia",
            },
            {
                "id": "german-russian",
                "name": "Baden-Württemberg, Swiss Alps, Odessa & the Dakotas 1538–1922",
                "years": [1538, 1922],
                "branch": "stover",
                "summary": "Renaissance roots now reach Konrad Bosch (1538, Bernhausen), Jakob Adam (1570, Wichtrach, Bern), Hanss Georg Schock (1630, Sternenfels), Nicklass Stutzmann (1672, Frutigen, Bern), and Balthasar Kuehner (1659, Gauangelloch). Village lines continue through Bonlanden, Plattenhardt, Nürtingen, Kirchardt, Binau, Schefflenz, Hoffenheim, Oberkochen, Gundelsheim, and the Alsace communes Kirrberg, Rauweiler, and Hirschland, then Güldendorf and Petersthal near Odessa, the Dakotas, and Nebraska.",
                "path": ["Bernhausen", "Wichtrach, Bern", "Frutigen, Bern", "Sternenfels", "Gauangelloch", "Bonlanden", "Plattenhardt", "Nürtingen", "Kirrberg", "Rauweiler", "Hirschland", "Güldendorf / Odessa", "Campbell Co., SD", "Omaha, NE"],
                "people_heritage": "german-russian",
            },
            {
                "id": "overland",
                "name": "Overland Trail Biddle & Pearce Lines",
                "years": [1801, 1923],
                "branch": "stover",
                "summary": "Two confirmed pioneer companies reached Utah. William Pearce, Edward Pearce, and Elizabeth Bennett crossed in the Horton D. Haight Company (10 Aug–19 Oct 1862; Deseret News 24 Sep 1862) from Limehouse and Stepney, London, and settled in Ogden. Thomas Biddle married Harriet Westley on 2 Jan 1832 in Wednesbury, Staffordshire. FamilySearch LZF6-89X retains William Biddle & Mary Kendall as his parents; the Mary Arnold noble-graft pedigree is rejected. The 20 Sep 1865 Deseret News roster places Thomas Biddle and family in Capt. Henson Walker's Company, which left Wyoming, Otoe Co., NE on 12 Aug 1865 and reached Salt Lake City on 9 Nov 1865. Margaret Jenkins of Llangynwyd, South Wales, married William Pearce in Ogden in 1863.",
                "path": ["Limehouse, London", "Stepney, London", "Hackney, London", "Llangynwyd, South Wales", "Florence, NE", "Wednesbury, England", "Wyoming, Otoe Co., NE", "Salt Lake City, UT", "Ogden, UT", "San Diego, CA"],
                "people_heritage": "overland",
            },
            {
                "id": "sicily",
                "name": "Carlentini → Omaha Little Italy",
                "years": [1889, 1990],
                "branch": "donckers",
                "summary": "Phase 12 confirms Carlentini, Siracusa, as the Sicilian comune for the Nigro line. Rosario Sebastiano Nigro (1889–1990) and Rosa Finocchiaro were born in Carlentini; Giuseppe Finocchiaro and Sebastiana Innao arrived in Omaha in 1914. Carlentini is Omaha’s Sister City, and the household settled Omaha’s Little Italy.",
                "path": ["Carlentini, Sicily", "Omaha, NE"],
                "people_heritage": "sicily",
            },
            {
                "id": "scotland-ireland",
                "name": "Scotland, Ireland & the Chicago Browns",
                "years": [1884, 1978],
                "branch": "donckers",
                "summary": "Thomas Joseph Gallagher & Rosina (Gallagher) Brown, with Neeson, Docherty and Brown households linking Motherwell, Toronto and Chicago’s west and south sides.",
                "path": ["Motherwell", "Toronto", "Chicago"],
                "people_heritage": "scotland-ireland",
            },
        ],
    }

    # Timeline
    events = [
        {
            "id": "evt-1405",
            "year": 1405,
            "end_year": 1433,
            "title": "Lokeren & Eksaarde roots, ca. 1405",
            "era": "1405–1700s Flanders & Renaissance",
            "kind": "life",
            "summary": "Generation 17 opens with Jan s Rovers (ca. 1405, Lokeren) and Zeger van Damme / Margriet Sappen (ca. 1405–1410, Eksaarde). Jan s Rovers is recorded alive with his son Lauwen in 1433.",
            "people": ["donckers-135168", "donckers-135170", "donckers-135171", "donckers-67584"],
        },
        {
            "id": "evt-1480",
            "year": 1480,
            "end_year": 1552,
            "title": "Lokeren Military Muster Rolls, 1480 & 1552",
            "era": "1405–1700s Flanders & Renaissance",
            "kind": "era",
            "summary": "Lauwereys de Roovere appears on the 1480 Weerbare Mannen van het Land van Waas muster at Lokeren. The de Roover line is corroborated again on the 1552 Lokeren muster, extending the verified Flanders pedigree to Generation 17.",
            "people": ["donckers-67584", "donckers-67585", "donckers-33792", "donckers-16896", "donckers-8448"],
        },
        {
            "id": "evt-1500",
            "year": 1500,
            "end_year": 1560,
            "title": "Hockaert / van Ertborn household in Antwerp",
            "era": "1405–1700s Flanders & Renaissance",
            "kind": "life",
            "summary": "Joannes (Jan) Hockaert (ca. 1500) and Cornelia van Ertborn (ca. 1505) of Antwerp are the parents of Magdalena Hockaert, later wife of Joannes Doncker(s).",
            "people": ["donckers-16386", "donckers-16387", "donckers-8193"],
        },
        {
            "id": "evt-1538",
            "year": 1538,
            "end_year": 1608,
            "title": "Konrad Bosch born in Bernhausen",
            "era": "1405–1700s Flanders & Renaissance",
            "kind": "life",
            "summary": "Deepest verified Stover-side Württemberg ancestor: Konrad Bosch, born 1538 in Bernhausen, Kreis Esslingen, with wife Anna Bosch. The Bosch line later joins the Bonlanden Wolfer household.",
            "people": ["stover-25776", "stover-25777", "stover-12888"],
        },
        {
            "id": "evt-1530",
            "year": 1530,
            "end_year": 1530,
            "title": "Joannes Doncker(s) born in Antwerp",
            "era": "1405–1700s Flanders & Renaissance",
            "kind": "life",
            "summary": "Joannes (Jan) Doncker(s), Antwerp silk merchant and Imperial Chief Falconer, born ca. 1530 in Antwerp, Duchy of Brabant. Wife Magdalena Hockaert was also born ca. 1530.",
            "people": ["donckers-8192", "donckers-8193"],
        },
        {
            "id": "evt-1551",
            "year": 1551,
            "end_year": 1551,
            "title": "Doncker–Hockaert marriage in Antwerp",
            "era": "1405–1700s Flanders & Renaissance",
            "kind": "life",
            "summary": "Joannes (Jan) Doncker(s) and Magdalena Hockaert married 18 Aug 1551 in Antwerp. Magdalena's parents, Joannes Hockaert and Cornelia van Ertborn, are documented in Antwerp around 1500.",
            "people": ["donckers-8192", "donckers-8193"],
        },
        {
            "id": "evt-1587",
            "year": 1587,
            "end_year": 1587,
            "title": "Jan de Roover born in Lokeren",
            "era": "1405–1700s Flanders & Renaissance",
            "kind": "life",
            "summary": "Jan de Roover, born 1587 in Lokeren, continues the de Roover line that now reaches Jan s Rovers (ca. 1405) on the 1480 and 1552 Lokeren muster rolls.",
            "people": ["donckers-2112"],
        },
        {
            "id": "evt-1591",
            "year": 1591,
            "end_year": 1611,
            "title": "1591 Sint-Jacobskerk portrait diptych",
            "era": "1405–1700s Flanders & Renaissance",
            "kind": "life",
            "summary": "Joannes Doncker died 7 May 1591 and Magdalena Hockaert died 8 Jun 1611, both buried at Sint-Jacobskerk, Antwerp. They commissioned Abraham de Rijckere's 1591 oil-on-panel portrait diptych (KIK-IRPA BALaT #61414: https://balat.kikirpa.be/en/object/61414/).",
            "people": ["donckers-8192", "donckers-8193", "donckers-4096"],
        },
        {
            "id": "evt-80-years",
            "year": 1568,
            "end_year": 1648,
            "title": "Eighty Years' War & the Spanish Netherlands",
            "era": "1405–1700s Flanders & Renaissance",
            "kind": "era",
            "summary": "The Antwerp Donckers, de Roover, and later Mechelen households lived in the Spanish Netherlands during and after the Eighty Years' War.",
            "people": ["donckers-8192", "donckers-4096", "donckers-2048", "donckers-1024", "donckers-2112", "donckers-1056", "donckers-528", "donckers-512"],
        },
        {
            "id": "evt-1613",
            "year": 1613,
            "end_year": 1697,
            "title": "Antwerp to Mechelen: Franciscus Donckers",
            "era": "1405–1700s Flanders & Renaissance",
            "kind": "life",
            "summary": "Franciscus Donckers, born 23 Nov 1613 in Antwerp, married Catharina Verhoeven in Mechelen on 25 Mar 1643 and died in Mechelen on 24 Dec 1697, bridging the Antwerp silk-merchant household to the later Mechelen physician line.",
            "people": ["donckers-1024", "donckers-1025", "donckers-512"],
        },
        {
            "id": "evt-1653",
            "year": 1653,
            "end_year": 1653,
            "title": "Physician line begins in Mechelen",
            "era": "1405–1700s Flanders & Renaissance",
            "kind": "life",
            "summary": "Joannes Franciscus Donckers Sr. born 4 Nov 1653 in Malines (Mechelen).",
            "people": ["donckers-512", "donckers-513"],
        },
        {
            "id": "evt-1570",
            "year": 1570,
            "end_year": 1601,
            "title": "Jakob Adam of Wichtrach, Bern",
            "era": "1405–1700s Flanders & Renaissance",
            "kind": "life",
            "summary": "Jakob Adam, born abt. 1570 in Wichtrach, Konolfingen, Kanton Bern, is the deepest verified Swiss ancestor on the Stover line. Son Christian Adam was born in Wichtrach in 1591.",
            "people": ["stover-25616", "stover-12808", "stover-12809"],
        },
        {
            "id": "evt-1585",
            "year": 1585,
            "end_year": 1642,
            "title": "Capt. Thomas Bennett and colonial Virginia",
            "era": "1405–1700s Flanders & Renaissance",
            "kind": "life",
            "summary": "Capt. Thomas Bennett (abt. 1585–bef. 19 Jun 1642) is named on the 1624/25 Jamestown Muster at Lawne's Creek and served as Burgess for Mulberry Island in the 1632 Virginia House of Burgesses. He died in Isle of Wight County.",
            "people": ["stover-9304", "stover-9305"],
        },
        {
            "id": "evt-1622",
            "year": 1622,
            "end_year": 1622,
            "title": "Jamestown Massacre — Alice Bennett survivor",
            "era": "1405–1700s Flanders & Renaissance",
            "kind": "era",
            "summary": "Alice (Snayle/Pierce) Bennett survived the 22 Mar 1622 Jamestown Massacre at Martin's Hundred, where she was widowed and ransomed, then lived in Isle of Wight County with Capt. Thomas Bennett.",
            "people": ["stover-9305", "stover-9304"],
        },
        {
            "id": "evt-1630",
            "year": 1630,
            "end_year": 1672,
            "title": "Sternenfels, Frutigen, and Gauangelloch pioneers",
            "era": "1405–1700s Flanders & Renaissance",
            "kind": "life",
            "summary": "Hanss Georg Schock (abt. 1630, Sternenfels), Balthasar Kuehner (abt. 1659, Gauangelloch), and Nicklass Stutzmann (abt. 1672, Frutigen, Bern) anchor the Württemberg, Baden, and Swiss lines that later moved through Alsace to the Black Sea colonies.",
            "people": ["stover-3488", "stover-1692", "stover-1748"],
        },
        {
            "id": "evt-1720",
            "year": 1720,
            "end_year": 1720,
            "title": "Abraham Stover born in Oley Township, Berks County, PA",
            "era": "1750s–1830s Revolution & Frontier",
            "kind": "life",
            "summary": "Abraham Stover, born 1720 in Oley Township, Berks County, Province of Pennsylvania, with wife Sarah Fulmer, opens the paternal Stover surname line. The same year William McConnell is documented at Chartier's Landing, Cumberland County, Pennsylvania. The Jacob Stover & Sarah Boone famous-person attachment is pruned.",
            "people": ["stover-256", "stover-257", "stover-128", "stover-64", "stover-696", "stover-697"],
        },
        {
            "id": "evt-1763",
            "year": 1763,
            "end_year": 1763,
            "title": "Rowan County, NC McConnell marriage",
            "era": "1750s–1830s Revolution & Frontier",
            "kind": "life",
            "summary": "Philip McConnell and Sarah McClelland married 18 Feb 1763 in Rowan County, North Carolina (FamilySearch Q28R-QY27), extending the McConnell line two generations to 1720 Pennsylvania.",
            "people": ["stover-348", "stover-349", "stover-174", "stover-175"],
        },
        {
            "id": "evt-revolution",
            "year": 1776,
            "end_year": 1783,
            "title": "American Revolution — four confirmed Patriots",
            "era": "1750s–1830s Revolution & Frontier",
            "kind": "era",
            "summary": "Four DAR/SAR Patriots are confirmed: Sgt. John Stiles Sr. (DAR #A204398), Jeremiah Jacob Stover Sr. (NSSAR #351359), Philip McConnell (DAR #A075505, Rowan County, NC), and Richard Daniel Bearden Sr. (DAR #A008093).",
            "people": ["stover-172", "stover-128", "stover-348", "stover-148"],
        },
        {
            "id": "evt-1807",
            "year": 1807,
            "end_year": 1807,
            "title": "Jeremiah Jacob Stover Sr. will, Hunting Creek, Wilkes Co., NC",
            "era": "1750s–1830s Revolution & Frontier",
            "kind": "life",
            "summary": "NSSAR Patriot Jeremiah Jacob Stover Sr. died in 1807; the Wilkes County probate will and Old Hunting Creek Cemetery burial at Wilkesboro confirm the Botetourt-to-North Carolina move.",
            "people": ["stover-128", "stover-129", "stover-64"],
        },
        {
            "id": "evt-1804",
            "year": 1804,
            "end_year": 1817,
            "title": "Tsar Alexander I Manifesto & Ulm → Güldendorf migration",
            "era": "1817–1865 Migrations & Civil War",
            "kind": "era",
            "summary": "The 1804 manifesto invited German colonists to New Russia. Confirmed origin villages: Quenzer from Hoffenheim (Baden), Klingmann from Gauangelloch (Baden), and Wolfer from Bonlanden (Württemberg) reached Güldendorf in 1819; Hepperle from Oberstenfeld followed in 1820.",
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
            "id": "evt-1862",
            "year": 1862,
            "end_year": 1862,
            "title": "Overland Trail — Horton D. Haight Company, 1862",
            "era": "1817–1865 Migrations & Civil War",
            "kind": "era",
            "summary": "The 24 Sep 1862 Deseret News roster (p. 2) lists William Pearce (20), Edward Pearce (60), and Elizabeth Bennett (56) in the Horton D. Haight Company, which left 10 Aug 1862 and arrived 19 Oct 1862. The family settled in Ogden, Utah.",
            "people": ["stover-58", "stover-116", "stover-117", "stover-59"],
        },
        {
            "id": "evt-1865",
            "year": 1865,
            "end_year": 1865,
            "title": "Overland Trail — Henson Walker Company, 1865",
            "era": "1817–1865 Migrations & Civil War",
            "kind": "era",
            "summary": "The 20 Sep 1865 Deseret News roster lists Thomas Biddle and family in Capt. Henson Walker's Company, which left Wyoming, Otoe Co., NE on 12 Aug 1865 and arrived in Salt Lake City on 9 Nov 1865.",
            "people": ["stover-114", "stover-57", "stover-56"],
        },
        {
            "id": "evt-immigration",
            "year": 1880,
            "end_year": 1920,
            "title": "Atlantic & Black Sea immigrations",
            "era": "1880–1945 Immigration & WWII",
            "kind": "era",
            "summary": "Sicilian households from Carlentini, Omaha’s Sister City, plus Scottish, Belgian, and German-Russian families reached Omaha, Chicago, Superior, the Dakotas, Nebraska, and California.",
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
        "span": {"start": 1405, "end": 2013},
        "eras": [
            {"id": "flanders", "label": "1405–1700s Flanders & Renaissance", "start": 1405, "end": 1749},
            {"id": "revolution", "label": "1750s–1830s Revolution & Frontier", "start": 1750, "end": 1839},
            {"id": "migrations", "label": "1817–1865 Migrations & Civil War", "start": 1817, "end": 1865},
            {"id": "immigration", "label": "1880–1945 Immigration & WWII", "start": 1880, "end": 1945},
            {"id": "modern", "label": "1945–2013 Modern Heritage", "start": 1945, "end": 2013},
        ],
        "events": sorted(events, key=lambda event: (event["year"], event["id"])),
        "milestones": sorted(milestones, key=lambda m: (m["year"], m["kind"])),
        "lifespans": sorted(lifespans, key=lambda x: (x["branch"], x["generation"], x["start"])),
        "journeys": lineages["heritage_lineages"],
    }

    pruned = {
        "schema_version": "1.0",
        "privacy_note": source["privacy_note"],
        "pruned_branches": [normalize_pruned_branch(item) for item in source["pruned_branches"]],
        "non_tree_spouses": [normalize_non_tree_person(item) for item in source["non_tree_persons"]],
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
    normalize_media(people_out)


def normalize_media(people: list[dict]) -> None:
    """Confirm the committed media manifest still maps onto deceased archive IDs."""
    manifest_path = OUT / "media-manifest.json"
    media_root = ROOT / "public" / "media"
    if not manifest_path.exists():
        raise SystemExit(f"Missing {manifest_path}")
    manifest = json.loads(manifest_path.read_text())
    by_gedcom = {person.get("gedcom_id"): person for person in people if person.get("gedcom_id")}
    unresolved = []
    missing_files = []
    for asset in manifest.get("assets") or []:
        rel = asset.get("file") or ""
        if not (media_root / rel).is_file():
            missing_files.append(rel)
        for gedcom_id in asset.get("person_ids") or []:
            person = by_gedcom.get(gedcom_id)
            if not person:
                unresolved.append((asset.get("id"), gedcom_id))
            elif person.get("living_status") not in {"deceased", "anchor"}:
                raise SystemExit(f"Media {asset.get('id')} links non-deceased person {gedcom_id}")
    if missing_files:
        raise SystemExit(f"Media files missing: {missing_files}")
    if unresolved:
        raise SystemExit(f"Media person_ids could not be mapped: {unresolved[:8]}")
    print(
        f"Media manifest OK: {len(manifest.get('assets') or [])} assets, "
        f"{len({asset.get('file') for asset in manifest.get('assets') or []})} files"
    )


if __name__ == "__main__":
    main()
