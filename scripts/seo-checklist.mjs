#!/usr/bin/env node
/**
 * Lightweight SEO regression checker.
 *
 * Runs local static checks (no network needed) plus an optional live crawl
 * of every URL in public/sitemap.xml when `--live` is passed.
 *
 * Usage:
 *   node scripts/seo-checklist.mjs         # static checks only
 *   node scripts/seo-checklist.mjs --live  # + fetch every sitemap URL
 */
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = process.cwd();
const LIVE = process.argv.includes("--live");
const errors = [];
const warnings = [];
const pass = (msg) => console.log(`\u2713 ${msg}`);
const fail = (msg) => { errors.push(msg); console.log(`\u2717 ${msg}`); };
const warn = (msg) => { warnings.push(msg); console.log(`! ${msg}`); };
const withoutNoscript = (html) => html.replace(/<noscript\b[^>]*>[\s\S]*?<\/noscript>/gi, "");
const staticMain = (html) => {
  const stripped = withoutNoscript(html);
  const legacy = stripped.match(/<main\b[^>]*data-prerender=["']static["'][^>]*>([\s\S]*?)<\/main>/i)?.[1];
  if (legacy) return legacy;
  const ssrRoot = stripped.match(
    /<div id="root"[^>]*data-ssr=["']marketing["'][^>]*>([\s\S]*?)<\/div>\s*<footer/i,
  )?.[1];
  return ssrRoot ?? "";
};
const visibleText = (html) => html
  .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
  .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
  .replace(/<[^>]+>/g, " ")
  .replace(/&(?:amp|quot|#39|nbsp);/g, " ")
  .replace(/\s+/g, " ")
  .trim();
const countWords = (text) => text.match(/[\p{L}\p{N}]+(?:[-'’][\p{L}\p{N}]+)*/gu)?.length ?? 0;

// 1. index.html title + description
const indexHtml = readFileSync(join(ROOT, "index.html"), "utf8");
const titleMatch = indexHtml.match(/<title\b[^>]*>([^<]*)<\/title>/);
if (!titleMatch) fail("index.html: <title> missing");
else {
  const t = titleMatch[1].trim();
  if (t.length < 20 || t.length > 65) warn(`index.html <title> is ${t.length} chars (aim 20\u201365): "${t}"`);
  else if (/lovable/i.test(t)) fail(`index.html <title> still contains template default: "${t}"`);
  else pass(`index.html <title> looks good (${t.length} chars)`);
}

// 2. Homepage description (lives in src/pages/Index.tsx Helmet)
const indexTsx = readFileSync(join(ROOT, "src/pages/Index.tsx"), "utf8");
const descTag = indexTsx.match(/<meta\b[^>]*name="description"[^>]*>/s)?.[0] ?? "";
const descMatch = descTag.match(/content="([^"]+)"/);
if (!descMatch) fail("Index.tsx: homepage <meta name=\"description\"> missing");
else {
  const d = descMatch[1];
  if (d.length < 50 || d.length > 160) fail(`Homepage description is ${d.length} chars (must be 50\u2013160)`);
  else pass(`Homepage description is ${d.length} chars`);
}

// 3. Every marketing page component must contain an <h1
const marketingPages = [
  "src/pages/PricingPage.tsx",
  "src/pages/SolutionsIndex.tsx",
  "src/pages/SolutionPage.tsx",
  "src/pages/LearnIndex.tsx",
  "src/pages/LearnArticle.tsx",
  "src/pages/FeaturesPage.tsx",
  "src/pages/CompareIndex.tsx",
  "src/pages/ComparePage.tsx",
  "src/pages/CostCalculatorPage.tsx",
];
for (const p of marketingPages) {
  const src = readFileSync(join(ROOT, p), "utf8");
  if (!/<h1[\s>]/.test(src) && !/<MarketingPageHeader\b/.test(src)) fail(`${p} has no <h1>`);
}
// Index.tsx + Hero.tsx together render the single homepage H1.
const heroTsx = readFileSync(join(ROOT, "src/components/Hero.tsx"), "utf8");
const homeH1Count = (indexTsx.match(/<h1[\s>]/g) ?? []).length +
  (heroTsx.match(/<h1[\s>]/g) ?? []).length;
if (homeH1Count !== 1) fail(`Homepage should render exactly 1 <h1>, found ${homeH1Count}`);
pass("Every marketing page has an <h1>");

// 4. <img> tags in src/ must have an alt attribute
function* walk(dir) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) yield* walk(full);
    else if (/\.(tsx|jsx|html)$/.test(name)) yield full;
  }
}
let imgTotal = 0;
let imgBad = 0;
for (const file of walk(join(ROOT, "src"))) {
  const src = readFileSync(file, "utf8");
  const imgs = src.match(/<img\b[^>]*>/g) ?? [];
  for (const tag of imgs) {
    imgTotal++;
    if (!/\balt\s*=/.test(tag)) {
      imgBad++;
      fail(`Missing alt in ${relative(ROOT, file)}: ${tag.slice(0, 120)}`);
    }
  }
}
if (imgBad === 0) pass(`All ${imgTotal} <img> tags carry alt text`);

// 5. Prerendered crawler HTML (only when dist/ exists — after `npm run build`)
const distDir = join(ROOT, "dist");
if (existsSync(distDir)) {
  const prerenderSamples = [
    "index.html",
    "pricing/index.html",
    "learn/mtbf/index.html",
    "compare/index.html",
    "cmms-cost-calculator/index.html",
  ];
  let prerenderOk = 0;
  for (const rel of prerenderSamples) {
    const full = join(distDir, rel);
    if (!existsSync(full)) {
      fail(`prerender: dist/${rel} missing (run \`npm run build\`)`);
      continue;
    }
    const html = readFileSync(full, "utf8");
    const h1s = (html.match(/<h1[\s>]/g) ?? []).length;
    if (h1s !== 1) fail(`prerender: dist/${rel} has ${h1s} <h1> (expected exactly 1)`);
    else if (!/rel="canonical"/.test(html)) fail(`prerender: dist/${rel} has no canonical`);
    else if (!/<meta[^>]*\bname=["']description["']/.test(html)) {
      fail(`prerender: dist/${rel} has no description`);
    }
    else if (
      !/<meta[^>]*\bname=["']robots["'][^>]*\bcontent=["']index,follow,max-image-preview:large["']/.test(html)
    ) {
      fail(`prerender: dist/${rel} is missing indexable robots metadata`);
    }
    else prerenderOk++;
  }
  if (prerenderOk === prerenderSamples.length) {
    pass(`Prerendered crawler HTML valid for ${prerenderOk} sampled routes`);
  }

  const decent4Backlink =
    /<footer[^>]+data-prerender=["']static-footer["'][^>]*>[\s\S]*?<a href="https:\/\/decent4\.com\/">Built by Decent4<\/a>[\s\S]*?<\/footer>/i;
  let decent4Ok = 0;
  for (const rel of prerenderSamples) {
    const html = readFileSync(join(distDir, rel), "utf8");
    if (!decent4Backlink.test(html)) {
      fail(`prerender: dist/${rel} missing static Decent4 backlink footer`);
    } else if (/Built by Decent4<\/a>[\s\S]*rel=["'][^"']*nofollow/i.test(html)) {
      fail(`prerender: dist/${rel} marks Decent4 backlink as nofollow`);
    } else {
      decent4Ok++;
    }
  }
  if (decent4Ok === prerenderSamples.length) {
    pass(`Static Decent4 backlink present on ${decent4Ok} sampled prerender routes`);
  }

  for (const rel of prerenderSamples) {
    const html = readFileSync(join(distDir, rel), "utf8");
    if (!/<link rel="alternate" type="text\/markdown" href="https:\/\/maintenease\.com\//.test(html)) {
      fail(`prerender: dist/${rel} has no explicit Markdown alternate`);
    }
  }

  const sitemap = readFileSync(join(ROOT, "public", "sitemap.xml"), "utf8");
  const sitemapUrls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  let ordinaryHtmlRoutes = 0;
  for (const sitemapUrl of sitemapUrls) {
    const pathname = new URL(sitemapUrl).pathname;
    const htmlPath = pathname === "/"
      ? join(distDir, "index.html")
      : join(distDir, pathname.replace(/^\//, ""), "index.html");
    if (!existsSync(htmlPath)) {
      fail(`ordinary HTML: ${pathname} has no built index.html`);
      continue;
    }
    const html = readFileSync(htmlPath, "utf8");
    if (/<noscript\b[^>]*data-prerender=["']static["']/i.test(html)) {
      fail(`ordinary HTML: ${pathname} still puts meaningful page copy in noscript`);
      continue;
    }
    const body = staticMain(html);
    const wordCount = countWords(visibleText(body));
    const h1Count = (body.match(/<h1[\s>]/g) ?? []).length;
    if (!body) fail(`ordinary HTML: ${pathname} has no data-prerender static main outside noscript`);
    else if (h1Count !== 1) fail(`ordinary HTML: ${pathname} has ${h1Count} build-time H1 elements`);
    else if (wordCount < 40) fail(`ordinary HTML: ${pathname} has only ${wordCount} build-time words outside noscript`);
    else ordinaryHtmlRoutes++;
  }
  if (ordinaryHtmlRoutes === sitemapUrls.length) {
    pass(`${ordinaryHtmlRoutes} sitemap routes contain meaningful ordinary HTML outside noscript`);
  }

  for (const [pathname, minimumLinks] of [
    ["/support", 3],
    ["/sms-opt-in", 3],
    ["/tools/maintenance-sop-generator", 3],
    ["/tools/root-cause-fishbone-generator", 3],
    ["/tools/mtbf-calculator", 3],
  ]) {
    const htmlPath = join(distDir, pathname.replace(/^\//, ""), "index.html");
    const body = staticMain(readFileSync(htmlPath, "utf8"));
    const internalLinks = [...body.matchAll(/href=["'](\/[^"]*)["']/g)].map((match) => match[1]);
    if (new Set(internalLinks).size < minimumLinks) {
      fail(`non-JavaScript link graph: ${pathname} has ${new Set(internalLinks).size} internal links; expected at least ${minimumLinks}`);
    } else {
      pass(`Non-JavaScript link graph exposes ${new Set(internalLinks).size} links from ${pathname}`);
    }
  }

  const builtHtmlFiles = [...walk(distDir)].filter((file) => file.endsWith(".html"));
  let structuredDataBlocks = 0;
  for (const file of builtHtmlFiles) {
    const html = readFileSync(file, "utf8");
    for (const match of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
      try {
        const node = JSON.parse(match[1]);
        structuredDataBlocks++;
        const nodes = Array.isArray(node?.["@graph"]) ? node["@graph"] : [node];
        for (const item of nodes) {
          const types = Array.isArray(item?.["@type"])
            ? item["@type"]
            : item?.["@type"]
              ? [item["@type"]]
              : [];
          const isSoftwareApp = types.some((type) => type === "SoftwareApplication" || type === "WebApplication");
          if (isSoftwareApp) {
            const rel = relative(ROOT, file).replace(/\\/g, "/");
            const allowedMtbfApp =
              (rel === "dist/tools/mtbf-calculator/index.html" ||
                rel === "dist/tools/mtbf-calculator.html") &&
              types.includes("SoftwareApplication") &&
              item?.offers?.price !== undefined &&
              !item?.aggregateRating &&
              !item?.review;
            const allowedPricingProduct =
              (rel === "dist/pricing/index.html" || rel === "dist/pricing.html") &&
              types.includes("Product") &&
              !item?.aggregateRating &&
              !item?.review;
            const allowedHomeProduct =
              rel === "dist/index.html" &&
              types.includes("Product") &&
              !item?.aggregateRating &&
              !item?.review;
            if (!allowedMtbfApp && !allowedPricingProduct && !allowedHomeProduct) {
              fail(
                `structured data: ${rel} contains Google-ineligible ${types.join("/")} markup`,
              );
            }
          }
          if (item?.aggregateRating || item?.review) {
            fail(`structured data: ${relative(ROOT, file)} contains an unverified rating or review`);
          }
        }
      } catch {
        fail(`structured data: ${relative(ROOT, file)} contains invalid JSON-LD`);
      }
    }
  }
  if (structuredDataBlocks > 0) pass(`${structuredDataBlocks} built JSON-LD blocks contain no ineligible app or invented rating markup`);
  const llmsIndex = readFileSync(join(ROOT, "public", "llms.txt"), "utf8");
  let markdownAlternatives = 0;
  for (const sitemapUrl of sitemapUrls) {
    const pathname = new URL(sitemapUrl).pathname;
    // Published blog posts are served by functions/blog/[slug].md.ts from the
    // database, while the blog index itself is build-time Markdown.
    if (pathname.startsWith("/blog/")) continue;

    const markdownPath = pathname === "/" ? "/index.md" : `${pathname}.md`;
    const markdownFile = join(distDir, markdownPath.replace(/^\//, ""));
    if (!existsSync(markdownFile)) {
      fail(`markdown: ${markdownPath} missing for ${pathname}`);
      continue;
    }
    const markdown = readFileSync(markdownFile, "utf8");
    if (!markdown.startsWith("# ") || !/Canonical (?:HTML|URL): https:\/\/maintenease\.com\//.test(markdown)) {
      fail(`markdown: ${markdownPath} is missing a title or canonical HTML URL`);
    }
    if (!llmsIndex.includes(`Markdown: https://maintenease.com${markdownPath}`)) {
      fail(`llms.txt: complete URL directory is missing ${markdownPath}`);
    }
    markdownAlternatives++;
  }
  if (markdownAlternatives > 0) {
    pass(`${markdownAlternatives} canonical non-blog pages have explicit Markdown alternatives`);
  }

  const discoveryTargets = [
    "/mcp",
    "/learn/deferred-maintenance",
    "/templates",
    "/templates/maintenance-log-template",
    "/templates/preventive-maintenance-checklist",
    "/templates/work-order-template",
    "/blog/the-ultimate-guide-to-modern-work-order-management-in-2026",
  ];
  const sitemapPath = join(distDir, "sitemap.xml");
  if (!existsSync(sitemapPath)) {
    fail("sitemap: dist/sitemap.xml missing");
  } else {
    const sitemap = readFileSync(sitemapPath, "utf8");
    const missingDiscoveryTargets = discoveryTargets.filter(
      (path) => !sitemap.includes(`https://maintenease.com${path === "/" ? "" : path}`),
    );
    if (missingDiscoveryTargets.length > 0) {
      fail(`sitemap: missing priority discovery URLs: ${missingDiscoveryTargets.join(", ")}`);
    } else {
      pass(`Sitemap lists ${discoveryTargets.length} priority discovery routes`);
    }
  }

  const landingPrerenderPath = join(distDir, "landing", "index.html");
  if (!existsSync(landingPrerenderPath)) {
    fail("prerender: dist/landing/index.html missing");
  } else {
    const landingPrerender = readFileSync(landingPrerenderPath, "utf8");
    if (!landingPrerender.includes('rel="canonical" href="https://maintenease.com/"')) {
      fail("prerender: /landing must consolidate to the homepage canonical");
    } else {
      pass("Paid landing-page variant consolidates to the homepage canonical");
    }
  }

  const appShellPath = join(distDir, "app-shell.html");
  if (!existsSync(appShellPath)) {
    fail("routing: dist/app-shell.html missing");
  } else {
    const appShell = readFileSync(appShellPath, "utf8");
    if (!/<meta name="robots" content="noindex,nofollow"/.test(appShell)) {
      fail("routing: app shell is missing noindex,nofollow");
    } else if (/rel="canonical"/.test(appShell)) {
      fail("routing: app shell must not inherit the homepage canonical");
    } else if (!/<main[^>]+data-prerender="static"[\s\S]*?<h1[\s>]/i.test(appShell)) {
      fail("routing: app shell #root must include a static H1 for no-JS crawlers");
    } else {
      pass("Protected-route app shell is noindex, has no canonical, and includes static body copy");
    }
  }

  const blogApiPath = join(distDir, "api", "blog.json");
  if (!existsSync(blogApiPath)) {
    fail("AI discovery: dist/api/blog.json missing");
  } else {
    const blogApi = JSON.parse(readFileSync(blogApiPath, "utf8"));
    if (!Array.isArray(blogApi.posts) || blogApi.count !== blogApi.posts.length) {
      fail("AI discovery: api/blog.json has an invalid post index");
    } else {
      pass(`Agent-readable blog index exposes ${blogApi.count} published posts`);
    }
  }

  const notFoundPath = join(distDir, "404.html");
  if (!existsSync(notFoundPath)) {
    fail("routing: dist/404.html missing");
  } else if (!/<meta name="robots" content="noindex,nofollow"/.test(readFileSync(notFoundPath, "utf8"))) {
    fail("routing: 404 document is missing noindex,nofollow");
  } else {
    pass("Static 404 document is noindex");
  }

  const pagesRoutes = JSON.parse(readFileSync(join(ROOT, "public", "_routes.json"), "utf8"));
  if (pagesRoutes.exclude.includes("/assets/*")) {
    fail("routing: _routes.json must not exclude /assets/* because it is also an application route");
  }

  // Keep the maintenance-simplified guide from regressing to its former
  // heading-plus-intro shell. This route needs enough practical body copy for
  // a crawler to understand the workflow and the product facts it discusses.
  const simplifiedPath = join(distDir, "maintenance-simplified", "index.html");
  if (!existsSync(simplifiedPath)) {
    fail("prerender: dist/maintenance-simplified/index.html missing");
  } else {
    const html = readFileSync(simplifiedPath, "utf8");
    const text = visibleText(staticMain(html));
    const wordCount = countWords(text);
    if (wordCount < 350) {
      fail(`prerender: maintenance-simplified has only ${wordCount} words (expected at least 350)`);
    } else {
      pass(`Maintenance-simplified prerender has ${wordCount} words`);
    }

    for (const phrase of [
      "Flat account pricing",
      "unlimited assets and unlimited work orders",
      "Predictive maintenance for earlier action",
    ]) {
      if (!text.toLowerCase().includes(phrase.toLowerCase())) {
        fail(`prerender: maintenance-simplified is missing required copy: "${phrase}"`);
      }
    }
  }
} else {
  warn("dist/ not built — skipped prerender checks (run `npm run build` first)");
}

// 6. Sitemap URL crawl (optional, requires --live)
if (LIVE) {
  const sitemap = readFileSync(join(ROOT, "public/sitemap.xml"), "utf8");
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  console.log(`\nCrawling ${urls.length} sitemap URLs...`);
  const results = await Promise.all(urls.map(async (u) => {
    try {
      const r = await fetch(u, { method: "HEAD", redirect: "follow" });
      return { u, code: r.status };
    } catch (e) {
      return { u, code: 0, err: e.message };
    }
  }));
  for (const { u, code, err } of results) {
    if (code >= 200 && code < 400) continue;
    fail(`Sitemap URL ${code || "ERR"}: ${u}${err ? " (" + err + ")" : ""}`);
  }
  const okCount = results.filter((r) => r.code >= 200 && r.code < 400).length;
  pass(`${okCount}/${urls.length} sitemap URLs reachable`);
}

console.log(`\n${errors.length} error(s), ${warnings.length} warning(s)`);
process.exit(errors.length ? 1 : 0);
