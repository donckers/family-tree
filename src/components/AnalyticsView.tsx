import { useMemo } from "react";
import type { Archive, Person } from "../types";
import { centuryOf, occupationBucket } from "../lib/life";
import { HERITAGE_OPTIONS } from "../lib/search";

interface Props {
  archive: Archive;
  onFilter: (kind: "heritage" | "occupation" | "confidence" | "century", value: string) => void;
  onSelect: (id: string) => void;
}

function countBy(people: Person[], key: (person: Person) => string[]) {
  const map = new Map<string, Person[]>();
  for (const person of people) {
    for (const value of key(person)) {
      const list = map.get(value) ?? [];
      list.push(person);
      map.set(value, list);
    }
  }
  return [...map.entries()].sort((a, b) => b[1].length - a[1].length);
}

export function AnalyticsView({ archive, onFilter, onSelect }: Props) {
  const people = archive.people.people.filter((person) => !person.is_anchor);
  const heritage = useMemo(() => countBy(people, (person) => person.heritage), [people]);
  const occupations = useMemo(
    () => countBy(people, (person) => person.occupations.map((job) => occupationBucket(job.detail || ""))),
    [people],
  );
  const confidence = useMemo(() => countBy(people, (person) => [person.confidence_tag]), [people]);
  const centuries = useMemo(() => countBy(people, (person) => [centuryOf(person)]), [people]);
  const military = people.filter((person) => person.military.length);

  const max = (rows: [string, Person[]][]) => Math.max(1, ...rows.map((row) => row[1].length));

  return (
    <div className="page">
      <div className="hero">
        <h1>Heritage & life analytics</h1>
        <p className="muted">Click any bar to filter the archive or jump to the matching ancestors.</p>
      </div>
      <div className="analytics-grid">
        <section className="stat-card">
          <h2>Geographic origins</h2>
          {heritage.map(([key, rows]) => (
            <div key={key} className="bar-row" onClick={() => onFilter("heritage", key)}>
              <span>{HERITAGE_OPTIONS.find((item) => item.id === key)?.label ?? key}</span>
              <div className="bar-track"><div className="bar-fill" style={{ width: `${(rows.length / max(heritage)) * 100}%` }} /></div>
              <span className="mono">{rows.length}</span>
            </div>
          ))}
        </section>
        <section className="stat-card">
          <h2>Occupations & trades</h2>
          {occupations.map(([key, rows]) => (
            <div key={key} className="bar-row" onClick={() => onFilter("occupation", key)}>
              <span>{key}</span>
              <div className="bar-track"><div className="bar-fill stover" style={{ width: `${(rows.length / max(occupations)) * 100}%` }} /></div>
              <span className="mono">{rows.length}</span>
            </div>
          ))}
        </section>
        <section className="stat-card">
          <h2>Verification confidence</h2>
          {confidence.map(([key, rows]) => (
            <div key={key} className="bar-row" onClick={() => onFilter("confidence", key)}>
              <span>{key}</span>
              <div className="bar-track"><div className="bar-fill" style={{ width: `${(rows.length / max(confidence)) * 100}%` }} /></div>
              <span className="mono">{rows.length}</span>
            </div>
          ))}
        </section>
        <section className="stat-card">
          <h2>Lifespans by century</h2>
          {centuries.map(([key, rows]) => (
            <div key={key} className="bar-row" onClick={() => onFilter("century", key)}>
              <span>{key}</span>
              <div className="bar-track"><div className="bar-fill stover" style={{ width: `${(rows.length / max(centuries)) * 100}%` }} /></div>
              <span className="mono">{rows.length}</span>
            </div>
          ))}
        </section>
      </div>
      <section className="stat-card" style={{ marginTop: 16 }}>
        <h2>Military service</h2>
        <div className="alive-grid">
          {military.map((person) => (
            <button key={person.id} className="rel-btn" onClick={() => onSelect(person.id)}>
              {person.name}
              <div className="muted">{person.military[0]?.detail}</div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
