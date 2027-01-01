"use client";
import { useEffect, useRef, useState } from "react";
import { show, sources, versions } from "@/engine";
import { trail } from "@/product/answer";
import { type Doc, nameOf, type Person } from "@/product/doc";
import { ends, hows, lives, paternities, sexes, wills } from "@/product/words";
import { Name, Pick, Share, When } from "../fields";
import { newId, type Part } from "./bits";
import { FactLine } from "./proof";

const blank = (name: string): Person => ({ id: newId(), name, sex: "", born: "", life: "unknown", died: "", will: "unknown" });
/** A person and all their ancestors, who can't also be their children. A set may grow while it is walked. */
const above = (d: Doc, id: string) => { const out = new Set<string>([id]); for (const at of out) for (const b of d.births) if (b.child === at) out.add(b.parent); return out; };

export function PersonPanel(p: Part & { id: string; close: () => void }) {
  const { d, a, id, change, pick, close } = p, q = d.people.find((x) => x.id === id)!, top = useRef<HTMLHeadingElement>(null), [sure, setSure] = useState(false);
  // On a phone the panel sits under the tree, so bring it into view and tell a screen reader.
  useEffect(() => { top.current?.focus({ preventScroll: true }); if (window.matchMedia("(max-width: 64rem)").matches) top.current?.scrollIntoView({ block: "start" }); }, []);
  const set = (x: Partial<Person>) => change((o) => ({ ...o, people: o.people.map((y) => (y.id === id ? { ...y, ...x } : y)) }));
  const mates = d.marriages.filter((m) => m.a === id || m.b === id), kids = [...new Set(d.births.filter((b) => b.parent === id).map((b) => b.child))], ups = d.births.filter((b) => b.child === id);
  const now = a.s.owners.find((o) => o.person === id), stop = a.s.open.find((o) => o.person === id), step = a.s.steps.find((s) => s.person === id && s.kind !== "deed"), life = a.s.life.filter((l) => l.holder === id);
  const facts = a.gaps.filter((g) => g.fact && [`death:${id}`, `will:${id}`, `family:${id}`, ...mates.flatMap((m) => [`marriage:${m.id}`, `divorce:${m.id}`]), ...ups.map((b) => `birth:${b.id}`)].includes(g.fact) || g.key.split(":").slice(1).includes(id));
  const sibs = [...new Set(ups.flatMap((u) => d.births.filter((b) => b.parent === u.parent && b.child !== id).map((b) => b.child)))];
  return (
    <aside className="panel person-panel" aria-labelledby="person-name">
      <div className="row spread"><h2 id="person-name" tabIndex={-1} ref={top}>{q.name}</h2><button type="button" className="quiet" onClick={close}>Close</button></div>
      {now && <div className="holds"><p><b>{show(now.share)}</b> of the land</p><ul>{trail(d, a.s, id).map((t, i) => <li key={i}>{t.text}</li>)}</ul></div>}
      {life.map((l) => <p key={l.from}>Has the use of {show(l.share)} of the land for life, from {nameOf(d, l.from)}&apos;s death.</p>)}
      {stop && <div className="stop-box"><p><b>{show(stop.share)} stops here.</b> {stop.why}</p><p>{stop.need}</p></div>}
      {step && step.takers.length > 0 && <div><h3>What happened to the share</h3><p>{step.words.join(" ")}</p><ul className="takers">{step.takers.map((t) => <li key={t.person}><button type="button" className="linklike" onClick={() => pick(t.person)}>{nameOf(d, t.person)}</button><span>{show(t.share)}</span></li>)}</ul>
        {step.rule && <details><summary>Where this rule comes from</summary><p className="small">{versions.find((v) => v.id === step.rule)!.short}</p><ul className="dots small">{step.cites.map((c) => <li key={c}><a href={sources[c as keyof typeof sources].url} target="_blank" rel="noreferrer">{sources[c as keyof typeof sources].name}</a></li>)}</ul></details>}</div>}
      {q.life === "dead" && <Ruling {...p} />}

      <h3>About {q.name}</h3>
      <div className="grid"><Name label="Name" value={q.name} onChange={(name) => set({ name })} /><Pick label="Living?" value={q.life} options={lives} onChange={(x) => set({ life: x, ...(x === "dead" ? {} : { died: "" }) })} />
        {q.life === "dead" && <><When label="Died" value={q.died} onChange={(died) => set({ died })} /><Pick label="Will" value={q.will} options={wills} onChange={(will) => set({ will })} /></>}
        <When label="Born" value={q.born} onChange={(born) => set({ born })} /><Pick label="Sex on record" value={q.sex} options={sexes} onChange={(sex) => set({ sex })} /></div>

      <h3>Husbands and wives</h3>
      {mates.map((m) => { const o = m.a === id ? m.b : m.a, up = (x: Partial<typeof m>) => change((c) => ({ ...c, marriages: c.marriages.map((y) => (y.id === m.id ? { ...y, ...x } : y)) })); return (
        <div className="tie" key={m.id}><div className="row spread"><button type="button" className="linklike" onClick={() => pick(o)}>{nameOf(d, o)}</button><button type="button" className="linklike small" aria-label={`Remove the marriage to ${nameOf(d, o)}`} onClick={() => change((c) => ({ ...c, marriages: c.marriages.filter((y) => y.id !== m.id) }))}>Remove</button></div>
          <div className="grid"><When label="Married" value={m.from} onChange={(from) => up({ from })} /><Pick label="How it ended" value={m.end} options={ends} onChange={(end) => up({ end, ...(end === "none" ? { to: "" } : {}) })} />{m.end !== "none" && <When label="Date of the order" value={m.to} onChange={(to) => up({ to })} />}</div></div>); })}
      <Add label="Add a husband or wife" d={d} not={[id, ...mates.flatMap((m) => [m.a, m.b])]} add={(x) => change((c) => { const n = typeof x === "string" ? null : x, other = n?.id ?? (x as string); return { ...c, people: n ? [...c.people, n] : c.people, marriages: [...c.marriages, { id: newId(), a: id, b: other, from: "", end: "none", to: "" }] }; })} />

      <h3>Children</h3>
      <ul className="names">{kids.map((k) => <li key={k}><button type="button" className="linklike" onClick={() => pick(k)}>{nameOf(d, k)}</button></li>)}</ul>
      <Add label="Add a child" d={d} not={[...above(d, id), ...kids]} other={[...new Set(mates.flatMap((m) => [m.a, m.b]).filter((x) => x !== id))]} add={(x, other) => change((c) => { const n = typeof x === "string" ? null : x, child = n?.id ?? (x as string); return { ...c, people: n ? [...c.people, n] : c.people, births: [...c.births, ...[id, other].filter(Boolean).map((parent) => ({ id: newId(), child, parent: parent!, how: "married" as const, paternity: "unknown" as const }))] }; })} />

      <h3>Parents</h3>
      {ups.map((b) => { const up = (x: Partial<typeof b>) => change((c) => ({ ...c, births: c.births.map((y) => (y.id === b.id ? { ...y, ...x } : y)) })), man = d.people.find((x) => x.id === b.parent)?.sex !== "f"; return (
        <div className="tie" key={b.id}><div className="row spread"><button type="button" className="linklike" onClick={() => pick(b.parent)}>{nameOf(d, b.parent)}</button><button type="button" className="linklike small" aria-label={`Remove ${nameOf(d, b.parent)} as a parent`} onClick={() => change((c) => ({ ...c, births: c.births.filter((y) => y.id !== b.id) }))}>Remove</button></div>
          <div className="grid"><Pick label={`How ${nameOf(d, b.parent)} is a parent`} value={b.how} options={hows} onChange={(how) => up({ how })} />{b.how === "unmarried" && man && <Pick label="Is he proved to be the father?" value={b.paternity} options={paternities} onChange={(paternity) => up({ paternity })} />}</div></div>); })}
      {ups.length < 4 && <Add label="Add a parent" d={d} not={[id, ...ups.map((b) => b.parent), ...kids]} add={(x) => change((c) => { const n = typeof x === "string" ? null : x; return { ...c, people: n ? [...c.people, n] : c.people, births: [...c.births, { id: newId(), child: id, parent: n?.id ?? (x as string), how: "married", paternity: "unknown" }] }; })} />}
      {ups.length > 0 && <>{sibs.length > 0 && <><h3>Brothers and sisters</h3><ul className="names">{sibs.map((k) => <li key={k}><button type="button" className="linklike" onClick={() => pick(k)}>{nameOf(d, k)}</button></li>)}</ul></>}</>}

      {facts.length > 0 && <><h3>What it rests on</h3><ul className="facts">{facts.map((g) => <FactLine key={g.key} g={g} {...p} />)}</ul></>}
      <p>{sure ? <span role="group" aria-label={`Remove ${q.name}?`}>Remove {q.name} and every link to them? <button type="button" className="quiet" onClick={() => { close(); change((c) => ({ ...c, people: c.people.filter((x) => x.id !== id), owners: c.owners.filter((x) => x.person !== id) })); }}>Yes, remove</button> <button type="button" className="quiet" autoFocus onClick={() => setSure(false)}>Keep</button></span> : <button type="button" className="quiet" onClick={() => setSure(true)}>Remove this person</button>}</p>
    </aside>
  );
}

