# Donckers & Stover Family History Atlas

A modern GitHub Pages explorer for the verified Donckers and Stover lines, **1405–2013**. Version 2 replaces the earlier parchment archive with a dark-first contemporary interface, an interactive migration map, a radial fan chart, and discovery tools for learning family history.

Living people remain excluded. Generation 0/1 uses visual anchors, **Donckers Line** and **Stover Line**.

**Live site:** [https://donckers.github.io/family-tree/](https://donckers.github.io/family-tree/)

## Explore

- **Map:** individual life journeys, descendant-dispersal arcs, and a 1405–2013 geographic time-lapse
- **Pedigree** and **radial fan chart** with color-by branch, origin, confidence, or century, out to Generation 17
- **Who was alive together?** year explorer with ages and historical events
- **Analytics** for heritage, occupations, confidence, century, and military service
- **Lineage stories**, animated timeline, command-palette search (`⌘K` / `/`), and the pruned-branches audit log
- **Portraits & Heraldry** gallery of verified portraits, photographs, monuments, family coats of arms, and ancestral town arms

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
| `data/people.json` | 381 deceased ancestors plus visual anchors |
| `data/lineages.json` | Parent-child and spouse edges, heritage lineages |
| `data/timeline.json` | Lifespans, milestones, historical events |
| `data/pruned-branches.json` | 19 pruned branches and 4 historical non-tree spouses |
| `data/locations.json` | Gazetteer of documented places with lat/lng |
| `data/migrations.json` | Per-person life-event waypoints and named routes |
| `data/source-public-family-tree.json` | Phase 12 v10.0 source archive |
| `data/media-manifest.json` | 60 verified media records covering 59 image files |
| `public/media/` | Portraits, photographs, monuments, family arms, and civic town arms |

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

The public archive contains **381 deceased verified ancestors** (158 Donckers, 223 Stover) and **0 living people**. Generation 2–5 profiles also list **175 verified deceased siblings** across 37 ancestors. The Donckers line reaches Generation 17 at Lokeren and Eksaarde (ca. 1405). The Stover side reaches Generation 14 in Bernhausen (1538) and colonial Virginia (ca. 1585). Both Donckers and Stover are complete through Generation 4. Do not add living relatives.

## GitHub Pages

The workflow in `.github/workflows/deploy.yml` builds with base path `/family-tree/` and publishes from `main`.
