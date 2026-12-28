import { useMemo, useState } from "react";
import type { Archive } from "../types";
import { yearRange } from "../lib/metrics";

interface Props {
  archive: Archive;
  branch: "all" | "donckers" | "stover";
  onSelect: (id: string) => void;
}

export function TimelineView({ archive, branch, onSelect }: Props) {
  const range = useMemo(() => yearRange(archive), [archive]);
  const [year, setYear] = useState(range.start);
  const lifespans = archive.timeline.lifespans.filter((row) => branch === "all" || row.branch === branch);
  const span = Math.max(1, range.end - range.start);

  return (
    <div className="page timeline-page">
      <div className="section-head">
        <p className="eyebrow">Generational timeline</p>
        <h1>Lifespans across the archive</h1>
        <p className="muted">Each bar is a documented life. Eras come from the verified timeline record.</p>
      </div>
      <div className="era-bands">
        {archive.timeline.eras.map((era) => (
          <div
            key={era.id}
            className="era-band"
            style={{
              left: `${((era.start - range.start) / span) * 100}%`,
              width: `${((era.end - era.start) / span) * 100}%`,
            }}
          >
            {era.label}
          </div>
        ))}
      </div>
      <div className="scrubber-row">
        <span className="mono year-readout">{year}</span>
        <input className="scrubber" type="range" min={range.start} max={range.end} value={year} onChange={(event) => setYear(Number(event.target.value))} />
      </div>
      <div className="lifespan-board">
        {lifespans.map((row) => {
          const left = ((row.start - range.start) / span) * 100;
          const width = Math.max(0.6, ((row.end - row.start) / span) * 100);
          const hot = year >= row.start && year <= row.end;
          return (
            <button key={row.person_id} className={`life-row ${hot ? "hot" : ""}`} onClick={() => onSelect(row.person_id)}>
              <span>{row.name}</span>
              <span className="life-track">
                <span className={`life-bar ${row.branch} ${row.estimated ? "estimated" : ""}`} style={{ left: `${left}%`, width: `${width}%` }} />
                <span className="now-line" style={{ left: `${((year - range.start) / span) * 100}%` }} />
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