/** Adds someone new by name, or joins someone already in the file. */
function Add({ label, d, not, other, add }: { label: string; d: Doc; not: string[]; other?: string[]; add: (x: Person | string, other?: string) => void }) {
  const [open, setOpen] = useState(false), [name, setName] = useState(""), [who, setWho] = useState("new"), [mate, setMate] = useState(other?.length === 1 ? other[0] : ""), able = d.people.filter((p) => !not.includes(p.id));
  if (!open) return <button type="button" className="quiet" onClick={() => { setMate(other?.length === 1 ? other[0] : ""); setOpen(true); }}>{label}</button>;
  const go = () => { if (who === "new" && !name.trim()) return; add(who === "new" ? blank(name.trim()) : who, mate || undefined); setName(""); setWho("new"); if (!other) setOpen(false); };
  return (
    <form className="add" aria-label={label} onSubmit={(e) => { e.preventDefault(); go(); }}>
      {able.length > 0 && <Pick label="Who?" value={who} options={[["new", "Someone new"], ...able.map((p) => [p.id, p.name] as const)]} onChange={setWho} />}
      {who === "new" && <div className="field"><label>Name<input autoFocus type="text" value={name} maxLength={100} required onChange={(e) => setName(e.target.value)} /></label></div>}
      {other && other.length > 0 && <Pick label="Other parent" value={mate} options={[...other.map((o) => [o, nameOf(d, o)] as const), ["", "Someone else, or not known"]]} onChange={setMate} />}
      <div className="row"><button type="submit" className="button">Add</button><button type="button" className="quiet" onClick={() => setOpen(false)}>Done</button></div>
    </form>
  );
}

