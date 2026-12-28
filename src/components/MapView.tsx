import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { geoGraticule, geoNaturalEarth1, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import world from "world-atlas/countries-110m.json";
import type { Archive, LifeEvent, MapMode } from "../types";
import { descendantsTowardRoot } from "../lib/graph";
import { boundsFromSize, clampPan, clampScale, keepCenterVisible } from "../lib/viewport";

interface Props {
  archive: Archive;
  selectedId: string | null;
  onSelect: (id: string) => void;
}

const FEATURED = [
  { id: "donckers-135168", label: "Jan s Rovers, Lokeren" },
  { id: "donckers-8192", label: "Jan Doncker, Antwerp" },
  { id: "stover-9304", label: "Capt. Thomas Bennett" },
  { id: "stover-25776", label: "Konrad Bosch" },
  { id: "donckers-10", label: "Rosario Nigro" },
  { id: "donckers-2112", label: "Jan de Roover" },
  { id: "donckers-256", label: "Mechelen physician" },
  { id: "stover-172", label: "John Stiles Sr." },
  { id: "stover-128", label: "Jeremiah Stover Sr." },
  { id: "stover-696", label: "William McConnell" },
  { id: "stover-24", label: "Georg Quenzer" },
  { id: "stover-48", label: "Adam Quenzer" },
  { id: "stover-256", label: "Abraham Stover" },
  { id: "stover-20", label: "William Hughes" },
  { id: "stover-114", label: "Thomas Biddle" },
  { id: "stover-58", label: "William Pearce" },
  { id: "stover-23", label: "Louisa Clore" },
  { id: "donckers-8", label: "Honore Donckers" },
];

function curve(a: [number, number], b: [number, number]) {
  const mx = (a[0] + b[0]) / 2;
  const my = (a[1] + b[1]) / 2 - Math.abs(b[0] - a[0]) * 0.18;
  return `M ${a[0]} ${a[1]} Q ${mx} ${my} ${b[0]} ${b[1]}`;
}

export function MapView({ archive, selectedId, onSelect }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<MapMode>("journey");
  const [personId, setPersonId] = useState(selectedId && archive.pathById.has(selectedId) ? selectedId : "donckers-8");
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [year, setYear] = useState(archive.timeline.span.start);
  const [depth, setDepth] = useState(6);
  const [view, setView] = useState({ x: 0, y: 0, k: 1 });
  const [activeEvent, setActiveEvent] = useState<LifeEvent | null>(null);
  const viewRef = useRef(view);
  const drag = useRef<{ pointerId: number; x: number; y: number; vx: number; vy: number } | null>(null);
  viewRef.current = view;

  const width = 960;
  const height = 560;
  const mapViewport = () => ({ width, height });
  const mapBounds = () => boundsFromSize(width, height);

  const svgScale = () => {
    const svg = wrapRef.current?.querySelector("svg");
    const rect = svg?.getBoundingClientRect();
    return {
      x: rect && rect.width ? width / rect.width : 1,
      y: rect && rect.height ? height / rect.height : 1,
    };
  };
  const projection = useMemo(
    () => geoNaturalEarth1().fitExtent([[20, 20], [width - 20, height - 20]], { type: "Sphere" }),
    [],
  );
  const path = useMemo(() => geoPath(projection), [projection]);
  const land = useMemo(() => {
    const topology = world as unknown as { objects: { countries: never } };
    return feature(world as never, topology.objects.countries) as unknown as GeoJSON.FeatureCollection;
  }, []);

  const person = archive.byId.get(personId);
  const journey = archive.pathById.get(personId)?.events ?? [];

  useEffect(() => {
    if (selectedId && archive.pathById.has(selectedId)) setPersonId(selectedId);
  }, [selectedId, archive]);

  useEffect(() => {
    setStep(0);
    setActiveEvent(journey[0] ?? null);
  }, [personId, mode]);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      if (mode === "journey") {
        setStep((current) => {
          if (current >= Math.max(journey.length - 1, 0)) {
            setPlaying(false);
            return current;
          }
          return current + 1;
        });
      } else if (mode === "timelapse") {
        setYear((current) => {
          if (current >= 2013) {
            setPlaying(false);
            return 2013;
          }
          return current + 1;
        });
      } else {
        setPlaying(false);
      }
    }, mode === "timelapse" ? 80 : 700);
    return () => window.clearInterval(timer);
  }, [playing, mode, journey.length]);

  useEffect(() => {
    if (mode === "journey") setActiveEvent(journey[step] ?? null);
  }, [step, journey, mode]);

  const project = (lng: number, lat: number) => projection([lng, lat]) ?? [0, 0];

  const dispersal = useMemo(() => {
    if (!person) return [];
    const ids = [person.id, ...descendantsTowardRoot(archive, person.id)];
    return ids
      .map((id) => archive.byId.get(id))
      .filter((item): item is NonNullable<typeof item> => Boolean(item && !item.is_anchor))
      .filter((item) => item.generation >= person.generation - depth)
      .map((item) => {
        const events = archive.pathById.get(item.id)?.events ?? [];
        const point = events.find((event) => event.kind === "died") ?? events.find((event) => event.kind === "born") ?? events[0];
        return point ? { person: item, point } : null;
      })
      .filter((row): row is { person: NonNullable<typeof person>; point: LifeEvent } => Boolean(row));
  }, [archive, person, depth]);

  const footprint = useMemo(() => {
    const points: { id: string; name: string; event: LifeEvent; branch: string }[] = [];
    for (const row of archive.migrations.people) {
      const p = archive.byId.get(row.person_id);
      if (!p) continue;
      const birth = p.birth?.year ?? row.events.find((e) => e.year)?.year;
      const death = p.death?.year ?? 2013;
      if (!birth || year < birth || year > death) continue;
      const event = [...row.events].reverse().find((item) => (item.year ?? birth) <= year) ?? row.events[0];
      if (event) points.push({ id: p.id, name: p.name, event, branch: p.branch });
    }
    return points;
  }, [archive, year]);

  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (drag.current?.pointerId === event.pointerId) drag.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if ((event.target as Element).closest(".waypoint, .event-card-float, button")) return;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      /* Capture can fail if the pointer is already released. */
    }
    drag.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, vx: view.x, vy: view.y };
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const start = drag.current;
    if (!start || start.pointerId !== event.pointerId) return;
    const scale = svgScale();
    const nextX = start.vx + (event.clientX - start.x) * scale.x;
    const nextY = start.vy + (event.clientY - start.y) * scale.y;
    setView((prev) => keepCenterVisible(clampPan({ ...prev, x: nextX, y: nextY }, mapViewport(), mapBounds()), mapViewport(), { width, height }));
  };

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const current = viewRef.current;
      const nextK = clampScale(current.k * (event.deltaY > 0 ? 0.92 : 1.08), 0.8, 6);
      const svg = el.querySelector("svg");
      const rect = svg?.getBoundingClientRect();
      if (!rect || !rect.width || !rect.height) {
        setView((prev) => keepCenterVisible(clampPan({ ...prev, k: nextK }, mapViewport(), mapBounds()), mapViewport(), { width, height }));
        return;
      }
      const mx = ((event.clientX - rect.left) / rect.width) * width;
      const my = ((event.clientY - rect.top) / rect.height) * height;
      const scale = current.k || 1;
      const wx = (mx - current.x) / scale;
      const wy = (my - current.y) / scale;
      setView(keepCenterVisible(clampPan({ k: nextK, x: mx - wx * nextK, y: my - wy * nextK }, mapViewport(), mapBounds()), mapViewport(), { width, height }));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  return (
    <div className="map-shell">
      <div className="hero">
        <h1>Migration & dispersal map</h1>
        <p className="muted">Trace one life, watch descendants spread toward the present archive, or scrub four centuries of family geography.</p>
      </div>
      <div className="map-layout">
        <aside className="panel map-side">
          <div className="chip-row">
            {([
              ["journey", "Life journey"],
              ["dispersal", "Descendant dispersal"],
              ["timelapse", "400-year time-lapse"],
            ] as const).map(([id, label]) => (
              <button key={id} className={`chip ${mode === id ? "active" : ""}`} onClick={() => { setMode(id); setPlaying(false); }}>
                {label}
              </button>
            ))}
          </div>
          {mode !== "timelapse" && (
            <>
              <label className="muted" style={{ display: "block", marginTop: 12 }}>Ancestor</label>
              <select className="search-box" value={personId} onChange={(e) => setPersonId(e.target.value)}>
                {archive.people.people.filter((p) => !p.is_anchor).map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
              <div className="chip-row" style={{ marginTop: 8 }}>
                {FEATURED.map((item) => (
                  <button key={item.id} className="chip" onClick={() => setPersonId(item.id)}>{item.label}</button>
                ))}
              </div>
            </>
          )}
          {mode === "journey" && (
            <div style={{ marginTop: 12 }}>
              <button className="ghost" onClick={() => setPlaying((v) => !v)}>{playing ? "Pause" : "Play journey"}</button>
              <p className="muted">{journey.length ? `Step ${Math.min(step + 1, journey.length)} of ${journey.length}` : "No documented coordinates for this person."}</p>
              {journey.map((event, index) => (
                <button key={`${event.kind}-${index}`} className="rel-btn" style={{ width: "100%", marginTop: 6 }} onClick={() => { setStep(index); setActiveEvent(event); }}>
                  {index + 1}. {event.kind} · {event.year ?? "—"} · {event.label}
                </button>
              ))}
            </div>
          )}
          {mode === "dispersal" && (
            <div style={{ marginTop: 12 }}>
              <label className="muted">Generation depth {depth}</label>
              <input type="range" min={1} max={17} value={depth} onChange={(e) => setDepth(Number(e.target.value))} />
              <p className="muted">{dispersal.length} documented descendant locations toward the living generation, which remains private.</p>
            </div>
          )}
          {mode === "timelapse" && (
            <div style={{ marginTop: 12 }}>
              <div className="year-readout">{year}</div>
              <button className="ghost" onClick={() => setPlaying((v) => !v)}>{playing ? "Pause" : "Play"}</button>
              <input className="scrubber" type="range" min={archive.timeline.span.start} max={archive.timeline.span.end} value={year} onChange={(e) => { setPlaying(false); setYear(Number(e.target.value)); }} />
              <p className="muted">{footprint.length} ancestors with a mapped place in {year}</p>
            </div>
          )}
        </aside>
        <div
          className="map-canvas"
          ref={wrapRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onLostPointerCapture={endDrag}
        >
          <svg className="map-svg" viewBox={`0 0 ${width} ${height}`}>
            <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>
              <path d={path(geoGraticule()()) ?? ""} className="grat" />
              {land.features.map((feat, index) => (
                <path key={index} d={path(feat) ?? ""} className="land" />
              ))}
              {mode === "journey" && journey.slice(0, step + 1).map((event, index) => {
                if (index === 0) return null;
                const prev = project(journey[index - 1].lng, journey[index - 1].lat);
                const next = project(event.lng, event.lat);
                return <path key={`arc-${index}`} d={curve(prev as [number, number], next as [number, number])} className={`route-arc ${person?.branch ?? ""}`} />;
              })}
              {mode === "journey" && journey.map((event, index) => {
                const [x, y] = project(event.lng, event.lat);
                const visible = index <= step;
                return (
                  <g key={`${event.kind}-${index}`} className="waypoint" opacity={visible ? 1 : 0.25} onClick={() => { setStep(index); setActiveEvent(event); }}>
                    <circle cx={x} cy={y} r={index === step ? 7 : 5} fill={person?.branch === "stover" ? "#f59e0b" : "#22d3ee"} stroke="#0b0f17" strokeWidth="1.5" />
                    <text x={x + 8} y={y - 8} fill="currentColor" fontSize="10">{index + 1}</text>
                  </g>
                );
              })}
              {mode === "dispersal" && dispersal.length > 0 && dispersal.slice(1).map((row) => {
                const origin = project(dispersal[0].point.lng, dispersal[0].point.lat);
                const dest = project(row.point.lng, row.point.lat);
                return <path key={row.person.id} d={curve(origin as [number, number], dest as [number, number])} className="dispersal-arc" />;
              })}
              {mode === "dispersal" && dispersal.map((row) => {
                const [x, y] = project(row.point.lng, row.point.lat);
                return (
                  <g key={row.person.id} className="waypoint" onClick={() => onSelect(row.person.id)}>
                    <circle cx={x} cy={y} r={5} fill={row.person.branch === "stover" ? "#f59e0b" : "#22d3ee"} />
                  </g>
                );
              })}
              {mode === "timelapse" && footprint.map((row) => {
                const [x, y] = project(row.event.lng, row.event.lat);
                return (
                  <g key={row.id} className="waypoint" onClick={() => onSelect(row.id)}>
                    <circle cx={x} cy={y} r={4.5} fill={row.branch === "stover" ? "#f59e0b" : "#22d3ee"} />
                  </g>
                );
              })}
            </g>
          </svg>
          <div className="map-legend muted">Drag to pan · scroll to zoom · no API key</div>
          {activeEvent && mode === "journey" ? (
            <div className="event-card-float">
              <div className="mono muted">{activeEvent.kind} · {activeEvent.year ?? "year unknown"}</div>
              <strong>{activeEvent.label}</strong>
              <p>{activeEvent.detail}</p>
              {person ? <button className="ghost" onClick={() => onSelect(person.id)}>Open profile</button> : null}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
