"use client";
import { useMemo, useState } from "react";
import { cmp, long, percent, settle, show, sub, sum, versions, zero } from "@/engine";
import { dated, type Lite, moves } from "./scene";

const FIRST = 1946, LAST = 2026, at = (y: number) => ((y - FIRST) / (LAST - FIRST)) * 100;
const lawWord: Record<string, string> = { sc1945: "old rule, wife 1/3", sc1987: "1987 code, spouse 1/2", sc1990: "1990 code, spouse 1/2" };

export function Plat({ d, order }: { d: Lite; /** Everyone in the order of the tree, with their branch's tint. */ order: [string, number][] }) {
  const real = Object.fromEntries(moves.map((m) => [m.id, +d.people.find((p) => p.id === m.id)!.died.slice(0, 4)])), [years, setYears] = useState(real), [wide, setWide] = useState<string | null>(null);
  const name = (id: string) => d.people.find((p) => p.id === id)!.name, tint = new Map(order), place = new Map(order.map(([id], i) => [id, i]));
  const base = useMemo(() => settle(d), [d]);
  const now = useMemo(() => settle(dated(d, years)), [d, years]);
  const owners = [...now.owners].sort((x, y) => place.get(x.person)! - place.get(y.person)!), before = new Map(base.owners.map((o) => [o.person, o.share])), after = new Map(owners.map((o) => [o.person, o.share]));
  const moved = [...new Set([...before.keys(), ...after.keys()])].map((id) => ({ id, was: before.get(id) ?? zero, is: after.get(id) ?? zero })).filter((x) => cmp(x.was, x.is) !== 0).map((x) => ({ ...x, by: cmp(x.is, x.was) > 0 ? sub(x.is, x.was) : sub(x.was, x.is) })).sort((x, y) => cmp(y.by, x.by));
  // Where each strip starts along the front of the lot, from 0 to 1.
  let run = 0; const whole = Number(sum(owners.map((o) => o.share)).n) / Number(sum(owners.map((o) => o.share)).d), cuts = owners.map((o) => { const from = run; run += Number(o.share.n) / Number(o.share.d) / whole; return { ...o, from, to: run }; });
  const lot = (tall: boolean) => {
    const c = tall ? [[34, 20], [326, 8], [336, 902], [22, 884]] : [[40, 34], [968, 16], [952, 404], [62, 420]];
    // Rounded, so the server and the browser write the same drawing.
    const round = (n: number) => Math.round(n * 10) / 10, mix = (a: number[], b: number[], t: number) => [round(a[0] + (b[0] - a[0]) * t), round(a[1] + (b[1] - a[1]) * t)];
    const edge = (t: number) => (tall ? [mix(c[0], c[3], t), mix(c[1], c[2], t)] : [mix(c[0], c[1], t), mix(c[3], c[2], t)]);
    return (
      <svg className={tall ? "lot tall" : "lot long"} viewBox={tall ? "0 0 360 944" : "0 0 1000 470"} aria-hidden="true">
        {cuts.map((o) => { const [a, b] = edge(o.from), [e, f] = edge(o.to), size = (o.to - o.from) * (tall ? 880 : 910), [x, y] = tall ? mix(a, e, .5) : mix(b, f, .5), small = round(Math.min(15, Math.max(8, size * .72))), angle = tall ? round(-2.4 + 5.8 * o.from) : -90;
          return <g key={o.person} className={`cut t${tint.get(o.person) ?? 0} ${wide === o.person ? "on" : ""}`} onPointerEnter={() => setWide(o.person)} onPointerLeave={() => setWide(null)}><path d={`M${a}L${b}L${f}L${e}Z`} /><text fontSize={small} transform={tall ? `translate(${x + 10} ${round(y + small * .35)}) rotate(${angle})` : `translate(${round(x + small * .35)} ${round(y - 14)}) rotate(${angle})`}>{name(o.person)}<tspan dx="8" fontWeight="750">{show(o.share)}</tspan></text></g>; })}
        <path className="line" d={`M${c.join("L")}Z`} />{c.map(([x, y]) => <circle key={x} className="pin" cx={x} cy={y} r="4.5" />)}
        {!tall && <><path className="road" d="M0 446 1000 428" /><text className="along" fontSize="15" transform="translate(440 459) rotate(-1)">Sample Mill Road</text></>}
      </svg>);
  };
  const same = moved.length === 0, seen = wide && owners.find((o) => o.person === wide);
  return (
    <div className="plat">
      <p className="plat-head"><b>Lot 14: {owners.length} heirs</b><span>{seen ? `${name(seen.person)} holds ${show(seen.share)}, ${percent(seen.share)}` : "A made-up family. Each strip is one heir's share, drawn to size."}</span></p>
      {lot(false)}{lot(true)}
      <fieldset className="years"><legend>Drag a date of death</legend>
        <div className="axis" aria-hidden="true">{versions.filter((v) => v.state === "SC" && v.from > "1946").map((v) => <span key={v.id} style={{ left: `${at(+v.from.slice(0, 4) + (+v.from.slice(5, 7) - 1) / 12)}%` }} />)}</div>
        {moves.map((m) => { const st = now.steps.find((s) => s.person === m.id), i = `y-${m.id}`; return (
          <div className="year" key={m.id}><label htmlFor={i}>{name(m.id)} <b>{years[m.id]}</b></label>
            <div className="run"><input id={i} type="range" min={m.from} max={m.to} value={years[m.id]} onChange={(e) => setYears({ ...years, [m.id]: +e.target.value })} aria-valuetext={`${years[m.id]}, ${st?.rule ? lawWord[st.rule] : "held nothing yet"}`} style={{ left: `calc(${at(m.from)}% - 13px)`, width: `calc(${at(m.to) - at(m.from)}% + 26px)` }} /></div>
            <p>{st ? `Died holding ${show(st.held)}. ${st.rule ? lawWord[st.rule][0].toUpperCase() + lawWord[st.rule].slice(1) : ""}` : "Died before the land came down"}</p></div>); })}
        <p className="ticks-row" aria-hidden="true"><span>1946</span><span>The law changed in 1987 and 1990</span><span>2026</span></p>
      </fieldset>
      <div className="moved"><output>{same ? <p><b>{name("opal")} holds {show(before.get("opal")!)}.</b> She married Samuel in 1981, and he died in 1983. Move his death past July 1987 and see what the same marriage is worth.</p>
        : <><p><b>{moved.length} {moved.length === 1 ? "share is" : "shares are"} different.</b></p><ul>{moved.slice(0, 4).map((x) => <li key={x.id}><i className={`t${tint.get(x.id) ?? 0}`} />{name(x.id)} <b>{x.is.n === 0n ? "nothing" : show(x.is)}</b>, was {x.was.n === 0n ? "nothing" : show(x.was)}</li>)}{moved.length > 4 && <li>and {moved.length - 4} more</li>}</ul></>}</output>
        {!same && <button type="button" className="quiet" onClick={() => setYears(real)}>Put the dates back</button>}
        <details><summary>See every share as a list</summary><ul className="every">{owners.map((o) => <li key={o.person}>{name(o.person)} <b>{show(o.share)}</b></li>)}</ul><p className="small">{now.steps.map((s) => `${name(s.person)}, ${long(s.date)}`).join(". ")}.</p></details></div>
    </div>
  );
}
