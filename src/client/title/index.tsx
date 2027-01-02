"use client";
import { type KeyboardEvent, useEffect, useMemo, useState } from "react";
import { long, percent, show, since, sources, versions } from "@/engine";
import { answer, headline, needs, trail } from "@/product/answer";
import { type Doc, nameOf } from "@/product/doc";
import { type Print, printNames, prints } from "@/product/print/names";
import type { Change, Message, Title } from "@/product/titles";
import { say, short, stateNames } from "@/product/words";
import { Do, ShareLink } from "../account-forms";
import { Text } from "../fields";
import { send } from "../send";
import { branches, type Part, Strips } from "./bits";
import { FamilyTree } from "./family";
import { Land } from "./land";
import { Proof } from "./proof";
import { useTitle } from "./save";

const tabs = [["family", "Family"], ["shares", "Shares"], ["proof", "Proof"], ["land", "Land and deeds"], ["print", "Print"], ["ask", "Ask the family"], ["changes", "Changes"]] as const;
export type Tab = (typeof tabs)[number][0];
const moment = (at: string, zone: string) => new Date(at).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: zone });

/** Checking every fact in a family of hundreds takes a second or two, so it waits for a pause in the changes. */
function useCalm(d: Doc): Doc {
  const [held, setHeld] = useState(d), big = d.people.length > 60;
  useEffect(() => { if (!big) return; const t = setTimeout(() => setHeld(d), 700); return () => clearTimeout(t); }, [d, big]);
  return big ? held : d;
}
export function TitleScreen({ title, link, messages, today, zone, start, keep }: { title: Title; link: { url: string; until: string; opened: string | null } | null; messages: (Message & { day: string })[]; today: string; /** The workspace's time zone. */ zone: string; start: Tab; /** Why this person can't delete the file, or null. */ keep: string | null }) {
  const f = useTitle(title), d = f.doc, [tab, setTab] = useState<Tab>(start), [at, setAt] = useState<string | null>(null), [changes, setChanges] = useState<Change[] | "failed" | null>(null), [read, setRead] = useState(false);
  const slow = useCalm(d), a = useMemo(() => answer(slow, today), [slow, today]), tint = useMemo(() => branches(slow), [slow]);
  const go = (t: Tab) => { setTab(t); window.history.replaceState(null, "", `?tab=${t}`); };
  const keys = (e: KeyboardEvent) => { const i = tabs.findIndex(([t]) => t === tab), n = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? tabs.length - 1 : null; if (n === null) return; e.preventDefault(); const t = tabs[(n + tabs.length) % tabs.length][0]; go(t); document.getElementById(`tab-${t}`)?.focus(); };
  const pick = (id: string) => { setAt(id); go("family"); };
  useEffect(() => { if (tab !== "changes") return; let off = false; void (async () => { await f.flush(); const out: { changes: Change[] } | null = await fetch(`/api/titles/${title.id}/changes`).then((r) => (r.ok ? r.json() : null)).catch(() => null); if (!off) setChanges(out?.changes ?? "failed"); })(); return () => { off = true; }; }, [tab, title.id, f.flush, f.doc]);
  const fresh = read ? 0 : messages.filter((m) => !m.read_at).length, part: Part = { d: slow, a, today, change: f.change, pick };
  return (
    <>
      <div className="title-top">
        <div><h1>{headline(slow, a)}</h1><p className="soft">{[d.name.slice(short(d).length).replace(/^,\s*/, ""), d.county, say(stateNames, d.state)].filter(Boolean).join(", ")}</p></div>
        <div className="row"><span role="status">{f.state === "saving" ? "Saving" : f.state === "saved" ? "Saved" : ""}</span>{!title.closed && <button type="button" className="quiet" onClick={f.undo}>Undo</button>}</div>
      </div>
      {f.error && <p role="alert">{f.error} {f.state === "error" && <button type="button" className="linklike" onClick={() => void f.flush()}>Try saving again</button>}</p>}
      {a.s.trouble.length > 0 ? <p role="alert">{a.s.trouble.join(" ")} <button type="button" className="linklike" onClick={() => go("land")}>Fix the last deed</button></p> : <Strips d={slow} s={a.s} tint={tint} />}
      <p className="standing">{a.s.trouble.length === 0 && <button type="button" className="linklike" onClick={() => go("proof")}>{needs(a)}</button>}{a.s.open.length > 0 && <span className="mark missing">{show(a.open)} of the land is not settled</span>}</p>
      <div className="tabs" role="tablist" aria-label="This file" onKeyDown={keys}>{tabs.map(([t, name]) => <button key={t} id={`tab-${t}`} role="tab" type="button" aria-selected={tab === t} aria-controls="tab-panel" tabIndex={tab === t ? 0 : -1} onClick={() => go(t)}>{name}{t === "proof" && a.missing.length > 0 && ` (${a.missing.length})`}{t === "ask" && fresh > 0 && ` (${fresh} new)`}</button>)}</div>
      <div id="tab-panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
        {tab === "family" && <FamilyTree {...part} at={at} close={() => { const id = at; setAt(null); if (id) requestAnimationFrame(() => document.getElementById(`p-${id}`)?.focus()); }} />}
        {tab === "shares" && <Shares {...part} />}
        {tab === "proof" && <Proof {...part} />}
        {tab === "land" && <Land {...part} />}
        {tab === "print" && <Printing {...part} id={title.id} flush={f.flush} />}
        {/* Kept on the page while hidden, so a link just made is still there on the way back. */}
        <div className="two" hidden={tab !== "ask"}>
          <section className="panel"><h2>A private page for the family</h2><p>It lists the papers and dates you still need, in plain words, with a box to write back. It never shows shares, notes, scans or other people&apos;s files.</p><ShareLink kind="title" id={title.id} link={link} /><p className="small soft">Anyone with the link can open it, so send it only to the family.</p></section>
          <section className="panel"><h2>Messages from the family</h2>{messages.length === 0 && <p>None yet.</p>}<ul className="changes">{messages.map((m) => <li key={m.id}><p className="said">{m.text}</p><small className="soft">{long(m.day)}</small></li>)}</ul>{fresh > 0 && <button type="button" className="quiet" onClick={async () => { await send(`/api/titles/${title.id}/read`); setRead(true); }}>Mark as read</button>}</section>
        </div>
        {tab === "changes" && <div className="column"><p>Every change to this file. {title.closed ? "This file is closed. Open it again to undo one." : "\u201cUndo\u201d at the top takes back the newest one, then the one before it."}</p>{changes === "failed" && <p role="alert">The list did not load. Open this tab again to try once more.</p>}<ul className="changes">{Array.isArray(changes) && changes.map((h) => <li key={h.id}><p className="said">{h.made_by && "Undone: "}{h.what}</p><small className="soft">{h.user_name}, {moment(h.created_at, zone)}{h.made_by && h.made_at && `. The change was made by ${h.made_by}, ${moment(h.made_at, zone)}`}</small></li>)}</ul>{changes?.length === 0 && <p>No changes yet.</p>}
          <section className="panel"><h2>Finished with this file?</h2><p>Close it to move it off your list. Nothing is lost, and it no longer counts toward your plan.</p><div className="row"><Do path={`/api/titles/${title.id}`} method="PATCH" body={{ closed: !title.closed }} then="/app">{title.closed ? "Open it again" : "Close this file"}</Do>{!keep && <Do path={`/api/titles/${title.id}`} method="DELETE" confirm={`Delete ${d.name}, with the family and its scans? This can't be undone.`} then="/app">Delete</Do>}</div>{keep && <p>{keep}</p>}</section></div>}
      </div>
    </>
  );
}

