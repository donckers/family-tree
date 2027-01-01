# Donckers & Stover Family Archive

A museum-grade GitHub Pages explorer for the verified Donckers and Stover lines. The interface is driven entirely by the public JSON archive, so later research commits populate the story, map, pedigree, gallery, search, and timeline without hardcoded ancestor lists.

Living people remain excluded. Generation 0/1 uses visual anchors, **Donckers Line** and **Stover Line**.

**Live site:** [https://donckers.github.io/family-tree/](https://donckers.github.io/family-tree/)

## Explore

- **Story:** animated two-rivers opening, live archive metrics, and chapters grounded in timeline events, heritage lineages, and verified media
- **Atlas:** full-bleed migration map with great-circle arcs, era scrubber, branch and surname filters, and place drawers
- **Pedigree** and **radial fan chart** with portrait thumbnails, sibling chips, lineage highlighting, and ancestor fly-to
- **Gallery** of verified photographs, portraits, monuments, family arms, and ancestral town arms, including group identifications
- **Dossier drawer**, `⌘K` search across ancestors, extended relatives, surnames, and places, and a generational lifespan timeline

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
| `data/people.json` | Verified deceased ancestors plus visual anchors |
| `data/lineages.json` | Parent-child and spouse edges, heritage lineages |
| `data/timeline.json` | Lifespans, milestones, historical events |
| `data/pruned-branches.json` | Pruned branches, historical non-tree spouses, and corroborated extended relatives |
| `data/locations.json` | Gazetteer of documented places with lat/lng |
| `data/migrations.json` | Per-person life-event waypoints and named routes |
| `data/source-public-family-tree.json` | Phase 12 v10.0 source archive |
| `data/media-manifest.json` | Verified media records, including group identifications |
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

The public archive contains only deceased verified ancestors and **0 living people**. Generation 2–5 profiles also list verified deceased siblings. Extended-family dossiers list corroborated deceased relatives who sit outside the pedigree. Do not add living relatives.

## GitHub Pages

The workflow in `.github/workflows/deploy.yml` builds with base path `/family-tree/` and publishes from `main`.
