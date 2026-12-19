import { useEffect, useMemo, useRef, useState, type PointerEvent, type WheelEvent } from "react";
import type { Archive, Person } from "../types";
import { lineagePath, yearsLabel } from "../lib/graph";

interface Props {
  archive: Archive;
  branch: "all" | "donckers" | "stover";
  selectedId: string | null;
  highlightIds: Set<string> | null;
  onSelect: (id: string) => void;
  onBranch: (branch: "all" | "donckers" | "stover") => void;
}

interface NodePos {
  person: Person;
  x: number;
  y: number;
}

const NODE_W = 176;
const NODE_H = 62;
const COL_W = 220;
const ROW_H = 78;

function maxCount(people: Person[]): number {
  const counts = new Map<number, number>();
  for (const person of people) {
    counts.set(person.generation, (counts.get(person.generation) ?? 0) + 1);
  }
  return Math.max(1, ...counts.values());
}

function layoutPeople(people: Person[], branch: "all" | "donckers" | "stover"): { nodes: NodePos[]; width: number; height: number } {
  const visible = people.filter((person) => {
    if (person.id === "root-family") return branch === "all";
    if (person.is_anchor) {
      if (branch === "all") return true;
      return person.branch === branch;
    }
    if (branch === "all") return true;
    return person.branch === branch;
  });

  const groups = new Map<string, Person[]>();
  for (const person of visible) {
    const key = `${person.branch}-${person.generation}`;
    const list = groups.get(key) ?? [];
    list.push(person);
    groups.set(key, list);
  }
  for (const list of groups.values()) {
    list.sort((a, b) => (a.ahnentafel ?? 0) - (b.ahnentafel ?? 0) || a.name.localeCompare(b.name));
  }

  const nodes: NodePos[] = [];
  const branchOffset = { both: 78, donckers: 78, stover: 78 };
  if (branch === "all") {
    const donckersMax = maxCount(visible.filter((p) => p.branch === "donckers"));
    branchOffset.stover = 78 + donckersMax * ROW_H + 96;
  }

  for (const person of visible) {
    const key = `${person.branch}-${person.generation}`;
    const list = groups.get(key) ?? [person];
    const index = Math.max(0, list.findIndex((item) => item.id === person.id));
    const x = 48 + person.generation * COL_W;
    const y = branchOffset[person.branch] + index * ROW_H;
    nodes.push({ person, x, y });
  }

  const width = Math.max(960, ...nodes.map((n) => n.x + NODE_W + 80));
  const height = Math.max(640, ...nodes.map((n) => n.y + NODE_H + 80));
  return { nodes, width, height };
}

