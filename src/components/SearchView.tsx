import type { Filters, Person } from "../types";
import { HERITAGE_OPTIONS } from "../lib/search";
import { lifespanText } from "../lib/format";

interface Props {
  query: string;
  filters: Filters;
  results: Person[];
  onQuery: (value: string) => void;
  onFilters: (filters: Filters) => void;
  onSelect: (id: string) => void;
}

export function SearchView({ query, filters, results, onQuery, onFilters, onSelect }: Props) {
  return (
    <div className="page">
      <div className="hero">
        <h1>Search the archive</h1>
        <p className="muted">Instant search across names, places, stories, and citations. Press / from any view.</p>
      </div>
      <input
        className="search-box"
        value={query}
        onChange={(e) => onQuery(e.target.value)}
        placeholder="Search Gus Donckers, Lokeren, Purple Heart, Find a Grave…"
        autoFocus
      />
      <div className="filters">
        <select value={filters.branch} onChange={(e) => onFilters({ ...filters, branch: e.target.value as Filters["branch"] })}>
          <option value="all">All branches</option>
          <option value="donckers">Donckers Line</option>
          <option value="stover">Stover Line</option>
        </select>
        <select
          value={String(filters.generation)}
          onChange={(e) => onFilters({ ...filters, generation: e.target.value === "all" ? "all" : Number(e.target.value) })}
        >
          <option value="all">All generations</option>
          {Array.from({ length: 12 }, (_, i) => (
            <option key={i} value={i}>Generation {i}</option>
          ))}
        </select>
        <select
          value={filters.confidence}
          onChange={(e) => onFilters({ ...filters, confidence: e.target.value as Filters["confidence"] })}
        >
          <option value="all">All confidence levels</option>
          <option value="[Confirmed]">[Confirmed]</option>
          <option value="[Likely]">[Likely]</option>
          <option value="[Unverified]">[Unverified]</option>
        </select>
        <select value={filters.heritage} onChange={(e) => onFilters({ ...filters, heritage: e.target.value })}>
          {HERITAGE_OPTIONS.map((option) => (
            <option key={option.id} value={option.id}>{option.label}</option>
          ))}
        </select>
      </div>
      <p className="muted">{results.length} matching records</p>
      <div className="result-grid">
        {results.map((person) => (
          <button key={person.id} className="result-card" onClick={() => onSelect(person.id)} style={{ textAlign: "left" }}>
            <div className="chip-row">
              <span className="badge">{person.branch}</span>
              <span className="badge">Gen {person.generation}</span>
              <span className="badge">{person.confidence_tag}</span>
            </div>
            <h3 style={{ fontFamily: "var(--serif)", margin: "8px 0" }}>{person.name}</h3>
            <div className="muted">{lifespanText(person)}</div>
            <p>{person.birth_place || person.vital_summary}</p>
          </button>
        ))}
      </div>
    </div>
  );
}
