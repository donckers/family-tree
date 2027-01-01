import type {
  Archive,
  LineagesDoc,
  LocationsDoc,
  MediaManifest,
  MigrationsDoc,
  PeopleDoc,
  Person,
  PersonPath,
  PrunedDoc,
  TimelineDoc,
} from "../types";
import { resolveMedia } from "./media";

async function loadJson<T>(file: string): Promise<T> {
  const url = `${import.meta.env.BASE_URL}data/${file}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Could not load ${url} (${response.status})`);
  }
  return (await response.json()) as T;
}

export async function loadArchive(): Promise<Archive> {
  const [people, lineages, timeline, pruned, locations, migrations, media] = await Promise.all([
    loadJson<PeopleDoc>("people.json"),
    loadJson<LineagesDoc>("lineages.json"),
    loadJson<TimelineDoc>("timeline.json"),
    loadJson<PrunedDoc>("pruned-branches.json"),
    loadJson<LocationsDoc>("locations.json"),
    loadJson<MigrationsDoc>("migrations.json"),
    loadJson<MediaManifest>("media-manifest.json"),
  ]);

  const living = people.people.filter(
    (person) => person.living_status !== "deceased" && person.living_status !== "anchor",
  );
  if (living.length) {
    throw new Error("Archive contains non-public living records.");
  }
  const livingSiblings = people.people.flatMap((person) =>
    (person.siblings ?? []).filter((sibling) => sibling.living_status !== "deceased"),
  );
  if (livingSiblings.length) {
    throw new Error("Archive contains non-public living sibling records.");
  }
  const livingRelatives = pruned.non_tree_spouses.filter(
    (relative) => relative.living_status !== "deceased" || !relative.death,
  );
  if (livingRelatives.length) {
    throw new Error("Archive contains non-public living or undated extended-relative records.");
  }

  const byId = new Map<string, Person>(people.people.map((person) => [person.id, person]));
  const pathById = new Map<string, PersonPath>(migrations.people.map((row) => [row.person_id, row]));
  const { mediaById, mediaByPerson } = resolveMedia(media, people.people);
  const gedcomIds = new Set(people.people.map((person) => person.gedcom_id).filter(Boolean));
  const unresolved = media.assets.flatMap((asset) => asset.person_ids.filter((gedcomId) => !gedcomIds.has(gedcomId)));
  if (unresolved.length) {
    throw new Error("Media manifest links unknown ancestors.");
  }
  return { people, lineages, timeline, pruned, locations, migrations, media, mediaById, mediaByPerson, byId, pathById };
}
