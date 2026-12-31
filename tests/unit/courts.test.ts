import { expect, test } from "vitest";
import { courts } from "@/site/courts";
import { score, totalsOf } from "@/site/score";

test.each(courts)("$name, $cite", (c) => { const s = score(c); expect(s.ours).toBe(s.want); expect(s.life).toBe(c.life ?? ""); });
test("against the simple ways", () => { console.log(JSON.stringify(totalsOf())); for (const c of courts) { const s = score(c); console.log(c.name, "| today:", s.today, s.todaySays, "| equal:", s.equal); } });
