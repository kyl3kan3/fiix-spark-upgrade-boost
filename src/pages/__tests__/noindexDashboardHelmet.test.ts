import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { classifySeoPath } from "@/lib/seoRouting";

const NOINDEX_DASHBOARD_PAGES: { path: string; file: string }[] = [
  { path: "/reports", file: "src/pages/ReportsPage.tsx" },
  { path: "/requests", file: "src/pages/RequestsInboxPage.tsx" },
  { path: "/vendors", file: "src/pages/VendorsPage.tsx" },
  { path: "/assets", file: "src/pages/AssetsPage.tsx" },
  { path: "/notifications/email-log", file: "src/pages/MyEmailLogPage.tsx" },
];

describe("noindex dashboard pages omit page-level canonical links", () => {
  for (const { path, file } of NOINDEX_DASHBOARD_PAGES) {
    describe(file, () => {
      const source = readFileSync(resolve(process.cwd(), file), "utf8");

      it(`is classified noindex for ${path}`, () => {
        expect(classifySeoPath(path)).toBe("noindex");
      });

      it("does not declare <link rel=\"canonical\"> in page Helmet", () => {
        expect(source).not.toMatch(/<link\s+rel=["']canonical["']/);
      });
    });
  }
});