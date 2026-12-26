import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

const origin = "https://maintenease.example";
const image = "https://maintenease.com/og-image.png?v=5";
const crawlers = [
  { name: "Facebook", ua: "facebookexternalhit/1.1" },
  { name: "LinkedIn", ua: "LinkedInBot/1.0" },
  { name: "Twitter", ua: "Twitterbot/1.0" },
];
const authHtml = `<html><head>
  <meta name="robots" content="noindex,nofollow">
  <meta property="og:image" content="${image}">
  <meta property="og:title" content="Sign in to MaintenEase">
  <meta property="og:description" content="Sign in">
</head></html>`;
const marketingHtml = `<html><head>
  <meta property="og:image" content="${image}">
  <meta property="og:title" content="MaintenEase pricing">
  <meta property="og:description" content="Compare plans">
  <meta property="og:url" content="${origin}/pricing">
  <link rel="canonical" href="${origin}/pricing">
</head></html>`;

function mockSite({ auth = authHtml, marketing = marketingHtml, authListed = false } = {}) {
  const sitemap = `<urlset><url><loc>${origin}/pricing</loc></url>${
    authListed ? `<url><loc>${origin}/auth</loc></url>` : ""
  }</urlset>`;
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string, options?: RequestInit) => {
      if (options?.method && options.method !== "GET") {
        throw new Error("Unexpected non-GET request");
      }
      if (input === `${origin}/sitemap.xml`) return new Response(sitemap);
      if (input === `${origin}/auth`) return new Response(auth);
      if (input === `${origin}/pricing`) return new Response(marketing);
      throw new Error("Unexpected request in offline fixture");
    }),
  );
}

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv("BASE_URL", origin);
  vi.stubEnv("FB_APP_ACCESS_TOKEN", "");
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("social crawler route policies", () => {
  test.each(crawlers)("accepts intentionally non-indexable /auth for $name", async crawler => {
    mockSite();
    const { checkOne } = await import("../../scripts/check-social-cache");
    expect(await checkOne("/auth", crawler)).toMatchObject({ ok: true, messages: [] });
  });

  test("fails if /auth is accidentally indexable or in the sitemap", async () => {
    mockSite({ auth: authHtml.replace("noindex,nofollow", "index,nofollow"), authListed: true });
    const { checkOne } = await import("../../scripts/check-social-cache");
    expect(await checkOne("/auth", crawlers[0])).toMatchObject({
      ok: false,
      messages: [
        "Non-indexable route is missing robots noindex",
        "Non-indexable route is listed in sitemap.xml",
      ],
    });
  });

  test("still passes marketing URLs with the expected preview and sitemap", async () => {
    mockSite();
    const { checkOne } = await import("../../scripts/check-social-cache");
    expect(await checkOne("/pricing", crawlers[0])).toMatchObject({ ok: true, messages: [] });
  });

  test("keeps required marketing metadata and canonical checks", async () => {
    mockSite({
      marketing: marketingHtml
        .replace(/<meta property="og:url"[^>]+>/, "")
        .replace("rel=\"canonical\" href=\"https://maintenease.example/pricing\"", 'rel="canonical" href="https://maintenease.example/wrong"')
        .replace(image, "https://maintenease.example/stale.png"),
    });
    const { checkOne } = await import("../../scripts/check-social-cache");
    expect(await checkOne("/pricing", crawlers[0])).toMatchObject({
      ok: false,
      messages: expect.arrayContaining([
        expect.stringContaining("og:image mismatch"),
        "og:url missing",
        expect.stringContaining("canonical does not match request URL"),
      ]),
    });
  });
});
