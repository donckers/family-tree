import type { Archive, Person } from "../types";
import { childrenOf, parentsOf } from "./graph";
import { centuryOf, occupationBucket } from "./life";

export type Orientation = "horizontal" | "vertical";
export type HighlightMode = "lineage" | "confidence" | "heritage" | "century" | "journey";

export interface PedigreeNode {
  person: Person;
  x: number;
  y: number;
  hiddenAncestors: number;
  wallCount: number;
}

export const CARD_W = 228;
export const CARD_H = 108;
const GAP_X = 86;
const GAP_Y = 18;

export function defaultRoot(branch: "all" | "donckers" | "stover"): string {
  if (branch === "donckers") return "root-donckers";
  if (branch === "stover") return "root-stover";
  return "root-family";
}

export function deeperOf(archive: Archive, id: string): Person[] {
  const person = archive.byId.get(id);
  if (!person) return [];
  if (person.is_anchor) {
    return childrenOf(archive, id).sort((a, b) => (a.ahnentafel ?? 0) - (b.ahnentafel ?? 0) || a.name.localeCompare(b.name));
  }
  return parentsOf(archive, id)
    .filter((item) => !item.is_anchor)
    .sort((a, b) => (a.ahnentafel ?? 0) - (b.ahnentafel ?? 0));
}

export function shallowerOf(archive: Archive, id: string): Person[] {
  const person = archive.byId.get(id);
  if (!person) return [];
  if (person.is_anchor) return parentsOf(archive, id);
  const next = childrenOf(archive, id).filter((item) => !item.is_anchor);
  if (next.length) return next;
  return parentsOf(archive, id).filter((item) => item.is_anchor);
}

export function ancestorParents(archive: Archive, id: string): Person[] {
  return deeperOf(archive, id);
}

export function hiddenAncestorCount(archive: Archive, id: string, visible: Set<string>): number {
  let count = 0;
  const stack = [...deeperOf(archive, id)];
  const seen = new Set<string>();
  while (stack.length) {
    const current = stack.pop()!;
    if (seen.has(current.id)) continue;
    seen.add(current.id);
    if (!visible.has(current.id)) count += 1;
    stack.push(...deeperOf(archive, current.id));
  }
  return count;
}

export function visiblePedigreeIds(
  archive: Archive,
  rootId: string,
  depth: number,
  expanded: Set<string>,
  expandAll: boolean,
): Set<string> {
  const visible = new Set<string>([rootId]);
  const queue: { id: string; dist: number }[] = [{ id: rootId, dist: 0 }];
  while (queue.length) {
    const current = queue.shift()!;
    const parents = deeperOf(archive, current.id);
    const allow = expandAll || current.dist < depth || expanded.has(current.id);
    if (!allow) continue;
    for (const parent of parents) {
      if (!visible.has(parent.id)) {
        visible.add(parent.id);
        queue.push({ id: parent.id, dist: current.dist + 1 });
      }
    }
  }
  return visible;
}

export function pathFromRoot(archive: Archive, rootId: string, targetId: string): Person[] {
  if (rootId === targetId) {
    const root = archive.byId.get(rootId);
    return root ? [root] : [];
  }
  const prev = new Map<string, string>();
  const queue = [rootId];
  const seen = new Set<string>([rootId]);
  while (queue.length) {
    const current = queue.shift()!;
    for (const parent of deeperOf(archive, current)) {
      if (seen.has(parent.id)) continue;
      seen.add(parent.id);
      prev.set(parent.id, current);
      if (parent.id === targetId) {
        const path: Person[] = [];
        let cursor: string | undefined = targetId;
        while (cursor) {
          const person = archive.byId.get(cursor);
          if (person) path.push(person);
          cursor = prev.get(cursor);
        }
        return path.reverse();
      }
      queue.push(parent.id);
    }
  }
  const target = archive.byId.get(targetId);
  const root = archive.byId.get(rootId);
  return [root, target].filter((person): person is Person => Boolean(person));
}

export function relationshipLabel(root: Person | undefined, person: Person): string {
  if (!root || root.id === person.id) return "Focus";
  const delta = person.generation - root.generation;
  if (delta === 1) return person.sex === "female" ? "Mother" : person.sex === "male" ? "Father" : "Parent";
  if (delta === 2) return "Grandparent";
  if (delta > 2) return `${delta} generations upstream`;
  if (delta === -1) return "Child";
  return `Generation ${person.generation}`;
}

