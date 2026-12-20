import type { Archive } from "../types";
import { isExternal } from "../lib/format";

export function AuditView({ archive }: { archive: Archive }) {
  return (
    <div className="page">
      <div className="hero">
        <h1>Pruned branches & audit log</h1>
        <p className="muted">
          Nine disproved or conflated lines were removed during the Phase 1–10 audit, including the Richard Estill Oldham / Uriah Holden surname conflation and the Jacob Stover & Sarah Boone (Daniel Boone’s aunt) famous-person attachment. The Phase 10 v7.0 archive holds 146 deceased ancestors, with both Donckers and Stover complete through Generation 4. Four historical spouses remain documented because they are part of the record, not the bloodline pedigree.
        </p>
      </div>
      <h2>Pruned branches</h2>
      <div className="audit-grid">
        {archive.pruned.pruned_branches.map((branch) => (
          <article className="audit-card" key={branch.label}>
            <div className="chip-row">
              <span className="badge">{branch.branch}</span>
              <span className="badge">{branch.generations}</span>
              <span className="badge unverified">{branch.confidence_score}%</span>
            </div>
            <h3 style={{ fontFamily: "var(--serif)" }}>{branch.label}</h3>
            <p>{branch.reason}</p>
            <p><strong>Replaced by:</strong> {branch.replaced_by}</p>
            <div className="muted">GEDCOM: {branch.gedcom_ids.join(", ") || "none"}</div>
            {(branch.sources || []).map((source) => (
              <div key={source}>
                {isExternal(source) ? <a href={source} target="_blank" rel="noreferrer">{source}</a> : source}
              </div>
            ))}
          </article>
        ))}
      </div>
      <h2 style={{ marginTop: 28 }}>Historical non-tree spouses</h2>
      <div className="audit-grid">
        {archive.pruned.non_tree_spouses.map((spouse) => (
          <article className="audit-card" key={spouse.name}>
            <div className="chip-row">
              <span className="badge">{spouse.confidence}</span>
              <span className="badge">{spouse.confidence_score}%</span>
            </div>
            <h3 style={{ fontFamily: "var(--serif)" }}>{spouse.name}</h3>
            <p>{spouse.relationship}</p>
            <p className="muted">{[spouse.birth, spouse.death].filter(Boolean).join(" – ")}</p>
            {spouse.marriage ? <p>Marriage: {spouse.marriage}</p> : null}
            {spouse.occupation ? <p>{spouse.occupation}</p> : null}
            {spouse.notes ? <p>{spouse.notes}</p> : null}
            {spouse.sources.map((source) => (
              <div key={source}>
                {isExternal(source) ? <a href={source} target="_blank" rel="noreferrer">{source}</a> : source}
              </div>
            ))}
          </article>
        ))}
      </div>
    </div>
  );
}
