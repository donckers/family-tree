export interface LineageStory {
  id: string;
  title: string;
  year: number;
  personId: string;
  summary: string;
  mapMode: "journey" | "dispersal" | "timelapse";
}

export const LINEAGE_STORIES: LineageStory[] = [
  {
    id: "lokeren-1587",
    title: "1587 Lokeren roots",
    year: 1587,
    personId: "donckers-2112",
    summary: "Jan de Roover, born in Lokeren in the Spanish Netherlands, is the deepest verified root on the Donckers line.",
    mapMode: "dispersal",
  },
  {
    id: "mechelen-1704",
    title: "1704 Mechelen physician",
    year: 1704,
    personId: "donckers-256",
    summary: "Joannes Franciscus Donckers, a physician born in Malines (Mechelen), links the urban medical household to later Beveren and Melsbroek lives.",
    mapMode: "journey",
  },
  {
    id: "stiles-1776",
    title: "Revolutionary War patriot John Stiles Sr.",
    year: 1776,
    personId: "stover-172",
    summary: "DAR Patriot Ancestor #A204398 served in the Georgia Militia and Continental Army, then lived into the North Carolina mountains.",
    mapMode: "journey",
  },
  {
    id: "odessa-1817",
    title: "1817 Ulm to Odessa migration",
    year: 1817,
    personId: "stover-48",
    summary: "Black Sea German colonists, including the Quenzer household at Güldendorf, carried a Württemberg origin toward Odessa and later the Dakotas.",
    mapMode: "timelapse",
  },
  {
    id: "macon-1837",
    title: "1837 Macon County NC deed",
    year: 1837,
    personId: "stover-174",
    summary: "William McConnell’s Macon County deed names heirs including Kesiah (McConnell) Stiles and anchors the Appalachian line.",
    mapMode: "journey",
  },
  {
    id: "overland-1865",
    title: "1865 Overland Trail",
    year: 1865,
    personId: "stover-114",
    summary: "Thomas Biddle of Walsall died crossing the American Plains; the later Stone line appears in Ogden, Utah.",
    mapMode: "journey",
  },
  {
    id: "wwii",
    title: "WWII Purple Heart, Navy, and Marines",
    year: 1944,
    personId: "donckers-4",
    summary: "August Donckers (Army, Purple Heart), Francis Brown (Navy), and Milton Quenzer (Marines) served in the Second World War.",
    mapMode: "timelapse",
  },
];
