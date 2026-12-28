import { useEffect, useMemo, useState } from "react";
import type { Archive } from "../types";
import { lineagePath, yearsLabel } from "../lib/graph";
import { preferredMedia } from "../lib/media";
import {
  CARD_H,
  CARD_W,
  deeperOf,
  defaultRoot,
  layoutPedigree,
  pathFromRoot,
  visiblePedigreeIds,
} from "../lib/pedigree";
import { clampPan, keepItemsVisible, type ContentBounds } from "../lib/viewport";
import { usePanZoom } from "../hooks/usePanZoom";
import { MediaImage } from "./MediaImage";

interface Props {
  archive: Archive;
  branch: "all" | "donckers" | "stover";
  selectedId: string | null;
  onSelect: (id: string) => void;
  onBranch: (branch: "all" | "donckers" | "stover") => void;
  onOpenMedia: (id: string) => void;
}

export function PedigreeCanvas({ archive, branch, selectedId, onSelect, onBranch, onOpenMedia }: Props) {
  const [rootId, setRootId] = useState(defaultRoot(branch));
  const [depth, setDepth] = useState(4);
  const [expandAll, setExpandAll] = useState(false);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [openSiblings, setOpenSiblings] = useState<Set<string>>(new Set());
  const [focusId, setFocusId] = useState<string | null>(selectedId);
  const [query, setQuery] = useState("");

  useEffect(() => {
    setRootId(defaultRoot(branch));
    setExpandAll(false);
    setExpanded(new Set());
    setDepth(4);
  }, [branch]);

  const visible = useMemo(
    () => visiblePedigreeIds(archive, rootId, depth, expanded, expandAll),
    [archive, rootId, depth, expanded, expandAll],
  );
  const layout = useMemo(() => layoutPedigree(archive, rootId, visible, "horizontal"), [archive, rootId, visible]);
  const nodeMap = useMemo(() => new Map(layout.nodes.map((node) => [node.person.id, node])), [layout]);
  const path = focusId ? lineagePath(archive, focusId) : selectedId ? lineagePath(archive, selectedId) : null;

  const viewportSize = () => {
    const el = pan.wrapRef.current;
    return { width: el?.clientWidth || 800, height: el?.clientHeight || 560 };
  };
  const contentBounds = (): ContentBounds => ({ minX: 0, minY: 0, maxX: layout.width, maxY: layout.height });

  const pan = usePanZoom({
    minK: 0.28,
    maxK: 2.4,
    initial: { x: 24, y: 24, k: 0.82 },
    clamp: (view) => keepItemsVisible(clampPan(view, viewportSize(), contentBounds()), viewportSize(), layout.nodes, CARD_W, CARD_H),
    ignoreSelector: ".pedi-card, .zoom-stack, .minimap, button, input",
  });

  const flyTo = (id: string) => {
    const node = nodeMap.get(id);
    const el = pan.wrapRef.current;
    if (!node || !el) return;
    const k = Math.max(pan.viewRef.current.k, el.clientWidth < 700 ? 0.78 : 1);
    pan.setView({
      k,
      x: el.clientWidth / 2 - (node.x + CARD_W / 2) * k,
      y: el.clientHeight / 2 - (node.y + CARD_H / 2) * k,
    }, true);
    setFocusId(id);
  };

  useEffect(() => {
    if (!selectedId) return;
    const needed = pathFromRoot(archive, rootId, selectedId);
    if (needed.length > 1) {
      setExpanded((prev) => {
        const next = new Set(prev);
        for (const person of needed) next.add(person.id);
        return next;
      });
    }
    window.setTimeout(() => flyTo(selectedId), 40);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, layout.width, layout.height]);

  const focusMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return archive.people.people.filter((person) => !person.is_anchor && person.name.toLowerCase().includes(q)).slice(0, 8);
  }, [archive, query]);

  const generations = [...new Set(layout.nodes.map((node) => node.person.generation))].sort((a, b) => a - b);

  return (
    <div className="tree-layout">
      <div className="toolbar pedi-toolbar">
        <div className="chip-row">
          {(["all", "donckers", "stover"] as const).map((id) => (
            <button key={id} className={`chip ${branch === id ? "active" : ""}`} onClick={() => onBranch(id)}>
              {id === "all" ? "All" : id === "donckers" ? "Donckers" : "Stover"}
            </button>
          ))}
          <button className="chip" onClick={() => { setExpandAll(true); setDepth(Math.max(...archive.people.people.map((person) => person.generation))); }}>Expand all</button>
          <button className="chip" onClick={() => { setExpandAll(false); setExpanded(new Set()); setDepth(4); }}>Four generations</button>
        </div>
        <label className="focus-search">
          Focus on ancestor
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Type a name" />
        </label>
        {focusMatches.length ? (
          <div className="chip-row">
            {focusMatches.map((person) => (
              <button
                key={person.id}
                className="chip"
                onClick={() => {
                  setQuery("");
                  setRootId(defaultRoot(person.branch === "stover" ? "stover" : person.branch === "donckers" ? "donckers" : "all"));
                  onSelect(person.id);
                }}
              >
                {person.name}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <div className="canvas-wrap" ref={pan.wrapRef} tabIndex={0} {...pan.handlers}>
        <div
          className="pedi-world"
          style={{
            transform: `translate(${pan.view.x}px, ${pan.view.y}px) scale(${pan.view.k})`,
            transition: pan.animate ? "transform 420ms cubic-bezier(.2,.8,.2,1)" : "none",
            width: layout.width,
            height: layout.height,
          }}
        >
          {generations.map((generation) => {
            const nodes = layout.nodes.filter((node) => node.person.generation === generation);
            if (!nodes.length) return null;
            const minY = Math.min(...nodes.map((node) => node.y));
            return (
              <div key={generation} className="gen-band" style={{ top: minY - 22 }}>
                Generation {generation}
              </div>
            );
          })}
          <svg className="pedi-edges" width={layout.width} height={layout.height}>
            {layout.nodes.flatMap((node) =>
              deeperOf(archive, node.person.id)
                .filter((person) => nodeMap.has(person.id))
                .map((person) => {
                  const deeper = nodeMap.get(person.id)!;
                  const onPath = Boolean(path?.has(node.person.id) && path?.has(person.id));
                  const x1 = node.x + CARD_W;
                  const y1 = node.y + CARD_H / 2;
                  const x2 = deeper.x;
                  const y2 = deeper.y + CARD_H / 2;
                  const mid = (x1 + x2) / 2;
                  return <path key={`${node.person.id}-${person.id}`} className={`edge ${onPath ? "path" : ""}`} d={`M ${x1} ${y1} C ${mid} ${y1}, ${mid} ${y2}, ${x2} ${y2}`} />;
                }),
            )}
          </svg>
          {layout.nodes.map((node) => {
            const person = node.person;
            const media = preferredMedia(archive.mediaByPerson.get(person.id) ?? []);
            const siblings = person.siblings ?? [];
            const expandedSibs = openSiblings.has(person.id);
            const shown = expandedSibs ? siblings : siblings.slice(0, 2);
            return (
              <article
                key={person.id}
                className={`pedi-card ${person.branch} ${focusId === person.id || selectedId === person.id ? "selected" : ""} ${path?.has(person.id) ? "path" : ""}`}
                style={{ left: node.x, top: node.y, width: CARD_W, minHeight: CARD_H }}
                onClick={() => {
                  flyTo(person.id);
                  onSelect(person.id);
                }}
              >
                <div className="pedi-card-top">
                  {media ? (
                    <button
                      className="pedi-media-thumb"
                      onClick={(event) => {
                        event.stopPropagation();
                        onOpenMedia(media.id);
                      }}
                    >
                      <MediaImage asset={media} />
                    </button>
                  ) : (
                    <span className={`pedi-fallback ${person.branch}`}>{person.name.slice(0, 1)}</span>
                  )}
                  <strong>{person.name}</strong>
                </div>
                <div className="pedi-card-meta mono">{yearsLabel(person)}</div>
                <div className="pedi-card-meta">{person.birth_place || person.death_place || "Place unrecorded"}</div>
                {siblings.length ? (
                  <div className="sibling-chips">
                    {shown.map((sibling) => (
                      <span key={`${sibling.name}-${sibling.born}`} className="sibling-chip" title={`${sibling.born} – ${sibling.died}`}>
                        {sibling.name}
                      </span>
                    ))}
                    {siblings.length > 2 ? (
                      <button
                        className="sibling-chip more"
                        onClick={(event) => {
                          event.stopPropagation();
                          setOpenSiblings((prev) => {
                            const next = new Set(prev);
                            if (next.has(person.id)) next.delete(person.id);
                            else next.add(person.id);
                            return next;
                          });
                        }}
                      >
                        {expandedSibs ? "Fewer" : `+${siblings.length - 2} siblings`}
                      </button>
                    ) : null}
                  </div>
                ) : null}
                {node.hiddenAncestors > 0 ? (
                  <button
                    className="expand-ancestors"
                    onClick={(event) => {
                      event.stopPropagation();
                      setExpanded((prev) => new Set(prev).add(person.id));
                    }}
                  >
                    +{node.hiddenAncestors} ancestors
                  </button>
                ) : null}
              </article>
            );
          })}
        </div>

        <div className="zoom-stack">
          <button className="icon-btn" onClick={() => pan.setView((view) => ({ ...view, k: view.k * 1.15 }))}>+</button>
          <button className="icon-btn" onClick={() => pan.setView((view) => ({ ...view, k: view.k / 1.15 }))}>−</button>
          <button className="icon-btn" onClick={() => pan.setView({ x: 24, y: 24, k: 0.72 }, true)}>Fit</button>
        </div>

        <svg className="minimap" viewBox={`0 0 ${layout.width} ${layout.height}`}>
          {layout.nodes.map((node) => (
            <rect
              key={node.person.id}
              x={node.x}
              y={node.y}
              width={CARD_W}
              height={CARD_H}
              rx={10}
              fill={node.person.branch === "stover" ? "#b45309" : node.person.branch === "donckers" ? "#1d4e4a" : "#7c5c3b"}
              opacity={focusId === node.person.id ? 1 : 0.55}
            />
          ))}
        </svg>
      </div>
    </div>
  );
}
