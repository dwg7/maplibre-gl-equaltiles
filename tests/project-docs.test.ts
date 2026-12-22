// The project documents that the Digital Public Goods Standard asks for: they must exist,
// carry no unfilled placeholders, and link only to files that exist in the repository.
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const DOCS = [
  "README.md",
  "LICENSE",
  "GOVERNANCE.md",
  "MAINTAINERS.md",
  "CONTRIBUTING.md",
  "CODE_OF_CONDUCT.md",
  "SECURITY.md",
  "SUPPORT.md",
  "PRIVACY.md",
  "DO_NO_HARM.md",
  "docs/DPG.md",
  ".github/CODEOWNERS",
  ".github/PULL_REQUEST_TEMPLATE.md",
  ".github/ISSUE_TEMPLATE/bug_report.yml",
  ".github/ISSUE_TEMPLATE/feature_request.yml",
  ".github/ISSUE_TEMPLATE/config.yml",
];

const read = (p: string) => readFileSync(join(root, p), "utf8");

describe("project documents", () => {
  it.each(DOCS)("%s exists", (p) => {
    expect(existsSync(join(root, p))).toBe(true);
  });

  it.each(DOCS.filter((p) => existsSync(join(root, p))))("%s has no unfilled placeholder", (p) => {
    expect(read(p)).not.toMatch(/\bTBD|\[INSERT|\bTODO\b|\bFIXME\b|<your |example\.com/i);
  });

  it.each(DOCS.filter((p) => p.endsWith(".md") && existsSync(join(root, p))))(
    "the relative links in %s point to files that exist",
    (p) => {
      const missing: string[] = [];
      for (const m of read(p).matchAll(/\]\(([^)\s]+)\)/g)) {
        const target = m[1]!.split("#")[0]!;
        if (!target || /^[a-z]+:/i.test(target)) continue;
        if (!existsSync(join(root, dirname(p), target))) missing.push(target);
      }
      expect(missing).toEqual([]);
    },
  );

  it("docs/DPG.md answers all nine indicators of the DPG Standard", () => {
    const dpg = read("docs/DPG.md");
    for (let i = 1; i <= 9; i++) expect(dpg).toMatch(new RegExp(`^## ${i}\\. `, "m"));
  });

  it("the README links every project document", () => {
    const readme = read("README.md");
    for (const p of DOCS.filter((d) => d.endsWith(".md") && d !== "README.md" && !d.startsWith(".github"))) {
      expect(readme).toContain(`](${p})`);
    }
  });
});
