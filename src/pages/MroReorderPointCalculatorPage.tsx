import { useMemo, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import { ArrowRight, Package, RotateCcw } from "lucide-react";
import MarketingJsonLd from "@/components/marketing/MarketingJsonLd";
import MarketingLayout from "@/components/marketing/MarketingLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SECOND_PASS_TOOL_PAGES } from "@/data/secondPassTools";

const PAGE = SECOND_PASS_TOOL_PAGES.find((page) => page.slug === "mro-reorder-point-calculator")!;
const ORIGIN = "https://maintenease.com";
const CANONICAL_URL = `${ORIGIN}${PAGE.path}`;
const CARD = "rounded-[28px] bg-card shadow-[0_0_0_1px_rgba(0,0,0,0.06),0_1px_2px_-1px_rgba(0,0,0,0.06),0_8px_24px_rgba(0,0,0,0.05)]";
const TILE = "rounded-2xl bg-background p-4 shadow-[0_0_0_1px_rgba(0,0,0,0.06)] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.08)]";

const DEFAULTS = {
  avgDailyUsage: "2",
  maxDailyUsage: "4",
  avgLeadDays: "10",
  maxLeadDays: "16",
  orderQty: "40",
  unitCost: "35",
};

const MroReorderPointCalculatorPage = () => {
  const [fields, setFields] = useState(DEFAULTS);

  const calc = useMemo(() => {
    const avgUse = Math.max(0, Number(fields.avgDailyUsage) || 0);
    const maxUse = Math.max(avgUse, Number(fields.maxDailyUsage) || 0);
    const avgLead = Math.max(0, Number(fields.avgLeadDays) || 0);
    const maxLead = Math.max(avgLead, Number(fields.maxLeadDays) || 0);
    const orderQty = Math.max(1, Number(fields.orderQty) || 1);
    const unitCost = Math.max(0, Number(fields.unitCost) || 0);

    const leadDemand = avgUse * avgLead;
    const safetyStock = Math.ceil(maxUse * maxLead - leadDemand);
    const reorderPoint = Math.ceil(leadDemand + safetyStock);
    const maxStock = Math.ceil(reorderPoint + orderQty);
    const safetyValue = safetyStock * unitCost;
    const ropValue = reorderPoint * unitCost;

    return {
      leadDemand: Math.round(leadDemand * 10) / 10,
      safetyStock,
      reorderPoint,
      maxStock,
      safetyValue,
      ropValue,
    };
  }, [fields]);

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: "MaintenEase MRO Reorder Point & Safety Stock Calculator",
      url: CANONICAL_URL,
      applicationCategory: "BusinessApplication",
      operatingSystem: "Any",
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      description: PAGE.metaDescription,
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: PAGE.faqs.map((faq) => ({
        "@type": "Question",
        name: faq.q,
        acceptedAnswer: { "@type": "Answer", text: faq.a },
      })),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${ORIGIN}/` },
        { "@type": "ListItem", position: 2, name: "MRO Guide", item: `${ORIGIN}/learn/mro` },
        { "@type": "ListItem", position: 3, name: PAGE.h1, item: CANONICAL_URL },
      ],
    },
  ];

  const update = (key: keyof typeof DEFAULTS, value: string) =>
    setFields((prev) => ({ ...prev, [key]: value }));

  return (
    <MarketingLayout>
      <Helmet>
        <title>{PAGE.metaTitle}</title>
        <meta name="description" content={PAGE.metaDescription} />
        <link rel="canonical" href={CANONICAL_URL} />
        <meta property="og:title" content={PAGE.metaTitle} />
        <meta property="og:description" content={PAGE.metaDescription} />
        <meta property="og:url" content={CANONICAL_URL} />
        {jsonLd.map((block, index) => (
          <script key={index} type="application/ld+json">
            {JSON.stringify(block)}
          </script>
        ))}
      </Helmet>
      <MarketingJsonLd />

      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:py-16">
        <nav aria-label="Breadcrumb" className="mb-6 text-sm text-muted-foreground">
          <Link to="/" className="hover:text-foreground">Home</Link>
          <span className="mx-2">/</span>
          <Link to="/learn/mro" className="hover:text-foreground">MRO Guide</Link>
          <span className="mx-2">/</span>
          <span className="text-foreground">{PAGE.h1}</span>
        </nav>

        <header className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">{PAGE.eyebrow}</p>
          <h1 className="mt-2 font-headline text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
            {PAGE.h1}
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-muted-foreground">{PAGE.intro}</p>
        </header>

        <section aria-label="MRO reorder point calculator" className={`mt-10 p-6 sm:p-8 ${CARD}`}>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
            <div className="flex items-center gap-2.5">
              <Package className="h-5 w-5 text-primary" aria-hidden="true" />
              <h2 className="text-lg font-semibold text-foreground">Spare Parts Min / Max Inputs</h2>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setFields(DEFAULTS)}
              className="gap-1.5 text-muted-foreground"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" /> Reset example
            </Button>
          </div>

          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <Label htmlFor="mro-avg-use">Average daily usage (units/day)</Label>
              <Input
                id="mro-avg-use"
                type="number"
                min="0"
                step="0.1"
                value={fields.avgDailyUsage}
                onChange={(e) => update("avgDailyUsage", e.target.value)}
                className="mt-2 h-11 rounded-xl tabular-nums"
              />
            </div>
            <div>
              <Label htmlFor="mro-max-use">Maximum daily usage (units/day)</Label>
              <Input
                id="mro-max-use"
                type="number"
                min="0"
                step="0.1"
                value={fields.maxDailyUsage}
                onChange={(e) => update("maxDailyUsage", e.target.value)}
                className="mt-2 h-11 rounded-xl tabular-nums"
              />
            </div>
            <div>
              <Label htmlFor="mro-avg-lead">Average supplier lead time (days)</Label>
              <Input
                id="mro-avg-lead"
                type="number"
                min="0"
                step="1"
                value={fields.avgLeadDays}
                onChange={(e) => update("avgLeadDays", e.target.value)}
                className="mt-2 h-11 rounded-xl tabular-nums"
              />
            </div>
            <div>
              <Label htmlFor="mro-max-lead">Worst-case lead time (days)</Label>
              <Input
                id="mro-max-lead"
                type="number"
                min="0"
                step="1"
                value={fields.maxLeadDays}
                onChange={(e) => update("maxLeadDays", e.target.value)}
                className="mt-2 h-11 rounded-xl tabular-nums"
              />
            </div>
            <div>
              <Label htmlFor="mro-order-qty">Standard reorder quantity (units)</Label>
              <Input
                id="mro-order-qty"
                type="number"
                min="1"
                step="1"
                value={fields.orderQty}
                onChange={(e) => update("orderQty", e.target.value)}
                className="mt-2 h-11 rounded-xl tabular-nums"
              />
            </div>
            <div>
              <Label htmlFor="mro-unit-cost">Unit cost ($ USD)</Label>
              <Input
                id="mro-unit-cost"
                type="number"
                min="0"
                step="0.01"
                value={fields.unitCost}
                onChange={(e) => update("unitCost", e.target.value)}
                className="mt-2 h-11 rounded-xl tabular-nums"
              />
            </div>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className={TILE}>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Reorder Point (Min)</p>
              <p className="mt-2 text-3xl font-bold text-primary tabular-nums">{calc.reorderPoint} units</p>
              <p className="mt-1 text-xs text-muted-foreground">Trigger PO when stock hits this level</p>
            </div>
            <div className={TILE}>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Safety Stock</p>
              <p className="mt-2 text-3xl font-bold text-foreground tabular-nums">{calc.safetyStock} units</p>
              <p className="mt-1 text-xs text-muted-foreground">Buffer for supplier delays &amp; spikes</p>
            </div>
            <div className={TILE}>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Target Max Stock</p>
              <p className="mt-2 text-3xl font-bold text-foreground tabular-nums">{calc.maxStock} units</p>
              <p className="mt-1 text-xs text-muted-foreground">ROP + standard order quantity</p>
            </div>
            <div className={TILE}>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Safety Stock Value</p>
              <p className="mt-2 text-3xl font-bold text-foreground tabular-nums">
                ${calc.safetyValue.toLocaleString("en-US", { maximumFractionDigits: 0 })}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                ROP value: ${calc.ropValue.toLocaleString("en-US", { maximumFractionDigits: 0 })}
              </p>
            </div>
          </div>

          <div className="mt-6 rounded-2xl border border-border bg-muted/40 p-4 text-sm text-muted-foreground">
            <strong className="text-foreground">Formula breakdown:</strong> Lead-time demand = {calc.leadDemand} units · Safety Stock = (Max Usage × Max Lead Time) − (Avg Usage × Avg Lead Time) = <strong className="text-foreground">{calc.safetyStock} units</strong> · Reorder Point = Lead-Time Demand + Safety Stock = <strong className="text-foreground">{calc.reorderPoint} units</strong>.
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-5">
            <p className="text-sm text-muted-foreground">
              Track MRO parts, bin locations, and work-order parts consumption in one CMMS — flat plans from $49/mo.
            </p>
            <Button asChild>
              <Link to="/auth?signup=true" className="gap-1.5">
                Start 7-day free trial <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </section>

        <section className="mt-14 space-y-8">
          {PAGE.sections.map((section) => (
            <div key={section.heading} className="max-w-3xl">
              <h2 className="font-headline text-2xl font-bold text-foreground">{section.heading}</h2>
              <p className="mt-3 text-base leading-relaxed text-muted-foreground">{section.body}</p>
            </div>
          ))}
        </section>

        <section className="mt-14 max-w-3xl">
          <h2 className="font-headline text-2xl font-bold text-foreground">Frequently asked questions</h2>
          <div className="mt-6 divide-y divide-border border-y border-border">
            {PAGE.faqs.map((faq) => (
              <details key={faq.q} className="py-4" open>
                <summary className="cursor-pointer font-semibold text-foreground">{faq.q}</summary>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{faq.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="mt-12 max-w-3xl">
          <h2 className="text-lg font-semibold text-foreground">Related MRO &amp; CMMS resources</h2>
          <ul className="mt-3 flex flex-wrap gap-3">
            {PAGE.related.map((item) => (
              <li key={item.href}>
                <Link
                  to={item.href}
                  className="inline-flex items-center rounded-full border border-border bg-card px-4 py-2 text-sm font-medium text-foreground hover:border-primary"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </MarketingLayout>
  );
};

export default MroReorderPointCalculatorPage;
