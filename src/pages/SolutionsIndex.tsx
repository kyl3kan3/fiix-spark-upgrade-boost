import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import MarketingLayout from "@/components/marketing/MarketingLayout";
import MarketingPageHeader from "@/components/marketing/MarketingPageHeader";
import MarketingPrimaryCta from "@/components/marketing/MarketingPrimaryCta";
import { solutions } from "@/data/solutions";
import MarketingJsonLd from "@/components/marketing/MarketingJsonLd";
import { buildItemListJsonLd } from "@/data/productCatalog";

const SOLUTIONS_FAQS = [
 {
 q: "Which MaintenEase CMMS workflow should a small maintenance team start with?",
 a: "Most teams start by importing their top 20–50 critical assets, launching the Maintenance Request Portal for staff intake, and converting recurring calendar/meter checks into Preventive Maintenance schedules. From there, add MRO spare parts inventory and failure codes once work orders flow daily.",
 },
 {
 q: "Does MaintenEase charge per user seat for each solution?",
 a: "No. MaintenEase uses account-level plans starting at $49/month (Starter, 2 included seats), $129/month (Pro, 4 included seats, PM & parts inventory), and $299/month (Business, unlimited work orders & assets, extra seats at a published flat rate)—all workflows live in one platform.",
 },
 {
 q: "How does MaintenEase support ISO 55000 and OSHA maintenance audit compliance?",
 a: "Every work order, safety inspection, meter reading, and calibration checklist records timestamps, technician sign-off, asset history, and attached photos so plant managers can pull verifiable audit logs aligned with ISO 55000 asset management and OSHA 1910.147 lockout/tagout procedures.",
 },
];

const SolutionsIndex = () => (
 <MarketingLayout>
 <Helmet>
 <title>CMMS Solutions — Work Orders, PMs & Fleet | MaintenEase</title>
 <meta name="description" content="Compare MaintenEase CMMS workflows for work orders, preventive maintenance, facilities, fleets, assets, inspections, and request portals—from $49/mo (Starter, 2 seats)." />
 <link rel="canonical" href="https://maintenease.com/solutions" />
 <meta property="og:title" content="Solutions | MaintenEase" />
 <meta property="og:description" content="Work orders, preventive maintenance, facilities, and fleet — one platform." />
 <meta property="og:url" content="https://maintenease.com/solutions" />
 <meta property="og:type" content="website" />
 <meta property="og:image" content="https://maintenease.com/og-image.png?v=5" />
 <meta name="twitter:card" content="summary_large_image" />
 <meta name="twitter:title" content="Solutions | MaintenEase" />
 <meta name="twitter:description" content="Work orders, preventive maintenance, facilities, and fleet — one platform." />
 <meta name="twitter:image" content="https://maintenease.com/og-image.png?v=5" />
 <script type="application/ld+json">{JSON.stringify(buildItemListJsonLd(
 "MaintenEase CMMS solutions",
 "https://maintenease.com/solutions",
 solutions.map((solution) => ({
 name: solution.name,
 url: `https://maintenease.com/solutions/${solution.slug}`,
 description: solution.tagline,
 })),
 ))}</script>
 <script type="application/ld+json">{JSON.stringify({
 "@context": "https://schema.org",
 "@type": "FAQPage",
 mainEntity: SOLUTIONS_FAQS.map((f) => ({
 "@type": "Question",
 name: f.q,
 acceptedAnswer: { "@type": "Answer", text: f.a },
 })),
 })}</script>
 </Helmet>
 <MarketingJsonLd />
 <MarketingPageHeader title="CMMS Solutions for Maintenance & Facility Teams" />
 <section className="container mx-auto px-4 pb-16 max-w-5xl space-y-12">
 <p className="text-lg text-muted-foreground leading-relaxed">
 Quick answer: MaintenEase combines seven core maintenance workflows—work orders, preventive maintenance, facility management, fleet tracking, asset registers, inspections, and public request intake—into one flat-rate CMMS starting at $49/month (Starter, 2 seats).
 </p>
 <p className="text-sm text-muted-foreground">
 Updated December 2, 2026 · Built by Decent4 LLC · Aligned with{" "}
 <a href="https://www.iso.org/standard/55088.html" rel="noopener noreferrer" target="_blank" className="underline text-primary">ISO 55000</a>{" "}
 asset management and{" "}
 <a href="https://smrp.org/" rel="noopener noreferrer" target="_blank" className="underline text-primary">SMRP</a>{" "}
 preventive maintenance benchmarks.
 </p>
 <div className="grid sm:grid-cols-2 gap-6">
 {solutions.map((s) => (
 <Link
 key={s.slug}
 to={`/solutions/${s.slug}`}
 className="block p-6 rounded-lg border border-border bg-card hover:border-primary hover:shadow-md transition-ui"
 >
 <h2 className="text-xl font-semibold text-foreground">{s.name}</h2>
 <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{s.tagline}</p>
 </Link>
 ))}
 </div>

 <div className="space-y-4">
 <h2 className="font-headline text-2xl font-bold text-foreground">Compare CMMS workflows by team need</h2>
 <div className="overflow-x-auto rounded-lg border border-border bg-card">
 <table className="w-full text-left text-sm">
 <thead className="border-b border-border bg-muted/40">
 <tr>
 <th className="p-3 font-semibold text-foreground">Solution</th>
 <th className="p-3 font-semibold text-foreground">Primary Problem Solved</th>
 <th className="p-3 font-semibold text-foreground">Key Outcome</th>
 </tr>
 </thead>
 <tbody className="divide-y divide-border">
 {solutions.map((s) => (
 <tr key={s.slug}>
 <td className="p-3 font-medium text-foreground">
 <Link to={`/solutions/${s.slug}`} className="underline hover:text-primary">{s.name}</Link>
 </td>
 <td className="p-3 text-muted-foreground">{s.tagline}</td>
 <td className="p-3 text-muted-foreground">Auditable history &amp; faster completion</td>
 </tr>
 ))}
 </tbody>
 </table>
 </div>
 </div>

 <div className="space-y-4">
 <h2 className="font-headline text-2xl font-bold text-foreground">Solutions FAQ</h2>
 <div className="divide-y divide-border border-y border-border">
 {SOLUTIONS_FAQS.map((f) => (
 <details key={f.q} open className="py-4">
 <summary className="cursor-pointer font-semibold text-foreground">{f.q}</summary>
 <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{f.a}</p>
 </details>
 ))}
 </div>
 </div>

 <div className="mt-12 flex justify-center">
 <MarketingPrimaryCta />
 </div>
 </section>
 </MarketingLayout>
);

export default SolutionsIndex;
