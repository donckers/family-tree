import { useMemo, useState } from "react";
import type { Archive, MediaCategory, ResolvedMedia } from "../types";
import { categoryLabel } from "../lib/media";
import { MediaImage } from "./MediaImage";

interface Props {
  archive: Archive;
  onOpenMedia: (id: string) => void;
}

const CATEGORIES: { id: MediaCategory | "all"; label: string }[] = [
  { id: "all", label: "All holdings" },
  { id: "photo", label: "Photographs" },
  { id: "portrait", label: "Portraits" },
  { id: "monument", label: "Monuments" },
  { id: "family_arms", label: "Family arms" },
  { id: "civic_arms", label: "Town arms" },
];

function assetYear(asset: ResolvedMedia): number | null {
  const match = asset.date_label.match(/\b(1[4-9]\d{2}|20\d{2})\b/);
  if (match) return Number(match[1]);
  const years = asset.people.map((person) => person.birth?.year).filter((year): year is number => Boolean(year));
  return years.length ? Math.min(...years) : null;
}

export function GalleryView({ archive, onOpenMedia }: Props) {
  const [branch, setBranch] = useState<"all" | "donckers" | "stover">("all");
  const [category, setCategory] = useState<MediaCategory | "all">("all");
  const [era, setEra] = useState("all");
  const eras = archive.timeline.eras;

  const assets = useMemo(() => {
    return [...archive.mediaById.values()].filter((asset) => {
      if (branch !== "all" && asset.branch !== branch && asset.branch !== "both") return false;
      if (category !== "all" && asset.category !== category) return false;
      if (era !== "all") {
        const year = assetYear(asset);
        const band = eras.find((item) => item.id === era);
        if (band && year != null && (year < band.start || year > band.end)) return false;
      }
      return true;
    });
  }, [archive, branch, category, era, eras]);

  return (
    <div className="page gallery-page">
      <div className="section-head">
        <p className="eyebrow">Museum gallery</p>
        <h1>Portraits, photographs & heraldry</h1>
        <p className="muted">
          {archive.media.counts.total_assets} verified holdings. Civic shields are ancestral town arms, never personal crests.
        </p>
      </div>
      <div className="toolbar">
        <div className="chip-row">
          {(["all", "donckers", "stover"] as const).map((id) => (
            <button key={id} className={`chip ${branch === id ? "active" : ""}`} onClick={() => setBranch(id)}>
              {id === "all" ? "All lines" : id === "donckers" ? "Donckers" : "Stover"}
            </button>
          ))}
        </div>
        <div className="chip-row">
          {CATEGORIES.map((item) => (
            <button key={item.id} className={`chip ${category === item.id ? "active" : ""}`} onClick={() => setCategory(item.id)}>
              {item.label}
            </button>
          ))}
        </div>
        <div className="chip-row">
          <button className={`chip ${era === "all" ? "active" : ""}`} onClick={() => setEra("all")}>All eras</button>
          {eras.map((item) => (
            <button key={item.id} className={`chip ${era === item.id ? "active" : ""}`} onClick={() => setEra(item.id)}>
              {item.label}
            </button>
          ))}
        </div>
      </div>
      <div className="masonry">
        {assets.map((asset) => (
          <button key={asset.id} className={`masonry-card ${asset.category === "civic_arms" ? "civic" : ""}`} onClick={() => onOpenMedia(asset.id)}>
            <MediaImage asset={asset} />
            <div className="chip-row">
              <span className={`badge ${asset.category === "civic_arms" ? "civic" : ""}`}>{categoryLabel(asset.category)}</span>
              <span className={`badge ${asset.confidence === "Confirmed" ? "confirmed" : "likely"}`}>{asset.confidence}</span>
            </div>
            <strong>{asset.title}</strong>
            <span className="muted">{asset.date_label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
