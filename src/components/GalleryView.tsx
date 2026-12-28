import { useMemo, useState } from "react";
import type { Archive, MediaGalleryFilter, ResolvedMedia } from "../types";
import { categoryLabel, galleryGroup, mediaPlaceLabel } from "../lib/media";
import { MediaImage } from "./MediaImage";

interface Props {
  archive: Archive;
  onOpenMedia: (id: string) => void;
}

const FILTERS: { id: MediaGalleryFilter | "all"; label: string }[] = [
  { id: "all", label: "All verified images" },
  { id: "portraits", label: "Portraits, Photos & Monuments" },
  { id: "family_arms", label: "Family Coats of Arms" },
  { id: "civic_arms", label: "Ancestral Town Arms" },
];

export function GalleryView({ archive, onOpenMedia }: Props) {
  const [filter, setFilter] = useState<MediaGalleryFilter | "all">("all");
  const assets = useMemo(() => {
    const rows = [...archive.mediaById.values()];
    if (filter === "all") return rows;
    return rows.filter((asset) => galleryGroup(asset.category) === filter);
  }, [archive, filter]);

  const counts = useMemo(() => {
    const rows = [...archive.mediaById.values()];
    return {
      all: rows.length,
      portraits: rows.filter((asset) => galleryGroup(asset.category) === "portraits").length,
      family_arms: rows.filter((asset) => galleryGroup(asset.category) === "family_arms").length,
      civic_arms: rows.filter((asset) => galleryGroup(asset.category) === "civic_arms").length,
    };
  }, [archive]);

  return (
    <div className="page">
      <div className="hero">
        <h1>Portraits & Heraldry</h1>
        <p className="muted">
          Museum catalogue of {archive.media.counts.total_assets} verified images across {new Set(archive.media.assets.map((asset) => asset.file)).size} files:
          portraits, photographs, monuments, documented family coats of arms, and ancestral town arms. Civic town arms are labelled
          <strong> Ancestral Town Arms (civic)</strong> and are never personal family crests. Every linked person is a deceased ancestor.
        </p>
      </div>
      <div className="toolbar">
        {FILTERS.map((item) => (
          <button
            key={item.id}
            className={`chip ${filter === item.id ? "active" : ""}`}
            onClick={() => setFilter(item.id)}
          >
            {item.label} · {item.id === "all" ? counts.all : counts[item.id]}
          </button>
        ))}
      </div>
      <div className="gallery-grid">
        {assets.map((asset) => (
          <GalleryCard key={asset.id} asset={asset} onOpen={() => onOpenMedia(asset.id)} />
        ))}
      </div>
    </div>
  );
}

function GalleryCard({ asset, onOpen }: { asset: ResolvedMedia; onOpen: () => void }) {
  const civic = asset.category === "civic_arms";
  const tagClass = asset.confidence === "Confirmed" ? "confirmed" : "likely";
  return (
    <article className={`gallery-card ${civic ? "civic" : ""}`}>
      <button className="gallery-thumb" onClick={onOpen} aria-label={`Open ${asset.title}`}>
        <MediaImage asset={asset} />
      </button>
      <div className="chip-row">
        <span className={`badge ${civic ? "civic" : ""}`}>{categoryLabel(asset.category)}</span>
        <span className={`badge ${tagClass}`}>{asset.confidence}</span>
      </div>
      <h2>{asset.title}</h2>
      <p className="muted">{mediaPlaceLabel(asset)} · {asset.date_label}</p>
      {asset.identifications?.length ? (
        <p className="muted">{asset.identifications.map((row) => row.name).join(" · ")}</p>
      ) : null}
      {asset.blazon ? <p className="blazon">{asset.blazon}</p> : null}
      <p className="muted">{asset.license}</p>
      <p>
        <a href={asset.source_url} target="_blank" rel="noreferrer" onClick={(event) => event.stopPropagation()}>
          {asset.source_name}
        </a>
      </p>
      <button className="chip" onClick={onOpen}>Open exhibit</button>
    </article>
  );
}