export function PedigreeView({ archive, branch, selectedId, highlightIds, onSelect, onBranch }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState({ x: 24, y: 24, k: 0.92 });
  const drag = useRef<{ x: number; y: number; vx: number; vy: number; moved: boolean } | null>(null);
  const layout = useMemo(() => layoutPeople(archive.people.people, branch), [archive, branch]);
  const nodeMap = useMemo(() => new Map(layout.nodes.map((node) => [node.person.id, node])), [layout]);
  const path = selectedId ? lineagePath(archive, selectedId) : highlightIds;

  const readableHome = () => {
    const el = wrapRef.current;
    if (!el) return;
    const homeId = branch === "stover" ? "root-stover" : branch === "donckers" ? "root-donckers" : "root-family";
    const node = nodeMap.get(homeId) ?? layout.nodes[0];
    const k = el.clientWidth < 700 ? 0.58 : 0.92;
    setView({
      k,
      x: 20 - (node?.x ?? 0) * k,
      y: 52 - (node?.y ?? 0) * k,
    });
  };

  const fit = () => {
    const el = wrapRef.current;
    if (!el) return;
    const k = Math.min(el.clientWidth / layout.width, el.clientHeight / layout.height, 1) * 0.9;
    setView({
      k: Math.max(0.22, k),
      x: (el.clientWidth - layout.width * k) / 2,
      y: (el.clientHeight - layout.height * k) / 2,
    });
  };

  const focusPerson = (id: string) => {
    const node = nodeMap.get(id);
    const el = wrapRef.current;
    if (!node || !el) return;
    const k = Math.max(view.k, el.clientWidth < 700 ? 0.82 : 0.95);
    setView({
      k,
      x: el.clientWidth / 2 - (node.x + NODE_W / 2) * k,
      y: el.clientHeight / 2 - (node.y + NODE_H / 2) * k,
    });
  };

  useEffect(() => {
    readableHome();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [branch, layout.width, layout.height]);

  useEffect(() => {
    if (selectedId) focusPerson(selectedId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if ((event.target as Element).closest(".node-card, .zoom-stack, .breadcrumb, .minimap")) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { x: event.clientX, y: event.clientY, vx: view.x, vy: view.y, moved: false };
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    const dx = event.clientX - drag.current.x;
    const dy = event.clientY - drag.current.y;
    if (Math.abs(dx) + Math.abs(dy) > 3) drag.current.moved = true;
    setView((prev) => ({
      ...prev,
      x: drag.current!.vx + dx,
      y: drag.current!.vy + dy,
    }));
  };
  const onPointerUp = () => {
    drag.current = null;
  };
  const onWheel = (event: WheelEvent<HTMLDivElement>) => {
    event.preventDefault();
    const el = wrapRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const mx = event.clientX - rect.left;
    const my = event.clientY - rect.top;
    const nextK = Math.min(2.2, Math.max(0.28, view.k * (event.deltaY > 0 ? 0.92 : 1.08)));
    const wx = (mx - view.x) / view.k;
    const wy = (my - view.y) / view.k;
    setView({ k: nextK, x: mx - wx * nextK, y: my - wy * nextK });
  };

  const selected = selectedId ? archive.byId.get(selectedId) : null;

  return (
    <div className="tree-layout">
      <div className="toolbar">
        <div className="chip-row">
          {(["all", "donckers", "stover"] as const).map((id) => (
            <button key={id} className={`chip ${branch === id ? "active" : ""}`} onClick={() => onBranch(id)}>
              {id === "all" ? "All lines" : id === "donckers" ? "Donckers Line" : "Stover Line"}
            </button>
          ))}
        </div>
        <button className="ghost" onClick={readableHome}>Home view</button>
        <button className="ghost" onClick={fit}>Fit to view</button>
        <span className="muted">Drag to pan · scroll to zoom · click a card to open the profile</span>
      </div>
      <div
        className="canvas-wrap"
        ref={wrapRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onWheel={onWheel}
      >
        <div className="breadcrumb">
          <span className="chip">{branch === "all" ? "Both lines" : branch === "donckers" ? "Donckers Line" : "Stover Line"}</span>
          {selected ? <span className="chip active">{selected.name}</span> : <span className="chip">Select an ancestor</span>}
        </div>
        <svg className="tree-svg">
          <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>
            {archive.lineages.parent_child.map((edge) => {
              const from = nodeMap.get(edge.parent);
              const to = nodeMap.get(edge.child);
              if (!from || !to) return null;
              const x1 = from.x + NODE_W;
              const y1 = from.y + NODE_H / 2;
              const x2 = to.x;
              const y2 = to.y + NODE_H / 2;
              const mid = (x1 + x2) / 2;
              const onPath = path?.has(edge.parent) && path?.has(edge.child);
              return (
                <path
                  key={edge.id}
                  className={`edge ${onPath ? "path" : ""}`}
                  d={`M ${x1} ${y1} C ${mid} ${y1}, ${mid} ${y2}, ${x2} ${y2}`}
                />
              );
            })}
            {archive.lineages.spouses.map((edge) => {
              const a = nodeMap.get(edge.a);
              const b = nodeMap.get(edge.b);
              if (!a || !b) return null;
              return (
                <line
                  key={edge.id}
                  className="edge spouse"
                  x1={a.x + NODE_W / 2}
                  y1={a.y + NODE_H}
                  x2={b.x + NODE_W / 2}
                  y2={b.y}
                />
              );
            })}
            {layout.nodes.map((node) => {
              const dim = path ? !path.has(node.person.id) : false;
              const selectedNode = selectedId === node.person.id;
              return (
                <g
                  key={node.person.id}
                  className={`node-card ${node.person.branch} ${selectedNode ? "selected" : ""} ${path?.has(node.person.id) ? "path" : ""} ${dim ? "dim" : ""}`}
                  transform={`translate(${node.x} ${node.y})`}
                  onPointerDown={(event) => event.stopPropagation()}
                  onClick={(event) => {
                    event.stopPropagation();
                    onSelect(node.person.id);
                  }}
                >
                  <rect width={NODE_W} height={NODE_H} rx={12} />
                  <text className="node-name" x={12} y={26}>
                    {node.person.name.length > 24 ? `${node.person.name.slice(0, 23)}…` : node.person.name}
                  </text>
                  <text className="node-meta" x={12} y={44}>
                    {yearsLabel(node.person)} · {node.person.confidence_score}%
                  </text>
                </g>
              );
            })}
          </g>
        </svg>
        <div className="zoom-stack">
          <button className="icon-btn" onClick={() => setView((v) => ({ ...v, k: Math.min(2.2, v.k * 1.15) }))}>+</button>
          <button className="icon-btn" onClick={() => setView((v) => ({ ...v, k: Math.max(0.28, v.k / 1.15) }))}>−</button>
          <button className="icon-btn" onClick={readableHome}>⌂</button>
        </div>
        <svg className="minimap" viewBox={`0 0 ${layout.width} ${layout.height}`}>
          {layout.nodes.map((node) => (
            <rect
              key={node.person.id}
              x={node.x}
              y={node.y}
              width={NODE_W}
              height={NODE_H}
              rx={8}
              fill={node.person.branch === "stover" ? "#2f5d4a" : node.person.branch === "donckers" ? "#8a5a2b" : "#a67c2d"}
              opacity={selectedId === node.person.id ? 1 : 0.55}
            />
          ))}
        </svg>
      </div>
    </div>
  );
}
