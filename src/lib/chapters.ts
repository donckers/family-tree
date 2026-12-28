import type { Archive, Person, ResolvedMedia } from "../types";
import { ancestorsOfArchive } from "./metrics";

export type ChapterTarget = "dossier" | "atlas" | "gallery";

export interface StoryChapter {
  id: string;
  year: number;
  title: string;
  summary: string;
  era: string;
  branch: string;
  personId: string | null;
  mediaIds: string[];
  placeHint: string | null;
  target: ChapterTarget;
}

function mediaForPeople(archive: Archive, people: Person[]): ResolvedMedia[] {
  const seen = new Set<string>();
  const assets: ResolvedMedia[] = [];
  for (const person of people) {
    for (const asset of archive.mediaByPerson.get(person.id) ?? []) {
      if (seen.has(asset.id)) continue;
      seen.add(asset.id);
      assets.push(asset);
    }
  }
  return assets;
}

function pickTarget(assets: ResolvedMedia[], person: Person | null): ChapterTarget {
  if (assets.some((asset) => asset.category === "portrait" || asset.category === "photo" || asset.category === "monument")) {
    return "gallery";
  }
  if (person && (person.birth_place || person.death_place)) return "atlas";
  return "dossier";
}

function earliestPerson(people: Person[]): Person | null {
  return [...people].sort((a, b) => (a.birth?.year ?? 9999) - (b.birth?.year ?? 9999) || a.generation - b.generation)[0] ?? null;
}

export function buildChapters(archive: Archive): StoryChapter[] {
  const chapters: StoryChapter[] = [];
  const used = new Set<string>();

  for (const event of archive.timeline.events) {
    const people = event.people
      .map((id) => archive.byId.get(id))
      .filter((person): person is Person => Boolean(person && !person.is_anchor));
    const focus = earliestPerson(people);
    const assets = mediaForPeople(archive, people);
    chapters.push({
      id: event.id,
      year: event.year,
      title: event.title,
      summary: event.summary,
      era: event.era,
      branch: focus?.branch ?? "both",
      personId: focus?.id ?? null,
      mediaIds: assets.map((asset) => asset.id),
      placeHint: focus?.birth_place ?? focus?.death_place ?? null,
      target: pickTarget(assets, focus),
    });
    used.add(event.id);
  }

  for (const lineage of archive.lineages.heritage_lineages) {
    const people = ancestorsOfArchive(archive).filter((person) => person.heritage.includes(lineage.people_heritage));
    const focus = earliestPerson(people);
    const assets = mediaForPeople(archive, people).slice(0, 6);
    const id = `lineage-${lineage.id}`;
    if (used.has(id)) continue;
    chapters.push({
      id,
      year: lineage.years[0],
      title: lineage.name,
      summary: lineage.summary,
      era: archive.timeline.eras.find((era) => lineage.years[0] >= era.start && lineage.years[0] <= era.end)?.label ?? lineage.name,
      branch: lineage.branch,
      personId: focus?.id ?? null,
      mediaIds: assets.map((asset) => asset.id),
      placeHint: lineage.path[0] ?? focus?.birth_place ?? null,
      target: "atlas",
    });
  }

  for (const asset of archive.mediaById.values()) {
    if (asset.category !== "portrait" && asset.category !== "photo" && asset.category !== "monument") continue;
    const focus = asset.people[0] ?? null;
    const yearMatch = asset.date_label.match(/\b(1[4-9]\d{2}|20\d{2})\b/);
    const year = yearMatch
      ? Number(yearMatch[1])
      : focus?.death?.year ?? focus?.birth?.year ?? archive.timeline.span.end;
    const already = chapters.some((chapter) => chapter.mediaIds.includes(asset.id) && chapter.target === "gallery");
    if (already) continue;
    chapters.push({
      id: `media-${asset.id}`,
      year,
      title: asset.title,
      summary: asset.caption,
      era: archive.timeline.eras.find((era) => year >= era.start && year <= era.end)?.label ?? asset.date_label,
      branch: asset.branch,
      personId: focus?.id ?? null,
      mediaIds: [asset.id],
      placeHint: focus?.birth_place ?? null,
      target: "gallery",
    });
  }

  return chapters.sort((a, b) => a.year - b.year || a.title.localeCompare(b.title));
}

export interface RiverStop {
  generation: number;
  year: number | null;
  place: string;
  count: number;
}

export function riverStops(archive: Archive, branch: "donckers" | "stover"): RiverStop[] {
  const people = ancestorsOfArchive(archive).filter((person) => person.branch === branch);
  const generations = [...new Set(people.map((person) => person.generation))].sort((a, b) => b - a);
  return generations.map((generation) => {
    const cohort = people.filter((person) => person.generation === generation);
    const places = new Map<string, number>();
    const years: number[] = [];
    for (const person of cohort) {
      const place = person.birth_place || person.death_place;
      if (place) places.set(place, (places.get(place) ?? 0) + 1);
      if (person.birth?.year) years.push(person.birth.year);
    }
    const place = [...places.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] ?? "Place unrecorded";
    return {
      generation,
      year: years.length ? Math.min(...years) : null,
      place,
      count: cohort.length,
    };
  });
}
