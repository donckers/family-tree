import type {
  MediaAsset,
  MediaCategory,
  MediaGalleryFilter,
  MediaManifest,
  Person,
  ResolvedMedia,
} from "../types";

const CATEGORY_RANK: Record<MediaCategory, number> = {
  portrait: 0,
  photo: 1,
  monument: 2,
  family_arms: 3,
  civic_arms: 4,
};

export function mediaUrl(file: string): string {
  return `${import.meta.env.BASE_URL}media/${file}`;
}

export function isHeraldic(category: MediaCategory): boolean {
  return category === "family_arms" || category === "civic_arms";
}

export function galleryGroup(category: MediaCategory): MediaGalleryFilter {
  if (category === "family_arms") return "family_arms";
  if (category === "civic_arms") return "civic_arms";
  return "portraits";
}

export function categoryLabel(category: MediaCategory): string {
  switch (category) {
    case "portrait":
      return "Portrait";
    case "photo":
      return "Photograph";
    case "monument":
      return "Monument";
    case "family_arms":
      return "Family coat of arms";
    case "civic_arms":
      return "Ancestral Town Arms (civic)";
  }
}

export function mediaPlaceLabel(asset: MediaAsset): string {
  if (asset.surname) return asset.surname;
  const match = asset.title.match(/of (?:the City of )?(.+?)(?:\s+[—–-]\s+|$)/i);
  if (match?.[1]) return match[1].replace(/\s+\(.*\)$/, "").trim();
  return "Ancestral town";
}

export function preferredMedia(assets: ResolvedMedia[]): ResolvedMedia | null {
  if (!assets.length) return null;
  return [...assets].sort((a, b) => CATEGORY_RANK[a.category] - CATEGORY_RANK[b.category] || b.confidence_score - a.confidence_score)[0];
}

export function resolveMedia(
  manifest: MediaManifest,
  people: Person[],
): { mediaById: Map<string, ResolvedMedia>; mediaByPerson: Map<string, ResolvedMedia[]> } {
  const byGedcom = new Map(people.filter((person) => person.gedcom_id).map((person) => [person.gedcom_id as string, person]));
  const mediaById = new Map<string, ResolvedMedia>();
  const mediaByPerson = new Map<string, ResolvedMedia[]>();

  for (const asset of manifest.assets) {
    const linked = asset.person_ids
      .map((gedcomId) => byGedcom.get(gedcomId))
      .filter((person): person is Person => Boolean(person));
    const resolved: ResolvedMedia = {
      ...asset,
      app_person_ids: linked.map((person) => person.id),
      people: linked,
    };
    mediaById.set(asset.id, resolved);
    for (const person of linked) {
      const list = mediaByPerson.get(person.id) ?? [];
      list.push(resolved);
      mediaByPerson.set(person.id, list);
    }
  }

  for (const [personId, list] of mediaByPerson) {
    mediaByPerson.set(
      personId,
      [...list].sort((a, b) => CATEGORY_RANK[a.category] - CATEGORY_RANK[b.category] || a.title.localeCompare(b.title)),
    );
  }

  return { mediaById, mediaByPerson };
}
