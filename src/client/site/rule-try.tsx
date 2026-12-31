"use client";
import { useId, useState } from "react";
import { day, long, num, percent, settle, show, sources, versionFor, versions } from "@/engine";
import type { State } from "@/engine";
import { firstYear, kidChoices, oneDeath, plain } from "./scene";

const who = (s: string) => s[0].toUpperCase() + s.slice(1);
/** One death, any date, worked out by the same engine as the product. */
export function RuleTry({ state }: { state: State }) {
  const [year, setYear] = useState(state === "SC" ? 1975 : 1960), [wife, setWife] = useState(true), [kids, setKids] = useState(3), [other, setOther] = useState(false), [kin, setKin] = useState(true), id = useId();
  const file = oneDeath(state, { year, wife, kids, other, kin });
  const s = settle(file), v = versionFor(state, day(`${year}-09-01`)), name = (x: string) => file.people.find((q) => q.id === x)!.name;
  return (
    <div className="try">
      <div className="try-ask"><div className="field"><label htmlFor={id}>He died on September 1, <b>{year}</b></label><input id={id} type="range" min={firstYear(state)} max={2026} value={year} onChange={(e) => setYear(+e.target.value)} /></div>
        <fieldset><legend>He left</legend><label className="tick"><input type="checkbox" checked={wife} onChange={(e) => setWife(e.target.checked)} />a wife</label><label className="tick"><input type="checkbox" checked={kin} onChange={(e) => setKin(e.target.checked)} />a mother and a sister</label></fieldset>
        <div className="field"><label htmlFor={`${id}k`}>Children</label><select id={`${id}k`} value={kids} onChange={(e) => setKids(+e.target.value)}>{kidChoices.map((n) => <option key={n}>{n}</option>)}</select></div>
        {wife && kids > 0 && <label className="tick"><input type="checkbox" checked={other} onChange={(e) => setOther(e.target.checked)} />The children are from an earlier marriage</label>}</div>
      <output className="try-say"><div className="strips" aria-hidden="true">{s.owners.map((o) => <span key={o.person} className={`t${o.person === "w" ? 1 : o.person[0] === "c" ? 2 + (+o.person.slice(1) % 2) * 2 : 5}`} style={{ flexGrow: num(o.share) * 1000 }} />)}</div>
        <ul>{s.owners.map((o) => <li key={o.person}>{who(name(o.person))} <b>{show(o.share)}</b> <small>{percent(o.share)}</small></li>)}{s.open.map((o) => <li key="open">{o.why} {o.need}</li>)}</ul>
        {s.life.map((l) => <p key={l.holder}>{who(name(l.holder))} has the use of {show(l.share)} for life, and owns none of it.</p>)}
        <p>{plain(s.steps[0]?.words.slice(1) ?? [])}</p>{v && <p className="small soft">{versions.find((x) => x.id === v.id)!.name}, for deaths from {long(v.from)}{v.to ? ` to ${long(v.to)}` : " on"}. <a href={sources[v.cites[0]].url}>{sources[v.cites[0]].name}</a></p>}</output>
    </div>
  );
}