function Shares({ d, a, pick }: Part) {
  const used = versions.filter((v) => a.s.steps.some((s) => s.rule === v.id)), extra = since.filter((c) => a.s.steps.some((s) => s.cites.includes(c)));
  return (
    <div className="shares">
      <section aria-labelledby="now"><h2 id="now">Who holds the land now</h2>
        <table className="table fold"><thead><tr><th>Name</th><th>Share</th><th>Percent</th><th>How it came</th></tr></thead><tbody>
          {a.s.owners.map((o) => <tr key={o.person}><td><button type="button" className="linklike" onClick={() => pick(o.person)}>{nameOf(d, o.person)}</button></td><td className="num"><b>{show(o.share)}</b></td><td className="num">{percent(o.share)}</td><td>{trail(d, a.s, o.person).map((t, i) => <p key={i}>{t.text}</p>)}{!trail(d, a.s, o.person).length && "Named on the last deed"}</td></tr>)}
          {a.s.open.map((o) => <tr key={`open-${o.person}`} className="stop-row"><td><button type="button" className="linklike" onClick={() => pick(o.person)}>{nameOf(d, o.person)}</button><p className="small">Not settled</p></td><td className="num"><b>{show(o.share)}</b></td><td className="num">{percent(o.share)}</td><td><p>{o.why}</p><p>{o.need}</p></td></tr>)}
        </tbody></table>
        <p className="small soft">The shares add up to {show(a.held)}{a.s.open.length > 0 && `, with ${show(a.open)} not settled`}. For attorney review.</p>
        {a.s.life.map((l) => <p key={`${l.holder}${l.from}`}><b>{nameOf(d, l.holder)}</b> also has the use of {show(l.share)} for life.</p>)}
      </section>
      <section aria-labelledby="down"><h2 id="down">How it came down</h2>
        <ol className="deaths">{a.s.steps.map((s, i) => <li key={i}><p className="when">{long(s.date)}</p><div><h3>{s.kind === "deed" ? `${nameOf(d, s.person)} deeded ${show(s.held)}` : `${nameOf(d, s.person)} died holding ${show(s.held)}`}</h3><p>{(s.rule ? s.words.slice(1) : s.words).join(" ")}</p>{s.takers.length > 0 && <p className="small">{s.takers.map((t) => `${nameOf(d, t.person)} ${show(t.share)}`).join(", ")}</p>}{s.rule && <p className="small soft">{s.words[0]}</p>}</div></li>)}</ol>
        {!a.s.steps.length && <p>Nobody on the last deed has died yet, so nothing has moved.</p>}
        {used.length > 0 && <details><summary>The law used, with links to the text</summary><ul className="law">{used.map((v) => <li key={v.id}><p><b>{v.name}</b>, for deaths from {long(v.from)}{v.to ? ` to ${long(v.to)}` : " on"}. {v.short}</p><ul className="dots small">{v.cites.map((c) => <li key={c}><a href={sources[c].url} target="_blank" rel="noreferrer">{sources[c].name}</a></li>)}</ul></li>)}</ul><p className="small soft">We read these on December 30 and 31, 2026.</p>{extra.length > 0 && <><p className="small">For this family also, read on January 2, 2027:</p><ul className="dots small">{extra.map((c) => <li key={c}><a href={sources[c].url} target="_blank" rel="noreferrer">{sources[c].name}</a></li>)}</ul></>}</details>}
      </section>
    </div>
  );
}