/** An attorney's own answer for one death, in place of the state's rule. */
function Ruling({ d, id, change }: Part & { id: string }) {
  const r = d.rulings.find((x) => x.death === id), [open, setOpen] = useState(false), [rows, setRows] = useState<{ person: string; share: string }[]>([{ person: "", share: "" }]), [by, setBy] = useState(""), [reason, setReason] = useState(""), [error, setError] = useState("");
  if (r) return <div className="tie"><p><b>Decided by {r.by}.</b> {r.reason}</p><ul className="takers">{r.shares.map((s) => <li key={s.person}>{nameOf(d, s.person)}<span>{s.share}</span></li>)}</ul><button type="button" className="quiet" onClick={() => change((c) => ({ ...c, rulings: c.rulings.filter((x) => x.id !== r.id) }))}>Go back to the state&apos;s rule</button></div>;
  if (!open) return <p><button type="button" className="linklike" onClick={() => setOpen(true)}>Record a will or an attorney&apos;s answer</button></p>;
  const row = (i: number, x: Partial<(typeof rows)[number]>) => setRows(rows.map((y, k) => (k === i ? { ...y, ...x } : y)));
  return (
    <div className="tie"><h3>Who takes {nameOf(d, id)}&apos;s share?</h3><p className="small">These parts are used in place of the state&apos;s rule. They must add up to the whole.</p>
      {rows.map((x, i) => <div className="grid" key={i}><Pick label={`Person ${i + 1}`} value={x.person} options={[["", "Choose"], ...d.people.filter((p) => p.id !== id).map((p) => [p.id, p.name] as const)]} onChange={(person) => row(i, { person })} /><Share label={`Part for person ${i + 1}`} value={x.share} onChange={(share) => row(i, { share })} /></div>)}
      <button type="button" className="quiet" onClick={() => setRows([...rows, { person: "", share: "" }])}>Add another</button>
      <div className="field"><label>Who decided<input type="text" value={by} maxLength={100} onChange={(e) => setBy(e.target.value)} /></label></div><div className="field"><label>Why, with the will book or case number<textarea value={reason} maxLength={1000} onChange={(e) => setReason(e.target.value)} /></label></div>
      <p role="alert">{error}</p>
      <div className="row"><button type="button" className="button" onClick={() => {
        const use = rows.filter((x) => x.person && x.share);
        if (!use.length || !by.trim() || !reason.trim()) return setError("Fill in who takes, who decided and why.");
        if (new Set(use.map((x) => x.person)).size < use.length) return setError("Name each person once.");
        change((c) => ({ ...c, rulings: [...c.rulings, { id: newId(), death: id, shares: use, by: by.trim(), reason: reason.trim() }] })); setOpen(false);
      }}>Use this answer</button><button type="button" className="quiet" onClick={() => setOpen(false)}>Cancel</button></div></div>
  );
}
