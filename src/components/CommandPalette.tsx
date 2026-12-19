import { useMemo, useState } from "react";
import type { Person, ViewId } from "../types";

interface Props {
  people: Person[];
  views: { id: ViewId; label: string }[];
  onClose: () => void;
  onView: (view: ViewId) => void;
  onPerson: (id: string) => void;
}

export function CommandPalette({ people, views, onClose, onView, onPerson }: Props) {
  const [query, setQuery] = useState("");
  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const viewHits = views.filter((view) => !q || view.label.toLowerCase().includes(q)).map((view) => ({ type: "view" as const, view }));
    const personHits = people
      .filter((person) => !q || person.name.toLowerCase().includes(q) || (person.birth_place || "").toLowerCase().includes(q))
      .slice(0, 8)
      .map((person) => ({ type: "person" as const, person }));
    return [...viewHits, ...personHits];
  }, [people, query, views]);

  return (
    <div className="palette-backdrop" onClick={onClose}>
      <div className="panel palette" onClick={(event) => event.stopPropagation()}>
        <input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search people, places, or jump to a view…"
          onKeyDown={(event) => {
            if (event.key !== "Enter" || !results.length) return;
            const first = results[0];
            if (first.type === "view") onView(first.view.id);
            else onPerson(first.person.id);
          }}
        />
        <div className="palette-list">
          {results.map((row, index) =>
            row.type === "view" ? (
              <button key={`v-${row.view.id}`} className={`palette-item ${index === 0 ? "active" : ""}`} onClick={() => onView(row.view.id)}>
                View · {row.view.label}
              </button>
            ) : (
              <button key={row.person.id} className="palette-item" onClick={() => onPerson(row.person.id)}>
                {row.person.name}
                <div className="muted">{row.person.birth_place || row.person.vital_summary}</div>
              </button>
            ),
          )}
        </div>
      </div>
    </div>
  );
}