export function notableTag(person: Person): string | null {
  const military = person.military[0]?.detail?.toLowerCase() ?? "";
  if (military.includes("purple heart")) return "WWII Purple Heart";
  if (military.includes("dar patriot") || person.name.includes("DAR Patriot")) return "DAR Patriot";
  if (military.includes("nssar") || (person.notes || []).some((note) => note.toLowerCase().includes("nssar"))) return "NSSAR Patriot";
  if (military.includes("marine")) return "WWII Marines";
  if (military.includes("navy")) return "WWII Navy";
  const job = person.occupations[0]?.detail;
  if (job) return occupationBucket(job);
  return null;
}

export function cardTint(person: Person, mode: HighlightMode, archive: Archive): string | null {
  if (mode === "confidence") {
    if (person.confidence_tag.includes("Confirmed")) return "#34d399";
    if (person.confidence_tag.includes("Likely")) return "#f59e0b";
    return "#fb7185";
  }
  if (mode === "heritage") {
    const map: Record<string, string> = {
      flanders: "#22d3ee",
      appalachia: "#f59e0b",
      "german-russian": "#a78bfa",
      overland: "#fb7185",
      sicily: "#34d399",
      "scotland-ireland": "#60a5fa",
      "german-midwest": "#f472b6",
    };
    return map[person.heritage[0] ?? ""] ?? null;
  }
  if (mode === "century") {
    const century = centuryOf(person);
    const year = Number.parseInt(century, 10);
    if (!Number.isFinite(year)) return "#94a3b8";
    return `hsl(${210 - (year - 1500) * 0.35} 80% 58%)`;
  }
  if (mode === "journey") {
    return (archive.pathById.get(person.id)?.events.length ?? 0) > 0 ? "#22d3ee" : "#475569";
  }
  return null;
}

function subtreeSize(archive: Archive, id: string, visible: Set<string>): number {
  const parents = deeperOf(archive, id).filter((person) => visible.has(person.id));
  if (!parents.length) return 1;
  return parents.reduce((sum, parent) => sum + subtreeSize(archive, parent.id, visible), 0);
}

export function layoutPedigree(
  archive: Archive,
  rootId: string,
  visible: Set<string>,
  orientation: Orientation,
): { nodes: PedigreeNode[]; width: number; height: number } {
  const nodes: PedigreeNode[] = [];

  const place = (id: string, depth: number, slotStart: number) => {
    const person = archive.byId.get(id);
    if (!person) return;
    const size = subtreeSize(archive, id, visible);
    const slot = slotStart + size / 2;
    const x = orientation === "horizontal" ? 48 + depth * (CARD_W + GAP_X) : 48 + slot * (CARD_W + 24) - CARD_W / 2;
    const y = orientation === "horizontal" ? 48 + slot * (CARD_H + GAP_Y) - CARD_H / 2 : 48 + depth * (CARD_H + 72);
    const parents = deeperOf(archive, id);
    const biologicalParents = parentsOf(archive, id).filter((item) => !item.is_anchor);
    nodes.push({
      person,
      x,
      y,
      hiddenAncestors: hiddenAncestorCount(archive, id, visible),
      wallCount: person.is_anchor ? 0 : Math.max(0, 2 - biologicalParents.length),
    });
    let cursor = slotStart;
    for (const parent of parents.filter((item) => visible.has(item.id))) {
      place(parent.id, depth + 1, cursor);
      cursor += subtreeSize(archive, parent.id, visible);
    }
  };

  place(rootId, 0, 0);
  const width = Math.max(900, ...nodes.map((node) => node.x + CARD_W + 80));
  const height = Math.max(620, ...nodes.map((node) => node.y + CARD_H + 80));
  return { nodes, width, height };
}

export function neighborId(
  archive: Archive,
  currentId: string,
  key: string,
  visible: Set<string>,
  nodes: PedigreeNode[],
): string | null {
  const current = archive.byId.get(currentId);
  if (!current) return null;
  if (key === "ArrowRight" || key === "ArrowDown") {
    const parent = deeperOf(archive, currentId).find((person) => visible.has(person.id));
    return parent?.id ?? null;
  }
  if (key === "ArrowLeft") {
    const child = shallowerOf(archive, currentId).find((person) => visible.has(person.id));
    return child?.id ?? null;
  }
  const ordered = [...nodes].sort((a, b) => a.y - b.y || a.x - b.x);
  const index = ordered.findIndex((node) => node.person.id === currentId);
  if (key === "ArrowUp" && index > 0) return ordered[index - 1].person.id;
  if (key === "ArrowDown" && index >= 0 && index < ordered.length - 1) return ordered[index + 1].person.id;
  return null;
}
