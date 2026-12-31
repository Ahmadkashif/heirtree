"use client";
import { useEffect, useId, useState } from "react";
import { long } from "@/engine";
import { toWhen } from "@/product/bring";
import { goodShare } from "@/product/doc";

type Base = { label: string; value: string; onChange: (v: string) => void; hint?: string; hideLabel?: boolean };
/** A box that saves when the person leaves it. `read` turns what they typed into what we keep, or null when it can't be read. */
function Box({ label, value, onChange, hint, hideLabel, show = value, read, wrong, max = 120, area, place }: Base & { show?: string; read?: (s: string) => string | null; wrong?: string; max?: number; area?: boolean; place?: string }) {
  const id = useId(), [text, setText] = useState(show), [bad, setBad] = useState(false);
  useEffect(() => { setText(show); setBad(false); }, [show]);
  const done = () => { const t = text.trim(), v = read ? read(t) : t; setBad(v === null); if (v !== null) { if (v !== value) onChange(v); else setText(show); } };
  const about = [hint && `${id}-h`, bad && `${id}-e`].filter(Boolean).join(" ") || undefined;
  const props = { id, value: text, maxLength: max, placeholder: place, "aria-label": hideLabel ? label : undefined, "aria-describedby": about, "aria-invalid": bad || undefined, onBlur: done, onChange: (e: { target: { value: string } }) => setText(e.target.value) };
  return <div className="field">{!hideLabel && <label htmlFor={id}>{label}</label>}{area ? <textarea {...props} /> : <input type="text" autoComplete="off" {...props} onKeyDown={(e) => { if (e.key === "Enter") done(); }} />}{hint && <small id={`${id}-h`}>{hint}</small>}{bad && <small id={`${id}-e`} role="alert">{wrong}</small>}</div>;
}
export const Text = (p: Base & { max?: number; area?: boolean; place?: string }) => <Box {...p} />;
export const Name = (p: Base) => <Box {...p} max={100} read={(s) => s || null} wrong="Give a name" />;
export const When = (p: Base) => <Box {...p} max={30} show={p.value ? long(p.value) : ""} place="Year or full date" read={(s) => (s ? toWhen(s) || null : "")} wrong="Try 1974, March 1974 or 3/12/1974" />;
export const Share = (p: Base) => <Box {...p} max={24} place="1/3" read={(s) => (/^all$/i.test(s) ? "1" : goodShare(s) ? s : null)} wrong="Type a fraction, like 1/3" />;
export function Pick<T extends string>({ label, value, options, onChange, hideLabel, hint }: { label: string; value: T; options: readonly (readonly [T, string])[]; onChange: (v: T) => void; hideLabel?: boolean; hint?: string }) {
  const id = useId();
  return <div className="field">{!hideLabel && <label htmlFor={id}>{label}</label>}<select id={id} value={value} aria-label={hideLabel ? label : undefined} aria-describedby={hint ? `${id}-h` : undefined} onChange={(e) => onChange(e.target.value as T)}>{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>{hint && <small id={`${id}-h`}>{hint}</small>}</div>;
}
