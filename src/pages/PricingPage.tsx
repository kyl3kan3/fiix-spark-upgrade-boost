import { useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link, useNavigate } from "react-router-dom";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { createCheckoutContext } from "@/services/billingService";
import { toast } from "sonner";
import MarketingJsonLd from "@/components/marketing/MarketingJsonLd";
import { usePaddleCheckout } from "@/hooks/usePaddleCheckout";
import { PaymentTestModeBanner } from "@/components/billing/PaymentTestModeBanner";
import MarketingLayout from "@/components/marketing/MarketingLayout";
import MarketingPageHeader from "@/components/marketing/MarketingPageHeader";
import { TRIAL_DAYS } from "@/constants/trial";
import { trackTrialEvent } from "@/lib/analytics/trialEvents";
import { getPaddleEnvironment } from "@/lib/paddle";
import {
 PRODUCT_PLANS,
 PRODUCT_JSON_LD,
 PLAN_SEAT_PRICING_NOTE,
 PLAN_CAPACITY_SUMMARY,
 PLAN_SEAT_SUMMARY,
 COMMON_PLAN_FACTS,
 getMaintenEaseTeamPrice,
} from "@/data/productCatalog";

const PRICING_FAQS = [
 {
  q: "How much does MaintenEase CMMS cost per month?",
  a: "MaintenEase offers three account plans: Starter at $49/month ($490/year) for up to 2 users, 50 assets, and 100 monthly work orders; Pro at $129/month ($1,290/year) for up to 4 users, 500 assets, and 2,000 monthly work orders; and Business at $299/month ($2,990/year) for unlimited assets, unlimited work orders, 4 included seats, plus $15/month per extra seat.",
 },
 {
  q: "Does MaintenEase charge per user seat like MaintainX or UpKeep?",
  a: "Only beyond included account seats on Business ($15/extra seat/mo). Starter includes 2 seats and Pro includes 4 seats at one flat monthly rate, and unlimited external requesters can submit maintenance requests through your public request portal without needing paid user seats.",
 },
 {
  q: "What is included in the 7-day free trial?",
  a: "Every new team starts with a 7-day free trial plus free onboarding and CSV data import assistance. A card is required at checkout and you can cancel before day 8 to avoid any charge.",
 },
 {
  q: "Which plan includes predictive maintenance and parts inventory?",
  a: "Pro ($129/mo) and Business ($299/mo) both include predictive maintenance risk scoring, lubricant catalog and inventory, parts inventory with low-stock alerts, meter-based preventive maintenance, purchasing/PO receiving, failure codes, and full offline mobile PWA access.",
 },
 {
  q: "Do I save money with annual CMMS billing?",
  a: "Yes. Paying annually sets Starter to $490/year, Pro to $1,290/year, and Business to $2,990/year—saving two months compared with 12 monthly payments.",
 },
];

const PRICING_FAQ_JSON_LD = {
 "@context": "https://schema.org",
 "@type": "FAQPage",
 mainEntity: PRICING_FAQS.map((f) => ({
  "@type": "Question",
  name: f.q,
  acceptedAnswer: { "@type": "Answer", text: f.a },
 })),
};

const TEAM_SCENARIOS = [2, 4, 6, 8, 12].map((seats) => {
 const rec = getMaintenEaseTeamPrice(seats);
 return {
  seats,
  planName: rec.plan.name,
  extraSeats: rec.extraSeats,
  maintenEaseMonthly: `$${rec.monthlyPrice}/mo`,
  maintainxEssential: `$${seats * 20}/mo-$${seats * 25}/mo`,
  perUserMidTier: `$${seats * 45}/mo`,
 };
});

