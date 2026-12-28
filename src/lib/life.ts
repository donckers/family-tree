import type { Archive, Person } from "../types";

export function lifespanBounds(person: Person, archive: Archive): { start: number; end: number } | null {
  const span = archive.timeline.lifespans.find((row) => row.person_id === person.id);
  if (span) return { start: span.start, end: span.end };
  const birth = person.birth?.year;
  const death = person.death?.year;
  if (birth && death) return { start: birth, end: death };
  if (birth) return { start: birth, end: Math.min(birth + 78, archive.timeline.span.end) };
  if (death) return { start: Math.max(death - 72, archive.timeline.span.start), end: death };
  return null;
}

export function aliveInYear(archive: Archive, year: number): { person: Person; age: number | null }[] {
  return archive.people.people
    .filter((person) => !person.is_anchor)
    .map((person) => {
      const bounds = lifespanBounds(person, archive);
      if (!bounds || year < bounds.start || year > bounds.end) return null;
      const age = person.birth?.year ? year - person.birth.year : null;
      return { person, age };
    })
    .filter((row): row is { person: Person; age: number | null } => Boolean(row))
    .sort((a, b) => a.person.generation - b.person.generation || a.person.name.localeCompare(b.person.name));
}

export function eventsInYear(archive: Archive, year: number) {
  return archive.timeline.events.filter((event) => year >= event.year && year <= event.end_year);
}

export function occupationBucket(detail: string): string {
  const text = detail.toLowerCase();
  if (text.includes("médecin") || text.includes("physician")) return "Physician";
  if (text.includes("silk") || text.includes("zijdelaken") || text.includes("falconer") || text.includes("valkenier")) return "Merchant / falconer";
  if (text.includes("innkeeper") || text.includes("aubergiste")) return "Innkeeper";
  if (text.includes("clog") || text.includes("blokmaker")) return "Clog maker";
  if (text.includes("lace") || text.includes("kant")) return "Lacemaker";
  if (text.includes("weav") || text.includes("wever")) return "Weaver";
  if (text.includes("garden") || text.includes("hovenier")) return "Gardener";
  if (text.includes("ore dock")) return "Ore-dock worker";
  if (text.includes("minister") || text.includes("preacher") || text.includes("rev")) return "Minister";
  if (text.includes("farm") || text.includes("landbouw") || text.includes("cultivateur")) return "Farmer";
  if (text.includes("carpenter") || text.includes("charpentier")) return "Carpenter";
  if (text.includes("account")) return "Accountant";
  return "Other documented trade";
}

export function centuryOf(person: Person): string {
  const year = person.birth?.year ?? person.death?.year;
  if (!year) return "Undated";
  return `${Math.floor(year / 100) * 100}s`;
}
