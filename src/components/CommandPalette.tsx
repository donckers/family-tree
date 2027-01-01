import { useMemo, useState } from "react";
import type { Archive, ViewId } from "../types";
import { hostForRelative, relativeLifespan } from "../lib/relatives";
import { searchArchive } from "../lib/search";

interface Props {
  archive: Archive;
  views: { id: ViewId; label: string }[];
  onClose: () => void;
  onView: (view: ViewId) => void;
  onPerson: (id: string) => void;
  onPlace: (placeId: string) => void;
  onRelative?: (hostId: string) => void;
}

function hitLabel(row: { type: "person"; person: { name: string } } | { type: "relative"; relative: { name: string } }): string {
  return row.type === "person" ? row.person.name : row.relative.name;
}

export function CommandPalette({ archive, views, onClose, onView, onPerson, onPlace, onRelative }: Props) {
  const [query, setQuery] = useState("");
  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const viewHits = views.filter((view) => !q || view.label.toLowerCase().includes(q)).map((view) => ({ type: "view" as const, view }));
    const found = searchArchive(archive.people.people, archive.locations.places, query, archive.pruned.non_tree_spouses);
    const personHits = found.people.map((person) => ({
      type: "person" as const,
      person,
      score: found.peopleScores.get(person.id) ?? 0,
    }));
    const relativeHits = found.relatives.map((relative) => ({
      type: "relative" as const,
      relative,
      score: found.relativeScores.get(`${relative.name}-${relative.death}`) ?? 0,
    }));
    const archiveHits = [...personHits, ...relativeHits]
      .sort((a, b) => b.score - a.score || hitLabel(a).localeCompare(hitLabel(b)))
      .slice(0, 10);
    const placeHits = found.places.slice(0, 6).map((place) => ({ type: "place" as const, place }));
    return [...viewHits, ...archiveHits, ...placeHits];
  }, [archive, query, views]);

  return (
    <div className="palette-backdrop" onClick={onClose}>
      <div className="palette" onClick={(event) => event.stopPropagation()}>
        <input
          autoFocus
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search ancestors, relatives, surnames, or places…"
          onKeyDown={(event) => {
            if (event.key !== "Enter" || !results.length) return;
            const first = results[0];
            if (first.type === "view") onView(first.view.id);
            else if (first.type === "person") onPerson(first.person.id);
            else if (first.type === "relative") {
              const host = hostForRelative(archive, first.relative);
              if (host) (onRelative ?? onPerson)(host.id);
            } else onPlace(first.place.id);
          }}
        />
        <div className="palette-list">
          {results.map((row, index) =>
            row.type === "view" ? (
              <button key={`v-${row.view.id}`} className={`palette-item ${index === 0 ? "active" : ""}`} onClick={() => onView(row.view.id)}>
                View · {row.view.label}
              </button>
            ) : row.type === "person" ? (
              <button key={row.person.id} className="palette-item" onClick={() => onPerson(row.person.id)}>
                {row.person.name}
                <div className="muted">{row.person.birth_place || row.person.vital_summary}</div>
              </button>
            ) : row.type === "relative" ? (
              <button
                key={`r-${row.relative.name}-${row.relative.death}`}
                className="palette-item"
                onClick={() => {
                  const host = hostForRelative(archive, row.relative);
                  if (host) (onRelative ?? onPerson)(host.id);
                }}
              >
                Relative · {row.relative.name}
                <div className="muted">{row.relative.relationship} · {relativeLifespan(row.relative)}</div>
              </button>
            ) : (
              <button key={row.place.id} className="palette-item" onClick={() => onPlace(row.place.id)}>
                Place · {row.place.label}
                <div className="muted">{row.place.country}</div>
              </button>
            ),
          )}
        </div>
      </div>
    </div>
  );
}
