export type Branch = "donckers" | "stover" | "both";
export type ViewId = "story" | "atlas" | "pedigree" | "fan" | "gallery" | "timeline";
export type MediaCategory = "portrait" | "photo" | "monument" | "family_arms" | "civic_arms";
export type MediaGalleryFilter = "portraits" | "family_arms" | "civic_arms";
export type MediaConfidence = "Confirmed" | "Likely";
export type MapMode = "journey" | "dispersal" | "timelapse";
export type FanColor = "branch" | "heritage" | "confidence" | "century";
export type LifeEventKind = "born" | "lived" | "married" | "traveled" | "worked" | "military" | "died";
export type ConfidenceTag = "[Confirmed]" | "[Likely]" | "[Unverified]";

export interface DateValue {
  year: number;
  month?: number | null;
  day?: number | null;
  iso?: string;
  display: string;
  precision?: string;
}

export interface Citation {
  url: string;
  label: string;
  kind: string;
}

export interface Sibling {
  name: string;
  born: string;
  died: string;
  living_status: string;
  confidence: string;
  sources: string[];
  note?: string;
  relation?: string;
}

export interface FactItem {
  claim?: string;
  detail?: string;
  title?: string;
  text?: string;
  field?: string;
  date?: string;
  confidence?: string;
  confidence_score?: number;
  sources?: string[];
  tree_value?: string;
  verified_value?: string;
  values?: Record<string, string>;
  assessment?: string;
}

export interface Person {
  id: string;
  gedcom_id: string | null;
  name: string;
  branch: Branch;
  ahnentafel: number | null;
  generation: number;
  living_status: string;
  sex: "male" | "female" | null;
  confidence_score: number;
  confidence_tag: ConfidenceTag;
  confidence_rationale: string | null;
  occupations: FactItem[];
  stories: FactItem[];
  corrections: FactItem[];
  conflicts: FactItem[];
  verified_facts: FactItem[];
  historical_links: FactItem[];
  military: FactItem[];
  missing_relatives: unknown[];
  siblings?: Sibling[];
  open_leads: string[];
  media_leads: { type?: string; url?: string; id?: string }[];
  burial: { place?: string; confidence?: string; sources?: string[] } | null;
  birth: DateValue | null;
  death: DateValue | null;
  marriage: DateValue | null;
  birth_place: string | null;
  death_place: string | null;
  marriage_place: string | null;
  burial_place: string | null;
  vital_summary: string | null;
  heritage: string[];
  citations: Citation[];
  notes?: string[];
  life_events?: { event?: string; date?: string; place?: string }[];
  is_anchor?: boolean;
}

export interface PeopleDoc {
  schema_version: string;
  privacy_note: string;
  scope: string;
  confidence_legend: Record<string, string>;
  counts: Record<string, number>;
  people: Person[];
}

export interface ParentChildEdge {
  id: string;
  parent: string;
  child: string;
  relation: string;
}

export interface SpouseEdge {
  id: string;
  a: string;
  b: string;
  marriage: DateValue | null;
}

export interface HeritageLineage {
  id: string;
  name: string;
  years: [number, number];
  branch: string;
  summary: string;
  path: string[];
  people_heritage: string;
}

export interface LineagesDoc {
  roots: { id: string; label: string; generation: number; branch?: string }[];
  parent_child: ParentChildEdge[];
  spouses: SpouseEdge[];
  heritage_lineages: HeritageLineage[];
}

export interface TimelineEvent {
  id: string;
  year: number;
  end_year: number;
  title: string;
  era: string;
  kind: string;
  summary: string;
  people: string[];
}

export interface Lifespan {
  person_id: string;
  name: string;
  branch: string;
  generation: number;
  start: number;
  end: number;
  estimated: boolean;
}

export interface TimelineDoc {
  span: { start: number; end: number };
  eras: { id: string; label: string; start: number; end: number }[];
  events: TimelineEvent[];
  milestones: {
    id: string;
    year: number;
    person_id: string;
    kind: string;
    title: string;
    place: string | null;
  }[];
  lifespans: Lifespan[];
  journeys: HeritageLineage[];
}

export interface NonTreePerson {
  name: string;
  relationship: string;
  related_to?: string;
  birth?: string;
  death?: string;
  marriage?: string;
  burial?: string;
  occupation?: string;
  parents?: string[];
  notes?: string;
  living_status?: string;
  confidence: string;
  confidence_score?: number;
  sources: string[];
  conflicts?: FactItem[];
}

export interface PrunedDoc {
  pruned_branches: {
    label: string;
    gedcom_ids: string[];
    branch: string;
    generations: string;
    confidence_score: number;
    reason: string;
    replaced_by: string;
    sources: string[];
  }[];
  non_tree_spouses: NonTreePerson[];
  confidence_legend: Record<string, string>;
}

export interface Place {
  id: string;
  label: string;
  lat: number;
  lng: number;
  country: string;
  region: string;
}

export interface LifeEvent {
  kind: LifeEventKind;
  year: number | null;
  place_id: string;
  label: string;
  lat: number;
  lng: number;
  detail: string;
  source_text: string;
}

export interface PersonPath {
  person_id: string;
  name: string;
  branch: string;
  generation: number;
  events: LifeEvent[];
}

export interface MigrationRoute {
  id: string;
  name: string;
  years: [number, number];
  branch: string;
  summary: string;
  stops: { label: string; place_id: string; lat: number; lng: number }[];
}

export interface LocationsDoc {
  places: Place[];
}

export interface MigrationsDoc {
  event_kinds: LifeEventKind[];
  people: PersonPath[];
  routes: MigrationRoute[];
}

export interface MediaIntegrity {
  bytes: number;
  width: number;
  height: number;
  format: string;
  sha256: string;
  integrity: string;
}

export interface MediaIdentification {
  position: string;
  name: string;
  confidence: MediaConfidence;
}

export interface MediaAsset {
  id: string;
  category: MediaCategory;
  file: string;
  title: string;
  caption: string;
  identifications?: MediaIdentification[];
  person_ids: string[];
  surname: string | null;
  branch: string;
  date_label: string;
  blazon: string | null;
  source_name: string;
  source_url: string;
  license: string;
  confidence: MediaConfidence;
  confidence_score: number;
  notes: string;
  integrity_check?: MediaIntegrity;
}

export interface MediaManifest {
  schema: string;
  generated: string;
  tree_source: string;
  privacy: string;
  category_legend: Record<string, string>;
  counts: Record<string, number>;
  assets: MediaAsset[];
  excluded_or_held?: { item: string; reason: string; person_ids?: string[] }[];
  gaps?: string[];
}

export interface ResolvedMedia extends MediaAsset {
  app_person_ids: string[];
  people: Person[];
}

export interface Archive {
  people: PeopleDoc;
  lineages: LineagesDoc;
  timeline: TimelineDoc;
  pruned: PrunedDoc;
  locations: LocationsDoc;
  migrations: MigrationsDoc;
  media: MediaManifest;
  mediaById: Map<string, ResolvedMedia>;
  mediaByPerson: Map<string, ResolvedMedia[]>;
  byId: Map<string, Person>;
  pathById: Map<string, PersonPath>;
}

export interface Filters {
  branch: "all" | "donckers" | "stover";
  generation: number | "all";
  confidence: "all" | ConfidenceTag;
  heritage: string;
}
