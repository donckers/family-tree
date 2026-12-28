import { useMemo } from "react";
import type { Archive } from "../types";
import { buildChapters, riverStops, type RiverStop, type StoryChapter } from "../lib/chapters";

function sampleStops(stops: RiverStop[], count = 8): RiverStop[] {
  if (stops.length <= count) return stops;
  return Array.from({ length: count }, (_, index) => stops[Math.round((index * (stops.length - 1)) / (count - 1))]);
}
import { computeMetrics } from "../lib/metrics";
import { useReducedMotion } from "../hooks/useReducedMotion";
import { useReveal } from "../hooks/useReveal";
import { MediaImage } from "./MediaImage";

interface Props {
  archive: Archive;
  onOpenPerson: (id: string) => void;
  onOpenChapter: (chapter: StoryChapter) => void;
}

function ChapterCard({
  chapter,
  archive,
  reducedMotion,
  onOpenChapter,
}: {
  chapter: StoryChapter;
  archive: Archive;
  reducedMotion: boolean;
  onOpenChapter: (chapter: StoryChapter) => void;
}) {
  const { ref, visible } = useReveal<HTMLElement>(reducedMotion);
  const media = chapter.mediaIds.map((id) => archive.mediaById.get(id)).find(Boolean);
  const person = chapter.personId ? archive.byId.get(chapter.personId) : null;
  return (
    <article ref={ref} className={`chapter-card ${visible ? "in" : ""} ${chapter.branch}`} id={`chapter-${chapter.id}`}>
      <div className="chapter-year mono">{chapter.year}</div>
      <div className="chapter-body">
        <p className="eyebrow">{chapter.era}</p>
        <h3>{chapter.title}</h3>
        <p>{chapter.summary}</p>
        <div className="chapter-meta">
          {person ? <span>{person.name}</span> : null}
          {chapter.placeHint ? <span>{chapter.placeHint}</span> : null}
        </div>
        <button className="text-link" onClick={() => onOpenChapter(chapter)}>
          {chapter.target === "gallery" ? "Open the archival image" : chapter.target === "atlas" ? "Trace this journey" : "Open the dossier"}
        </button>
      </div>
      {media ? (
        <button className="chapter-media" onClick={() => onOpenChapter({ ...chapter, target: "gallery" })}>
          <MediaImage asset={media} />
        </button>
      ) : null}
    </article>
  );
}

export function StoryOpening({ archive, onOpenPerson, onOpenChapter }: Props) {
  const reducedMotion = useReducedMotion();
  const metrics = useMemo(() => computeMetrics(archive), [archive]);
  const chapters = useMemo(() => buildChapters(archive), [archive]);
  const donckers = useMemo(() => sampleStops(riverStops(archive, "donckers")), [archive]);
  const stover = useMemo(() => sampleStops(riverStops(archive, "stover")), [archive]);
  const featured = useMemo(() => {
    const portraits = [...archive.mediaById.values()].filter((asset) => asset.category === "portrait" || asset.category === "photo");
    return portraits[0] ?? [...archive.mediaById.values()][0] ?? null;
  }, [archive]);

  const riverPath = (stops: { generation: number }[], side: "left" | "right") => {
    if (!stops.length) return "";
    const x = side === "left" ? 210 : 590;
    const points = stops.map((_stop, index) => {
      const y = 36 + index * (500 / Math.max(stops.length - 1, 1));
      const wobble = side === "left" ? Math.sin(index * 0.7) * 28 : Math.cos(index * 0.7) * 28;
      return `${x + wobble},${y}`;
    });
    return `M ${points.join(" L ")} L 400,588`;
  };

  return (
    <div className="story-shell">
      <section className={`story-hero ${reducedMotion ? "still" : ""}`}>
        <div className="hero-copy">
          <p className="eyebrow">Donckers & Stover family archive</p>
          <h1>Two rivers, one household</h1>
          <p className="lede">
            The {metrics.donckers} Donckers-line ancestors and {metrics.stover} Stover-line ancestors are drawn here from
            verified birthplaces, generation by generation, until the lines meet in the present archive.
          </p>
          <div className="metric-grid">
            <div><strong className="mono">{metrics.ancestors}</strong><span>Deceased ancestors</span></div>
            <div><strong className="mono">{metrics.generations}</strong><span>Deepest generation</span></div>
            <div><strong className="mono">{metrics.countries}</strong><span>Countries</span></div>
            <div><strong className="mono">{metrics.places}</strong><span>Mapped places</span></div>
            <div><strong className="mono">{metrics.portraits}</strong><span>Verified portraits</span></div>
            <div><strong className="mono">{metrics.siblings}</strong><span>Deceased siblings</span></div>
          </div>
          <p className="mono muted span-label">{metrics.yearStart}–{metrics.yearEnd}</p>
        </div>
        <div className="river-stage" aria-hidden="true">
          <svg viewBox="0 0 800 640" className="river-svg">
            <path className="river donckers" d={riverPath(donckers, "left")} />
            <path className="river stover" d={riverPath(stover, "right")} />
            {donckers.slice(0, 8).map((stop, index) => (
              <g key={`d-${stop.generation}`}>
                <circle cx={210 + Math.sin(index * 0.7) * 28} cy={36 + index * (500 / Math.max(donckers.length - 1, 1))} r="5" className="river-dot donckers" />
                <text x="196" y={40 + index * (500 / Math.max(donckers.length - 1, 1))} textAnchor="end" className="river-label">{stop.place.split(",")[0]}</text>
              </g>
            ))}
            {stover.slice(0, 8).map((stop, index) => (
              <g key={`s-${stop.generation}`}>
                <circle cx={590 + Math.cos(index * 0.7) * 28} cy={36 + index * (500 / Math.max(stover.length - 1, 1))} r="5" className="river-dot stover" />
                <text x="604" y={40 + index * (500 / Math.max(stover.length - 1, 1))} className="river-label">{stop.place.split(",")[0]}</text>
              </g>
            ))}
            <circle cx="400" cy="600" r="16" className="river-confluence" />
          </svg>
          {featured ? (
            <button className="hero-portrait" onClick={() => featured.people[0] && onOpenPerson(featured.people[0].id)}>
              <MediaImage asset={featured} />
              <span>{featured.title}</span>
            </button>
          ) : null}
        </div>
      </section>

      <section className="chapter-rail-wrap">
        <div className="section-head">
          <p className="eyebrow">Story chapters</p>
          <h2>Archival anchors from the verified record</h2>
        </div>
        <div className="chapter-rail">
          {chapters.map((chapter) => (
            <button key={chapter.id} className={`rail-chip ${chapter.branch}`} onClick={() => onOpenChapter(chapter)}>
              <span className="mono">{chapter.year}</span>
              {chapter.title}
            </button>
          ))}
        </div>
        <div className="chapter-list">
          {chapters.map((chapter) => (
            <ChapterCard
              key={chapter.id}
              chapter={chapter}
              archive={archive}
              reducedMotion={reducedMotion}
              onOpenChapter={onOpenChapter}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
