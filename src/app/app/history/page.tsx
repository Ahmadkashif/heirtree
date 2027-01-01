import type { Metadata } from "next";
import { history } from "@/server/audit";
import { pageWorkspace } from "@/server/page";
import { zoneOf } from "@/server/zone";

const words: Record<string, string> = { "title.added": "added", "title.changed": "changed", "title.undone": "undid a change to", "title.wrote": "sent a message about", "title.printed": "printed from", "title.closed": "closed", "title.reopened": "opened again", "title.deleted": "deleted", "file.added": "added", "file.deleted": "deleted", "file.removed": "removed for good", "link.made": "made a private link:", "link.renewed": "renewed a private link:", "link.stopped": "switched off a private link:", "workspace.exported": "downloaded everything", "member.invited": "invited", "member.joined": "joined as", "member.role": "changed the role of", "member.left": "no longer includes", "invitation.cancelled": "cancelled the invitation to", "workspace.created": "set up", "workspace.zone": "changed the time zone", "workspace.renamed": "renamed the workspace to" };
export const metadata: Metadata = { title: "History" };

export default async function Page() {
  const ws = await pageWorkspace(), time = new Intl.DateTimeFormat("en-US", { timeZone: zoneOf(ws).zone, month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit", timeZoneName: "short" });
  return (
    <>
      <h1>History</h1>
      <p style={{ margin: ".5rem 0 1rem" }}>The last 200 changes by anyone in your workspace. The full record is in the download on the settings page.</p>
      <ul className="changes" style={{ maxWidth: "46rem" }}>{history(ws.id, { count: 200 }).map((h) => (
        <li key={h.id}><p style={{ overflowWrap: "anywhere" }}>{h.user_name} {words[h.action] ?? h.action.replace(".", " ")}{h.subject && ` ${h.subject}`}</p><small className="soft"><time dateTime={h.at}>{time.format(new Date(h.at))}</time></small></li>
      ))}</ul>
    </>
  );
}
