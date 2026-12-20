import { useEffect, useMemo, useState } from "react";
import { AliveView } from "./components/AliveView";
import { AnalyticsView } from "./components/AnalyticsView";
import { AuditView } from "./components/AuditView";
import { CommandPalette } from "./components/CommandPalette";
import { FanChart } from "./components/FanChart";
import { GalleryView } from "./components/GalleryView";
import { JourneysView } from "./components/JourneysView";
import { MapView } from "./components/MapView";
import { MediaLightbox } from "./components/MediaLightbox";
import { PedigreeView } from "./components/PedigreeView";
import { PersonDrawer } from "./components/PersonDrawer";
import { SearchView } from "./components/SearchView";
import { StoriesView } from "./components/StoriesView";
import { TimelineView } from "./components/TimelineView";
import { loadArchive } from "./lib/data";
import { centuryOf, occupationBucket } from "./lib/life";
import { searchPeople } from "./lib/search";
import type { Archive, Filters, ViewId } from "./types";

const VIEWS: { id: ViewId; label: string }[] = [
  { id: "map", label: "Map" },
  { id: "tree", label: "Pedigree" },
  { id: "fan", label: "Fan" },
  { id: "alive", label: "Alive" },
  { id: "analytics", label: "Analytics" },
  { id: "stories", label: "Stories" },
  { id: "gallery", label: "Portraits" },
  { id: "journeys", label: "Journeys" },
  { id: "timeline", label: "Timeline" },
  { id: "search", label: "Search" },
  { id: "audit", label: "Audit" },
];

const MOBILE_VIEWS = VIEWS;

function readHash(): { view: ViewId; person: string | null } {
  const raw = window.location.hash.replace(/^#\/?/, "");
  const [view, person] = raw.split("/");
  const allowed = VIEWS.map((item) => item.id);
  return {
    view: allowed.includes(view as ViewId) ? (view as ViewId) : "map",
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
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [mediaId, setMediaId] = useState<string | null>(null);
  const [theme, setTheme] = useState<"light" | "dark">(
    () => (localStorage.getItem("ft-theme") as "light" | "dark") || "dark",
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
      const meta = event.metaKey || event.ctrlKey;
      if ((event.key === "/" || (meta && event.key.toLowerCase() === "k")) && !(event.target instanceof HTMLInputElement && !paletteOpen)) {
        if (event.target instanceof HTMLInputElement && event.key === "/") return;
        event.preventDefault();
        setPaletteOpen(true);
      }
      if (event.key === "Escape") {
        if (mediaId) {
          setMediaId(null);
          return;
        }
        setPaletteOpen(false);
        setSelectedId(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [paletteOpen, mediaId]);

  const go = (next: ViewId) => {
    setView(next);
    setPaletteOpen(false);
    if (next !== "timeline") setHighlightIds(null);
    window.location.hash = selectedId ? `#/${next}/${selectedId}` : `#/${next}`;
  };

  const openPerson = (id: string) => {
    setSelectedId(id);
    setPaletteOpen(false);
    const person = archive?.byId.get(id);
    if (view !== "tree" && (person?.branch === "donckers" || person?.branch === "stover")) {
      setBranch(person.branch);
    }
    window.location.hash = `#/${view}/${id}`;
  };

  const results = useMemo(() => {
    if (!archive) return [];
    let rows = searchPeople(
      archive.people.people.filter((person) => !person.is_anchor),
      query,
      filters,
    );
    if (query.startsWith("occupation:")) {
      const bucket = query.slice("occupation:".length);
      rows = rows.filter((person) => person.occupations.some((job) => occupationBucket(job.detail || "") === bucket));
    }
    if (query.startsWith("century:")) {
      const century = query.slice("century:".length);
      rows = rows.filter((person) => centuryOf(person) === century);
    }
    return rows;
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
          <h1>Opening the family atlas</h1>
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
          <span>Family history atlas · {archive.people.counts.verified_ancestors} deceased ancestors · 17-generation Donckers line · 1405–2013</span>
        </div>
        <button className="search-launch" onClick={() => setPaletteOpen(true)}>
          Search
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
        {view === "map" && <MapView archive={archive} selectedId={selectedId} onSelect={openPerson} />}
        {view === "tree" && (
          <PedigreeView
            archive={archive}
            branch={branch}
            selectedId={selectedId}
            highlightIds={highlightIds}
            onSelect={openPerson}
            onBranch={setBranch}
            onOpenMap={(id) => {
              setSelectedId(id);
              go("map");
              window.location.hash = `#/map/${id}`;
            }}
            onOpenMedia={setMediaId}
          />
        )}
        {view === "fan" && (
          <FanChart archive={archive} branch={branch} selectedId={selectedId} onSelect={openPerson} onBranch={setBranch} />
        )}
        {view === "alive" && <AliveView archive={archive} selectedId={selectedId} onSelect={openPerson} />}
        {view === "analytics" && (
          <AnalyticsView
            archive={archive}
            onSelect={openPerson}
            onFilter={(kind, value) => {
              if (kind === "heritage") setFilters((prev) => ({ ...prev, heritage: value }));
              if (kind === "confidence") setFilters((prev) => ({ ...prev, confidence: value as Filters["confidence"] }));
              if (kind === "occupation") setQuery(`occupation:${value}`);
              if (kind === "century") setQuery(`century:${value}`);
              go("search");
            }}
          />
        )}
        {view === "stories" && (
          <StoriesView
            archive={archive}
            onOpen={(personId, next) => {
              setSelectedId(personId);
              go(next);
              window.location.hash = `#/${next}/${personId}`;
            }}
            onOpenMedia={setMediaId}
          />
        )}
        {view === "gallery" && <GalleryView archive={archive} onOpenMedia={setMediaId} />}
        {view === "timeline" && (
          <TimelineView archive={archive} branch={branch} onSelect={openPerson} onHighlight={setHighlightIds} />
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
        {MOBILE_VIEWS.map((item) => (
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
          onOpenMedia={setMediaId}
        />
      ) : null}

      {mediaId && archive.mediaById.get(mediaId) ? (
        <MediaLightbox
          asset={archive.mediaById.get(mediaId)!}
          onClose={() => setMediaId(null)}
          onPerson={openPerson}
        />
      ) : null}

      {paletteOpen ? (
        <CommandPalette
          people={archive.people.people.filter((person) => !person.is_anchor)}
          views={VIEWS}
          onClose={() => setPaletteOpen(false)}
          onView={go}
          onPerson={openPerson}
        />
      ) : null}
    </div>
  );
}
