import type { Filters, NonTreePerson, Person } from "../types";
import { relativeHaystack } from "./relatives";

function haystack(person: Person, extra: string[] = []): string {
  return [
    person.name,
    person.birth_place,
    person.death_place,
    person.burial_place,
    person.vital_summary,
    person.confidence_rationale,
    person.heritage.join(" "),
    ...person.occupations.map((item) => item.detail || ""),
    ...person.stories.map((item) => [item.title, item.text, item.detail].filter(Boolean).join(" ")),
    ...person.verified_facts.map((item) => item.claim || ""),
    ...person.citations.map((item) => `${item.label} ${item.url}`),
    ...person.military.map((item) => item.detail || ""),
    ...person.historical_links.map((item) => item.detail || ""),
    ...(person.siblings ?? []).flatMap((sibling) => [sibling.name, sibling.relation || "", sibling.note || ""]),
    ...(person.notes || []),
    ...extra,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

function fuzzyScore(query: string, text: string): number {
  if (!query) return 1;
  if (text.includes(query)) return 100 - Math.min(40, text.indexOf(query));
  const tokens = query.split(/\s+/).filter(Boolean);
  if (tokens.length && tokens.every((token) => text.includes(token))) return 70;
  if (query.length < 4) return 0;
  let qi = 0;
  for (let i = 0; i < text.length && qi < query.length; i += 1) {
    if (text[i] === query[qi]) qi += 1;
  }
  return qi === query.length ? 20 : 0;
}

export function searchArchive(
  people: Person[],
  places: { id: string; label: string; country: string; region: string }[],
  query: string,
  relatives: NonTreePerson[] = [],
): {
  people: Person[];
  places: { id: string; label: string; country: string; region: string }[];
  relatives: NonTreePerson[];
  peopleScores: Map<string, number>;
  relativeScores: Map<string, number>;
} {
  const q = query.trim().toLowerCase();
  const relativesByHost = new Map<string, string[]>();
  for (const relative of relatives) {
    if (!relative.related_to) continue;
    const bucket = relativesByHost.get(relative.related_to) ?? [];
    bucket.push(relative.name, relative.relationship);
    relativesByHost.set(relative.related_to, bucket);
  }
  const rankedPeopleRows = people
    .filter((person) => !person.is_anchor)
    .map((person) => ({
      person,
      score: fuzzyScore(q, haystack(person, person.gedcom_id ? relativesByHost.get(person.gedcom_id) ?? [] : [])),
    }))
    .filter((row) => (q ? row.score > 0 : true))
    .sort((a, b) => b.score - a.score || a.person.name.localeCompare(b.person.name));
  const rankedPlaces = places
    .map((place) => ({
      place,
      score: fuzzyScore(q, `${place.label} ${place.country} ${place.region}`.toLowerCase()),
    }))
    .filter((row) => (q ? row.score > 0 : true))
    .sort((a, b) => b.score - a.score || a.place.label.localeCompare(b.place.label))
    .map((row) => row.place);
  const rankedRelativeRows = relatives
    .map((relative) => ({ relative, score: fuzzyScore(q, relativeHaystack(relative)) }))
    .filter((row) => (q ? row.score > 0 : false))
    .sort((a, b) => b.score - a.score || a.relative.name.localeCompare(b.relative.name));
  return {
    people: rankedPeopleRows.map((row) => row.person),
    places: rankedPlaces,
    relatives: rankedRelativeRows.map((row) => row.relative),
    peopleScores: new Map(rankedPeopleRows.map((row) => [row.person.id, row.score])),
    relativeScores: new Map(rankedRelativeRows.map((row) => [`${row.relative.name}-${row.relative.death}`, row.score])),
  };
}

export function searchPeople(people: Person[], query: string, filters: Filters): Person[] {
  const q = query.trim().toLowerCase();
  return people
    .filter((person) => {
      if (person.is_anchor && q.length === 0 && filters.branch === "all") return false;
      if (filters.branch !== "all" && person.branch !== filters.branch && person.branch !== "both") {
        return false;
      }
      if (filters.generation !== "all" && person.generation !== filters.generation) return false;
      if (filters.confidence !== "all" && person.confidence_tag !== filters.confidence) return false;
      if (filters.heritage !== "all" && !person.heritage.includes(filters.heritage)) return false;
      return true;
    })
    .map((person) => ({ person, score: fuzzyScore(q, haystack(person)) }))
    .filter((row) => row.score > 0)
    .sort((a, b) => b.score - a.score || a.person.name.localeCompare(b.person.name))
    .map((row) => row.person);
}

export const HERITAGE_OPTIONS = [
  { id: "all", label: "All heritage lines" },
  { id: "flanders", label: "Belgian Flanders" },
  { id: "appalachia", label: "Appalachian & Revolution" },
  { id: "german-russian", label: "German-Russian" },
  { id: "overland", label: "Overland Trail / Biddle & Pearce" },
  { id: "sicily", label: "Sicily & Omaha" },
  { id: "scotland-ireland", label: "Scotland, Ireland & Toronto" },
  { id: "german-midwest", label: "German Midwest" },
];
