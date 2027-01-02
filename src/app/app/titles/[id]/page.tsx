import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TitleScreen } from "@/client/title";
import { askOwner, canDelete } from "@/product/finished";
import { getTitle, messagesOf, WHY } from "@/product/titles";
import { Oops } from "@/server/errors";
import { pageWorkspace } from "@/server/page";
import { getShare } from "@/server/share";
import { dayOf, today, zoneOf } from "@/server/zone";

export const metadata: Metadata = { title: "File" };
export default async function Page({ params, searchParams }: PageProps<"/app/titles/[id]">) {
  const { id } = await params, { tab } = await searchParams, ws = await pageWorkspace();
  const title = (() => { try { return getTitle(ws.data, id); } catch (e) { if (e instanceof Oops && e.status === 404) notFound(); throw e; } })();
  const start = (["family", "shares", "proof", "land", "print", "ask", "changes"] as const).find((t) => t === tab) ?? "family";
  return <TitleScreen title={title} link={getShare(ws, "title", id)} messages={messagesOf(ws.id, id).map((m) => ({ ...m, day: dayOf(ws, m.created_at) }))} today={today(ws)} zone={zoneOf(ws).zone} start={start} keep={canDelete(ws, title) ? null : `${WHY} ${askOwner(ws)}`} />;
}
