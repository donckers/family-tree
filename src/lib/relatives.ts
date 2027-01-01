import type { Archive, NonTreePerson, Person } from "../types";

export function relativesForPerson(archive: Archive, person: Person): NonTreePerson[] {
  if (!person.gedcom_id) return [];
  return archive.pruned.non_tree_spouses.filter((relative) => relative.related_to === person.gedcom_id);
}

export function hostForRelative(archive: Archive, relative: NonTreePerson): Person | null {
  if (!relative.related_to) return null;
  return archive.people.people.find((person) => person.gedcom_id === relative.related_to) ?? null;
}

export function relativeHaystack(relative: NonTreePerson): string {
  return [
    relative.name,
    relative.relationship,
    relative.birth,
    relative.death,
    relative.marriage,
    relative.burial,
    relative.occupation,
    relative.notes,
    ...(relative.parents ?? []),
    ...(relative.sources ?? []),
    ...(relative.conflicts ?? []).map((item) => [item.field, item.assessment, item.claim].filter(Boolean).join(" ")),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

export function relativeLifespan(relative: NonTreePerson): string {
  if (relative.birth && relative.death) return `${relative.birth} – ${relative.death}`;
  if (relative.birth) return `b. ${relative.birth}`;
  if (relative.death) return `d. ${relative.death}`;
  return "Vital dates not yet confirmed";
}
