#!/usr/bin/env node
import { randomUUID } from "node:crypto";

const base = (process.argv[2] || process.env.SEO_BASE_URL || "https://maintenease.com").replace(/\/$/, "");
const failures = [];
const pass = (message) => console.log(`✓ ${message}`);
const fail = (message) => { failures.push(message); console.error(`✗ ${message}`); };

async function request(path, redirect = "manual") {
  const response = await fetch(`${base}${path}`, {
    method: "GET",
    redirect,
    headers: { "User-Agent": "MaintenEase-SEO-live-regression/1.0" },
  });
  return { response, body: await response.text() };
}

const randomPath = `/seo-route-regression-${randomUUID()}`;
for (const path of [randomPath, "/blog/industrial-maintenance-optimization", "/learn/industrial-preventive-maintenance"]) {
  const { response } = await request(path);
  if (response.status !== 404) fail(`${path} returned ${response.status}; expected 404`);
  else if (!/noindex/i.test(response.headers.get("x-robots-tag") ?? "")) fail(`${path} is missing X-Robots-Tag: noindex`);
  else pass(`${path} is a true 404 with an HTTP noindex header`);
}

for (const path of ["/auth", "/auth?signup=true", "/forgot-password", "/help", "/dashboard", "/assets/seo-regression-asset"]) {
  const { response, body } = await request(path);
  if (response.status !== 200) fail(`${path} returned ${response.status}; expected the app shell with 200`);
  else if (!/text\/html/i.test(response.headers.get("content-type") ?? "")) fail(`${path} has ${response.headers.get("content-type") ?? "no Content-Type"}; expected text/html`);
  else if (!/noindex\s*,?\s*nofollow/i.test(response.headers.get("x-robots-tag") ?? "")) fail(`${path} is missing X-Robots-Tag: noindex, nofollow`);
  else if (!/<meta name="robots" content="noindex,nofollow"/i.test(body)) fail(`${path} app shell is missing noindex,nofollow HTML metadata`);
  else if (path.startsWith("/auth") && !/<main[^>]+data-prerender="static"[\s\S]*?<h1[\s>]/i.test(body)) {
    fail(`${path} app shell is missing static sign-in HTML in #root`);
  } else pass(`${path} returns the protected noindex app shell`);
}

