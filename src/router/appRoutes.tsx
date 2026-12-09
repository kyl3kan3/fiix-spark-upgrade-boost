import React from "react";
import { lazyWithRetry as lazy } from "@/lib/lazyWithRetry";
import { Routes, Route, Navigate } from "react-router-dom";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import Index from "@/pages/Index";
import NotFound from "@/pages/NotFound";
import { PROTECTED_ROUTES } from "./routeManifest";
import { RouteSuspense } from "./RouteSuspense";

// Public / marketing pages. Every authenticated page is registered in
// routeManifest.ts and rendered from the map below.
const Auth = lazy(() => import("@/pages/Auth"));
const ProtectedRoute = lazy(() => import("@/components/auth/ProtectedRoute"));
const ForgotPassword = lazy(() => import("@/pages/ForgotPassword"));
const ResetPassword = lazy(() => import("@/pages/ResetPassword"));
const UnsubscribePage = lazy(() => import("@/pages/UnsubscribePage"));
const FeatureDemoPage = lazy(() => import("@/pages/FeatureDemoPage"));
const PricingPage = lazy(() => import("@/pages/PricingPage"));
const FeaturesPage = lazy(() => import("@/pages/FeaturesPage"));
const PrivacyPolicy = lazy(() => import("@/pages/PrivacyPolicy"));
const TermsOfService = lazy(() => import("@/pages/TermsOfService"));
const RefundPolicy = lazy(() => import("@/pages/RefundPolicy"));
const SmsOptIn = lazy(() => import("@/pages/SmsOptIn"));
const LearnIndex = lazy(() => import("@/pages/LearnIndex"));
const LearnArticle = lazy(() => import("@/pages/LearnArticle"));
const SolutionsIndex = lazy(() => import("@/pages/SolutionsIndex"));
const SolutionPage = lazy(() => import("@/pages/SolutionPage"));
const CompareIndex = lazy(() => import("@/pages/CompareIndex"));
const ComparePage = lazy(() => import("@/pages/ComparePage"));
const TemplatesIndex = lazy(() => import("@/pages/TemplatesIndex"));
const TemplatePage = lazy(() => import("@/pages/TemplatePage"));
const McpPage = lazy(() => import("@/pages/McpPage"));
const CostCalculatorPage = lazy(() => import("@/pages/CostCalculatorPage"));
const BestCmmsSmallBusinessPage = lazy(() => import("@/pages/BestCmmsSmallBusinessPage"));
const PublicRequestPortal = lazy(() => import("@/pages/PublicRequestPortal"));
const OAuthConsentPage = lazy(() => import("@/pages/OAuthConsentPage"));
const BlogIndex = lazy(() => import("@/pages/BlogIndex"));
const BlogPost = lazy(() => import("@/pages/BlogPost"));
const Landing = lazy(() => import("@/pages/Landing"));
const MaintenanceSimplifiedPage = lazy(() => import("@/pages/MaintenanceSimplifiedPage"));
const FacilityManagementPage = lazy(() => import("@/pages/FacilityManagementPage"));
const SupportPage = lazy(() => import("@/pages/SupportPage"));
const SopGeneratorPage = lazy(() => import("@/pages/SopGeneratorPage"));
const FishboneGeneratorPage = lazy(() => import("@/pages/FishboneGeneratorPage"));
const MtbfCalculatorPage = lazy(() => import("@/pages/MtbfCalculatorPage"));
const MroReorderPointCalculatorPage = lazy(() => import("@/pages/MroReorderPointCalculatorPage"));
const AboutPage = lazy(() => import("@/pages/AboutPage"));
const EditorialPolicyPage = lazy(() => import("@/pages/EditorialPolicyPage"));
const SitemapPage = lazy(() => import("@/pages/SitemapPage"));

export const AppRoutes = ({ skipRouteSuspense = false }: { skipRouteSuspense?: boolean }) => {
  const routes = (
      <Routes>
        <Route path="/" element={<Index />} />
        <Route path="/landing" element={<Landing />} />
        <Route path="/index" element={<Navigate to="/" replace />} />
        <Route path="/auth" element={<Auth />} />
        <Route path="/login" element={<Navigate to="/auth" replace />} />
        <Route path="/signup" element={<Navigate to="/auth?signup=true" replace />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/unsubscribe" element={<UnsubscribePage />} />
        <Route path="/feature/:title" element={<FeatureDemoPage />} />
        <Route path="/pricing" element={<PricingPage />} />
        <Route path="/features" element={<FeaturesPage />} />
        <Route path="/privacy" element={<PrivacyPolicy />} />
        <Route path="/privacy-policy" element={<Navigate to="/privacy" replace />} />
        <Route path="/terms" element={<TermsOfService />} />
        <Route path="/terms-of-service" element={<Navigate to="/terms" replace />} />
        <Route path="/refund-policy" element={<RefundPolicy />} />
        <Route path="/refunds" element={<Navigate to="/refund-policy" replace />} />
        <Route path="/sms-opt-in" element={<SmsOptIn />} />
        <Route path="/sms" element={<Navigate to="/sms-opt-in" replace />} />

        <Route path="/learn" element={<LearnIndex />} />
        <Route path="/learn/:slug" element={<LearnArticle />} />
        <Route path="/solutions" element={<SolutionsIndex />} />
        <Route path="/solutions/:slug" element={<SolutionPage />} />
        <Route path="/compare" element={<CompareIndex />} />
        <Route path="/compare/:slug" element={<ComparePage />} />
        <Route path="/templates" element={<TemplatesIndex />} />
        <Route path="/templates/:slug" element={<TemplatePage />} />
        <Route path="/mcp" element={<McpPage />} />
        <Route path="/cmms-cost-calculator" element={<CostCalculatorPage />} />
        <Route path="/best-cmms-software-for-small-business" element={<BestCmmsSmallBusinessPage />} />
        <Route path="/maintenance-simplified" element={<MaintenanceSimplifiedPage />} />
        <Route path="/facility-management" element={<FacilityManagementPage />} />
        <Route path="/support" element={<SupportPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/editorial-policy" element={<EditorialPolicyPage />} />
        <Route path="/sitemap" element={<SitemapPage />} />
        <Route path="/tools/maintenance-sop-generator" element={<SopGeneratorPage />} />
        <Route path="/tools/root-cause-fishbone-generator" element={<FishboneGeneratorPage />} />
        <Route path="/tools/mtbf-calculator" element={<MtbfCalculatorPage />} />
        <Route path="/tools/mro-reorder-point-calculator" element={<MroReorderPointCalculatorPage />} />

        <Route path="/blog" element={<BlogIndex />} />
        <Route
          path="/blog/how-to-build-an-industrial-preventive-maintenance-plan-in-2026"
          element={<Navigate to="/learn/preventive-maintenance" replace />}
        />
        <Route
          path="/blog/preventative-maintenance-guide"
          element={<Navigate to="/learn/preventive-maintenance" replace />}
        />
        <Route path="/blog/:slug" element={<BlogPost />} />

        <Route path="/r/:slug" element={<PublicRequestPortal />} />

        <Route path="/.lovable/oauth/consent" element={<OAuthConsentPage />} />

        {PROTECTED_ROUTES.map(({ path, component: Component }) => (
          <Route
            key={path}
            path={path}
            element={<ProtectedRoute><Component /></ProtectedRoute>}
          />
        ))}

        <Route path="*" element={<NotFound />} />
      </Routes>
  );

  return (
    <ErrorBoundary>
      {skipRouteSuspense ? routes : <RouteSuspense>{routes}</RouteSuspense>}
    </ErrorBoundary>
  );
};
