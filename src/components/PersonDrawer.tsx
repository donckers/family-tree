import type { Archive, FactItem, Person } from "../types";
import { childrenOf, parentsOf, spousesOf } from "../lib/graph";
import { isExternal, lifespanText, placeLine, storyText } from "../lib/format";
import { preferredMedia } from "../lib/media";
import { relativeLifespan, relativesForPerson } from "../lib/relatives";
import { MediaImage } from "./MediaImage";

interface Props {
  archive: Archive;
  person: Person;
  onClose: () => void;
  onJump: (id: string) => void;
  onOpenMedia: (id: string) => void;
  onTraceMap: (id: string) => void;
}

function factBody(item: FactItem): string {
  if (item.claim) return item.claim;
  if (item.detail) return item.detail;
  if (item.text) return item.title ? `${item.title}: ${item.text}` : item.text;
  if (item.verified_value) {
    return [item.field, item.tree_value ? `${item.tree_value} → ${item.verified_value}` : item.verified_value]
      .filter(Boolean)
      .join(": ");
  }
  if (item.values) {
    return Object.entries(item.values)
      .map(([key, value]) => `${key.replace(/_/g, " ")}: ${value}`)
      .join(" · ");
  }
  return item.title || item.field || "";
}

function FactList({ items }: { items: FactItem[] }) {
  return (
    <div className="fact-list">
      {items.map((item, index) => (
        <article className="fact-card" key={`${factBody(item)}-${index}`}>
          {item.title ? <strong>{item.title}</strong> : null}
          {item.field && !item.title ? <strong>{item.field}</strong> : null}
          <p>{item.title && item.text ? item.text : factBody(item)}</p>
          {item.confidence ? <span className="muted">{item.confidence}</span> : null}
        </article>
      ))}
    </div>
  );
}

