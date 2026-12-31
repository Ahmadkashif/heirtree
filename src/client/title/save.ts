"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Doc } from "@/product/doc";
import type { Title } from "@/product/titles";
import { send } from "../send";

export type Change = (f: (d: Doc) => Doc) => void;
/** Holds one title on the screen and saves every change on its own, one after the other, so Undo takes back one change. */
export function useTitle(first: Title) {
  const [doc, setDoc] = useState(first.doc);
  const [state, setState] = useState<"saved" | "saving" | "error">("saved");
  const [error, setError] = useState("");
  const latest = useRef(first.doc), queue = useRef<Doc[]>([]), version = useRef(first.version), running = useRef<Promise<boolean> | null>(null);

  /** Saves now what is not saved yet. True when all is safe on the server. */
  const flush = useCallback((): Promise<boolean> => {
    // With nothing to send the work below would end before `running` is set, and block every later save.
    if (!running.current && !queue.current.length) { setState("saved"); return Promise.resolve(true); }
    return (running.current ??= (async () => {
      try {
        while (queue.current.length) {
          setState("saving");
          const { title } = await send<{ title: Title }>(`/api/titles/${first.id}`, { version: version.current, doc: queue.current[0] }, "PUT");
          version.current = title.version; queue.current.shift();
        }
        setState("saved"); setError("");
        return true;
      } catch (e) { setState("error"); setError((e as Error).message); return false; } finally { running.current = null; }
    })());
  }, [first.id]);

  const change: Change = useCallback((f) => {
    latest.current = f(latest.current); queue.current.push(latest.current);
    setDoc(latest.current); setState("saving"); void flush();
  }, [flush]);

  const undo = useCallback(async () => {
    if (!(await flush())) return;
    try {
      const { title } = await send<{ title: Title }>(`/api/titles/${first.id}/undo`, { version: version.current });
      version.current = title.version; latest.current = title.doc; setDoc(title.doc); setError("");
    } catch (e) { setError((e as Error).message); }
  }, [first.id, flush]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (queue.current.length) { void flush(); e.preventDefault(); } };
    window.addEventListener("beforeunload", warn);
    return () => { window.removeEventListener("beforeunload", warn); void flush(); };
  }, [flush]);
  return { doc, change, undo, flush, state, error };
}
