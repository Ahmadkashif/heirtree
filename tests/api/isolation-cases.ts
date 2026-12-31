import { readDoc } from "@/product/doc";
import { pdf, type Person, upload } from "./helpers";

export const lot = { name: "Lot SECRET-A", state: "SC", owner: "Ezra Pell", died: "1961" };
const title = async (p: Person) => `/api/titles/${(await p.ok("POST", "/api/titles", lot)).title.id}`;
const doc = readDoc({ name: "Stolen", state: "SC" });

/**
 * One line for each address with an id in it. `make` creates the thing as its owner and returns its address.
 * The isolation test tries every method on it from another workspace. A route that is missing here fails the test.
 */
export const cases: Record<string, { make: (p: Person) => Promise<string>; change?: unknown }> = {
  "/api/files/[id]": { make: async (p) => `/api/files/${(await p.ok("POST", "/api/files", upload("secret.pdf", pdf))).file.id}` },
  "/api/files/[id]/for-good": { make: async (p) => `/api/files/${(await p.ok("POST", "/api/files", upload("secret.pdf", pdf))).file.id}/for-good` },
  "/api/titles/[id]": { make: title, change: { version: 1, doc, closed: true } },
  "/api/titles/[id]/changes": { make: async (p) => `${await title(p)}/changes` },
  "/api/titles/[id]/print": { make: async (p) => `${await title(p)}/print`, change: { what: "shares" } },
  "/api/titles/[id]/read": { make: async (p) => `${await title(p)}/read` },
  "/api/titles/[id]/undo": { make: async (p) => `${await title(p)}/undo`, change: { version: 1 } },
};

/** Routes that do not need a workspace. Everything else must answer 401 to a stranger. */
export const open = ["/api/auth/[...all]", "/api/health", "/api/sample", "/api/contact", "/api/billing/webhook", "/api/shared/[token]"];
