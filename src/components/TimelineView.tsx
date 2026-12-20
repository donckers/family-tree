import { useEffect, useMemo, useState } from "react";
import type { Archive } from "../types";

interface Props {
  archive: Archive;
  branch: "all" | "donckers" | "stover";
  onSelect: (id: string) => void;
  onHighlight: (ids: Set<string>) => void;
}

export function TimelineView({ archive, branch, onSelect, onHighlight }: Props) {
  const start = archive.timeline.span.start;
  const end = archive.timeline.span.end;
  const [year, setYear] = useState(start);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [activeEvent, setActiveEvent] = useState<string | null>(null);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      setYear((current) => {
        if (current >= end) {
          setPlaying(false);
          return end;
        }
        return current + 1;
      });
    }, Math.max(40, 220 / speed));
    return () => window.clearInterval(timer);
  }, [playing, speed, end]);

  const lifespans = useMemo(
    () =>
      archive.timeline.lifespans.filter((row) => branch === "all" || row.branch === branch),
    [archive, branch],
  );

  const livingNow = lifespans.filter((row) => row.start <= year && row.end >= year);
  const events = archive.timeline.events.filter((event) => event.year <= year && event.end_year >= year - 2 || event.year === year);

  const jumpEra = (eraStart: number) => {
    setYear(eraStart);
    setPlaying(false);
  };

  const span = end - start;
  const pct = (value: number) => ((value - start) / span) * 100;

  return (
    <div className="timeline-shell">
      <div className="hero">
        <h1>Animated navigation timeline</h1>
        <p className="muted">Step through {start}–{end}. Lifespan bars and historical markers stay in sync with the ancestors who lived through each year.</p>
      </div>
      <div className="panel" style={{ padding: 16 }}>
        <div className="scrubber-row">
          <div className="year-readout">{year}</div>
          <button className="ghost" onClick={() => setPlaying((value) => !value)}>{playing ? "Pause" : "Play"}</button>
          <label className="muted">
            Speed
            <input type="range" min={1} max={8} value={speed} onChange={(e) => setSpeed(Number(e.target.value))} />
          </label>
          <input
            className="scrubber"
            type="range"
            min={start}
            max={end}
            value={year}
            onChange={(e) => {
              setPlaying(false);
              setYear(Number(e.target.value));
            }}
          />
        </div>
        <div className="chip-row" style={{ marginTop: 12 }}>
          {archive.timeline.eras.map((era) => (
            <button key={era.id} className="chip" onClick={() => jumpEra(era.start)}>{era.label}</button>
          ))}
        </div>
        <p className="muted">{livingNow.length} ancestors living in {year}</p>
      </div>

      <div className="event-rail">
        {archive.timeline.events.map((event) => (
          <article
            key={event.id}
            className={`event-card ${activeEvent === event.id || (event.year <= year && event.end_year >= year) ? "active" : ""}`}
            onClick={() => {
              setActiveEvent(event.id);
              setYear(event.year);
              onHighlight(new Set(event.people));
            }}
          >
            <div className="muted">{event.year}{event.end_year !== event.year ? `–${event.end_year}` : ""} · {event.era}</div>
            <strong>{event.title}</strong>
            <p>{event.summary}</p>
            <div className="chip-row">
              {event.people.slice(0, 3).map((id) => {
                const person = archive.byId.get(id);
                if (!person) return null;
                const short = person.name.replace(/\(.*?\)/g, "").replace(/".*?"/g, "").trim();
                return (
                  <button
                    key={id}
                    className="chip"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelect(id);
                    }}
                  >
                    {short.length > 22 ? `${short.slice(0, 21)}…` : short}
                  </button>
                );
              })}
            </div>
          </article>
        ))}
      </div>

      <div className="lifespan-board">
        {lifespans.map((row) => {
          const hot = row.start <= year && row.end >= year;
          return (
            <div
              key={row.person_id}
              className={`life-row ${hot ? "hot" : ""}`}
              onClick={() => onSelect(row.person_id)}
            >
              <div>
                <strong>{row.name}</strong>
                <div className="muted">Gen {row.generation} · {row.start}–{row.end}{row.estimated ? " · estimated" : ""}</div>
              </div>
              <div className="life-track">
                <div
                  className={`life-bar ${row.branch} ${row.estimated ? "estimated" : ""}`}
                  style={{
                    left: `${pct(row.start)}%`,
                    width: `${Math.max(1.2, pct(row.end) - pct(row.start))}%`,
                    opacity: hot ? 1 : 0.35,
                  }}
                />
                <div className="now-line" style={{ left: `${pct(year)}%` }} />
              </div>
            </div>
          );
        })}
      </div>
      {events.length ? <p className="muted" style={{ marginTop: 10 }}>Near this year: {events.map((e) => e.title).join(" · ")}</p> : null}
    </div>
  );
}
