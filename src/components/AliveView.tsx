import { useMemo, useState } from "react";
import type { Archive } from "../types";
import { aliveInYear, eventsInYear } from "../lib/life";

interface Props {
  archive: Archive;
  selectedId: string | null;
  onSelect: (id: string) => void;
}

const PRESETS = [1405, 1480, 1538, 1585, 1622, 1776, 1830, 1861, 1918, 1944];

export function AliveView({ archive, selectedId, onSelect }: Props) {
  const selected = selectedId ? archive.byId.get(selectedId) : null;
  const initial = selected?.birth?.year ?? 1776;
  const [year, setYear] = useState(initial);
  const living = useMemo(() => aliveInYear(archive, year), [archive, year]);
  const events = eventsInYear(archive, year);

  return (
    <div className="page">
      <div className="hero">
        <h1>Who was alive together?</h1>
        <p className="muted">Pick a year, or open any ancestor, to see every other verified person alive at the same time, their ages, and the world events around them.</p>
      </div>
      <div className="panel" style={{ padding: 16, marginBottom: 16 }}>
        <div className="scrubber-row">
          <div className="year-readout">{year}</div>
          <input className="scrubber" type="range" min={archive.timeline.span.start} max={archive.timeline.span.end} value={year} onChange={(e) => setYear(Number(e.target.value))} />
        </div>
        <div className="chip-row" style={{ marginTop: 10 }}>
          {PRESETS.map((preset) => (
            <button key={preset} className={`chip ${year === preset ? "active" : ""}`} onClick={() => setYear(preset)}>{preset}</button>
          ))}
          {selected?.birth?.year ? (
            <button className="chip" onClick={() => setYear(selected.birth!.year)}>Year {selected.name.split(" ")[0]} was born</button>
          ) : null}
        </div>
        <p className="muted">{living.length} ancestors alive in {year}</p>
      </div>
      {events.length ? (
        <div className="chip-row" style={{ marginBottom: 14 }}>
          {events.map((event) => <span key={event.id} className="badge">{event.title}</span>)}
        </div>
      ) : null}
      <div className="alive-grid">
        {living.map(({ person, age }) => (
          <button key={person.id} className="alive-card panel" style={{ textAlign: "left" }} onClick={() => onSelect(person.id)}>
            <div className="chip-row">
              <span className="badge">{person.branch}</span>
              <span className="badge">Gen {person.generation}</span>
            </div>
            <h3>{person.name}</h3>
            <div className="mono muted">{age !== null ? `Age ${age}` : "Age unknown"} · {person.birth?.year ?? "?"}–{person.death?.year ?? "?"}</div>
          </button>
        ))}
      </div>
    </div>
  );
}
