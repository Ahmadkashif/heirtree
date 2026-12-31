import { changesTo, getTitle } from "@/product/titles";
import { api } from "@/server/api";

export const GET = api(({ ws, params }) => ({ changes: changesTo(ws, getTitle(ws.data, params.id).id) }));
