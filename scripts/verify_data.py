#!/usr/bin/env python3
"""Fail if public JSON is missing, malformed, or includes living people."""

from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"

REQUIRED = ["people.json", "lineages.json", "timeline.json", "pruned-branches.json"]


def load(name: str):
    path = DATA / name
    if not path.exists():
        raise SystemExit(f"Missing {path}")
    return json.loads(path.read_text())


def main() -> None:
    people_doc = load("people.json")
    lineages = load("lineages.json")
    timeline = load("timeline.json")
    pruned = load("pruned-branches.json")

    people = people_doc["people"]
    ancestors = [p for p in people if not p.get("is_anchor")]
    if len(ancestors) != 116:
        raise SystemExit(f"Expected 116 verified ancestors, found {len(ancestors)}")

    living = [
        p["name"]
        for p in people
        if str(p.get("living_status", "")).lower() not in {"deceased", "anchor"}
    ]
    if living:
        raise SystemExit(f"Living or unknown-status people present: {living}")

    ids = {p["id"] for p in people}
    for edge in lineages["parent_child"]:
        if edge["parent"] not in ids or edge["child"] not in ids:
            raise SystemExit(f"Broken parent-child edge: {edge}")
    for edge in lineages["spouses"]:
        if edge["a"] not in ids or edge["b"] not in ids:
            raise SystemExit(f"Broken spouse edge: {edge}")

    if len(pruned["pruned_branches"]) != 7:
        raise SystemExit("Expected 7 pruned branches")
    if len(pruned["non_tree_spouses"]) != 4:
        raise SystemExit("Expected 4 historical non-tree spouses")

    if timeline["span"]["start"] != 1587 or timeline["span"]["end"] != 2013:
        raise SystemExit("Timeline span must be 1587–2013")

    for name in REQUIRED:
        print(f"OK {name}")
    print("Privacy check passed: no living individuals.")


if __name__ == "__main__":
    main()