export default function PricingPage() {
 const [interval, setInterval] = useState<"month" | "year">("month");
 const [loadingTier, setLoadingTier] = useState<string | null>(null);
 const navigate = useNavigate();
 const { openCheckout } = usePaddleCheckout();

 async function startCheckout(tier: "starter" | "pro" | "business") {
 setLoadingTier(tier);
 try {
  void trackTrialEvent("trial_checkout_started", { tier, metadata: { interval } });
 const checkoutContext = await createCheckoutContext(getPaddleEnvironment());
 if (!checkoutContext) {
 navigate("/auth?signup=true");
 return;
 }
 const { checkoutAuthorizationId, email } = checkoutContext;
 const priceId = `${tier}_${interval === "month" ? "monthly" : "yearly"}`;
 await openCheckout({
 priceId,
 customerEmail: email,
 customData: { checkoutAuthorizationId },
	  successUrl: `${window.location.origin}/billing?success=1`,
 	  trialDays: TRIAL_DAYS,
	});
 } catch (e) {
 toast.error((e as Error).message || "Could not start checkout");
 } finally {
 setLoadingTier(null);
 }
 }

 return (
 <MarketingLayout>
 <Helmet>
 <title>Pricing — Plans for Maintenance Teams | MaintenEase</title>
 <meta name="description" content="Simple per-team pricing for MaintenEase. Compare Starter, Pro, and Business plans for asset tracking, work orders, and inspections. 7-day free trial." />
 <link rel="canonical" href="https://maintenease.com/pricing" />
 <meta property="og:title" content="MaintenEase Pricing — Plans for Maintenance Teams" />
 <meta property="og:description" content="Compare Starter, Pro, and Business plans. 7-day free trial." />
 <meta property="og:url" content="https://maintenease.com/pricing" />
 <meta property="og:type" content="website" />
 <meta property="og:image" content="https://maintenease.com/og-image.png?v=5" />
 <meta name="twitter:card" content="summary_large_image" />
 <meta name="twitter:title" content="MaintenEase Pricing — Plans for Maintenance Teams" />
 <meta name="twitter:description" content="Compare Starter, Pro, and Business plans. 7-day free trial." />
 <meta name="twitter:image" content="https://maintenease.com/og-image.png?v=5" />
 <script type="application/ld+json">{JSON.stringify(PRODUCT_JSON_LD)}</script>
 <script type="application/ld+json">{JSON.stringify(PRICING_FAQ_JSON_LD)}</script>
 </Helmet>
 <MarketingJsonLd />
 <PaymentTestModeBanner />

 <MarketingPageHeader title="Pricing" />

 <section className="px-4 pb-8 text-center">
   <div className="inline-flex items-center bg-muted rounded-full p-1 border border-border shadow-sm">
     <button
       type="button"
       className={`px-4 md:px-5 py-2 rounded-full text-sm font-semibold transition-ui ${
         interval === "month" ? "bg-background shadow text-primary" : "text-muted-foreground hover:text-primary"
       }`}
       onClick={() => setInterval("month")}
     >
       Monthly
     </button>
     <Switch
       checked={interval === "year"}
       onCheckedChange={(c) => setInterval(c ? "year" : "month")}
       className="mx-1"
       aria-label="Toggle annual billing"
     />
     <button
       type="button"
       className={`px-4 md:px-5 py-2 rounded-full text-sm font-semibold transition-ui ${
         interval === "year" ? "bg-background shadow text-primary" : "text-muted-foreground hover:text-primary"
       }`}
       onClick={() => setInterval("year")}
     >
       Annual
     </button>
   </div>
 </section>

 <div className="container mx-auto max-w-6xl px-4 py-8 pb-16">
 <div className="grid gap-6 md:grid-cols-3 items-center">
 {PRODUCT_PLANS.map((plan) => {
 const price = interval === "month" ? plan.monthlyPrice : Math.round(plan.annualPrice / 12);
 return (
 <Card
   key={plan.tier}
   id={`plan-${plan.tier}`}
   className={`relative transition-ui duration-300 hover:-translate-y-1 ${
     plan.popular
       ? "border-primary shadow-xl md:-translate-y-2 bg-primary text-primary-foreground"
       : "border-border shadow-sm hover:border-primary/20 hover:shadow-md"
   }`}
 >
 <CardHeader>
 <CardTitle className={`font-headline text-xl ${plan.popular ? "text-primary-foreground" : "text-primary"}`}>
   {plan.name}
 </CardTitle>
 <div className="mt-4 pb-4 border-b border-current/10">
   <span className={`text-4xl font-bold ${plan.popular ? "text-primary-foreground" : "text-foreground"}`}>${price}</span>
   <span className={plan.popular ? "text-primary-foreground/70" : "text-muted-foreground"}>/mo</span>
   {interval === "year" && (
     <div className={`text-xs mt-1 ${plan.popular ? "text-primary-foreground/60" : "text-muted-foreground"}`}>
       ${plan.annualPrice}/year
     </div>
   )}
 </div>
 </CardHeader>
 <CardContent className="space-y-4">
 <Button
   className={
     plan.popular
       ? "w-full bg-primary-foreground text-primary hover:bg-primary-foreground/90 font-semibold"
       : "w-full bg-primary text-primary-foreground hover:bg-primary-variant font-semibold shadow-sm"
   }
   disabled={loadingTier === plan.tier}
   onClick={() => startCheckout(plan.tier)}
 >
 {loadingTier === plan.tier ? "Loading…" : "Start 7-day trial"}
 </Button>
 <ul className="space-y-2 text-sm">
 {plan.featureLabels.map((f) => (
 <li key={f} className="flex items-start gap-2">
   <CheckCircle2 className={`mt-0.5 h-4 w-4 shrink-0 ${plan.popular ? "text-primary-foreground" : "text-primary"}`} />
   <span className={plan.popular ? "text-primary-foreground" : "text-foreground"}>{f}</span>
 </li>
 ))}
 </ul>
 </CardContent>
 </Card>
 );
 })}
 </div>

 <p className="mx-auto mt-10 max-w-3xl text-center text-sm text-foreground">{PLAN_SEAT_PRICING_NOTE}</p>

 <section aria-labelledby="pricing-quick-answer" className="mt-14 space-y-10">
   <div className="rounded-xl border border-primary/20 bg-primary/5 p-6">
     <h2 id="pricing-quick-answer" className="font-headline text-xl font-bold text-foreground mb-2">
       Quick answer: Transparent flat-rate CMMS pricing
     </h2>
     <p className="text-sm text-foreground leading-relaxed mb-3">
       {PLAN_CAPACITY_SUMMARY} {PLAN_SEAT_SUMMARY} Every tier includes a {COMMON_PLAN_FACTS[0].toLowerCase()}, unlimited facility locations, unlimited asset photos, and free onboarding import assistance.
     </p>
     <ul className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-muted-foreground">
       {COMMON_PLAN_FACTS.map((fact) => (
         <li key={fact} className="flex items-center gap-1.5">
           <CheckCircle2 className="h-3.5 w-3.5 text-primary shrink-0" />
           <span>{fact}</span>
         </li>
       ))}
     </ul>
   </div>

   <div className="space-y-4">
     <h2 className="font-headline text-2xl font-bold text-foreground">
       Compare Starter, Pro, and Business plans side by side
     </h2>
     <div className="overflow-x-auto rounded-lg border border-border bg-card">
       <table className="w-full text-left text-sm">
         <caption className="sr-only">MaintenEase plan limits and features across Starter, Pro, and Business</caption>
         <thead className="border-b border-border bg-muted/50">
           <tr>
             <th scope="col" className="p-3 font-semibold text-foreground">Capability / Limit</th>
             <th scope="col" className="p-3 font-semibold text-foreground">Starter ($49/mo)</th>
             <th scope="col" className="p-3 font-semibold text-primary">Pro ($129/mo)</th>
             <th scope="col" className="p-3 font-semibold text-foreground">Business ($299/mo)</th>
           </tr>
         </thead>
         <tbody className="divide-y divide-border">
           <tr>
             <td className="p-3 font-medium text-foreground">Annual billing option</td>
             <td className="p-3 text-muted-foreground">$490/year</td>
             <td className="p-3 text-foreground font-medium">$1,290/year</td>
             <td className="p-3 text-muted-foreground">$2,990/year</td>
           </tr>
           <tr>
             <td className="p-3 font-medium text-foreground">Included user seats</td>
             <td className="p-3 text-muted-foreground">2 seats</td>
             <td className="p-3 text-foreground font-medium">4 seats</td>
             <td className="p-3 text-muted-foreground">4 seats (+$15/mo extra seat)</td>
           </tr>
           <tr>
             <td className="p-3 font-medium text-foreground">Tracked assets</td>
             <td className="p-3 text-muted-foreground">Up to 50 assets</td>
             <td className="p-3 text-foreground font-medium">Up to 500 assets</td>
             <td className="p-3 text-muted-foreground">Unlimited assets</td>
           </tr>
           <tr>
             <td className="p-3 font-medium text-foreground">Monthly work orders</td>
             <td className="p-3 text-muted-foreground">Up to 100/mo</td>
             <td className="p-3 text-foreground font-medium">Up to 2,000/mo</td>
             <td className="p-3 text-muted-foreground">Unlimited work orders</td>
           </tr>
           <tr>
             <td className="p-3 font-medium text-foreground">Public no-login request portal</td>
             <td className="p-3 text-muted-foreground">Included (unlimited staff intake)</td>
             <td className="p-3 text-foreground font-medium">Included (unlimited staff intake)</td>
             <td className="p-3 text-muted-foreground">Included (unlimited staff intake)</td>
           </tr>
           <tr>
             <td className="p-3 font-medium text-foreground">Parts, lubricants &amp; POs</td>
             <td className="p-3 text-muted-foreground">—</td>
             <td className="p-3 text-foreground font-medium">Included (with low-stock alerts)</td>
             <td className="p-3 text-muted-foreground">Included (with low-stock alerts)</td>
           </tr>
           <tr>
             <td className="p-3 font-medium text-foreground">Meter-based PM &amp; predictive risk</td>
             <td className="p-3 text-muted-foreground">Calendar PMs</td>
             <td className="p-3 text-foreground font-medium">Included (readings + risk scoring)</td>
             <td className="p-3 text-muted-foreground">Included (readings + risk scoring)</td>
           </tr>
           <tr>
             <td className="p-3 font-medium text-foreground">Offline mobile PWA &amp; barcode scan</td>
             <td className="p-3 text-muted-foreground">Mobile web</td>
             <td className="p-3 text-foreground font-medium">Included</td>
             <td className="p-3 text-muted-foreground">Included</td>
           </tr>
           <tr>
             <td className="p-3 font-medium text-foreground">API access &amp; SSO</td>
             <td className="p-3 text-muted-foreground">—</td>
             <td className="p-3 text-muted-foreground">Automations included</td>
             <td className="p-3 text-foreground font-medium">Automations + API + SSO</td>
           </tr>
           <tr>
             <td className="p-3 font-medium text-foreground">Support &amp; data import</td>
             <td className="p-3 text-muted-foreground">Email support + free import</td>
             <td className="p-3 text-foreground font-medium">Priority email + free import</td>
             <td className="p-3 text-muted-foreground">Email &amp; chat + free import</td>
           </tr>
         </tbody>
       </table>
     </div>
   </div>

   <div className="space-y-4">
     <h2 className="font-headline text-2xl font-bold text-foreground">
       Team cost comparison: Flat-rate plans vs. per-seat CMMS billing
     </h2>
     <p className="text-sm text-muted-foreground">
       Compare MaintenEase&apos;s published account pricing against per-user CMMS pricing models as technicians, supervisors, and seasonal helpers join your team:
     </p>
     <div className="overflow-x-auto rounded-lg border border-border bg-card">
       <table className="w-full text-left text-sm">
         <caption className="sr-only">Monthly cost by team size comparing MaintenEase vs typical per-user CMMS pricing</caption>
         <thead className="border-b border-border bg-muted/50">
           <tr>
             <th scope="col" className="p-3 font-semibold text-foreground">Team Size</th>
             <th scope="col" className="p-3 font-semibold text-foreground">Lowest MaintenEase Tier</th>
             <th scope="col" className="p-3 font-semibold text-primary">MaintenEase Cost</th>
             <th scope="col" className="p-3 font-semibold text-foreground">Entry Per-User ($20–$25/seat)</th>
             <th scope="col" className="p-3 font-semibold text-foreground">Mid-Tier Per-User ($45/seat)</th>
           </tr>
         </thead>
         <tbody className="divide-y divide-border tabular-nums">
           {TEAM_SCENARIOS.map((row) => (
             <tr key={row.seats}>
               <td className="p-3 font-medium text-foreground">{row.seats} technicians</td>
               <td className="p-3 text-muted-foreground">
                 {row.planName}{row.extraSeats ? ` (+${row.extraSeats} extra seat${row.extraSeats > 1 ? "s" : ""})` : ""}
               </td>
               <td className="p-3 font-semibold text-primary">{row.maintenEaseMonthly}</td>
               <td className="p-3 text-muted-foreground">{row.maintainxEssential}</td>
               <td className="p-3 text-muted-foreground">{row.perUserMidTier}</td>
             </tr>
           ))}
         </tbody>
       </table>
     </div>
   </div>

   <div className="space-y-4 max-w-3xl">
     <h2 className="font-headline text-2xl font-bold text-foreground">
       Pricing frequently asked questions
     </h2>
     <div className="divide-y divide-border border-y border-border">
       {PRICING_FAQS.map((item) => (
         <details key={item.q} className="group py-4" open={item.q === PRICING_FAQS[0].q}>
           <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-left font-semibold text-foreground marker:content-none">
             {item.q}
             <span aria-hidden="true" className="text-xl font-normal text-primary transition-transform group-open:rotate-45">+</span>
           </summary>
           <p className="pt-3 text-sm text-muted-foreground leading-relaxed">{item.a}</p>
         </details>
       ))}
     </div>
   </div>
 </section>

 <nav className="mt-12 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm">
   <Link to="/compare/maintenease-vs-upkeep" className="text-primary underline underline-offset-4">UpKeep</Link>
   <Link to="/compare/maintenease-vs-emaint" className="text-primary underline underline-offset-4">eMaint</Link>
   <Link to="/compare/maintenease-vs-maintainx" className="text-primary underline underline-offset-4">MaintainX</Link>
   <Link to="/cmms-cost-calculator" className="text-primary underline underline-offset-4">Cost calculator</Link>
 </nav>
 </div>
 </MarketingLayout>
 );
}
