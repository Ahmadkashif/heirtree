"use client";
import { useId, useState } from "react";
import { type Gap, show } from "@/engine";
import { isNote, stale, todo } from "@/product/answer";
import type { Doc, Paper } from "@/product/doc";
import { count } from "@/product/words";
import { Text } from "../fields";
import { send } from "../send";
import { backWith, Mark, newId, type Part } from "./bits";

/** One thing the answer rests on, with what to do about it. */
export function FactLine({ g, d, change, big, today }: Part & { g: Gap; big?: boolean }) {
  const [open, setOpen] = useState<"" | "paper" | "accept">(""), took = d.accepted[g.key], papers = d.papers.filter((p) => g.fact && p.facts.includes(g.fact)), old = stale(g), waiting = g.state === "missing" || g.state === "check";
  return (
    <li className={`fact ${g.state}`}>
      <div className="fact-top"><p>{big ? <b>{g.title}</b> : g.title}</p>{big && g.share.n > 0n && <p className="hangs"><b>{show(g.share)}</b> <small>of the land</small></p>}</div>
      <p className="small"><Mark state={g.state} /> {waiting ? todo(g) : g.state === "backed" ? papers.filter((p) => p.seen[g.key] === g.seen).map((p) => p.name).join(", ") : took ? `${took.by}: ${took.reason}` : ""}</p>
      {waiting && !open && <div className="row">{old && papers.map((p) => <button key={p.id} type="button" className="quiet" onClick={() => change((c) => backWith(c, g, p.id))}>{papers.length > 1 ? `Confirm ${p.name}` : "Confirm the paper"}<span className="hidden">: {g.title}</span></button>)}{(g.state === "missing" || old) && <button type="button" className="quiet" onClick={() => setOpen("paper")}>Add the paper<span className="hidden">: {g.title}</span></button>}{(g.state === "missing" || old || isNote(g)) && <button type="button" className="quiet" onClick={() => setOpen("accept")}>{isNote(g) ? "Mark as checked" : "Accept without a paper"}<span className="hidden">: {g.title}</span></button>}</div>}
      {took && g.state === "accepted" && <button type="button" className="linklike small" onClick={() => change((c) => ({ ...c, accepted: Object.fromEntries(Object.entries(c.accepted).filter(([k]) => k !== g.key)) }))}>Take this back<span className="hidden">: {g.title}</span></button>}
      {open === "paper" && <AddPaper d={d} change={change} fact={g} done={() => setOpen("")} />}
      {open === "accept" && <Accept done={() => setOpen("")} save={(by, reason) => change((c) => ({ ...c, accepted: { ...Object.fromEntries(Object.entries(c.accepted).filter(([k]) => !g.before || !("key" in g.before) || k !== g.before.key)), [g.key]: { by, reason, on: today, seen: g.seen } } }))} />}
    </li>
  );
}
function Accept({ save, done }: { save: (by: string, reason: string) => void; done: () => void }) {
  const [by, setBy] = useState(""), [reason, setReason] = useState("");
  return <form className="add" onSubmit={(e) => { e.preventDefault(); if (by.trim() && reason.trim()) { save(by.trim(), reason.trim()); done(); } }}><div className="field"><label>Your name<input autoFocus type="text" required maxLength={100} value={by} onChange={(e) => setBy(e.target.value)} /></label></div><div className="field"><label>What you relied on<textarea required maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} /></label></div><div className="row"><button type="submit" className="button">Save</button><button type="button" className="quiet" onClick={done}>Cancel</button></div></form>;
}
function AddPaper({ d, change, fact, done }: Pick<Part, "d" | "change"> & { fact?: Gap; done: () => void }) {
  const [which, setWhich] = useState(""), [name, setName] = useState(""), [where, setWhere] = useState(""), [file, setFile] = useState<File | null>(null), [busy, setBusy] = useState(false), [error, setError] = useState(""), id = useId();
  const save = async () => {
    setBusy(true); setError("");
    try {
      if (which) change((c) => backWith(c, fact!, which));
      else { const up = file ? (await upload(file)) : null; change((c) => ({ ...c, papers: [...c.papers, { id: newId(), name: name.trim(), where: where.trim(), file: up, facts: fact ? [fact.key] : [], seen: fact ? { [fact.key]: fact.seen } : {} }] })); }
      done();
    } catch (e) { setError((e as Error).message); setBusy(false); }
  };
  return (
    <form className="add" onSubmit={(e) => { e.preventDefault(); void save(); }}>
      {fact && d.papers.length > 0 && <div className="field"><label htmlFor={id}>Which paper?</label><select id={id} autoFocus value={which} onChange={(e) => setWhich(e.target.value)}><option value="">A new one</option>{d.papers.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>}
      {!which && <><div className="field"><label>Name of the paper<input type="text" required maxLength={160} value={name} placeholder="Death certificate, Lettie Pell" onChange={(e) => setName(e.target.value)} /></label></div><div className="field"><label>Where it is<input type="text" maxLength={200} value={where} placeholder="Book 12, page 40" onChange={(e) => setWhere(e.target.value)} /></label></div><div className="field"><label>Scan, if you have one<input type="file" accept=".pdf,.png,.jpg,.jpeg,.webp" onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></label></div></>}
      <p role="alert">{error}</p><div className="row"><button type="submit" className="button" disabled={busy}>Save</button><button type="button" className="quiet" onClick={done}>Cancel</button></div>
    </form>
  );
}
async function upload(file: File) { const f = new FormData(); f.set("file", file); return (await send<{ file: { id: string } }>("/api/files", f)).file.id; }

export function Proof(p: Part) {
  const { d, a, change } = p, [adding, setAdding] = useState(false), done = a.gaps.filter((g) => g.state === "backed" || g.state === "accepted");
  return (
    <div className="proof">
      <section aria-labelledby="need"><h2 id="need">{a.missing.length ? "Still to prove or check" : "Nothing is missing"}</h2>
        <p className="soft">{a.missing.length ? "The largest piece of land comes first. It is how much changes hands if the fact turns out wrong." : "Every fact has a paper behind it, or a named person accepted it."}</p>
        <ul className="facts">{a.missing.map((g) => <FactLine key={g.key} g={g} big {...p} />)}</ul>
        {done.length > 0 && <details className="done"><summary>{count(done.length, "fact")} settled</summary><ul className="facts">{done.map((g) => <FactLine key={g.key} g={g} {...p} />)}</ul></details>}
      </section>
      <section aria-labelledby="papers"><div className="row spread"><h2 id="papers">Papers in this file</h2>{!adding && <button type="button" className="quiet" onClick={() => setAdding(true)}>Add a paper</button>}</div>
        {adding && <AddPaper d={d} change={change} done={() => setAdding(false)} />}
        {!d.papers.length && !adding && <p>None yet. One paper can back many facts, such as a family Bible or an obituary.</p>}
        <ul className="papers">{d.papers.map((x) => <PaperLine key={x.id} x={x} {...p} />)}</ul></section>
    </div>
  );
}
function PaperLine({ x, d, a, change }: Part & { x: Paper }) {
  const set = (y: Partial<Paper>) => change((c: Doc) => ({ ...c, papers: c.papers.map((z) => (z.id === x.id ? { ...z, ...y } : z)) })), [error, setError] = useState(""), facts = a.gaps.filter((g) => g.fact && !isNote(g)), behind = (g: Gap) => x.facts.includes(g.key) && x.seen[g.key] !== g.seen;
  return (
    <li><details><summary><b>{x.name}</b><small>{x.where && `${x.where}. `}Backs {count(x.facts.length - facts.filter(behind).length, "fact")}{x.file ? ". Scan attached" : ""}</small></summary>
      <div className="stack"><Text label="Name" value={x.name} max={160} onChange={(name) => name && set({ name })} /><Text label="Where it is" value={x.where} max={200} onChange={(where) => set({ where })} />
        {x.file ? <p><a href={`/api/files/${x.file}`}>Open the scan</a> <button type="button" className="linklike" onClick={() => set({ file: null })}>Take the scan off</button></p> : <div className="field"><label>Add a scan<input type="file" accept=".pdf,.png,.jpg,.jpeg,.webp" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; setError(""); try { set({ file: await upload(f) }); } catch (y) { setError((y as Error).message); } }} /></label></div>}
        <p role="alert">{error}</p>
        <fieldset><legend>What it proves</legend><div className="ticks">{facts.map((g) => <label key={g.key}><input type="checkbox" checked={x.facts.includes(g.fact!)} onChange={(e) => (e.target.checked ? change((c) => backWith(c, g, x.id)) : set({ facts: x.facts.filter((f) => f !== g.fact) }))} />{g.title}{behind(g) && ". To confirm"}</label>)}</div></fieldset>
        <button type="button" className="quiet" onClick={() => change((c) => ({ ...c, papers: c.papers.filter((z) => z.id !== x.id) }))}>Remove this paper</button></div></details></li>
  );
}
