"use client";
import { useId } from "react";
import { Form } from "../form";
import { send } from "../send";
export function MessageForm({ token }: { token: string }) {
  const id = useId();
  return <Form button="Send to the office" action={async (v, f) => { await send(`/api/shared/${token}`, v); f.reset(); return "Sent. They will see it on their screen."; }}>
    <p data-part="field"><label htmlFor={id}>Your message</label><textarea id={id} name="text" required maxLength={2000} aria-describedby={`${id}-h`} /><small id={`${id}-h`}>Please don&apos;t send Social Security numbers here.</small></p></Form>;
}
