import type { Archive } from "../types";
import { LINEAGE_STORIES } from "../lib/stories";
import { categoryLabel } from "../lib/media";
import { MediaImage } from "./MediaImage";

interface Props {
  archive: Archive;
  onOpen: (personId: string, view: "map" | "fan" | "timeline") => void;
  onOpenMedia: (id: string) => void;
}

export function StoriesView({ archive, onOpen, onOpenMedia }: Props) {
  return (
    <div className="page">
      <div className="hero">
        <h1>Lineage stories</h1>
        <p className="muted">Guided exhibits from the verified Phase 12 v10.0 archive of 381 deceased ancestors. The Donckers line reaches Generation 17 in Lokeren and Eksaarde (ca. 1405). Jamestown, colonial Virginia, Baden-Württemberg, the Swiss Alps, and Carlentini, Sicily are now in the public record. Both lines are complete through Generation 4. Each card opens the person and can jump into the map, fan chart, or timeline.</p>
      </div>
      <div className="story-grid">
        {LINEAGE_STORIES.map((story) => {
          const person = archive.byId.get(story.personId);
          return (
            <article key={story.id} className="story-card">
              <div className="mono muted">{story.year}</div>
              <h2>{story.title}</h2>
              <p>{story.summary}</p>
              {story.mediaIds?.length ? (
                <div className="story-media">
                  {story.mediaIds.map((mediaId) => {
                    const asset = archive.mediaById.get(mediaId);
                    if (!asset) return null;
                    return (
                      <button key={mediaId} className="story-media-card" onClick={() => onOpenMedia(mediaId)}>
                        <MediaImage asset={asset} />
                        <span className={`badge ${asset.category === "civic_arms" ? "civic" : ""}`}>
                          {categoryLabel(asset.category)}
                        </span>
                        <strong>{asset.title}</strong>
                      </button>
                    );
                  })}
                </div>
              ) : null}
              {story.href ? (
                <p>
                  <a href={story.href} target="_blank" rel="noreferrer">{story.hrefLabel ?? story.href}</a>
                </p>
              ) : null}
              {person ? <p className="muted">{person.name}</p> : null}
              <div className="chip-row">
                <button className="chip" onClick={() => onOpen(story.personId, "map")}>Map</button>
                <button className="chip" onClick={() => onOpen(story.personId, "fan")}>Fan chart</button>
                <button className="chip" onClick={() => onOpen(story.personId, "timeline")}>Timeline</button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
