"use client";
import { useId, useMemo, useState } from "react";
import { show } from "@/engine";
import { standing } from "@/product/answer";
import { bring, type Brought, join } from "@/product/bring";
import { type Node, tree } from "@/product/tree";
import { count } from "@/product/words";
import { branches, newId, type Part } from "./bits";
import { PersonPanel } from "./person";

export function FamilyTree(p: Part & { at: string | null; close: () => void }) {
  const { d, a, at, pick } = p, roots = useMemo(() => tree(d), [d]), tint = useMemo(() => branches(d), [d]), st = useMemo(() => standing(a.s), [a]), [paste, setPaste] = useState(false);
  const lack = useMemo(() => new Set(a.missing.map((g) => g.fact)), [a]), owners = new Set(d.owners.map((o) => o.person));
  const item = (n: Node): React.ReactNode => {
    const { person: q } = n, f = st.now.get(q.id), stop = st.stopped.get(q.id), gave = st.passed.get(q.id);
    const link = n.link && `${n.as === "spouse" ? "marriage" : "birth"}:${n.link}`, bare = [link && lack.has(link) && (n.as === "spouse" ? "marriage" : "link"), lack.has(`death:${q.id}`) && "death"].filter(Boolean);
    const years = q.life === "dead" ? `${q.born.slice(0, 4) || "?"} to ${q.died.slice(0, 4) || "?"}` : q.born ? `Born ${q.born.slice(0, 4)}` : q.life === "unknown" ? "Living or not?" : "Living";
    return (
      <li key={q.id} className={n.as}>
        <button type="button" className={`person ${f ? `t${tint.get(q.id) ?? 0}` : ""} ${q.life === "dead" ? "dead" : ""}`} aria-pressed={at === q.id} onClick={() => pick(q.id)} id={`p-${q.id}`}>
          <span className="who"><b>{q.name}</b><small>{n.as === "spouse" ? `Married, ${years[0].toLowerCase()}${years.slice(1)}` : years}{owners.has(q.id) && ", on the last deed"}</small>{bare.length > 0 && <small className="bare">No paper for the {bare.join(" or ")}</small>}</span>
          {f ? <span className="held">{show(f)}</span> : stop ? <span className="held stop">{show(stop.share)}<small>stopped</small></span> : gave ? <span className="gave">passed on {show(gave)}</span> : null}
        </button>
        {n.kids.length > 0 && <ul>{n.kids.map(item)}</ul>}
      </li>);
  };
  return (
    <div className={`family ${at ? "with-panel" : ""}`}>
      <section aria-label="Family tree">
        <div className="row bar"><p className="soft">Choose a person to change them or add their family.</p><button type="button" className="quiet" aria-expanded={paste} onClick={() => setPaste(!paste)}>Bring in a family</button></div>
        {paste && <Bring {...p} done={() => setPaste(false)} />}
        {/* Wide families scroll inside this box, so it takes the keyboard too. */}
        <div className="tree" tabIndex={0} role="group" aria-label="The tree, scrolls sideways when it is wide"><ul>{roots.map(item)}</ul></div>
      </section>
      {at && d.people.some((x) => x.id === at) && <PersonPanel key={at} {...p} id={at} />}
    </div>
  );
}

function Bring({ d, change, done }: Part & { done: () => void }) {
  const id = useId(), [text, setText] = useState(""), [same, setSame] = useState("");
  const got = useMemo((): Brought | null => (text.trim() ? bring(text) : null), [text]);
  const owner = d.people.find((p) => p.id === d.owners[0]?.person);
  return (
    <div className="panel bring">
      <h2>Bring in a family</h2>
      <p>Open a GEDCOM file, which every family tree program can save. Or type a list: one person on each line, with children set further in than their parent.</p>
      <div className="field"><label htmlFor={`${id}f`}>GEDCOM or text file</label><input id={`${id}f`} type="file" accept=".ged,.gedcom,.txt,text/plain" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setText((await f.text()).slice(0, 2_000_000)); }} /></div>
      <div className="field"><label htmlFor={id}>The list</label><textarea id={id} rows={7} value={text} spellCheck={false} onChange={(e) => setText(e.target.value)} placeholder={"Ezra Pell, born 1898, died 3/12/1961, wife Lettie Pell 1920\n  Samuel Pell, born 1922, died 1983\n    Marie J. Pell, living\n  Dora Finch, living"} /></div>
      {got && got.people.length > 0 && owner && <div className="field"><label htmlFor={`${id}s`}>Who in the list is {owner.name}?</label><select id={`${id}s`} value={same} onChange={(e) => setSame(e.target.value)}><option value="">Not in the list</option>{got.people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>}
      {got && <p role="status">{count(got.people.length, "person", "people")}, {count(got.marriages.length, "marriage")} and {count(new Set(got.births.map((b) => b.child)).size, "child", "children")} read.</p>}
      {got && got.left.length > 0 && <div><p><b>We could not read these. Add them by hand:</b></p><ul className="dots">{got.left.slice(0, 20).map((l, i) => <li key={i}>{l}</li>)}</ul></div>}
      {got && got.people.length + d.people.length > 400 && <p role="alert">A file holds up to 400 people. Keep only the branch that leads to the land.</p>}
      <div className="row"><button type="button" className="button" disabled={!got?.people.length || got.people.length + d.people.length > 400} onClick={() => { change((x) => join(x, got!, newId(), same && owner ? { person: owner.id, same } : undefined)); done(); }}>Add to this file</button><button type="button" className="quiet" onClick={done}>Close</button></div>
    </div>
  );
}
