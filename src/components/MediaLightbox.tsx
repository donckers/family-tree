import { useEffect } from "react";
import type { ResolvedMedia } from "../types";
import { categoryLabel, mediaPlaceLabel } from "../lib/media";
import { MediaImage } from "./MediaImage";

interface Props {
  asset: ResolvedMedia;
  onClose: () => void;
  onPerson: (id: string) => void;
}

export function MediaLightbox({ asset, onClose, onPerson }: Props) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onClose]);

  const civic = asset.category === "civic_arms";
  const tagClass = asset.confidence === "Confirmed" ? "confirmed" : "likely";

  return (
    <div className="lightbox-backdrop" onClick={onClose} role="presentation">
      <div
        className="lightbox"
        role="dialog"
        aria-modal="true"
        aria-label={asset.title}
        onClick={(event) => event.stopPropagation()}
      >
        <button className="ghost lightbox-close" onClick={onClose}>Close</button>
        <MediaImage asset={asset} className="lightbox-image" />
        <div className="lightbox-copy">
          <div className="chip-row">
            <span className={`badge ${civic ? "civic" : ""}`}>{categoryLabel(asset.category)}</span>
            <span className={`badge ${tagClass}`}>{asset.confidence}</span>
            <span className="badge">{asset.confidence_score}%</span>
            <span className="badge">{mediaPlaceLabel(asset)}</span>
          </div>
          {civic ? (
            <p className="civic-note">Ancestral Town Arms (civic) — official historic town arms, never a personal or family crest.</p>
          ) : null}
          <h2>{asset.title}</h2>
          <p className="muted">{asset.date_label}</p>
          <p>{asset.caption}</p>
          {asset.identifications?.length ? (
            <div>
              <h3>Identified people</h3>
              <ul className="identification-list">
                {asset.identifications.map((row) => (
                  <li key={`${row.position}-${row.name}`}>
                    <strong>{row.name}</strong>
                    <span className="muted"> · {row.position} · {row.confidence}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {asset.blazon ? (
            <p className="blazon"><strong>Blazon.</strong> {asset.blazon}</p>
          ) : null}
          {asset.notes ? <p className="muted">{asset.notes}</p> : null}
          {asset.people.length ? (
            <div>
              <h3>Linked ancestors</h3>
              <div className="rel-grid">
                {asset.people.map((person) => (
                  <button
                    key={person.id}
                    className="rel-btn"
                    onClick={() => {
                      onPerson(person.id);
                      onClose();
                    }}
                  >
                    {person.name}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
          <p className="cite">
            {asset.license}
            {" · "}
            <a href={asset.source_url} target="_blank" rel="noreferrer">{asset.source_name}</a>
          </p>
        </div>
      </div>
    </div>
  );
}
