import type { Metadata } from "next";
import { ContactForm } from "@/client/contact";
import { Gate } from "@/site/frame";
export const metadata: Metadata = { title: "Contact", description: "Write to Heirtree." };
export default function Page() { return <Gate title="Write to us"><p>A question, a mistake in a rule, or a state you need. Please leave out the private details of a family.</p><ContactForm /></Gate>; }
