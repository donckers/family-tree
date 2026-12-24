import { useMemo, useState } from "react";
import type { Archive, Person } from "../types";
import { childrenOf, parentsOf, spousesOf } from "../lib/graph";
import { isExternal, lifespanText, placeLine } from "../lib/format";
import { PersonMedia } from "./PersonMedia";

type Tab = "story" | "context" | "sources" | "audit";

interface Props {
  archive: Archive;
  person: Person;
  onClose: () => void;
  onJump: (id: string) => void;
  onOpenMedia: (id: string) => void;
}

export function PersonDrawer({ archive, person, onClose, onJump, onOpenMedia }: Props) {
  const [tab, setTab] = useState<Tab>("story");
  const parents = parentsOf(archive, person.id);
  const spouses = spousesOf(archive, person.id);
  const children = childrenOf(archive, person.id);
  const tagClass = person.confidence_tag.includes("Confirmed")
    ? "confirmed"
    : person.confidence_tag.includes("Likely")
      ? "likely"
      : "unverified";

  const occupation = person.occupations[0]?.detail;
  const citations = useMemo(() => person.citations, [person]);
  const lifePath = archive.pathById.get(person.id)?.events ?? [];
  const siblings = person.siblings ?? [];

  return (
    <>
      <div className="drawer-backdrop" onClick={onClose} />
      <aside className="drawer" role="dialog" aria-label={person.name}>
        <header>
          <div className="chip-row">
            <span className="badge">{person.branch === "both" ? "Archive" : person.branch === "donckers" ? "Donckers Line" : "Stover Line"}</span>
            <span className="badge">Gen {person.generation}</span>
            {person.ahnentafel ? <span className="badge">Ahnentafel {person.ahnentafel}</span> : null}
            <span className={`badge ${tagClass}`}>{person.confidence_tag}</span>
          </div>
          <h2>{person.name}</h2>
          <div className="muted">{lifespanText(person)}</div>
          {placeLine(person) ? <div className="muted">{placeLine(person)}</div> : null}
          {occupation ? <div>{occupation}</div> : null}
          {lifePath.length ? (
            <div className="mini-path">
              {lifePath.map((event, index) => (
                <span key={`${event.kind}-${index}`}>{event.kind} · {event.label}</span>
              ))}
            </div>
          ) : null}
          <div style={{ marginTop: 12 }}>
            <div className="muted">Confidence {person.confidence_score}%</div>
            <div className="meter" aria-hidden="true">
              <span style={{ width: `${person.confidence_score}%` }} />
            </div>
            <p className="muted">{person.confidence_rationale}</p>
          </div>
          <button className="ghost" onClick={onClose}>Close</button>
        </header>
        <div className="body">
          <PersonMedia assets={archive.mediaByPerson.get(person.id) ?? []} onOpenMedia={onOpenMedia} />
          <section>
            <h3>Family</h3>
            <div className="rel-grid">
              {parents.map((rel) => (
                <button key={rel.id} className="rel-btn" onClick={() => onJump(rel.id)}>
                  {rel.is_anchor ? "Branch" : "Parent"} · {rel.name}
                </button>
              ))}
              {spouses.map((rel) => (
                <button key={rel.id} className="rel-btn" onClick={() => onJump(rel.id)}>
                  Spouse · {rel.name}
                </button>
              ))}
              {children.map((rel) => (
                <button key={rel.id} className="rel-btn" onClick={() => onJump(rel.id)}>
                  {rel.is_anchor ? "Branch" : person.is_anchor ? "Grandparent" : "Child"} · {rel.name}
                </button>
              ))}
              {!parents.length && !spouses.length && !children.length ? (
                <p className="muted">No linked relatives in the public archive.</p>
              ) : null}
            </div>
          </section>

          {siblings.length ? (
            <section>
              <h3>Verified Deceased Siblings</h3>
              <div className="sibling-list">
                {siblings.map((sibling) => {
                  const siblingTag = sibling.confidence.includes("Confirmed")
                    ? "confirmed"
                    : sibling.confidence.includes("Likely")
                      ? "likely"
                      : "unverified";
                  return (
                    <article className="sibling-card" key={`${sibling.name}-${sibling.born}-${sibling.died}`}>
                      <div className="sibling-head">
                        <strong>{sibling.name}</strong>
                        <span className={`badge ${siblingTag}`}>{sibling.confidence}</span>
                      </div>
                      <div className="muted">{sibling.born} – {sibling.died}</div>
                      {sibling.relation ? <div className="muted">{sibling.relation}</div> : null}
                      {sibling.note ? <p>{sibling.note}</p> : null}
                      {sibling.sources.length ? (
                        <div className="sibling-sources">
                          {sibling.sources.map((source) => (
                            isExternal(source) ? (
                              <a key={source} href={source} target="_blank" rel="noreferrer">{source}</a>
                            ) : (
                              <span key={source}>{source.startsWith("GEDCOM") ? "GEDCOM family-tree export" : source}</span>
                            )
                          ))}
                        </div>
                      ) : null}
                    </article>
                  );
                })}
              </div>
            </section>
          ) : null}

          <div className="tabs">
            {([
              ["story", "Life Story & Facts"],
              ["context", "Historical Context"],
              ["sources", "Sources & Citations"],
              ["audit", "Audit Corrections"],
            ] as const).map(([id, label]) => (
              <button key={id} className={tab === id ? "active" : ""} onClick={() => setTab(id)}>
                {label}
              </button>
            ))}
          </div>

          {tab === "story" && (
            <section>
              {person.stories.map((story, index) => (
                <article className="story" key={index}>
                  <strong>{story.confidence}</strong>
                  <p>{story.detail}</p>
                </article>
              ))}
              {person.verified_facts.map((fact, index) => (
                <article className="fact" key={index}>
                  <strong>{fact.confidence}</strong>
                  <p>{fact.claim}</p>
                </article>
              ))}
              {person.occupations.map((job, index) => (
                <article className="fact" key={`job-${index}`}>
                  <strong>Occupation · {job.confidence}</strong>
                  <p>{job.detail}</p>
                </article>
              ))}
              {person.military.map((item, index) => (
                <article className="fact" key={`mil-${index}`}>
                  <strong>Military · {item.confidence}</strong>
                  <p>{item.detail}</p>
                </article>
              ))}
              {person.burial_place ? <p>Burial: {person.burial_place}</p> : null}
              {!person.stories.length && !person.verified_facts.length ? (
                <p className="muted">No narrative notes recorded for this person.</p>
              ) : null}
            </section>
          )}

          {tab === "context" && (
            <section>
              {person.historical_links.map((item, index) => (
                <article className="story" key={index}>
                  <strong>{item.confidence}</strong>
                  <p>{item.detail}</p>
                </article>
              ))}
              {person.heritage.map((tag) => (
                <span className="badge" key={tag} style={{ marginRight: 6 }}>{tag}</span>
              ))}
              {!person.historical_links.length ? (
                <p className="muted">No separate historical note; heritage tags above place this life in the wider migration story.</p>
              ) : null}
            </section>
          )}

          {tab === "sources" && (
            <section>
              {citations.map((cite) => (
                <div className="cite" key={cite.url}>
                  {isExternal(cite.url) ? (
                    <a href={cite.url} target="_blank" rel="noreferrer">{cite.label}</a>
                  ) : (
                    <span>{cite.label}</span>
                  )}
                </div>
              ))}
              {!citations.length ? <p className="muted">No citations stored for this record.</p> : null}
            </section>
          )}

          {tab === "audit" && (
            <section>
              {person.corrections.map((item, index) => (
                <article className="fact" key={`c-${index}`}>
                  <strong>Correction · {item.field}</strong>
                  <p>Tree: {item.tree_value}</p>
                  <p>Verified: {item.verified_value}</p>
                </article>
              ))}
              {person.conflicts.map((item, index) => (
                <article className="fact" key={`k-${index}`}>
                  <strong>Conflict · {item.field}</strong>
                  {item.assessment ? <p>{item.assessment}</p> : null}
                  {item.values
                    ? Object.entries(item.values).map(([label, value]) => (
                        <p key={label}>{label}: {value}</p>
                      ))
                    : null}
                </article>
              ))}
              {person.open_leads.map((lead) => (
                <p key={lead} className="muted">Open lead: {lead}</p>
              ))}
              {!person.corrections.length && !person.conflicts.length && !person.open_leads.length ? (
                <p className="muted">No corrections or open conflicts on this profile.</p>
              ) : null}
            </section>
          )}
        </div>
      </aside>
    </>
  );
}
