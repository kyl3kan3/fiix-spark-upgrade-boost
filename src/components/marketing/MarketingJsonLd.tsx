import { Helmet } from "react-helmet-async";
import { useLocation } from "react-router-dom";
import { useEffect } from "react";
import {
 BRAND_JSON_LD,
 ORGANIZATION_JSON_LD,
 WEBSITE_JSON_LD,
} from "@/data/productCatalog";

/**
 * Renders sitewide Organization + WebSite structured data so every marketing
 * page emits rich-result signals for crawlers, not just the static index.html.
 */
 export default function MarketingJsonLd() {
 const { pathname } = useLocation();
 const isHome = pathname === "/";
 const segs = pathname.split("/").filter(Boolean);
 const breadcrumbJsonLd = {
 "@context": "https://schema.org",
 "@type": "BreadcrumbList",
 itemListElement: [
 { "@type": "ListItem", position: 1, name: "Home", item: "https://maintenease.com/" },
 ...segs.map((seg, idx) => ({
 "@type": "ListItem",
 position: idx + 2,
 name: seg.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
 item: `https://maintenease.com/${segs.slice(0, idx + 1).join("/")}`,
 })),
 ],
 };
 const webPageJsonLd = !isHome
 ? {
 "@context": "https://schema.org",
 "@type": "WebPage",
 url: `https://maintenease.com${pathname}`,
 dateModified: "2026-12-02",
 author: { "@type": "Organization", name: "Decent4 LLC", url: "https://decent4.com/" },
 publisher: { "@id": "https://maintenease.com/#organization" },
 speakable: { "@type": "SpeakableSpecification", cssSelector: ["h1", "main p:first-of-type"] },
 }
 : null;

 // On non-home routes (including client-side navigations away from "/"),
 // drop the homepage-only static blocks so no duplicate nodes remain.
 useEffect(() => {
 if (isHome) return;
 document
 .querySelectorAll('script[type="application/ld+json"][data-ld-home]')
 .forEach((el) => el.remove());
 }, [isHome]);

 return (
 <Helmet>
 <script type="application/ld+json" data-ld="organization" data-rh="true">
 {JSON.stringify(ORGANIZATION_JSON_LD)}
 </script>
 <script type="application/ld+json" data-ld="website" data-rh="true">
 {JSON.stringify(WEBSITE_JSON_LD)}
 </script>
 <script type="application/ld+json" data-ld="brand" data-rh="true">
 {JSON.stringify(BRAND_JSON_LD)}
 </script>
 {breadcrumbJsonLd && (
 <script type="application/ld+json" data-ld="breadcrumb" data-rh="true">
 {JSON.stringify(breadcrumbJsonLd)}
 </script>
 )}
 {webPageJsonLd && (
 <script type="application/ld+json" data-ld="webpage" data-rh="true">
 {JSON.stringify(webPageJsonLd)}
 </script>
 )}
 </Helmet>
 );
}
