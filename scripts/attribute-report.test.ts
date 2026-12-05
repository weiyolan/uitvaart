import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";

const run = (...a: string[]) =>
  execFileSync("npx", ["tsx", "scripts/attribute-report.ts", ...a], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });

describe("attribute-report --merge", () => {
  it("counts one file", () => {
    expect(run("--file", "scripts/__fixtures__/attrs-a.ndjson")).toMatch(/Documents: 1\nTotal unique attributes: 4/);
  });
  it("merges a second file, replacing docs with the same _id", () => {
    // root + _id,_type,foo,qux,bar,bar.baz = 7 (the first "a" is replaced, so no extra path)
    expect(run("--file", "scripts/__fixtures__/attrs-a.ndjson", "--merge", "scripts/__fixtures__/attrs-b.ndjson")).toMatch(
      /Documents: 2\nTotal unique attributes: 7/,
    );
  });
});
