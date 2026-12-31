import { removeForGood } from "@/product/scans";
import { api } from "@/server/api";

export const DELETE = api(({ ws, params }) => removeForGood(ws, params.id));
