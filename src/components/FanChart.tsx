import { useMemo, useState } from "react";
import type { Archive, FanColor, Person } from "../types";
import { centuryOf } from "../lib/life";

interface Props {
  archive: Archive;
  branch: "all" | "donckers" | "stover";
  selectedId: string | null;
  onSelect: (id: string) => void;
  onBranch: (branch: "all" | "donckers" | "stover") => void;
}

function colorFor(person: Person, mode: FanColor): string {
  if (mode === "branch") return person.branch === "stover" ? "#f59e0b" : "#22d3ee";
  if (mode === "confidence") {
    if (person.confidence_tag.includes("Confirmed")) return "#34d399";
    if (person.confidence_tag.includes("Likely")) return "#f59e0b";
    return "#fb7185";
  }
  if (mode === "century") {
    const year = person.birth?.year ?? 1800;
    const hue = Math.max(190, Math.min(40, 220 - (year - 1405) * 0.28));
    return `hsl(${hue} 80% 58%)`;
  }
  const heritage = person.heritage[0] ?? "flanders";
  const map: Record<string, string> = {
    flanders: "#22d3ee",
    appalachia: "#f59e0b",
    "german-russian": "#a78bfa",
    overland: "#fb7185",
    sicily: "#34d399",
    "scotland-ireland": "#60a5fa",
    "german-midwest": "#f472b6",
  };
  return map[heritage] ?? "#94a3b8";
}

export function FanChart({ archive, branch, selectedId, onSelect, onBranch }: Props) {
  const [colorMode, setColorMode] = useState<FanColor>("branch");
  const people = archive.people.people.filter((person) => {
    if (person.is_anchor || person.generation < 2) return false;
    if (branch === "all") return true;
    return person.branch === branch;
  });

  const maxGeneration = Math.max(2, ...people.map((person) => person.generation));
  const slices = useMemo(() => {
    const cx = 520;
    const cy = 520;
    const inner = 58;
    const ring = Math.max(18, Math.min(28, Math.floor((490 - inner) / Math.max(maxGeneration - 1, 1))));
    return people.map((person) => {
      const same = people.filter((item) => item.generation === person.generation && (branch !== "all" || item.branch === person.branch));
      same.sort((a, b) => (a.ahnentafel ?? 0) - (b.ahnentafel ?? 0));
      const index = same.findIndex((item) => item.id === person.id);
      const sweep = (branch === "all" ? Math.PI : Math.PI * 2) / Math.max(same.length, 1);
      const startBase = branch === "all" && person.branch === "stover" ? Math.PI : 0;
      const start = startBase + index * sweep;
      const end = start + sweep * 0.92;
      const r0 = inner + (person.generation - 2) * ring;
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
  }, [people, branch, maxGeneration]);

  return (
    <div className="fan-shell">
      <div className="hero">
        <h1>Radial fan chart</h1>
        <p className="muted">Concentric generations from the grandparents outward to Generation 17, including the ca. 1405 Lokeren and Eksaarde roots. Click a slice to inspect or recenter the archive on that life.</p>
      </div>
      <div className="fan-layout">
        <aside className="panel fan-side">
          <div className="chip-row">
            {(["all", "donckers", "stover"] as const).map((id) => (
              <button key={id} className={`chip ${branch === id ? "active" : ""}`} onClick={() => onBranch(id)}>
                {id === "all" ? "All lines" : id === "donckers" ? "Donckers" : "Stover"}
              </button>
            ))}
          </div>
          <p className="muted" style={{ marginTop: 12 }}>Color by</p>
          <div className="chip-row">
            {(["branch", "heritage", "confidence", "century"] as const).map((id) => (
              <button key={id} className={`chip ${colorMode === id ? "active" : ""}`} onClick={() => setColorMode(id)}>{id}</button>
            ))}
          </div>
          {selectedId && archive.byId.get(selectedId) ? (
            <p style={{ marginTop: 16 }}>Selected: <strong>{archive.byId.get(selectedId)?.name}</strong></p>
          ) : null}
        </aside>
        <div className="fan-canvas">
          <svg className="fan-svg" viewBox="0 0 1040 1040">
            <circle cx="520" cy="520" r="50" fill="rgba(59,130,246,0.18)" stroke="rgba(148,163,184,0.3)" />
            <text x="520" y="516" textAnchor="middle" fill="currentColor" fontSize="13">Gen 2</text>
            <text x="520" y="534" textAnchor="middle" fill="#94a3b8" fontSize="11">roots outward</text>
            {slices.map((slice) => (
              <path
                key={slice.person.id}
                className="fan-slice"
                d={slice.d}
                fill={colorFor(slice.person, colorMode)}
                opacity={selectedId && selectedId !== slice.person.id ? 0.45 : 0.92}
                stroke={selectedId === slice.person.id ? "#fff" : "rgba(15,23,42,0.35)"}
                onClick={() => onSelect(slice.person.id)}
              >
                <title>{slice.person.name} · Gen {slice.person.generation} · {centuryOf(slice.person)}</title>
              </path>
            ))}
          </svg>
        </div>
      </div>
    </div>
  );
}
