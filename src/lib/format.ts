import type { Person } from "../types";

export function lifespanText(person: Person): string {
  const birth = person.birth?.display;
  const death = person.death?.display;
  if (birth && death) return `${birth} – ${death}`;
  if (birth) return `b. ${birth}`;
  if (death) return `d. ${death}`;
  return person.vital_summary || "Vital dates not yet confirmed";
}

export function placeLine(person: Person): string {
  return [person.birth_place, person.death_place].filter(Boolean).join(" → ") || person.burial_place || "";
}

export function isExternal(url: string): boolean {
  return /^https?:\/\//i.test(url);
}
