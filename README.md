# Donckers & Stover Family Tree Explorer

A GitHub Pages archive of the verified Donckers and Stover lines, **1587–2013**. The app recreates the useful parts of a commercial genealogy site — pedigree, person profiles, sources, and search — with a museum-style editorial design, faster navigation, and an animated timeline.

Living people are excluded. Generation 0/1 uses two visual anchors, **Donckers Line** and **Stover Line**, that connect to the Generation 2 grandparents.

**Live site (after Pages is enabled):** [https://donckers.github.io/family-tree/](https://donckers.github.io/family-tree/)

## What you can do

- Pan, zoom, and fit an interactive pedigree. Switch **All / Donckers Line / Stover Line**.
- Click any ancestor to highlight their path and open a profile drawer with vitals, confidence, family links, stories, context, citations, and audit notes.
- Play or scrub an animated timeline from 1587 to 2013, jump by era, and open the people who lived through each event.
- Search with `/` across names, places, stories, and citations. Filter by branch, generation, confidence, and heritage.
- Inspect the **Audit Log**: 7 pruned branches and 4 historical non-tree spouses.

## Run locally

```bash
npm install
npm run verify
npm run dev
```

Production build (GitHub Pages base path `/family-tree/`):

```bash
GITHUB_PAGES=1 npm run build
GITHUB_PAGES=1 npm run preview
```

## Enable GitHub Pages

1. Merge this work to `main`.
2. In the repository: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. The workflow in `.github/workflows/deploy.yml` builds and publishes on every push to `main`.

The Vite `base` is `/family-tree/` in CI so assets and `data/*.json` resolve on the project site.

## Data files

Canonical, human-readable JSON lives in `data/` and is loaded at runtime.

| File | Contents |
| --- | --- |
| `data/people.json` | Normalized person records plus three visual anchors |
| `data/lineages.json` | Parent-child edges, spouse edges, branch roots, heritage lineages |
| `data/timeline.json` | Lifespans, life milestones, era anchors, historical events |
| `data/pruned-branches.json` | 7 pruned branches and 4 historical non-tree spouses |
| `data/source-public-family-tree.json` | Original Phase 7 privacy-scrubbed source archive |

Regenerate the normalized files from the source archive:

```bash
python3 scripts/normalize_data.py
python3 scripts/verify_data.py
```

### `people.json`

```json
{
  "schema_version": "1.0",
  "privacy_note": "…",
  "people": [
    {
      "id": "donckers-4",
      "gedcom_id": "@I75648294@",
      "name": "August Emiel \"Gus\" Donckers",
      "branch": "donckers",
      "ahnentafel": 4,
      "generation": 2,
      "living_status": "deceased",
      "birth": { "year": 1923, "display": "14 Feb 1923" },
      "death": { "year": 2013, "display": "7 Jun 2013" },
      "birth_place": "Superior WI",
      "confidence_score": 78,
      "confidence_tag": "[Likely]",
      "confidence_rationale": "…",
      "heritage": ["flanders"],
      "stories": [],
      "verified_facts": [],
      "corrections": [],
      "conflicts": [],
      "citations": [{ "url": "https://…", "label": "https://…", "kind": "source" }]
    }
  ]
}
```

IDs are `{branch}-{ahnentafel}` for verified ancestors. Anchors are `root-family`, `root-donckers`, and `root-stover` with `"living_status": "anchor"` and `"is_anchor": true`.

Ahnentafel numbering is per branch: even numbers are the paternal line, odd numbers the maternal partner. Person `N` has parents `2N` and `2N+1` when those records exist.

Confidence tags are derived from the numeric score: **85–100 [Confirmed]**, **50–84 [Likely]**, **below 50 [Unverified]**. Fact-level tags from the source audit are preserved on each claim.

### `lineages.json`

- `roots` — visual Generation 0/1 anchors
- `parent_child` — `{ parent, child, relation }`
- `spouses` — `{ a, b, marriage }` for Ahnentafel pairs that both exist in the archive
- `heritage_lineages` — named migration stories (Flanders, Appalachia, German-Russian, Overland Trail, Sicily, Scotland/Ireland)

### `timeline.json`

- `span` — `{ start: 1587, end: 2013 }`
- `eras` — jump pills used by the play-through UI
- `events` — historical anchors (Eighty Years' War, Revolution / DAR #A204398, 1804 manifesto, Belgian Revolution, 1837 McConnell deed, Civil War, 1865 Overland Trail, WWII)
- `milestones` — births and deaths
- `lifespans` — bars for the timeline board; `estimated: true` when one vital year was inferred for display only

### `pruned-branches.json`

Keeps the research trail visible: each pruned line has a rationale, replacement, GEDCOM ids, and sources. Non-tree spouses are documented remarriages, not pedigree nodes.

## Privacy

The public archive contains **116 deceased verified ancestors**. Do not add living relatives. If you extend the JSON, keep `"living_status": "deceased"` and run `python3 scripts/verify_data.py` before publishing.

## Design notes

Warm parchment / botanical palette, Cormorant Garamond display type, Source Sans 3 UI, light and dark heritage themes, and a phone layout with a bottom view switcher.
