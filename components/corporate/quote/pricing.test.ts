/* The ported pricing must give the same totals and verdicts as the design's engine.
   The engine's own ticket()/verdict() source is extracted from engine.js and run
   against a matrix of answers; its HTML and internal totals are compared with
   estimate() (which works on option keys, the engine on English labels). */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { QUOTE_DEFAULTS as C } from "../content/quote";
import { amt0, estimate, rangeMax, type PricingInput } from "./pricing";

type EngineOut = { tot: number; pSub: number; vSub: number; pL: number; pW: number; vL: number; vW: number; trv: number; prep: number };
type Engine = { ticket: (o: Record<string, unknown>) => string; BUD: Record<string, number>; out: EngineOut };

function loadEngine(hours: { v: number }): Engine {
  const src = readFileSync(join(__dirname, "../../../scripts/corporate/reference/engine.js"), "utf8");
  const line = (re: RegExp) => {
    const m = src.match(re);
    if (!m) throw new Error("engine source not found: " + re);
    return m[0];
  };
  let ticket = line(/^function ticket\(o\)\{[\s\S]*?\n\}/m);
  // Expose the engine's internal totals (the ticket only prints rounded ranges).
  ticket = ticket.replace(
    "const [vd,vc]=verdict(tot,o.budget);",
    "const [vd,vc]=verdict(tot,o.budget);Object.assign(__out,{tot,pSub,vSub,pL,pW,vL,vW,trv,prep});",
  );
  const code = [
    line(/^const HN=.*$/m),
    line(/^const cHrs=.*$/m),
    line(/^const LIC=.*$/m),
    line(/^const LICN=.*$/m),
    line(/^const BUD=.*$/m),
    line(/^const amt=.*$/m),
    line(/^const H=.*$/m),
    line(/^const M=.*$/m),
    line(/^const BL=.*$/m),
    line(/^const R=.*$/m),
    line(/^const I=.*$/m),
    line(/^const S=.*$/m),
    line(/^const GH=.*$/m),
    line(/^const SH=.*$/m),
    line(/^function verdict\(.*$/m),
    ticket,
    "return {ticket,BUD};",
  ].join("\n");
  const out = {} as EngineOut;
  const document = { getElementById: () => ({ value: String(hours.v) }) };
  const f = new Function("CT", "REF", "dstr", "tstr", "document", "__out", code) as (...a: unknown[]) => Omit<Engine, "out">;
  return { ...f({ disp: "+32 476 50 62 09" }, "Q2026-550", "29/11/2026", "13:41", document, out), out };
}

const hours = { v: 8 };
const E = loadEngine(hours);
const val = <T extends { key: string; value: string }>(list: T[], k: string) => list.find((x) => x.key === k)!.value;
const eu = (n: number) => "€" + n.toLocaleString("en-GB");
const BV = C.budget.values;
const BT = BV.length - 1;
/** Budget text the range slider writes, registered the way the engine's slider does. */
function budgetText(a: number, b: number, off: boolean) {
  if (off) return C.budget.offLabel;
  const v = eu(BV[a]) + " – " + eu(BV[b]) + (b === BT ? "+" : "");
  E.BUD[v] = b === BT ? 1e9 : BV[b];
  return v;
}

const VERDICT_TEXT = { ok: "✓ WITHIN REACH", mid: "≈ CLOSE", far: "→ LET’S TALK SCOPE" } as const;

function subsets<T>(xs: T[]): T[][] {
  return xs.reduce<T[][]>((acc, x) => acc.concat(acc.map((s) => [...s, x])), [[]]);
}

describe("pricing matches the engine", () => {
  const budgets: [number, number, boolean][] = [
    [4, 7, true],
    [0, 1, false],
    [4, 7, false],
    [6, 9, false],
    [9, 12, false],
    [12, BT, false],
  ];
  const cases: PricingInput[] = [];
  const budgetOf = new Map<PricingInput, string>();
  for (const days of [1, 2, 3, 10])
    for (const h of [2, 5, 8, 12, 14])
      for (const medium of C.medium.map((m) => m.key))
        for (const rush of subsets(C.rush.map((r) => r.key)))
          for (const speed of C.speed.map((s) => s.key))
            for (const lic of C.lic.map((l) => l.key))
              for (const credit of C.credit.map((c) => c.key))
                for (const abroad of [false, true]) {
                  const [a, b, off] = budgets[cases.length % budgets.length];
                  const o: PricingInput = { days, hours: h, medium, rush, speed, lic, credit, abroad, budgetMax: rangeMax(C, b, off) };
                  budgetOf.set(o, budgetText(a, b, off));
                  cases.push(o);
                }

  it(`same totals, ranges and verdicts for ${cases.length} answer sets`, () => {
    let checked = 0;
    for (const o of cases) {
      hours.v = o.hours;
      const budget = budgetOf.get(o)!;
      const html = E.ticket({
        type: "Conference or summit",
        event: "",
        date: "",
        dateOk: false,
        loc: "",
        abroad: o.abroad,
        days: o.days,
        hours: "custom",
        medium: o.medium,
        extras: "",
        rushList: o.rush.map((k) => val(C.rush, k)),
        speed: val(C.speed, o.speed),
        lic: val(C.lic, o.lic),
        credit: val(C.credit, o.credit),
        budget,
        pname: "",
        role: "",
        guests: "",
        company: "",
        email: "",
        agency: false,
      });
      const e = estimate(o, C);
      const x = E.out;
      for (const k of ["tot", "pSub", "vSub", "pL", "pW", "vL", "vW", "trv", "prep"] as const) {
        const mine = k === "tot" ? e.total : e[k];
        expect(mine, `${k} ${JSON.stringify(o)}`).toBeCloseTo(x[k], 6);
      }
      expect(html).toContain(`<small>FROM</small> €${amt0(e.lo)}</div>`);
      expect(html).toContain(`<span>PROJECTS LIKE THIS</span><span>€${amt0(e.lo)} – €${amt0(e.hi)}</span>`);
      const vd = html.match(/data-id="vd"><span>BUDGET CHECK<\/span><span>([^<]*)</);
      if (e.verdict) {
        expect(vd?.[1], JSON.stringify(o)).toBe(VERDICT_TEXT[e.verdict]);
        expect(html).toContain(`<div class="row two ${e.verdict}" data-id="vd">`);
      } else expect(vd).toBeNull();
      checked++;
    }
    expect(checked).toBe(cases.length);
  });

  it("verdict thresholds", () => {
    const base: PricingInput = { days: 1, hours: 8, medium: "photo", rush: [], speed: "standard", lic: "standard", credit: "with", abroad: false, budgetMax: 3000 };
    // 1 day photo, standard: 850 + 150 + 850 = 1850 → 0.85 × 1850 = 1572.5
    expect(estimate(base, C).total).toBe(1850);
    expect(estimate({ ...base, budgetMax: 1572.5 }, C).verdict).toBe("ok");
    expect(estimate({ ...base, budgetMax: 1500 }, C).verdict).toBe("mid");
    expect(estimate({ ...base, budgetMax: 1000 }, C).verdict).toBe("far");
    expect(estimate({ ...base, budgetMax: null }, C).verdict).toBe("");
    expect(estimate(base, C).lo).toBe(1400);
    expect(estimate(base, C).hi).toBe(2100);
  });
});
