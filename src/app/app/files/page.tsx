import type { Metadata } from "next";
import { product } from "@config";
import { Do, UploadForm } from "@/client/account-forms";
import { scanIn } from "@/product/scans";
import { listFiles } from "@/server/files";
import { pageWorkspace } from "@/server/page";

export const metadata: Metadata = { title: "Papers" };

export default async function Page() {
  const ws = await pageWorkspace();
  const files = listFiles(ws.id);
  return (
    <>
      <h1>Papers</h1>
      <p style={{ margin: ".5rem 0 1.5rem" }}>Every scan your workspace holds. Scans you add inside a file are here too.</p>
      <div className="panel" style={{ maxWidth: "30rem" }}><UploadForm accept={product.uploads.types.join(",")} /></div>
      {files.length === 0 && <p style={{ marginTop: "1.5rem" }}>No papers yet. Add a PDF or a picture, up to {product.uploads.maxMb} MB.</p>}
      <ul style={{ marginTop: "1.5rem", maxWidth: "46rem" }}>{files.map((f) => {
        const kept = scanIn(ws.id, f.id);
        return (
          <li key={f.id} className="paper-line"><a href={`/api/files/${f.id}`}>{f.name}</a> {kept === "record" ? <span>Kept with a title file</span>
            : kept === "loose" ? <Do path={`/api/files/${f.id}`} method="DELETE" confirm={`Delete ${f.name}?`}>Delete</Do>
              : ws.role === "owner" ? <Do path={`/api/files/${f.id}/for-good`} method="DELETE" confirm={`Remove ${f.name} for good? It was taken off a title file. Undo won't bring it back.`}>Remove for good</Do>
                : <span>Taken off a title file, kept for Undo. Only an owner can remove it for good.</span>}</li>
        );
      })}</ul>
    </>
  );
}
