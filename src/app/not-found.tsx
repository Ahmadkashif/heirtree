import Link from "next/link";
import { Gate } from "@/site/frame";
export default function NotFound() { return <Gate title="We can't find that page"><p>The link may be old, or it may have been switched off. If an office sent it to you, ask them for a new one.</p><p><Link href="/">Go to the home page</Link></p></Gate>; }
