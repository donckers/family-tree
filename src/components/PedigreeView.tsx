import { useEffect, useMemo, useRef, useState, type PointerEvent, type TouchEvent } from "react";
import type { Archive } from "../types";
import { lineagePath, yearsLabel } from "../lib/graph";
import { preferredMedia } from "../lib/media";
import { clampPan, clampScale, keepItemsVisible, type ContentBounds } from "../lib/viewport";
import { MediaImage } from "./MediaImage";
import {
  CARD_H,
  CARD_W,
  cardTint,
  deeperOf,
  defaultRoot,
  layoutPedigree,
  neighborId,
  notableTag,
  pathFromRoot,
  relationshipLabel,
  visiblePedigreeIds,
  type HighlightMode,
  type Orientation,
} from "../lib/pedigree";

interface Props {
  archive: Archive;
  branch: "all" | "donckers" | "stover";
  selectedId: string | null;
  highlightIds: Set<string> | null;
  onSelect: (id: string) => void;
  onBranch: (branch: "all" | "donckers" | "stover") => void;
  onOpenMap: (id: string) => void;
  onOpenMedia: (id: string) => void;
}

export function PedigreeView({ archive, branch, selectedId, highlightIds, onSelect, onBranch, onOpenMap, onOpenMedia }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [rootId, setRootId] = useState(defaultRoot(branch));
  const [depth, setDepth] = useState(4);
  const [expandAll, setExpandAll] = useState(false);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [orientation, setOrientation] = useState<Orientation>("horizontal");
  const [highlightMode, setHighlightMode] = useState<HighlightMode>("lineage");
  const [showWalls, setShowWalls] = useState(true);
  const [minimapOpen, setMinimapOpen] = useState(() => typeof window === "undefined" || window.innerWidth >= 700);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [focusId, setFocusId] = useState<string | null>(selectedId);
  const [view, setView] = useState({ x: 24, y: 24, k: 0.9 });
  const [animate, setAnimate] = useState(true);
  const viewRef = useRef(view);
  const drag = useRef<{ pointerId: number; x: number; y: number; vx: number; vy: number } | null>(null);
  const pinch = useRef<{ dist: number; k: number } | null>(null);
  viewRef.current = view;

  const viewportSize = () => {
    const el = wrapRef.current;
    return { width: el?.clientWidth ?? 1, height: el?.clientHeight ?? 1 };
  };

  useEffect(() => {
    setRootId(defaultRoot(branch));
    setExpandAll(false);
    setExpanded(new Set());
    setDepth(4);
  }, [branch]);

  useEffect(() => {
    if (!selectedId) return;
    setFocusId(selectedId);
    const needed = pathFromRoot(archive, rootId, selectedId);
    if (needed.length > 1) {
      setExpanded((prev) => {
        const next = new Set(prev);
        for (const person of needed) next.add(person.id);
        return next;
      });
    }
  }, [selectedId, archive, rootId]);

  const visible = useMemo(
    () => visiblePedigreeIds(archive, rootId, depth, expanded, expandAll),
    [archive, rootId, depth, expanded, expandAll],
  );
  const layout = useMemo(() => layoutPedigree(archive, rootId, visible, orientation), [archive, rootId, visible, orientation]);
  const nodeMap = useMemo(() => new Map(layout.nodes.map((node) => [node.person.id, node])), [layout]);
  const contentBounds = (): ContentBounds => {
    if (!layout.nodes.length) return { minX: 0, minY: 0, maxX: layout.width, maxY: layout.height };
    return {
      minX: Math.min(...layout.nodes.map((node) => node.x)),
      minY: Math.min(...layout.nodes.map((node) => node.y)),
      maxX: Math.max(...layout.nodes.map((node) => node.x + CARD_W)),
      maxY: Math.max(...layout.nodes.map((node) => node.y + CARD_H)),
    };
  };
  const applyView = (next: { x: number; y: number; k: number }) => {
    const clamped = clampPan({ ...next, k: clampScale(next.k, 0.28, 2.4) }, viewportSize(), contentBounds());
    setView(keepItemsVisible(clamped, viewportSize(), layout.nodes, CARD_W, CARD_H));
  };
  const activeId = hoverId ?? focusId ?? selectedId;
  const path = activeId ? lineagePath(archive, activeId) : highlightIds;
  const crumbs = focusId ? pathFromRoot(archive, rootId, focusId) : pathFromRoot(archive, rootId, rootId);
  const rootPerson = archive.byId.get(rootId);

  const flyTo = (id: string, zoom = 1) => {
    const node = nodeMap.get(id);
    const el = wrapRef.current;
    if (!node || !el) return;
    const k = Math.max(view.k, el.clientWidth < 700 ? 0.78 : zoom);
    setAnimate(true);
    setView({
      k,
      x: el.clientWidth / 2 - (node.x + CARD_W / 2) * k,
      y: el.clientHeight / 2 - (node.y + CARD_H / 2) * k,
    });
  };

  const frameWindow = () => {
    const node = nodeMap.get(rootId) ?? layout.nodes[0];
    const el = wrapRef.current;
    if (!node || !el) return;
    if (!layout.nodes.length || el.clientWidth < 40 || el.clientHeight < 40) return;
    const focusNode =
      rootId === "root-family" || rootId === "root-donckers"
        ? (nodeMap.get("donckers-4") ?? nodeMap.get("root-donckers") ?? node)
        : rootId === "root-stover"
          ? (nodeMap.get("stover-4") ?? node)
          : node;
    const k = el.clientWidth < 700 ? 0.64 : 0.82;
    setAnimate(true);
    setView({
      k,
      x: 18 - focusNode.x * k,
      y: el.clientHeight / 2 - (focusNode.y + CARD_H / 2) * k,
    });
  };

  const fit = () => {
    const el = wrapRef.current;
    if (!el) return;
    const fitK = Math.min(el.clientWidth / layout.width, el.clientHeight / layout.height, 1) * 0.92;
    const k = Math.max(0.55, fitK);
    setAnimate(true);
    if (fitK < 0.55) {
      frameWindow();
      return;
    }
    setView({
      k,
      x: (el.clientWidth - layout.width * k) / 2,
      y: (el.clientHeight - layout.height * k) / 2,
    });
  };

  const frameFour = () => {
    setExpandAll(false);
    setExpanded(new Set());
    setDepth(4);
    window.setTimeout(() => frameWindow(), 40);
  };

  useEffect(() => {
    frameWindow();
    const el = wrapRef.current;
    if (!el) return;
    const observer = new ResizeObserver(() => frameWindow());
    observer.observe(el);
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rootId, orientation, branch, layout.width, layout.height]);

  useEffect(() => {
    if (selectedId && nodeMap.has(selectedId)) flyTo(selectedId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, layout.width, layout.height]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
      if (event.key === "f" || event.key === "F") {
        event.preventDefault();
        fit();
      }
      if (event.key === "Enter" && focusId) {
        event.preventDefault();
        onSelect(focusId);
      }
      if (event.key.startsWith("Arrow") && focusId) {
        const next = neighborId(archive, focusId, event.key, visible, layout.nodes);
        if (next) {
          event.preventDefault();
          setFocusId(next);
          flyTo(next);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (drag.current?.pointerId === event.pointerId) drag.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if ((event.target as Element).closest(".pedi-card, .zoom-stack, .pedi-crumbs, .minimap, .minimap-toggle, .pedi-toolbar")) return;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      /* Capture can fail if the pointer is already released. */
    }
    setAnimate(false);
    drag.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, vx: view.x, vy: view.y };
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const start = drag.current;
    if (!start || start.pointerId !== event.pointerId) return;
    const nextX = start.vx + (event.clientX - start.x);
    const nextY = start.vy + (event.clientY - start.y);
    setView((prev) => keepItemsVisible(clampPan({ ...prev, x: nextX, y: nextY }, viewportSize(), contentBounds()), viewportSize(), layout.nodes, CARD_W, CARD_H));
  };

  const onTouchMove = (event: TouchEvent<HTMLDivElement>) => {
    if (event.touches.length !== 2) return;
    const dx = event.touches[0].clientX - event.touches[1].clientX;
    const dy = event.touches[0].clientY - event.touches[1].clientY;
    const dist = Math.hypot(dx, dy);
    if (!Number.isFinite(dist) || dist <= 0) return;
    if (!pinch.current) {
      pinch.current = { dist, k: view.k };
      return;
    }
    if (pinch.current.dist <= 0) return;
    const nextK = clampScale(pinch.current.k * (dist / pinch.current.dist), 0.28, 2.4);
    setAnimate(false);
    setView((prev) => keepItemsVisible(clampPan({ ...prev, k: nextK }, viewportSize(), contentBounds()), viewportSize(), layout.nodes, CARD_W, CARD_H));
  };

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const current = viewRef.current;
      const rect = el.getBoundingClientRect();
      const mx = event.clientX - rect.left;
      const my = event.clientY - rect.top;
      const nextK = clampScale(current.k * (event.deltaY > 0 ? 0.92 : 1.08), 0.28, 2.4);
      const scale = current.k || 1;
      const wx = (mx - current.x) / scale;
      const wy = (my - current.y) / scale;
      setAnimate(false);
      setView(keepItemsVisible(clampPan({ k: nextK, x: mx - wx * nextK, y: my - wy * nextK }, viewportSize(), contentBounds()), viewportSize(), layout.nodes, CARD_W, CARD_H));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [layout.width, layout.height]);

  const selectCard = (id: string) => {
    setFocusId(id);
    flyTo(id);
  };

  const centerHere = (id: string) => {
    setRootId(id);
    setFocusId(id);
    setExpandAll(false);
    setExpanded(new Set());
    setDepth(4);
  };

  return (
    <div className="tree-layout">
      <div className="toolbar pedi-toolbar">
        <div className="chip-row">
          {(["all", "donckers", "stover"] as const).map((id) => (
            <button key={id} className={`chip ${branch === id ? "active" : ""}`} onClick={() => onBranch(id)}>
              {id === "all" ? "All" : id === "donckers" ? "Donckers" : "Stover"}
            </button>
          ))}
        </div>
        <div className="chip-row">
          {([
            ["lineage", "Lineage Path"],
            ["confidence", "Confidence"],
            ["heritage", "Heritage Origin"],
            ["century", "Century"],
            ["journey", "Has Map Journey"],
          ] as const).map(([id, label]) => (
            <button key={id} className={`chip ${highlightMode === id ? "active" : ""}`} onClick={() => setHighlightMode(id)}>
              {label}
            </button>
          ))}
        </div>
        <div className="chip-row">
          <button className={`chip ${orientation === "horizontal" ? "active" : ""}`} onClick={() => setOrientation("horizontal")}>Left → Right</button>
          <button className={`chip ${orientation === "vertical" ? "active" : ""}`} onClick={() => setOrientation("vertical")}>Top → Down</button>
          <button className="chip" onClick={() => { setExpandAll(true); setDepth(17); }}>Expand All</button>
          <button className="chip" onClick={frameFour}>Focus 4 Gen</button>
          <button className={`chip ${showWalls ? "active" : ""}`} onClick={() => setShowWalls((value) => !value)}>Research walls</button>
        </div>
      </div>

      <div
        className="canvas-wrap"
        ref={wrapRef}
        tabIndex={0}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onLostPointerCapture={endDrag}
        onTouchMove={onTouchMove}
        onTouchEnd={() => { pinch.current = null; }}
      >
        <div className="pedi-crumbs">
          {crumbs.map((person, index) => (
            <button
              key={person.id}
              className={`chip ${person.id === focusId ? "active" : ""}`}
              onClick={() => {
                setFocusId(person.id);
                flyTo(person.id);
              }}
            >
              {index > 0 ? "→ " : ""}
              {person.name}
              <span className="muted"> · {relationshipLabel(rootPerson, person)}</span>
            </button>
          ))}
        </div>

        <div
          className="pedi-world"
          style={{
            transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})`,
            transition: animate ? "transform 420ms cubic-bezier(.2,.8,.2,1)" : "none",
            width: layout.width,
            height: layout.height,
          }}
        >
          <svg className="pedi-edges" width={layout.width} height={layout.height}>
            {layout.nodes.flatMap((node) =>
              deeperOf(archive, node.person.id)
                .filter((person) => nodeMap.has(person.id))
                .map((person) => {
                  const deeper = nodeMap.get(person.id)!;
                  const onPath = Boolean(path?.has(node.person.id) && path?.has(person.id));
                  if (orientation === "horizontal") {
                    const x1 = node.x + CARD_W;
                    const y1 = node.y + CARD_H / 2;
                    const x2 = deeper.x;
                    const y2 = deeper.y + CARD_H / 2;
                    const mid = (x1 + x2) / 2;
                    return <path key={`${node.person.id}-${person.id}`} className={`edge ${onPath ? "path" : ""} ${path && !onPath ? "dim" : ""}`} d={`M ${x1} ${y1} C ${mid} ${y1}, ${mid} ${y2}, ${x2} ${y2}`} />;
                  }
                  const x1 = node.x + CARD_W / 2;
                  const y1 = node.y + CARD_H;
                  const x2 = deeper.x + CARD_W / 2;
                  const y2 = deeper.y;
                  const mid = (y1 + y2) / 2;
                  return <path key={`${node.person.id}-${person.id}`} className={`edge ${onPath ? "path" : ""} ${path && !onPath ? "dim" : ""}`} d={`M ${x1} ${y1} C ${x1} ${mid}, ${x2} ${mid}, ${x2} ${y2}`} />;
                }),
            )}
            {showWalls && layout.nodes.map((node) => {
              if (!node.wallCount) return null;
              const x = orientation === "horizontal" ? node.x + CARD_W : node.x + CARD_W / 2;
              const y = orientation === "horizontal" ? node.y + CARD_H / 2 : node.y + CARD_H;
              return (
                <g key={`wall-${node.person.id}`} className="wall-stub">
                  {orientation === "horizontal" ? (
                    <path d={`M ${x} ${y} h 36`} />
                  ) : (
                    <path d={`M ${x} ${y} v 28`} />
                  )}
                  <text x={orientation === "horizontal" ? x + 40 : x + 8} y={orientation === "horizontal" ? y + 4 : y + 42}>
                    Open research wall
                  </text>
                </g>
              );
            })}
          </svg>

          {layout.nodes.map((node) => {
            const person = node.person;
            const dim = Boolean(path && highlightMode === "lineage" && !path.has(person.id));
            const tint = cardTint(person, highlightMode, archive);
            const tag = notableTag(person);
            const media = preferredMedia(archive.mediaByPerson.get(person.id) ?? []);
            return (
              <article
                key={person.id}
                className={`pedi-card ${person.branch} ${focusId === person.id || selectedId === person.id ? "selected" : ""} ${path?.has(person.id) ? "path" : ""} ${dim ? "dim" : ""} ${media ? "has-media" : ""}`}
                style={{ left: node.x, top: node.y, width: CARD_W, height: CARD_H, borderColor: tint ?? undefined }}
                onMouseEnter={() => setHoverId(person.id)}
                onMouseLeave={() => setHoverId(null)}
                onClick={() => selectCard(person.id)}
              >
                <div className="pedi-card-top">
                  {media ? (
                    <button
                      className="pedi-media-thumb"
                      title={media.category === "civic_arms" ? "Ancestral Town Arms (civic)" : media.title}
                      onClick={(event) => {
                        event.stopPropagation();
                        onOpenMedia(media.id);
                      }}
                    >
                      <MediaImage asset={media} />
                    </button>
                  ) : null}
                  <strong>{person.name}</strong>
                  <span className="mono">{person.confidence_score}%</span>
                </div>
                <div className="pedi-card-meta mono">{yearsLabel(person)}</div>
                <div className="pedi-card-meta">{person.birth_place || person.death_place || person.burial_place || "Place unrecorded"}</div>
                <div className="pedi-card-tags">
                  {tag ? <span className="badge">{tag}</span> : null}
                  <span className={`badge ${person.confidence_tag.includes("Confirmed") ? "confirmed" : person.confidence_tag.includes("Likely") ? "likely" : "unverified"}`}>
                    {person.confidence_tag}
                  </span>
                </div>
                <div className="pedi-actions">
                  <button onClick={(event) => { event.stopPropagation(); onSelect(person.id); }}>Profile</button>
                  <button onClick={(event) => { event.stopPropagation(); centerHere(person.id); }}>Center Here</button>
                  {!person.is_anchor ? (
                    <button onClick={(event) => { event.stopPropagation(); onOpenMap(person.id); }}>Map</button>
                  ) : null}
                  {node.hiddenAncestors > 0 ? (
                    <button
                      onClick={(event) => {
                        event.stopPropagation();
                        setExpanded((prev) => {
                          const next = new Set(prev);
                          const stack = [person.id];
                          while (stack.length) {
                            const current = stack.pop()!;
                            next.add(current);
                            for (const deeper of deeperOf(archive, current)) {
                              if (visible.has(deeper.id)) stack.push(deeper.id);
                            }
                          }
                          return next;
                        });
                      }}
                    >
                      +{node.hiddenAncestors}
                    </button>
                  ) : expanded.has(person.id) ? (
                    <button
                      onClick={(event) => {
                        event.stopPropagation();
                        setExpanded((prev) => {
                          const next = new Set(prev);
                          next.delete(person.id);
                          return next;
                        });
                      }}
                    >
                      −
                    </button>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>

        <div className="zoom-stack">
          <button className="icon-btn" onClick={() => applyView({ ...view, k: view.k * 1.15 })}>+</button>
          <button className="icon-btn" onClick={() => applyView({ ...view, k: view.k / 1.15 })}>−</button>
          <button className="icon-btn" onClick={fit} title="Fit to screen">Fit</button>
          <button className="icon-btn" onClick={() => { setRootId(defaultRoot(branch)); setFocusId(defaultRoot(branch)); }} title="Reset root">⌂</button>
          <button className="icon-btn" onClick={() => setOrientation((value) => (value === "horizontal" ? "vertical" : "horizontal"))} title="Toggle orientation">⇄</button>
        </div>

        <button className="ghost minimap-toggle" onClick={() => setMinimapOpen((value) => !value)}>
          {minimapOpen ? "Hide minimap" : "Minimap"}
        </button>
        {minimapOpen ? (
          <svg className="minimap" viewBox={`0 0 ${layout.width} ${layout.height}`}>
            {layout.nodes.map((node) => (
              <rect
                key={node.person.id}
                x={node.x}
                y={node.y}
                width={CARD_W}
                height={CARD_H}
                rx={10}
                fill={node.person.branch === "stover" ? "#f59e0b" : node.person.branch === "donckers" ? "#22d3ee" : "#a78bfa"}
                opacity={focusId === node.person.id ? 1 : 0.55}
              />
            ))}
          </svg>
        ) : null}
      </div>
    </div>
  );
}
