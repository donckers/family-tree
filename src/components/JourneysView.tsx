import type { Archive } from "../types";

interface Props {
  archive: Archive;
  onHeritage: (heritage: string) => void;
}

export function JourneysView({ archive, onHeritage }: Props) {
  return (
    <div className="page">
      <div className="hero">
        <h1>Heritage journeys</h1>
        <p className="muted">Named migration paths reconstructed from the verified records, including the Generation 17 Donckers chain from Lokeren and Eksaarde to Chicago, Jamestown and colonial Virginia, the Swiss and Württemberg routes into the Black Sea colonies, the 1862 Horton D. Haight Company, and the 1865 Henson Walker Company. Open a journey to filter the archive to that line.</p>
      </div>
      <div className="journey-grid">
        {archive.lineages.heritage_lineages.map((journey) => (
          <article className="journey-card" key={journey.id}>
            <div className="muted">{journey.years[0]}–{journey.years[1]} · {journey.branch}</div>
            <h3 style={{ fontFamily: "var(--serif)" }}>{journey.name}</h3>
            <p>{journey.summary}</p>
            <div className="path-pills">
              {journey.path.map((stop, index) => (
                <span key={stop}>{index + 1}. {stop}</span>
              ))}
            </div>
            <button className="ghost" style={{ marginTop: 12 }} onClick={() => onHeritage(journey.people_heritage)}>
              Show these ancestors
            </button>
          </article>
        ))}
      </div>
    </div>
  );
}
