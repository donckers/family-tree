import type { MediaAsset } from "../types";
import { isHeraldic, mediaUrl } from "../lib/media";

interface Props {
  asset: MediaAsset;
  className?: string;
  alt?: string;
}

export function MediaImage({ asset, className, alt }: Props) {
  const heraldic = isHeraldic(asset.category);
  return (
    <div className={`media-plate ${heraldic ? "arms" : "photo"} ${asset.category === "civic_arms" ? "civic" : ""} ${className ?? ""}`}>
      <img src={mediaUrl(asset.file)} alt={alt ?? asset.title} loading="lazy" />
    </div>
  );
}
