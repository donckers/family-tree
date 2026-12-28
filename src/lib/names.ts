import type { Person } from "../types";

const SUFFIXES = new Set(["sr", "sr.", "jr", "jr.", "ii", "iii", "iv"]);

export function surnamesOf(person: Person): string[] {
  const found = new Set<string>();
  const paren = [...person.name.matchAll(/\(([^)]+)\)/g)].map((match) => match[1]);
  for (const chunk of paren) {
    const token = chunk.replace(/["“”]/g, "").trim().split(/\s+/).pop();
    if (token && token.length > 1) found.add(token);
  }
  const tokens = person.name
    .replace(/\([^)]*\)/g, " ")
    .replace(/["“”]/g, "")
    .split(/\s+/)
    .filter(Boolean);
  while (tokens.length && SUFFIXES.has(tokens[tokens.length - 1].toLowerCase())) tokens.pop();
  const last = tokens[tokens.length - 1];
  if (last && last.length > 1) found.add(last);
  return [...found];
}

export function primarySurname(person: Person): string {
  return surnamesOf(person)[0] ?? person.name;
}

export function surnameIndex(people: Person[]): { surname: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const person of people) {
    if (person.is_anchor) continue;
    for (const surname of surnamesOf(person)) {
      counts.set(surname, (counts.get(surname) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .map(([surname, count]) => ({ surname, count }))
    .sort((a, b) => b.count - a.count || a.surname.localeCompare(b.surname));
}

export function personHasSurname(person: Person, surname: string): boolean {
  if (!surname || surname === "all") return true;
  const needle = surname.toLowerCase();
  return surnamesOf(person).some((item) => item.toLowerCase() === needle) || person.name.toLowerCase().includes(needle);
}