export function PersonDrawer({ archive, person, onClose, onJump, onOpenMedia, onTraceMap }: Props) {
  const parents = parentsOf(archive, person.id);
  const spouses = spousesOf(archive, person.id);
  const children = childrenOf(archive, person.id);
  const siblings = person.siblings ?? [];
  const relatives = relativesForPerson(archive, person);
  const media = archive.mediaByPerson.get(person.id) ?? [];
  const header = preferredMedia(media);
  const events = archive.pathById.get(person.id)?.events ?? [];
  const tagClass = person.confidence_tag.includes("Confirmed") ? "confirmed" : person.confidence_tag.includes("Likely") ? "likely" : "unverified";
  const stories = person.stories.filter((item) => storyText(item));
  const extraEvents = events.filter((event) => !["born", "married", "died"].includes(event.kind));

  return (
    <>
      <div className="drawer-backdrop" onClick={onClose} />
      <aside className="drawer" role="dialog" aria-label={person.name}>
        <header>
          {header ? (
            <button className="drawer-hero" onClick={() => onOpenMedia(header.id)}>
              <MediaImage asset={header} />
            </button>
          ) : null}
          <div className="chip-row">
            <span className="badge">{person.branch === "both" ? "Archive" : person.branch === "donckers" ? "Donckers Line" : "Stover Line"}</span>
            <span className="badge">Gen {person.generation}</span>
            {person.ahnentafel ? <span className="badge mono">Ahnentafel {person.ahnentafel}</span> : null}
            <span className={`badge ${tagClass}`}>{person.confidence_tag.replace(/[\[\]]/g, "")}</span>
          </div>
          <h2>{person.name}</h2>
          <div className="muted">{lifespanText(person)}</div>
          {placeLine(person) ? <div className="muted">{placeLine(person)}</div> : null}
          <div className="drawer-actions">
            {!person.is_anchor ? <button className="ghost" onClick={() => onTraceMap(person.id)}>Trace on Map</button> : null}
            <button className="ghost" onClick={onClose}>Close</button>
          </div>
        </header>
        <div className="body">
          <section>
            <h3>Vital timeline</h3>
            <ol className="vital-list">
              {person.birth ? <li><span className="mono">{person.birth.display}</span> Born {person.birth_place ? `in ${person.birth_place}` : ""}</li> : null}
              {person.marriage ? <li><span className="mono">{person.marriage.display}</span> Married {person.marriage_place ? `in ${person.marriage_place}` : ""}</li> : null}
              {person.death ? <li><span className="mono">{person.death.display}</span> Died {person.death_place ? `in ${person.death_place}` : ""}</li> : null}
              {!person.birth && !person.death && !person.marriage
                ? extraEvents.concat(events.filter((event) => ["born", "married", "died"].includes(event.kind))).map((event, index) => (
                    <li key={`${event.kind}-${index}`}><span className="mono">{event.year ?? "—"}</span> {event.kind} · {event.label}</li>
                  ))
                : extraEvents.map((event, index) => (
                    <li key={`${event.kind}-${index}`}><span className="mono">{event.year ?? "—"}</span> {event.kind} · {event.label}</li>
                  ))}
              {person.burial_place ? <li>Buried in {person.burial_place}</li> : null}
            </ol>
          </section>

          {stories.length ? (
            <section>
              <h3>Stories</h3>
              <FactList items={stories} />
            </section>
          ) : null}

          {person.verified_facts.length ? (
            <section>
              <h3>Verified facts</h3>
              <FactList items={person.verified_facts} />
            </section>
          ) : null}

          {person.corrections.length ? (
            <section>
              <h3>Corrections</h3>
              <FactList items={person.corrections} />
            </section>
          ) : null}

          {person.conflicts.length ? (
            <section>
              <h3>Conflicts</h3>
              <FactList items={person.conflicts} />
            </section>
          ) : null}

          {person.open_leads.length ? (
            <section>
              <h3>Open leads</h3>
              <ul className="lead-list">
                {person.open_leads.map((lead) => (
                  <li key={lead}>{lead}</li>
                ))}
              </ul>
            </section>
          ) : null}

          <section>
            <h3>Family</h3>
            <div className="rel-grid">
              {parents.map((rel) => (
                <button key={rel.id} className="rel-btn" onClick={() => onJump(rel.id)}>Parent · {rel.name}</button>
              ))}
              {spouses.map((rel) => (
                <button key={rel.id} className="rel-btn" onClick={() => onJump(rel.id)}>Spouse · {rel.name}</button>
              ))}
              {children.map((rel) => (
                <button key={rel.id} className="rel-btn" onClick={() => onJump(rel.id)}>{person.is_anchor ? "Descendant" : "Child"} · {rel.name}</button>
              ))}
            </div>
          </section>

          {siblings.length ? (
            <section>
              <h3>Verified deceased siblings</h3>
              <div className="sibling-list">
                {siblings.map((sibling) => (
                  <article className="sibling-card" key={`${sibling.name}-${sibling.born}-${sibling.died}`}>
                    <div className="sibling-head">
                      <strong>{sibling.name}</strong>
                      <span className={`badge ${sibling.confidence.includes("Confirmed") ? "confirmed" : "likely"}`}>{sibling.confidence}</span>
                    </div>
                    <div className="muted">{sibling.born} – {sibling.died}</div>
                    {sibling.note ? <p>{sibling.note}</p> : null}
                  </article>
                ))}
              </div>
            </section>
          ) : null}

          {relatives.length ? (
            <section>
              <h3>Extended family</h3>
              <div className="sibling-list">
                {relatives.map((relative) => (
                  <article className="sibling-card" key={`${relative.name}-${relative.death}`}>
                    <div className="sibling-head">
                      <strong>{relative.name}</strong>
                      <span className={`badge ${relative.confidence.includes("Confirmed") ? "confirmed" : "likely"}`}>{relative.confidence}</span>
                    </div>
                    <div className="muted">{relative.relationship}</div>
                    <div className="muted">{relativeLifespan(relative)}</div>
                    {relative.marriage ? <div className="muted">Married {relative.marriage}</div> : null}
                    {relative.burial ? <div className="muted">Buried {relative.burial}</div> : null}
                    {relative.notes ? <p>{relative.notes}</p> : null}
                    {relative.sources.length ? (
                      <div className="relative-sources">
                        {relative.sources.map((url) => (
                          <div className="cite" key={url}>
                            {isExternal(url) ? <a href={url} target="_blank" rel="noreferrer">{url}</a> : <span>{url}</span>}
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </article>
                ))}
              </div>
            </section>
          ) : null}

          {media.length ? (
            <section>
              <h3>Holdings</h3>
              <div className="person-media-grid">
                {media.map((asset) => (
                  <button key={asset.id} className="person-media-card" onClick={() => onOpenMedia(asset.id)}>
                    <MediaImage asset={asset} />
                    <strong>{asset.title}</strong>
                  </button>
                ))}
              </div>
            </section>
          ) : null}

          <section>
            <h3>Sources</h3>
            {person.citations.map((cite) => (
              <div className="cite" key={cite.url}>
                {isExternal(cite.url) ? <a href={cite.url} target="_blank" rel="noreferrer">{cite.label}</a> : <span>{cite.label}</span>}
              </div>
            ))}
            {!person.citations.length ? <p className="muted">No citations stored for this record.</p> : null}
          </section>
        </div>
      </aside>
    </>
  );
}
