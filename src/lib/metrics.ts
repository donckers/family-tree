import type { Archive, Person } from "../types";

export interface ArchiveMetrics {
  ancestors: number;
  donckers: number;
  stover: number;
  generations: number;
  maxGenerationDonckers: number;
  maxGenerationStover: number;
  places: number;
  countries: number;
  portraits: number;
  photos: number;
  monuments: number;
  arms: number;
  media: number;
  siblings: number;
  siblingHosts: number;
  yearStart: number;
  yearEnd: number;
}

export function ancestorsOfArchive(archive: Archive): Person[] {
  return archive.people.people.filter((person) => !person.is_anchor);
}

export function yearRange(archive: Archive): { start: number; end: number } {
  const years: number[] = [];
  for (const person of ancestorsOfArchive(archive)) {
    if (person.birth?.year) years.push(person.birth.year);
    if (person.death?.year) years.push(person.death.year);
    if (person.marriage?.year) years.push(person.marriage.year);
  }
  for (const span of archive.timeline.lifespans) {
    years.push(span.start, span.end);
  }
  if (!years.length) return { start: archive.timeline.span.start, end: archive.timeline.span.end };
  return { start: Math.min(...years), end: Math.max(...years) };
}

export function computeMetrics(archive: Archive): ArchiveMetrics {
  const ancestors = ancestorsOfArchive(archive);
  const range = yearRange(archive);
  const countries = new Set(archive.locations.places.map((place) => place.country).filter(Boolean));
  const siblings = ancestors.flatMap((person) => person.siblings ?? []);
  const media = [...archive.mediaById.values()];
  return {
    ancestors: ancestors.length,
    donckers: ancestors.filter((person) => person.branch === "donckers").length,
    stover: ancestors.filter((person) => person.branch === "stover").length,
    generations: Math.max(0, ...ancestors.map((person) => person.generation)),
    maxGenerationDonckers: Math.max(0, ...ancestors.filter((person) => person.branch === "donckers").map((person) => person.generation)),
    maxGenerationStover: Math.max(0, ...ancestors.filter((person) => person.branch === "stover").map((person) => person.generation)),
    places: archive.locations.places.length,
    countries: countries.size,
    portraits: media.filter((asset) => asset.category === "portrait" || asset.category === "photo").length,
    photos: media.filter((asset) => asset.category === "photo").length,
    monuments: media.filter((asset) => asset.category === "monument").length,
    arms: media.filter((asset) => asset.category === "family_arms" || asset.category === "civic_arms").length,
    media: media.length,
    siblings: siblings.length,
    siblingHosts: ancestors.filter((person) => (person.siblings ?? []).length > 0).length,
    yearStart: range.start,
    yearEnd: range.end,
  };
}

export function heritageLabel(archive: Archive, id: string): string {
  return archive.lineages.heritage_lineages.find((lineage) => lineage.id === id)?.name ?? id.replace(/-/g, " ");
}
