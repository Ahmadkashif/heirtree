import { z } from "zod";
import { undo } from "@/product/titles";
import { api } from "@/server/api";

export const POST = api(async ({ ws, params, body }) => ({ title: undo(ws, params.id, (await body(z.object({ version: z.number().int() }))).version) }));
