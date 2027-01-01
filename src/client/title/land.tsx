"use client";
import { useState } from "react";
import { long, show } from "@/engine";
import { toWhen } from "@/product/bring";
import { goodShare, nameOf } from "@/product/doc";
import { helds, stateNames } from "@/product/words";
import { Name, Pick, Share, Text } from "../fields";
import { newId, type Part } from "./bits";

export function Land({ d, a, change, today }: Part) {
  const [who, setWho] = useState(""), rest = d.people.filter((p) => !d.owners.some((o) => o.person === p.id));
  return (
    <div className="land">
      <section className="panel stack" aria-labelledby="land"><h2 id="land">The land</h2>
        <Name label="Name of the land" value={d.name} onChange={(name) => change((c) => ({ ...c, name }))} />
        <div className="grid"><Pick label="State" value={d.state} options={stateNames} onChange={(state) => change((c) => ({ ...c, state }))} hint="The state where the land is, not where people lived." /><Text label="County or city" value={d.county} max={60} onChange={(county) => change((c) => ({ ...c, county }))} /><Text label="Parcel number" value={d.parcel} max={60} onChange={(parcel) => change((c) => ({ ...c, parcel }))} /><Text label="Your file number" value={d.ref} max={60} onChange={(ref) => change((c) => ({ ...c, ref }))} /></div>
        <Text label="Legal description" area max={4000} value={d.legal} onChange={(legal) => change((c) => ({ ...c, legal }))} hint="Copy it from the last deed. It prints on the affidavit." />
        <Text label="Notes for your office" area max={4000} value={d.notes} onChange={(notes) => change((c) => ({ ...c, notes }))} hint="Never printed or shown on the family's page." />
      </section>
      <section className="panel stack" aria-labelledby="own"><h2 id="own">Owners on the last deed</h2>
        {a.s.trouble.map((t) => <p key={t} role="alert">{t}</p>)}
        {d.owners.map((o) => <div className="own" key={o.person}><b>{nameOf(d, o.person)}</b><Share label={`Share of ${nameOf(d, o.person)}`} hideLabel value={o.share} onChange={(share) => change((c) => ({ ...c, owners: c.owners.map((x) => (x.person === o.person ? { ...x, share } : x)) }))} /><button type="button" className="linklike small" aria-label={`Remove ${nameOf(d, o.person)} from the deed`} onClick={() => change((c) => ({ ...c, owners: c.owners.filter((x) => x.person !== o.person) }))}>Remove</button></div>)}
        {!d.owners.length && <p>Choose who the last deed names.</p>}
        {rest.length > 0 && <div className="own"><Pick label="Add an owner" value={who} options={[["", "Choose a person"], ...rest.map((p) => [p.id, p.name] as const)]} onChange={setWho} /><button type="button" className="quiet" disabled={!who} onClick={() => { change((c) => ({ ...c, owners: [...c.owners, { person: who, share: c.owners.length ? "1/2" : "1" }] })); setWho(""); }}>Add</button></div>}
        {d.owners.length > 1 && <Pick label="How they held it" value={d.held} options={helds} onChange={(held) => change((c) => ({ ...c, held }))} hint="Read the words of the deed. If it is not clear, ask an attorney." />}
      </section>
      <Deeds d={d} change={change} a={a} today={today} pick={() => {}} />
    </div>
  );
}
function Deeds({ d, a, change }: Part) {
  const empty = { from: "", to: "", buyer: "", when: "", part: "all", note: "" }, [x, setX] = useState(empty), [open, setOpen] = useState(false), [error, setError] = useState("");
  const all = [["", "Choose"], ...d.people.map((p) => [p.id, p.name] as const)] as const;
  return (
    <section className="panel stack" aria-labelledby="deeds"><h2 id="deeds">Deeds by an heir</h2><p>An heir who sold or gave a share, before or after another death.</p>
      <ul className="papers">{d.deeds.map((q) => { const st = a.s.steps.find((s) => s.kind === "deed" && s.takers[0]?.path[0] === `deed:${q.id}`); return <li key={q.id} className="row spread"><span>{nameOf(d, q.from)} to {nameOf(d, q.to)}, {long(q.date)}{st ? `, moved ${show(st.held)}` : ", moved nothing"}{q.note && `. ${q.note}`}</span><button type="button" className="linklike small" aria-label={`Remove the deed from ${nameOf(d, q.from)}`} onClick={() => change((c) => ({ ...c, deeds: c.deeds.filter((y) => y.id !== q.id) }))}>Remove</button></li>; })}</ul>
      {!open ? <button type="button" className="quiet" onClick={() => setOpen(true)}>Add a deed</button> :
        <form className="add" onSubmit={(e) => { e.preventDefault(); const date = toWhen(x.when), part = /^all$/i.test(x.part.trim()) ? "all" : goodShare(x.part) ? x.part.trim() : ""; if (!x.from || !x.to || x.from === x.to) return setError("Choose two different people."); if (!date) return setError("Give the date, like 5/20/1992."); if (!part) return setError("Say how much of the share, like all or 1/2."); const buyer = x.to === "new" ? newId() : ""; if (buyer && !x.buyer.trim()) return setError("Give the buyer's name."); change((c) => ({ ...c, people: buyer ? [...c.people, { id: buyer, name: x.buyer.trim(), sex: "", born: "", life: "unknown", died: "", will: "unknown" }] : c.people, deeds: [...c.deeds, { id: newId(), date, from: x.from, to: buyer || x.to, part, note: x.note.trim() }] })); setX(empty); setError(""); setOpen(false); }}>
          <div className="grid"><Pick label="From" value={x.from} options={all} onChange={(from) => setX({ ...x, from })} /><Pick label="To" value={x.to} options={[...all, ["new", "Someone new"]]} onChange={(to) => setX({ ...x, to })} />{x.to === "new" && <div className="field"><label>Name of the buyer<input type="text" required maxLength={100} value={x.buyer} onChange={(e) => setX({ ...x, buyer: e.target.value })} /></label></div>}
            <div className="field"><label>Date of the deed<input type="text" value={x.when} onChange={(e) => setX({ ...x, when: e.target.value })} /></label></div><div className="field"><label>How much of the share<input type="text" value={x.part} onChange={(e) => setX({ ...x, part: e.target.value })} /></label></div><div className="field"><label>Book and page<input type="text" maxLength={200} value={x.note} onChange={(e) => setX({ ...x, note: e.target.value })} /></label></div></div>
          <p role="alert">{error}</p><div className="row"><button type="submit" className="button">Save deed</button><button type="button" className="quiet" onClick={() => setOpen(false)}>Cancel</button></div></form>}
    </section>
  );
}