function Printing({ d, a, change, id, flush }: Part & { id: string; flush: () => Promise<boolean> }) {
  const [busy, setBusy] = useState(""), [error, setError] = useState(""), [said, setSaid] = useState(""), set = (x: Partial<typeof d.affiant>) => change((c) => ({ ...c, affiant: { ...c.affiant, ...x } }));
  const run = async (what: Print) => {
    setBusy(what); setError(""); setSaid("");
    try {
      if (!(await flush())) throw new Error("Your last change is not saved yet, so nothing was printed. Try again.");
      const res = await fetch(`/api/titles/${id}/print`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ what }) });
      if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? "That did not print. Try again.");
      const name = decodeURIComponent(/filename\*=UTF-8''([^;]+)/.exec(res.headers.get("content-disposition") ?? "")?.[1] ?? "heirtree.pdf"), url = URL.createObjectURL(await res.blob()), el = document.createElement("a");
      el.href = url; el.download = name; el.click(); setTimeout(() => URL.revokeObjectURL(url), 10_000); setSaid(`Saved ${name} to your downloads.`);
    } catch (e) { setError((e as Error).message); } finally { setBusy(""); }
  };
  return (
    <div className="two printing">
      <section aria-labelledby="papers-out"><h2 id="papers-out">Papers to print</h2>
        {a.missing.length > 0 && <p>{needs(a)}. The papers say so where it matters.</p>}
        <p role="alert">{error}</p><p role="status">{said}</p>
        <ul>{prints.filter((p) => p !== "facts" || d.state === "VA").map((p) => <li key={p}><div><h3>{printNames[p][0]}</h3><p>{printNames[p][1]}</p></div><button type="button" className="quiet" disabled={!!busy} onClick={() => void run(p)}>{busy === p ? "Making it" : "Download"}<span className="hidden"> {printNames[p][0]}</span></button></li>)}</ul></section>
      <section className="panel stack" aria-labelledby="swears"><h2 id="swears">Who will swear to the affidavit</h2><p>Someone who knew the family for years and takes nothing from the land is the strongest witness.</p>
        <Text label="Name" value={d.affiant.name} max={100} onChange={(name) => set({ name })} /><Text label="Address" value={d.affiant.place} max={160} onChange={(place) => set({ place })} /><Text label="Years they knew the family" value={d.affiant.years} max={10} onChange={(years) => set({ years })} /><Text label="How they knew the family" area value={d.affiant.how} max={400} onChange={(how) => set({ how })} /></section>
    </div>
  );
}
