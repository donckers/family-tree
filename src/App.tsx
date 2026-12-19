import { useEffect, useMemo, useState } from "react";
import { AuditView } from "./components/AuditView";
import { JourneysView } from "./components/JourneysView";
import { PedigreeView } from "./components/PedigreeView";
import { PersonDrawer } from "./components/PersonDrawer";
import { SearchView } from "./components/SearchView";
import { TimelineView } from "./components/TimelineView";
import { loadArchive } from "./lib/data";
import { searchPeople } from "./lib/search";
import type { Archive, Filters, ViewId } from "./types";

const VIEWS: { id: ViewId; label: string }[] = [
  { id: "tree", label: "Pedigree" },
  { id: "timeline", label: "Timeline" },
  { id: "journeys", label: "Journeys" },
  { id: "search", label: "Search" },
  { id: "audit", label: "Audit Log" },
];

function readHash(): { view: ViewId; person: string | null } {
  const raw = window.location.hash.replace(/^#\/?/, "");
  const [view, person] = raw.split("/");
  const allowed = VIEWS.map((item) => item.id);
  return {
    view: allowed.includes(view as ViewId) ? (view as ViewId) : "tree",
    person: person || null,
  };
}

export default function App() {
  const [archive, setArchive] = useState<Archive | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<ViewId>(readHash().view);
  const [selectedId, setSelectedId] = useState<string | null>(readHash().person);
  const [branch, setBranch] = useState<"all" | "donckers" | "stover">("all");
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<Filters>({
    branch: "all",
    generation: "all",
    confidence: "all",
    heritage: "all",
  });
  const [highlightIds, setHighlightIds] = useState<Set<string> | null>(null);
  const [theme, setTheme] = useState<"light" | "dark">(
    () => (localStorage.getItem("ft-theme") as "light" | "dark") || "light",
  );

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("ft-theme", theme);
  }, [theme]);

  useEffect(() => {
    loadArchive()
      .then(setArchive)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Failed to load archive"));
  }, []);

  useEffect(() => {
    const onHash = () => {
      const next = readHash();
      setView(next.view);
      if (next.view !== "timeline") setHighlightIds(null);
      if (next.person) setSelectedId(next.person);
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "/" && !(event.target instanceof HTMLInputElement) && !(event.target instanceof HTMLTextAreaElement)) {
        event.preventDefault();
        setView("search");
        window.location.hash = "#/search";
      }
      if (event.key === "Escape") setSelectedId(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const go = (next: ViewId) => {
    setView(next);
    if (next !== "timeline") setHighlightIds(null);
    window.location.hash = selectedId ? `#/${next}/${selectedId}` : `#/${next}`;
  };

  const openPerson = (id: string) => {
    setSelectedId(id);
    const person = archive?.byId.get(id);
    if (person?.branch === "donckers" || person?.branch === "stover") {
      setBranch(person.branch);
    }
    window.location.hash = `#/${view}/${id}`;
  };

  const results = useMemo(() => {
    if (!archive) return [];
    return searchPeople(
      archive.people.people.filter((person) => !person.is_anchor),
      query,
      filters,
    );
  }, [archive, query, filters]);

  if (error) {
    return (
      <div className="error">
        <div>
          <h1>Archive failed to load</h1>
          <p>{error}</p>
        </div>
      </div>
    );
  }

  if (!archive) {
    return (
      <div className="loading">
        <div>
          <h1>Opening the family archive</h1>
          <p>Loading verified Donckers & Stover records…</p>
        </div>
      </div>
    );
  }

  const selected = selectedId ? archive.byId.get(selectedId) ?? null : null;

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <strong>Donckers & Stover</strong>
          <span>Verified archive · 1587–2013</span>
        </div>
        <button className="ghost search-launch" onClick={() => go("search")}>
          Search <kbd>/</kbd>
        </button>
        <nav className="nav">
          {VIEWS.map((item) => (
            <button key={item.id} className={view === item.id ? "active" : ""} onClick={() => go(item.id)}>
              {item.label}
            </button>
          ))}
          <button className="ghost" onClick={() => setTheme(theme === "light" ? "dark" : "light")}>
            {theme === "light" ? "Dark" : "Light"}
          </button>
        </nav>
        <button className="ghost theme-mobile" onClick={() => setTheme(theme === "light" ? "dark" : "light")}>
          {theme === "light" ? "Dark" : "Light"}
        </button>
      </header>

      <main className="stage">
        {view === "tree" && (
          <PedigreeView
            archive={archive}
            branch={branch}
            selectedId={selectedId}
            highlightIds={highlightIds}
            onSelect={openPerson}
            onBranch={setBranch}
          />
        )}
        {view === "timeline" && (
          <TimelineView
            archive={archive}
            branch={branch}
            onSelect={openPerson}
            onHighlight={setHighlightIds}
          />
        )}
        {view === "journeys" && (
          <JourneysView
            archive={archive}
            onHeritage={(heritage) => {
              setFilters((prev) => ({ ...prev, heritage }));
              go("search");
            }}
          />
        )}
        {view === "search" && (
          <SearchView
            query={query}
            filters={filters}
            results={results}
            onQuery={setQuery}
            onFilters={setFilters}
            onSelect={openPerson}
          />
        )}
        {view === "audit" && <AuditView archive={archive} />}
      </main>

      <p className="footer-note">{archive.people.privacy_note}</p>

      <nav className="mobile-nav">
        {VIEWS.map((item) => (
          <button key={item.id} className={view === item.id ? "active" : ""} onClick={() => go(item.id)}>
            {item.label}
          </button>
        ))}
      </nav>

      {selected ? (
        <PersonDrawer
          archive={archive}
          person={selected}
          onClose={() => {
            setSelectedId(null);
            window.location.hash = `#/${view}`;
          }}
          onJump={openPerson}
        />
      ) : null}
    </div>
  );
}
