import type { Archive, LineagesDoc, PeopleDoc, Person, PrunedDoc, TimelineDoc } from "../types";

async function loadJson<T>(file: string): Promise<T> {
  const url = `${import.meta.env.BASE_URL}data/${file}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Could not load ${url} (${response.status})`);
  }
  return (await response.json()) as T;
}

export async function loadArchive(): Promise<Archive> {
  const [people, lineages, timeline, pruned] = await Promise.all([
    loadJson<PeopleDoc>("people.json"),
    loadJson<LineagesDoc>("lineages.json"),
    loadJson<TimelineDoc>("timeline.json"),
    loadJson<PrunedDoc>("pruned-branches.json"),
  ]);

  const living = people.people.filter(
    (person) => person.living_status !== "deceased" && person.living_status !== "anchor",
  );
  if (living.length) {
    throw new Error("Archive contains non-public living records.");
  }

  const byId = new Map<string, Person>(people.people.map((person) => [person.id, person]));
  return { people, lineages, timeline, pruned, byId };
}