const negotiated = await fetch(`${base}/learn/cmms`, {
  method: "GET",
  redirect: "manual",
  headers: {
    Accept: "text/markdown",
    "User-Agent": "MaintenEase-SEO-live-regression/1.0",
  },
});
const negotiatedBody = await negotiated.text();
if (negotiated.status !== 200) fail(`/learn/cmms Markdown negotiation returned ${negotiated.status}`);
else if (!/text\/markdown/i.test(negotiated.headers.get("content-type") ?? "")) fail(`/learn/cmms Markdown negotiation has the wrong Content-Type`);
else if (!/^#\s+What Is a CMMS\?/m.test(negotiatedBody)) fail(`/learn/cmms Markdown negotiation returned the wrong representation`);
else if (!/accept/i.test(negotiated.headers.get("vary") ?? "")) fail(`/learn/cmms Markdown negotiation is missing Vary: Accept`);
else pass(`/learn/cmms serves its Markdown representation when explicitly requested`);

for (const [path, expectedType] of [
  ["/.well-known/api-catalog", "application/linkset+json"],
  ["/.well-known/oauth-authorization-server", "application/json"],
  ["/api/blog.json", "application/json"],
]) {
  const { response } = await request(path);
  if (response.status !== 200) fail(`${path} returned ${response.status}; expected 200`);
  else if (!(response.headers.get("content-type") ?? "").includes(expectedType)) fail(`${path} has the wrong Content-Type`);
  else pass(`${path} exposes the expected machine-readable media type`);
}

for (const path of ["/", "/pricing", "/learn/preventive-maintenance", "/tools/maintenance-sop-generator"]) {
  const { response, body } = await request(path);
  const ordinaryBody = body.replace(/<noscript[\s\S]*?<\/noscript>/gi, "");
  if (response.status !== 200) fail(`${path} returned ${response.status}; expected 200`);
  else if (/noindex/i.test(response.headers.get("x-robots-tag") ?? "")) fail(`${path} unexpectedly carries an HTTP noindex header`);
  else if (!/<link\b[^>]*rel="canonical"/i.test(body)) fail(`${path} is missing a canonical`);
  else if (!/<main[^>]+data-prerender="static"[\s\S]*?<h1[\s>]/i.test(ordinaryBody)) fail(`${path} lacks ordinary build-time HTML with an H1 outside noscript`);
  else pass(`${path} is 200, indexable, canonical, and meaningful without JavaScript`);
}

const redirects = [
  ["/privacy-policy", 301, "/privacy"],
  ["/login", 302, "/auth"],
  ["/contact", 301, "/support"],
  ["/demo", 302, "/auth"],
  ["/blog/how-to-build-an-industrial-preventive-maintenance-plan-in-2026", 301, "/learn/preventive-maintenance"],
  ["/blog/preventative-maintenance-guide", 301, "/learn/preventive-maintenance"],
  ["/learn/asset-management", 301, "/solutions/asset-management-software"],
  ["/feature/Work%20Order%20Management", 301, "/features"],
];
for (const [path, status, destination] of redirects) {
  const { response } = await request(path);
  const location = response.headers.get("location") ?? "";
  if (response.status !== status) fail(`${path} returned ${response.status}; expected ${status}`);
  else if (new URL(location, base).pathname !== destination) fail(`${path} redirects to ${location}; expected ${destination}`);
  else pass(`${path} preserves ${status} → ${destination}`);
}

const baseUrl = new URL(base);
if (baseUrl.hostname === "maintenease.com") {
  const wwwUrl = new URL(`${baseUrl.protocol}//www.${baseUrl.hostname}${randomPath}`);
  const response = await fetch(wwwUrl, {
    method: "GET",
    redirect: "manual",
    headers: { "User-Agent": "MaintenEase-SEO-live-regression/1.0" },
  });
  const location = response.headers.get("location") ?? "";
  const expected = new URL(randomPath, base);
  if (![301, 308].includes(response.status)) fail(`www returned ${response.status}; expected a permanent redirect`);
  else if (new URL(location, base).href !== expected.href) fail(`www redirects to ${location}; expected ${expected.href}`);
  else pass(`www preserves the path and permanently redirects to ${baseUrl.hostname}`);

  const { body: homeBody } = await request("/");
  const staticAsset = homeBody.match(/\/static\/[^"']+\.js/)?.[0];
  if (!staticAsset) fail("Homepage HTML did not reference a /static/*.js asset");
  else {
    const { response } = await request(staticAsset);
    const cacheControl = response.headers.get("cache-control") ?? "";
    if (!/max-age=31536000/i.test(cacheControl) || !/immutable/i.test(cacheControl)) {
      fail(`${staticAsset} has Cache-Control: ${cacheControl || "(missing)"}; expected public, max-age=31536000, immutable`);
    } else pass(`${staticAsset} is long-cache immutable`);
  }

  for (const assetPath of ["/favicon.png", "/og-image.png"]) {
    const { response } = await request(assetPath);
    const cacheControl = response.headers.get("cache-control") ?? "";
    if (!/max-age=31536000/i.test(cacheControl) || !/immutable/i.test(cacheControl)) {
      fail(`${assetPath} has Cache-Control: ${cacheControl || "(missing)"}; expected public, max-age=31536000, immutable`);
    } else pass(`${assetPath} is long-cache immutable`);
  }

  for (const path of ["/", "/pricing", "/auth"]) {
    const { response } = await request(path);
    const csp = response.headers.get("content-security-policy") ?? "";
    const nosniff = response.headers.get("x-content-type-options") ?? "";
    const referrer = response.headers.get("referrer-policy") ?? "";
    if (!/^default-src 'self'/i.test(csp)) fail(`${path} is missing a Content-Security-Policy with default-src 'self'`);
    else if (nosniff.toLowerCase() !== "nosniff") fail(`${path} is missing X-Content-Type-Options: nosniff`);
    else if (!/strict-origin-when-cross-origin/i.test(referrer)) {
      fail(`${path} is missing Referrer-Policy: strict-origin-when-cross-origin`);
    } else pass(`${path} ships HTML security headers`);
  }

  const httpWww = await fetch("http://www.maintenease.com/", {
    method: "GET",
    redirect: "manual",
    headers: { "User-Agent": "MaintenEase-SEO-live-regression/1.0" },
  });
  const httpWwwLocation = httpWww.headers.get("location") ?? "";
  if (httpWww.status === 308 && /^https:\/\/www\.maintenease\.com/i.test(httpWwwLocation)) {
    pass("http://www upgrades to https://www before apex redirect (expected two-hop chain)");
  } else if ([301, 308].includes(httpWww.status) && /^https:\/\/maintenease\.com/i.test(httpWwwLocation)) {
    pass("http://www redirects directly to https://maintenease.com (single hop)");
  } else {
    fail(`http://www returned ${httpWww.status} → ${httpWwwLocation || "(no Location)"}; expected 308 to www or apex`);
  }
}

if (failures.length) {
  console.error(`\n${failures.length} live routing regression(s) failed against ${base}`);
  process.exit(1);
}
console.log(`\nAll live SEO routing checks passed against ${base}`);
