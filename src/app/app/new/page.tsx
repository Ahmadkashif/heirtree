import type { Metadata } from "next";
import { NewTitleForm } from "@/client/app/new-title";
import { pageWorkspace } from "@/server/page";
export const metadata: Metadata = { title: "Add a file" };
export default async function Page() { await pageWorkspace(); return <div className="narrow"><h1>Add a file</h1><NewTitleForm /></div>; }
