import type { ResolvedMedia } from "../types";
import { categoryLabel } from "../lib/media";
import { MediaImage } from "./MediaImage";

interface Props {
  assets: ResolvedMedia[];
  onOpenMedia: (id: string) => void;
}

export function PersonMedia({ assets, onOpenMedia }: Props) {
  if (!assets.length) return null;
  return (
    <section className="person-media">
      <h3>Portraits, photographs, monuments & arms</h3>
      <div className="person-media-grid">
        {assets.map((asset) => (
          <button key={asset.id} className="person-media-card" onClick={() => onOpenMedia(asset.id)}>
            <MediaImage asset={asset} />
            <span className={`badge ${asset.category === "civic_arms" ? "civic" : ""}`}>
              {categoryLabel(asset.category)}
            </span>
            <strong>{asset.title}</strong>
          </button>
        ))}
      </div>
    </section>
  );
}
