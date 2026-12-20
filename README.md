# Donckers & Stover Family History Atlas

A modern GitHub Pages explorer for the verified Donckers and Stover lines, **1530–2013**. Version 2 replaces the earlier parchment archive with a dark-first contemporary interface, an interactive migration map, a radial fan chart, and discovery tools for learning family history.

Living people remain excluded. Generation 0/1 uses visual anchors, **Donckers Line** and **Stover Line**.

**Live site:** [https://donckers.github.io/family-tree/](https://donckers.github.io/family-tree/)

## Explore

- **Map:** individual life journeys, descendant-dispersal arcs, and a 1530–2013 geographic time-lapse
- **Pedigree** and **radial fan chart** with color-by branch, origin, confidence, or century
- **Who was alive together?** year explorer with ages and historical events
- **Analytics** for heritage, occupations, confidence, century, and military service
- **Lineage stories**, animated timeline, command-palette search (`⌘K` / `/`), and the pruned-branches audit log

## Run locally

```bash
npm install
python3 scripts/build_geo.py
npm run verify
npm run dev
```

Production build:

```bash
GITHUB_PAGES=1 npm run build
GITHUB_PAGES=1 npm run preview
```

## Data files

| File | Contents |
| --- | --- |
| `data/people.json` | 156 deceased ancestors plus visual anchors |
| `data/lineages.json` | Parent-child and spouse edges, heritage lineages |
| `data/timeline.json` | Lifespans, milestones, historical events |
| `data/pruned-branches.json` | 10 pruned branches and 4 historical non-tree spouses |
| `data/locations.json` | Gazetteer of documented places with lat/lng |
| `data/migrations.json` | Per-person life-event waypoints and named routes |
| `data/source-public-family-tree.json` | Phase 11 v8.0 source archive |

### `locations.json`

Each place has `id`, `label`, `lat`, `lng`, `country`, and `region`. Coordinates are town or county centroids for places named in the verified records.

### `migrations.json`

Each ancestor has an `events` array. Event `kind` is one of `born`, `lived`, `married`, `traveled`, `worked`, `military`, or `died`. Every event includes `place_id`, `lat`, `lng`, and a source place string. `routes` holds named heritage and migration paths.

Regenerate and validate:

```bash
python3 scripts/normalize_data.py
python3 scripts/build_geo.py
python3 scripts/verify_data.py
```

## Privacy

The public archive contains **156 deceased verified ancestors** and **0 living people**. The direct paternal Donckers line spans 13 generations from ca. 1530 Antwerp to Chicago. Both Donckers and Stover are complete through Generation 4. Do not add living relatives.

## GitHub Pages

The workflow in `.github/workflows/deploy.yml` builds with base path `/family-tree/` and publishes from `main`.
