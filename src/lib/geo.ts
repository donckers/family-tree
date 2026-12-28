import { geoInterpolate, geoPath, type GeoProjection } from "d3-geo";
import type { Archive, LifeEvent, Person, Place } from "../types";
import { parentsOf } from "./graph";
import { personHasSurname } from "./names";

export interface MapArc {
  id: string;
  from: [number, number];
  to: [number, number];
  year: number | null;
  branch: string;
  personId: string;
  kind: "parent-child" | "birth-death" | "trace";
}

export interface PlaceCluster {
  place: Place;
  born: Person[];
  married: Person[];
  buried: Person[];
  died: Person[];
  people: Person[];
}

function birthEvent(archive: Archive, personId: string): LifeEvent | null {
  const events = archive.pathById.get(personId)?.events ?? [];
  return events.find((event) => event.kind === "born") ?? events[0] ?? null;
}

function deathEvent(archive: Archive, personId: string): LifeEvent | null {
  const events = archive.pathById.get(personId)?.events ?? [];
  return [...events].reverse().find((event) => event.kind === "died") ?? events[events.length - 1] ?? null;
}

export function greatCirclePath(
  projection: GeoProjection,
  from: [number, number],
  to: [number, number],
): string {
  const interpolate = geoInterpolate(from, to);
  const coordinates: [number, number][] = [];
  for (let t = 0; t <= 1.0001; t += 0.04) {
    coordinates.push(interpolate(Math.min(1, t)));
  }
  const line = { type: "LineString" as const, coordinates };
  return geoPath(projection)(line) ?? "";
}

export function matchesBranch(person: Person, branch: "all" | "donckers" | "stover"): boolean {
  if (branch === "all") return true;
  return person.branch === branch || person.branch === "both";
}

export function migrationArcs(
  archive: Archive,
  branch: "all" | "donckers" | "stover",
  surname: string,
  year: number,
): MapArc[] {
  const arcs: MapArc[] = [];
  for (const person of archive.people.people) {
    if (person.is_anchor || !matchesBranch(person, branch) || !personHasSurname(person, surname)) continue;
    const born = birthEvent(archive, person.id);
    const died = deathEvent(archive, person.id);
    if (born && died && (born.place_id !== died.place_id || born.lat !== died.lat || born.lng !== died.lng)) {
      const eventYear = died.year ?? person.death?.year ?? born.year;
      if (eventYear == null || eventYear <= year) {
        arcs.push({
          id: `bd-${person.id}`,
          from: [born.lng, born.lat],
          to: [died.lng, died.lat],
          year: eventYear,
          branch: person.branch,
          personId: person.id,
          kind: "birth-death",
        });
      }
    }
    for (const parent of parentsOf(archive, person.id)) {
      if (parent.is_anchor) continue;
      const parentBirth = birthEvent(archive, parent.id);
      if (!born || !parentBirth) continue;
      if (parentBirth.place_id === born.place_id) continue;
      const eventYear = born.year ?? person.birth?.year ?? null;
      if (eventYear != null && eventYear > year) continue;
      arcs.push({
        id: `pc-${parent.id}-${person.id}`,
        from: [parentBirth.lng, parentBirth.lat],
        to: [born.lng, born.lat],
        year: eventYear,
        branch: person.branch,
        personId: person.id,
        kind: "parent-child",
      });
    }
  }
  return arcs;
}

export function traceArcs(archive: Archive, personId: string): MapArc[] {
  const events = archive.pathById.get(personId)?.events ?? [];
  const person = archive.byId.get(personId);
  const arcs: MapArc[] = [];
  for (let i = 1; i < events.length; i += 1) {
    const prev = events[i - 1];
    const next = events[i];
    if (prev.place_id === next.place_id) continue;
    arcs.push({
      id: `trace-${personId}-${i}`,
      from: [prev.lng, prev.lat],
      to: [next.lng, next.lat],
      year: next.year,
      branch: person?.branch ?? "both",
      personId,
      kind: "trace",
    });
  }
  return arcs;
}

function placeForText(archive: Archive, text: string | null): Place | null {
  if (!text) return null;
  const needle = text.toLowerCase();
  return (
    archive.locations.places.find((place) => needle.includes(place.label.toLowerCase()) || place.label.toLowerCase().includes(needle)) ??
    archive.locations.places.find((place) => needle.includes(place.id.replace(/-/g, " "))) ??
    null
  );
}

export function buildPlaceClusters(
  archive: Archive,
  branch: "all" | "donckers" | "stover",
  surname: string,
  year: number,
): PlaceCluster[] {
  const byPlace = new Map<string, PlaceCluster>();
  const ensure = (place: Place): PlaceCluster => {
    const existing = byPlace.get(place.id);
    if (existing) return existing;
    const created: PlaceCluster = { place, born: [], married: [], buried: [], died: [], people: [] };
    byPlace.set(place.id, created);
    return created;
  };

  for (const person of archive.people.people) {
    if (person.is_anchor || !matchesBranch(person, branch) || !personHasSurname(person, surname)) continue;
    const birthYear = person.birth?.year ?? null;
    if (birthYear != null && birthYear > year) continue;
    const events = archive.pathById.get(person.id)?.events ?? [];
    const add = (placeId: string | undefined, bucket: keyof Omit<PlaceCluster, "place" | "people">) => {
      if (!placeId) return;
      const place = archive.locations.places.find((item) => item.id === placeId);
      if (!place) return;
      const cluster = ensure(place);
      if (!cluster[bucket].some((item) => item.id === person.id)) cluster[bucket].push(person);
      if (!cluster.people.some((item) => item.id === person.id)) cluster.people.push(person);
    };
    for (const event of events) {
      if (event.year != null && event.year > year) continue;
      if (event.kind === "born") add(event.place_id, "born");
      if (event.kind === "married") add(event.place_id, "married");
      if (event.kind === "died") add(event.place_id, "died");
    }
    const birthEventPlace = events.find((event) => event.kind === "born");
    if (birthEventPlace) add(birthEventPlace.place_id, "born");
    else add(placeForText(archive, person.birth_place)?.id, "born");
    const marriageEventPlace = events.find((event) => event.kind === "married");
    if (marriageEventPlace) add(marriageEventPlace.place_id, "married");
    else add(placeForText(archive, person.marriage_place)?.id, "married");
    add(placeForText(archive, person.burial_place)?.id, "buried");
  }

  return [...byPlace.values()].sort((a, b) => b.people.length - a.people.length || a.place.label.localeCompare(b.place.label));
}

export function mediaForPlace(archive: Archive, cluster: PlaceCluster) {
  const ids = new Set(cluster.people.map((person) => person.id));
  const label = cluster.place.label.toLowerCase();
  const town = cluster.place.label.split(",")[0]?.toLowerCase() ?? "";
  return [...archive.mediaById.values()].filter((asset) => {
    if (asset.app_person_ids.some((id) => ids.has(id))) return true;
    const blob = `${asset.title} ${asset.caption} ${asset.surname ?? ""}`.toLowerCase();
    return Boolean(town && blob.includes(town)) || blob.includes(label);
  });
}
