export interface LineageStory {
  id: string;
  title: string;
  year: number;
  personId: string;
  summary: string;
  mapMode: "journey" | "dispersal" | "timelapse";
  href?: string;
  hrefLabel?: string;
}

export const LINEAGE_STORIES: LineageStory[] = [
  {
    id: "antwerp-1530",
    title: "1530 Antwerp: 13-generation Donckers chain",
    year: 1530,
    personId: "donckers-8192",
    summary: "Joannes (Jan) Doncker(s) and Magdalena Hockaert, both born ca. 1530 in Antwerp, open a 500-year paternal Donckers chain across 13 generations: Antwerp silk merchant and Imperial Chief Falconer, then Mechelen, Waasland, and Chicago. They married 18 Aug 1551. The couple is the historical pair on the 1591 Abraham de Rijckere portrait diptych in Sint-Jacobskerk (KIK-IRPA BALaT #61414). The 1425/1450 Olivier T'Serroloffs heraldic graft is pruned.",
    mapMode: "journey",
    href: "https://balat.kikirpa.be/en/object/61414/",
    hrefLabel: "1591 Sint-Jacobskerk portrait diptych (KIK-IRPA BALaT #61414)",
  },
  {
    id: "lokeren-1587",
    title: "1587 Lokeren de Roover roots",
    year: 1587,
    personId: "donckers-2112",
    summary: "Jan de Roover, born in Lokeren in the Spanish Netherlands, is the deepest verified de Roover ancestor on the Donckers line.",
    mapMode: "dispersal",
  },
  {
    id: "mechelen-1704",
    title: "1704 Mechelen physician",
    year: 1704,
    personId: "donckers-256",
    summary: "Joannes Franciscus Donckers, a physician born in Malines (Mechelen) and confirmed at 85%, links the Antwerp–Mechelen Donckers household to later Melsbroek, Beveren, and Waasland lives. His wife Anna Maria De Doncker is confirmed at 80%.",
    mapMode: "journey",
  },
  {
    id: "stover-1720",
    title: "1720 Oley Township Stover roots",
    year: 1720,
    personId: "stover-256",
    summary: "Abraham Stover and Sarah Fulmer of Oley Township, Berks County, Pennsylvania, open the direct paternal Stover line that later moved through Botetourt County, Virginia, and Hunting Creek, Wilkes County, North Carolina, into White and Gilmer Counties, Georgia. The Jacob Stover and Sarah Boone (Daniel Boone's aunt) famous-person attachment is pruned.",
    mapMode: "journey",
  },
  {
    id: "holden-1742",
    title: "Holden, Bearden, and Johnson lines",
    year: 1742,
    personId: "stover-144",
    summary: "Richard Holden Sr. and Jane B. Langston replace the pruned Richard Estill Oldham conflation. Lydia (Bearden) Holden, 92% [Confirmed], married Rev. John William Holden on 20 Dec 1841 in Gilmer County, Georgia. Uriah B. Holden, Thomas Bearden, Rice Hulsey, Amos Johnson, and Elizabeth Ann “Betty” Jones extend the north Georgia mountain families.",
    mapMode: "journey",
  },
  {
    id: "stiles-1776",
    title: "Revolutionary War patriot Sgt. John Stiles Sr.",
    year: 1776,
    personId: "stover-172",
    summary: "DAR Patriot Ancestor #A204398 enlisted 4 Mar 1776 in Savannah, GA, served as sergeant in the Continental Georgia Battalion, and later lived in the North Carolina mountains.",
    mapMode: "journey",
  },
  {
    id: "stover-patriot-1776",
    title: "Revolutionary War patriot Jeremiah Jacob Stover Sr.",
    year: 1776,
    personId: "stover-128",
    summary: "NSSAR Patriot Ancestor #351359 is confirmed for Patriotic Service in Virginia. The 1785 Botetourt tax list, 1807 Wilkes County will, and Old Hunting Creek Cemetery burial at Wilkesboro, NC support the 88% [Confirmed] identification.",
    mapMode: "journey",
  },
  {
    id: "mcconnell-1720",
    title: "McConnell line back to 1720 Pennsylvania",
    year: 1720,
    personId: "stover-696",
    summary: "William McConnell and Nancy Jane Coles extend the McConnell line to Chartier's Landing, Cumberland County, and Somerset, Pennsylvania. Philip McConnell and Sarah McClelland married 18 Feb 1763 in Rowan County, NC.",
    mapMode: "journey",
  },
  {
    id: "odessa-1819",
    title: "1819–1820 German origin villages to Güldendorf",
    year: 1819,
    personId: "stover-48",
    summary: "Four origin villages are confirmed with 1700s Baden/Württemberg pioneer context: Quenzer from Hoffenheim, Klingmann from Gauangelloch, Wolfer from Bonlanden, and Hepperle from Oberstenfeld, then Güldendorf near Odessa and the Dakotas.",
    mapMode: "timelapse",
  },
  {
    id: "macon-1837",
    title: "1837 Macon County NC deed",
    year: 1837,
    personId: "stover-174",
    summary: "William Philip McConnell Sr. and Rachel (Adams) McConnell are confirmed at 95% and 90%. The 1837 Macon County deed names heirs including Kesiah (McConnell) Stiles; Rachel later appears in Cherokee County, NC.",
    mapMode: "journey",
  },
  {
    id: "clore-gen4",
    title: "Stover Generation 4 completed: Clore and Cloer",
    year: 1849,
    personId: "stover-23",
    summary: "Sarah Louise “Louisa” (Matthews) Clore, 65% [Likely], is the first wife of Elijah Berton Clore and closes the last Stover Generation 4 slot. Humphrey Posey Cloer and Elizabeth (McGaughey) Cloer, both 75% [Likely], married 29 Apr 1849 in Macon County, North Carolina, after Humphrey’s Haywood County origins.",
    mapMode: "journey",
  },
  {
    id: "overland-1862",
    title: "1862 Horton D. Haight Overland Trail",
    year: 1862,
    personId: "stover-58",
    summary: "William Pearce of Limehouse, London, crossed with his parents Edward Pearce and Elizabeth Bennett in the Horton D. Haight Company (10 Aug–19 Oct 1862; Deseret News 24 Sep 1862). Margaret Jenkins of Llangynwyd, South Wales, married William in Ogden on 24 Dec 1863. This is the second confirmed pioneer company, alongside the 1865 Henson Walker Company.",
    mapMode: "journey",
  },
  {
    id: "overland-1865",
    title: "1865 Henson Walker Overland Trail",
    year: 1865,
    personId: "stover-114",
    summary: "Thomas Biddle married Harriet Westley in Wednesbury in 1832. FamilySearch LZF6-89X retains William Biddle and Mary Kendall as his parents; the Mary Arnold noble-graft pedigree is rejected. The 20 Sep 1865 Deseret News roster places the family in Capt. Henson Walker’s Company from Wyoming, Otoe Co., NE to Salt Lake City. Together with the 1862 Horton D. Haight Company, two Overland Trail pioneer companies are now confirmed.",
    mapMode: "journey",
  },
  {
    id: "omaha-1914",
    title: "Carlentini to Omaha Little Italy",
    year: 1914,
    personId: "donckers-10",
    summary: "Rosario Sebastiano Nigro and the Finocchiaro–Innao household, including the 1914 Omaha arrival, anchor the Sicilian Little Italy line.",
    mapMode: "journey",
  },
  {
    id: "gallagher-chicago",
    title: "Gallagher and Brown households in Chicago",
    year: 1946,
    personId: "donckers-14",
    summary: "Thomas Joseph Gallagher and Rosina (Gallagher) Brown are confirmed through the 2012 Chicago obituary of Sr. Mary Gallagher, R.S.M.",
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
