import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// A172: package.json named data and docs whole in `files` with no "private", so an npm publish
// from the dev tree would ship what the export allow-list withholds (docs/v2, census evidence).
describe("package.json cannot be published to npm", () => {
  it("is private", () => {
    const pkg = JSON.parse(readFileSync(join(__dirname, "..", "..", "package.json"), "utf-8"));
    expect(pkg.private).toBe(true);
  });
});
