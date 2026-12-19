import type { Archive, Person } from "../types";

export function parentsOf(archive: Archive, id: string): Person[] {
  return archive.lineages.parent_child
    .filter((edge) => edge.child === id)
    .map((edge) => archive.byId.get(edge.parent))
    .filter((person): person is Person => Boolean(person));
}

export function childrenOf(archive: Archive, id: string): Person[] {
  return archive.lineages.parent_child
    .filter((edge) => edge.parent === id)
    .map((edge) => archive.byId.get(edge.child))
    .filter((person): person is Person => Boolean(person));
}

export function spousesOf(archive: Archive, id: string): Person[] {
  return archive.lineages.spouses
    .filter((edge) => edge.a === id || edge.b === id)
    .map((edge) => archive.byId.get(edge.a === id ? edge.b : edge.a))
    .filter((person): person is Person => Boolean(person));
}

export function ancestorsOf(archive: Archive, id: string): Set<string> {
  const seen = new Set<string>();
  const stack = [id];
  while (stack.length) {
    const current = stack.pop()!;
    for (const parent of parentsOf(archive, current)) {
      if (!seen.has(parent.id)) {
        seen.add(parent.id);
        stack.push(parent.id);
      }
    }
  }
  return seen;
}

export function descendantsTowardRoot(archive: Archive, id: string): Set<string> {
  const seen = new Set<string>();
  const stack = [id];
  while (stack.length) {
    const current = stack.pop()!;
    for (const child of childrenOf(archive, current)) {
      if (!seen.has(child.id)) {
        seen.add(child.id);
        stack.push(child.id);
      }
    }
  }
  return seen;
}

export function lineagePath(archive: Archive, id: string): Set<string> {
  const path = new Set<string>([id]);
  for (const ancestor of ancestorsOf(archive, id)) path.add(ancestor);
  for (const descendant of descendantsTowardRoot(archive, id)) path.add(descendant);
  for (const spouse of spousesOf(archive, id)) path.add(spouse.id);
  return path;
}

export function yearsLabel(person: Person): string {
  const birth = person.birth?.year;
  const death = person.death?.year;
  if (birth && death) return `${birth}–${death}`;
  if (birth) return `${birth}–`;
  if (death) return `–${death}`;
  return person.is_anchor ? "Archive" : "Dates unknown";
}
