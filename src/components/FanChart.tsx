import { useMemo, useState } from "react";
import type { Archive, Person } from "../types";
import { ancestorsOf, lineagePath } from "../lib/graph";
import { heritageLabel } from "../lib/metrics";
import { defaultRoot } from "../lib/pedigree";

interface Props {
  archive: Archive;
  branch: "all" | "donckers" | "stover";
  selectedId: string | null;
  onSelect: (id: string) => void;
  onBranch: (branch: "all" | "donckers" | "stover") => void;
}

const HERITAGE_COLORS: Record<string, string> = {
  flanders: "#1d4e4a",
  appalachia: "#9a3412",
  "german-russian": "#6d4c7d",
  overland: "#b45309",
  sicily: "#3f6212",
  "scotland-ireland": "#1e3a5f",
  "german-midwest": "#9f1239",
};

function colorFor(person: Person, mode: "branch" | "heritage"): string {
  if (mode === "branch") return person.branch === "stover" ? "#b45309" : "#1d4e4a";
  return HERITAGE_COLORS[person.heritage[0] ?? ""] ?? "#7c5c3b";
}

export function FanChart({ archive, branch, selectedId, onSelect, onBranch }: Props) {
  const [colorMode, setColorMode] = useState<"branch" | "heritage">("branch");
  const [focusId, setFocusId] = useState(defaultRoot(branch));
  const [hoverId, setHoverId] = useState<string | null>(null);

  const focus = archive.byId.get(focusId);
  const people = useMemo(() => {
    if (focus && !focus.is_anchor) {
      const ids = ancestorsOf(archive, focus.id);
      ids.add(focus.id);
      return archive.people.people.filter((person) => ids.has(person.id) && !person.is_anchor);
    }
    return archive.people.people.filter((person) => {
      if (person.is_anchor || person.generation < 2) return false;
      if (branch === "all") return true;
      return person.branch === branch;
    });
  }, [archive, branch, focus]);

  const baseGeneration = focus && !focus.is_anchor ? focus.generation : 2;
  const maxGeneration = Math.max(baseGeneration, ...people.map((person) => person.generation));
  const highlight = hoverId || selectedId;
  const path = highlight ? lineagePath(archive, highlight) : null;

  const slices = useMemo(() => {
    const cx = 520;
    const cy = 520;
    const inner = 62;
    const ring = Math.max(16, Math.min(30, Math.floor((470 - inner) / Math.max(maxGeneration - baseGeneration + 1, 1))));
    return people.map((person) => {
      const same = people.filter((item) => item.generation === person.generation && (branch !== "all" || focus && !focus.is_anchor || item.branch === person.branch));
      same.sort((a, b) => (a.ahnentafel ?? 0) - (b.ahnentafel ?? 0));
      const index = Math.max(0, same.findIndex((item) => item.id === person.id));
      const full = branch !== "all" || Boolean(focus && !focus.is_anchor);
      const sweep = (full ? Math.PI * 2 : Math.PI) / Math.max(same.length, 1);
      const startBase = !full && person.branch === "stover" ? Math.PI : 0;
      const start = startBase + index * sweep;
      const end = start + sweep * 0.92;
      const depth = Math.max(0, person.generation - baseGeneration);
      const r0 = inner + depth * ring;
      const r1 = r0 + ring - 3;
      const large = end - start > Math.PI ? 1 : 0;
      const p = (r: number, a: number) => [cx + r * Math.cos(a - Math.PI / 2), cy + r * Math.sin(a - Math.PI / 2)];
      const [x0, y0] = p(r0, start);
      const [x1, y1] = p(r1, start);
      const [x2, y2] = p(r1, end);
      const [x3, y3] = p(r0, end);
      return {
        person,
        d: `M ${x0} ${y0} L ${x1} ${y1} A ${r1} ${r1} 0 ${large} 1 ${x2} ${y2} L ${x3} ${y3} A ${r0} ${r0} 0 ${large} 0 ${x0} ${y0} Z`,
      };
    });
  }, [people, branch, maxGeneration, baseGeneration, focus]);

  const heritageLegend = archive.lineages.heritage_lineages;

  return (
    <div className="fan-shell">
      <div className="toolbar">
        <div className="chip-row">
          {(["all", "donckers", "stover"] as const).map((id) => (
            <button key={id} className={`chip ${branch === id ? "active" : ""}`} onClick={() => { onBranch(id); setFocusId(defaultRoot(id)); }}>
              {id === "all" ? "All lines" : id === "donckers" ? "Donckers" : "Stover"}
            </button>
          ))}
        </div>
        <div className="chip-row">
          <button className={`chip ${colorMode === "branch" ? "active" : ""}`} onClick={() => setColorMode("branch")}>Color by branch</button>
          <button className={`chip ${colorMode === "heritage" ? "active" : ""}`} onClick={() => setColorMode("heritage")}>Color by origin</button>
          <button className="chip" onClick={() => setFocusId(defaultRoot(branch))}>Reset fan</button>
        </div>
      </div>
      <div className="fan-layout">
        <div className="fan-canvas">
          <svg className="fan-svg" viewBox="0 0 1040 1040">
            <circle cx="520" cy="520" r="54" className="fan-hub" />
            <text x="520" y="516" textAnchor="middle" className="fan-hub-label">{focus && !focus.is_anchor ? focus.name.split(" ").slice(-1)[0] : "Archive"}</text>
            <text x="520" y="534" textAnchor="middle" className="fan-hub-sub">ancestors outward</text>
            {slices.map((slice) => {
              const dim = Boolean(path && !path.has(slice.person.id));
              return (
                <path
                  key={slice.person.id}
                  className="fan-slice"
                  d={slice.d}
                  fill={colorFor(slice.person, colorMode)}
                  opacity={dim ? 0.18 : selectedId === slice.person.id ? 1 : 0.9}
                  stroke={selectedId === slice.person.id || hoverId === slice.person.id ? "#f8efe0" : "rgba(40,28,18,0.28)"}
                  onMouseEnter={() => setHoverId(slice.person.id)}
                  onMouseLeave={() => setHoverId(null)}
                  onClick={() => onSelect(slice.person.id)}
                  onDoubleClick={() => setFocusId(slice.person.id)}
                >
                  <title>{slice.person.name} · Gen {slice.person.generation}</title>
                </path>
              );
            })}
          </svg>
        </div>
        <aside className="fan-side">
          <p className="eyebrow">Radial fan</p>
          <h2>{focus && !focus.is_anchor ? focus.name : "Family archive"}</h2>
          <p className="muted">Hover a slice to light its lineage. Click to open the dossier. Use Recenter to pivot the fan onto that ancestor.</p>
          {selectedId && archive.byId.get(selectedId) ? (
            <button className="ghost" onClick={() => setFocusId(selectedId)}>Recenter on {archive.byId.get(selectedId)?.name}</button>
          ) : null}
          {hoverId && archive.byId.get(hoverId) ? (
            <p><strong>{archive.byId.get(hoverId)?.name}</strong><br /><span className="muted">{archive.byId.get(hoverId)?.birth_place}</span></p>
          ) : null}
          <div className="legend-list">
            {colorMode === "heritage"
              ? heritageLegend.map((lineage) => (
                  <div key={lineage.id}><i style={{ background: HERITAGE_COLORS[lineage.id] ?? "#7c5c3b" }} />{heritageLabel(archive, lineage.id)}</div>
                ))
              : (
                <>
                  <div><i style={{ background: "#1d4e4a" }} />Donckers</div>
                  <div><i style={{ background: "#b45309" }} />Stover</div>
                </>
              )}
          </div>
        </aside>
      </div>
    </div>
  );
}
