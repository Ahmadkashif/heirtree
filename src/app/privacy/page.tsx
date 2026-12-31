import type { Metadata } from "next";
import Link from "next/link";
import { Site } from "@/site/frame";
export const metadata: Metadata = { title: "Privacy", description: "What Heirtree keeps, why, and how to remove it." };
export default function Page() {
  return <Site><div className="wrap page prose"><h1>Privacy</h1><p>Files about family land hold private facts about real people. This is what we keep and what we do with it.</p>
    <h2>What we keep</h2><ul><li>Your name, email address and a scrambled form of your password.</li><li>The files you make: land, names, dates, family links, notes and scans.</li><li>A history of who changed what, so your office can check it.</li><li>Messages that a family sends you from a private page.</li><li>The network address behind a request, for a short time, to stop people guessing passwords.</li></ul>
    <h2>What we don&apos;t do</h2><ul><li>We don&apos;t sell or share your files, or use them to train anything.</li><li>We don&apos;t look up living heirs or store their addresses. There is no box for it.</li><li>We don&apos;t use advertising or tracking cookies. One cookie keeps you signed in.</li></ul>
    <h2>Who else handles it</h2><p>If you pay, Stripe handles the card and we never see its number. An email provider delivers messages such as password resets.</p>
    <h2>Private pages for families</h2><p>A private page shows the land, the last owner&apos;s name and the facts that still need a paper. It opens only with its link, ends on the date shown when you make it, and you can switch it off at any time.</p>
    <h2>Removing it</h2><p>Delete a file and its scans go with it. Owners can download or delete a whole workspace under Settings. You can delete your account under Account. The sample workspace is deleted after 24 hours. <Link prefetch={false} href="/contact">Write to us</Link> if you are named in a file and have a question. We will pass it to the office that holds the file.</p></div></Site>;
}
