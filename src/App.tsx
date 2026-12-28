import { useEffect, useMemo, useState } from "react";
import { CommandPalette } from "./components/CommandPalette";
import { FanChart } from "./components/FanChart";
import { GalleryView } from "./components/GalleryView";
import { JourneyAtlas } from "./components/JourneyAtlas";
import { MediaLightbox } from "./components/MediaLightbox";
import { PedigreeCanvas } from "./components/PedigreeCanvas";
import { PersonDrawer } from "./components/PersonDrawer";
import { StoryOpening } from "./components/StoryOpening";
import { TimelineView } from "./components/TimelineView";
import type { StoryChapter } from "./lib/chapters";
import { loadArchive } from "./lib/data";
import { computeMetrics } from "./lib/metrics";
import type { Archive, ViewId } from "./types";

const VIEWS: { id: ViewId; label: string }[] = [
  { id: "story", label: "Story" },
  { id: "atlas", label: "Atlas" },
  { id: "pedigree", label: "Pedigree" },
  { id: "fan", label: "Fan" },
  { id: "gallery", label: "Gallery" },
  { id: "timeline", label: "Timeline" },
];

function readHash(): { view: ViewId; person: string | null } {
  const raw = window.location.hash.replace(/^#\/?/, "");
  const [view, person] = raw.split("/");
  const allowed = VIEWS.map((item) => item.id);
  return {
    view: allowed.includes(view as ViewId) ? (view as ViewId) : "story",
    person: person || null,
  };
}

export default function App() {
  const [archive, setArchive] = useState<Archive | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<ViewId>(readHash().view);
  const [selectedId, setSelectedId] = useState<string | null>(readHash().person);
  const [branch, setBranch] = useState<"all" | "donckers" | "stover">("all");
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [mediaId, setMediaId] = useState<string | null>(null);
  const [traceId, setTraceId] = useState<string | null>(null);
  const [placeId, setPlaceId] = useState<string | null>(null);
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
    window.location.hash = selectedId ? `#/${next}/${selectedId}` : `#/${next}`;
  };

  const openPerson = (id: string) => {
    setSelectedId(id);
    setPaletteOpen(false);
    const person = archive?.byId.get(id);
    if (person?.branch === "donckers" || person?.branch === "stover") setBranch(person.branch);
    window.location.hash = `#/${view}/${id}`;
  };

  const openChapter = (chapter: StoryChapter) => {
    if (chapter.personId) setSelectedId(chapter.personId);
    if (chapter.target === "gallery" && chapter.mediaIds[0]) {
      setView("gallery");
      setMediaId(chapter.mediaIds[0]);
      window.location.hash = chapter.personId ? `#/gallery/${chapter.personId}` : "#/gallery";
      return;
    }
    if (chapter.target === "atlas" && chapter.personId) {
      setTraceId(chapter.personId);
      setView("atlas");
      window.location.hash = `#/atlas/${chapter.personId}`;
      return;
    }
    if (chapter.personId) openPerson(chapter.personId);
  };

  const metrics = useMemo(() => (archive ? computeMetrics(archive) : null), [archive]);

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

  if (!archive || !metrics) {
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
          <span className="mono">{metrics.ancestors} deceased ancestors · {metrics.yearStart}–{metrics.yearEnd}</span>
        </div>
        <button className="search-launch" onClick={() => setPaletteOpen(true)}>
          Search ⌘K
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

      <main className={`stage ${view === "atlas" || view === "pedigree" || view === "fan" ? "stage-fill" : ""}`}>
        {view === "story" && <StoryOpening archive={archive} onOpenPerson={openPerson} onOpenChapter={openChapter} />}
        {view === "atlas" && (
          <JourneyAtlas
            archive={archive}
            selectedId={selectedId}
            traceId={traceId}
            focusPlaceId={placeId}
            onSelect={openPerson}
            onOpenMedia={setMediaId}
          />
        )}
        {view === "pedigree" && (
          <PedigreeCanvas
            archive={archive}
            branch={branch}
            selectedId={selectedId}
            onSelect={openPerson}
            onBranch={setBranch}
            onOpenMedia={setMediaId}
          />
        )}
        {view === "fan" && (
          <FanChart archive={archive} branch={branch} selectedId={selectedId} onSelect={openPerson} onBranch={setBranch} />
        )}
        {view === "gallery" && <GalleryView archive={archive} onOpenMedia={setMediaId} />}
        {view === "timeline" && <TimelineView archive={archive} branch={branch} onSelect={openPerson} />}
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
          onOpenMedia={setMediaId}
          onTraceMap={(id) => {
            setSelectedId(id);
            setTraceId(id);
            setView("atlas");
            window.location.hash = `#/atlas/${id}`;
          }}
        />
      ) : null}

      {mediaId && archive.mediaById.get(mediaId) ? (
        <MediaLightbox
          archive={archive}
          asset={archive.mediaById.get(mediaId)!}
          onClose={() => setMediaId(null)}
          onPerson={openPerson}
        />
      ) : null}

      {paletteOpen ? (
        <CommandPalette
          archive={archive}
          views={VIEWS}
          onClose={() => setPaletteOpen(false)}
          onView={go}
          onPerson={openPerson}
          onPlace={(id) => {
            setPlaceId(id);
            setView("atlas");
            setPaletteOpen(false);
            window.location.hash = "#/atlas";
          }}
        />
      ) : null}
    </div>
  );
}
