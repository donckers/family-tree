import { useEffect, useMemo, useState } from "react";
import { geoGraticule, geoNaturalEarth1, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import world from "world-atlas/countries-110m.json";
import type { Archive, Person } from "../types";
import { buildPlaceClusters, greatCirclePath, mediaForPlace, migrationArcs, traceArcs, type PlaceCluster } from "../lib/geo";
import { yearRange } from "../lib/metrics";
import { surnameIndex } from "../lib/names";
import { categoryLabel } from "../lib/media";
import { boundsFromSize, clampPan, keepCenterVisible } from "../lib/viewport";
import { usePanZoom } from "../hooks/usePanZoom";
import { useReducedMotion } from "../hooks/useReducedMotion";
import { MediaImage } from "./MediaImage";

interface Props {
  archive: Archive;
  selectedId: string | null;
  traceId: string | null;
  focusPlaceId: string | null;
  onSelect: (id: string) => void;
  onOpenMedia: (id: string) => void;
}

const WIDTH = 1100;
const HEIGHT = 680;

export function JourneyAtlas({ archive, selectedId, traceId, focusPlaceId, onSelect, onOpenMedia }: Props) {
  const reducedMotion = useReducedMotion();
  const range = useMemo(() => yearRange(archive), [archive]);
  const [year, setYear] = useState(range.end);
  const [playing, setPlaying] = useState(false);
  const [branch, setBranch] = useState<"all" | "donckers" | "stover">("all");
  const [surname, setSurname] = useState("all");
  const [placeId, setPlaceId] = useState<string | null>(focusPlaceId);
  const surnames = useMemo(() => surnameIndex(archive.people.people).slice(0, 24), [archive]);

  const projection = useMemo(
    () => geoNaturalEarth1().fitExtent([[24, 24], [WIDTH - 24, HEIGHT - 24]], { type: "Sphere" }),
    [],
  );
  const path = useMemo(() => geoPath(projection), [projection]);
  const land = useMemo(() => {
    const topology = world as unknown as { objects: { countries: never } };
    return feature(world as never, topology.objects.countries) as unknown as GeoJSON.FeatureCollection;
  }, []);

  const viewport = () => {
    const el = pan.wrapRef.current;
    return { width: el?.clientWidth || WIDTH, height: el?.clientHeight || HEIGHT };
  };
  const clamp = (view: { x: number; y: number; k: number }) => {
    const size = viewport();
    return keepCenterVisible(clampPan(view, size, boundsFromSize(size.width, size.height)), size, size);
  };

  const pan = usePanZoom({
    minK: 0.8,
    maxK: 8,
    initial: { x: 0, y: 0, k: 1 },
    clamp,
    ignoreSelector: ".place-dot, .place-drawer, button, input, select",
  });

  const arcs = useMemo(() => {
    if (traceId) return traceArcs(archive, traceId);
    return migrationArcs(archive, branch, surname, year);
  }, [archive, branch, surname, year, traceId]);

  const clusters = useMemo(
    () => buildPlaceClusters(archive, branch, surname, year),
    [archive, branch, surname, year],
  );
  const activeCluster = clusters.find((cluster) => cluster.place.id === placeId) ?? null;

  useEffect(() => {
    setYear(range.end);
  }, [range.end]);

  useEffect(() => {
    if (focusPlaceId) setPlaceId(focusPlaceId);
  }, [focusPlaceId]);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      setYear((current) => {
        if (current >= range.end) {
          setPlaying(false);
          return range.end;
        }
        return current + 1;
      });
    }, reducedMotion ? 220 : 70);
    return () => window.clearInterval(timer);
  }, [playing, range.end, reducedMotion]);

  useEffect(() => {
    if (!traceId) return;
    const events = archive.pathById.get(traceId)?.events ?? [];
    if (!events.length) return;
    const mid = events[Math.floor(events.length / 2)];
    const projected = projection([mid.lng, mid.lat]);
    if (!projected) return;
    const size = viewport();
    const x = (projected[0] / WIDTH) * size.width;
    const y = (projected[1] / HEIGHT) * size.height;
    pan.setView({ k: 2.2, x: size.width / 2 - x * 2.2, y: size.height / 2 - y * 2.2 }, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [traceId, archive, projection]);

  const project = (lng: number, lat: number) => projection([lng, lat]) ?? [0, 0];

  return (
    <div className="atlas-shell">
      <div className="atlas-toolbar">
        <div className="chip-row">
          {(["all", "donckers", "stover"] as const).map((id) => (
            <button key={id} className={`chip ${branch === id ? "active" : ""}`} onClick={() => setBranch(id)}>
              {id === "all" ? "All lines" : id === "donckers" ? "Donckers" : "Stover"}
            </button>
          ))}
        </div>
        <label className="surname-filter">
          Surname
          <select value={surname} onChange={(event) => setSurname(event.target.value)}>
            <option value="all">All surnames</option>
            {surnames.map((item) => (
              <option key={item.surname} value={item.surname}>{item.surname} · {item.count}</option>
            ))}
          </select>
        </label>
        <div className="era-scrubber">
          <button className="ghost" onClick={() => { if (year >= range.end) setYear(range.start); setPlaying((value) => !value); }}>
            {playing ? "Pause" : "Play"}
          </button>
          <span className="mono year-readout">{year}</span>
          <input
            className="scrubber"
            type="range"
            min={range.start}
            max={range.end}
            value={year}
            onChange={(event) => {
              setPlaying(false);
              setYear(Number(event.target.value));
            }}
          />
          <span className="muted mono">{range.start}–{range.end}</span>
        </div>
      </div>

      <div className="atlas-stage">
        <div className="map-canvas" ref={pan.wrapRef} {...pan.handlers}>
          <div
            className="map-world"
            style={{
              transform: `translate(${pan.view.x}px, ${pan.view.y}px) scale(${pan.view.k})`,
              transformOrigin: "0 0",
            }}
          >
          <svg className="map-svg" viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
            <g>
              <path d={path(geoGraticule()()) ?? ""} className="grat" />
              {land.features.map((feat, index) => (
                <path key={index} d={path(feat) ?? ""} className="land" />
              ))}
              {arcs.map((arc) => (
                <path
                  key={arc.id}
                  d={greatCirclePath(projection, arc.from, arc.to)}
                  className={`route-arc ${arc.branch} ${arc.kind} ${reducedMotion ? "still" : ""}`}
                />
              ))}
              {clusters.map((cluster) => {
                const [x, y] = project(cluster.place.lng, cluster.place.lat);
                const r = Math.min(11, 3.5 + Math.sqrt(cluster.people.length));
                return (
                  <g
                    key={cluster.place.id}
                    className={`place-dot ${placeId === cluster.place.id ? "active" : ""}`}
                    onClick={() => setPlaceId(cluster.place.id)}
                  >
                    <circle cx={x} cy={y} r={r} />
                    {cluster.people.length > 3 ? (
                      <text x={x + r + 3} y={y - 4}>{cluster.people.length}</text>
                    ) : null}
                  </g>
                );
              })}
            </g>
          </svg>
          </div>
          <div className="map-legend muted">Drag to pan · scroll to zoom · click a place</div>
        </div>

        {activeCluster ? (
          <PlaceDrawer
            cluster={activeCluster}
            archive={archive}
            selectedId={selectedId}
            onClose={() => setPlaceId(null)}
            onSelect={onSelect}
            onOpenMedia={onOpenMedia}
          />
        ) : null}
      </div>
    </div>
  );
}

function PlaceDrawer({
  cluster,
  archive,
  selectedId,
  onClose,
  onSelect,
  onOpenMedia,
}: {
  cluster: PlaceCluster;
  archive: Archive;
  selectedId: string | null;
  onClose: () => void;
  onSelect: (id: string) => void;
  onOpenMedia: (id: string) => void;
}) {
  const media = mediaForPlace(archive, cluster);
  const groups: { label: string; people: Person[] }[] = [
    { label: "Born here", people: cluster.born },
    { label: "Married here", people: cluster.married },
    { label: "Died here", people: cluster.died },
    { label: "Buried here", people: cluster.buried },
  ];
  return (
    <aside className="place-drawer">
      <header>
        <p className="eyebrow">{cluster.place.country} · {cluster.place.region}</p>
        <h2>{cluster.place.label}</h2>
        <p className="muted">{cluster.people.length} documented ancestors</p>
        <button className="ghost" onClick={onClose}>Close</button>
      </header>
      {groups.map((group) =>
        group.people.length ? (
          <section key={group.label}>
            <h3>{group.label}</h3>
            <div className="rel-grid">
              {group.people.map((person) => (
                <button key={`${group.label}-${person.id}`} className={`rel-btn ${selectedId === person.id ? "active" : ""}`} onClick={() => onSelect(person.id)}>
                  {person.name}
                </button>
              ))}
            </div>
          </section>
        ) : null,
      )}
      {media.length ? (
        <section>
          <h3>Portraits & arms</h3>
          <div className="place-media">
            {media.map((asset) => (
              <button key={asset.id} className="place-media-card" onClick={() => onOpenMedia(asset.id)}>
                <MediaImage asset={asset} />
                <span>{categoryLabel(asset.category)}</span>
                <strong>{asset.title}</strong>
              </button>
            ))}
          </div>
        </section>
      ) : null}
    </aside>
  );
}
