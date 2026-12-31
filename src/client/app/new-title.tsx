"use client";
import { toWhen } from "@/product/bring";
import type { Title } from "@/product/titles";
import { stateNames } from "@/product/words";
import { Field, Form } from "../form";
import { send } from "../send";
export function NewTitleForm() {
  return <Form button="Start the family tree" action={async (v) => { const died = v.died ? toWhen(String(v.died)) : ""; if (v.died && !died) throw new Error("We could not read that date. Try 1974, March 1974 or 3/12/1974."); const { title } = await send<{ title: Title }>("/api/titles", { ...v, died }); window.location.assign(`/app/titles/${title.id}`); }}>
    <Field label="Name of the land" name="name" maxLength={120} hint="Like Lot 14, Mill Road." /><p data-part="field"><label htmlFor="new-state">State where the land is</label><select id="new-state" name="state" required defaultValue=""><option value="">Choose</option>{stateNames.map(([c, n]) => <option key={c} value={c}>{n}</option>)}</select><small>We cover South Carolina and Virginia so far.</small></p>
    <Field label="County or city" name="county" maxLength={60} required={false} /><Field label="Owner on the last deed" name="owner" maxLength={100} hint="You can add more owners later." /><Field label="When they died" name="died" maxLength={30} required={false} hint="A year is enough for now. Leave it blank if you don't know." /></Form>;
}
