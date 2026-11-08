import '@vly-ai/integrations';
import { Toaster } from "@/components/ui/sonner";
import { RequireAuth } from "@/components/RequireAuth";
import { RequireAdmin } from "@/components/RequireAdmin";
import { RequireCustomer } from "@/components/RequireCustomer";
import { ReferralClaimer } from "@/components/ReferralClaimer";
import { VlyToolbar } from "../vly-toolbar-readonly.tsx";
import { ConvexAuthProvider } from "@convex-dev/auth/react";
import { ConvexReactClient } from "convex/react";
import React, { StrictMode, useEffect, lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes, useLocation } from "react-router";
import "./index.css";
import "./styles/customer.css";

// Lazy load route components for better code splitting
const Landing = lazy(() => import("./pages/Landing.tsx"));
const AuthPage = lazy(() => import("./pages/Auth.tsx"));
const Dashboard = lazy(() => import("./pages/Dashboard.tsx"));
const Catalog = lazy(() => import("./pages/Catalog.tsx"));
const ProductDetail = lazy(() => import("./pages/ProductDetail.tsx"));
const Checkout = lazy(() => import("./pages/Checkout.tsx"));
const NotFound = lazy(() => import("./pages/NotFound.tsx"));
const Features = lazy(() => import("./pages/Features.tsx"));
const Tutor = lazy(() => import("./pages/Tutor.tsx"));
const Leaderboards = lazy(() => import("./pages/Leaderboards.tsx"));
const Schools = lazy(() => import("./pages/Schools.tsx"));
const SchoolProfile = lazy(() => import("./pages/SchoolProfile.tsx"));
const Competitions = lazy(() => import("./pages/Competitions.tsx"));
const Blog = lazy(() => import("./pages/Blog.tsx"));
const BlogPost = lazy(() => import("./pages/BlogPost.tsx"));
const Pricing = lazy(() => import("./pages/Pricing.tsx"));
const About = lazy(() => import("./pages/About.tsx"));
const Contact = lazy(() => import("./pages/Contact.tsx"));
const Tutors = lazy(() => import("./pages/Tutors.tsx"));
const TutorProfile = lazy(() => import("./pages/TutorProfile.tsx"));
const TutorWorkspace = lazy(() => import("./pages/TutorWorkspace.tsx"));
const Affiliate = lazy(() => import("./pages/Affiliate.tsx"));
const AffiliateDashboard = lazy(() => import("./pages/AffiliateDashboard.tsx"));
const Join = lazy(() => import("./pages/Join.tsx"));
const Onboarding = lazy(() => import("./pages/Onboarding.tsx"));
const Quiz = lazy(() => import("./pages/Quiz.tsx"));
const CompetitionPlay = lazy(() => import("./pages/CompetitionPlay.tsx"));
const Admin = lazy(() => import("./pages/Admin.tsx"));
const AdminBlog = lazy(() => import("./pages/AdminBlog.tsx"));
const AdminSchoolWaitlist = lazy(() => import("./pages/AdminSchoolWaitlist.tsx"));
const Account = lazy(() => import("./pages/Account.tsx"));
const SchoolAdmin = lazy(() => import("./pages/SchoolAdmin.tsx"));
const TeacherWorkspace = lazy(() => import("./pages/TeacherWorkspace.tsx"));
const LoginPage = lazy(() => import("./pages/Login.tsx"));
const CustomerApp = lazy(() => import("./pages/CustomerApp.tsx"));
const SchoolApply = lazy(() => import("./pages/SchoolApply.tsx"));
const SchoolWaitlistStatus = lazy(() => import("./pages/SchoolWaitlistStatus.tsx"));
const Waitlist = lazy(() => import("./pages/Waitlist.tsx"));
const FoundingSchools = lazy(() => import("./pages/FoundingSchools.tsx"));
const PartnerPortal = lazy(() => import("./pages/PartnerPortal.tsx"));
const CampusPartners = lazy(() => import("./pages/CampusPartners.tsx"));
const CampusPartnerDashboard = lazy(() => import("./pages/CampusPartnerDashboard.tsx"));
const GameDemo = lazy(() => import("./pages/GameDemo.tsx"));
const FounderInvite = lazy(() => import("./pages/FounderInvite.tsx"));

// Simple loading fallback for route transitions
function RouteLoading() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="animate-pulse text-muted-foreground">Loading...</div>
    </div>
  );
}

/** Silent error boundary — if VlyToolbar crashes it renders nothing instead of
 *  crashing the whole app (e.g. hook errors in WebContainer environment). */
class ToolbarErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(err: Error) {
    console.warn("[VlyToolbar] Caught error, toolbar disabled:", err.message);
  }
  render() {
    return this.state.hasError ? null : this.props.children;
  }
}

/** Hard guard so runtime errors never leave the preview as a blank page.
 *
 * SECURITY: Stack traces and internal error details are logged server-side
 * only. The user sees a clean, safe error message with no implementation
 * details.
 */
class RootErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(err: Error) {
    // Log the full error for debugging — never expose it to the user
    console.error("[WebContainer preview] Root crash:", err?.message);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground p-6">
          <div className="max-w-lg text-center">
            <p className="text-sm font-semibold">Something went wrong</p>
            <p className="mt-2 text-xs text-muted-foreground">
              An unexpected error occurred. Please try refreshing the page.
            </p>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

class StubWebSocket {
  static readonly CONNECTING = 0;
  static readonly OPEN = 1;
  static readonly CLOSING = 2;
  static readonly CLOSED = 3;

  readyState = 0;
  binaryType: BinaryType = "blob";
  bufferedAmount = 0;
  extensions = "";
  protocol = "";
  url = "";

  onopen: ((ev: Event) => void) | null = null;
  onclose: ((ev: CloseEvent) => void) | null = null;
  onerror: ((ev: Event) => void) | null = null;
  onmessage: ((ev: MessageEvent) => void) | null = null;

  addEventListener() {}
  removeEventListener() {}
  dispatchEvent() {
    return true;
  }
  send() {}
  close() {}
}

const rawConvexUrl = import.meta.env.VITE_CONVEX_URL as string | undefined;
const isConvexConfigured = Boolean(
  rawConvexUrl &&
    rawConvexUrl.startsWith("http") &&
    !rawConvexUrl.includes("dummy-preview"),
);

const convex = new ConvexReactClient(
  isConvexConfigured ? rawConvexUrl! : "http://127.0.0.1:3210",
  isConvexConfigured
    ? undefined
    : {
        webSocketConstructor: StubWebSocket as unknown as typeof WebSocket,
        logger: false,
      },
);



function RouteSyncer() {
  const location = useLocation();
  useEffect(() => {
    window.parent.postMessage(
      { type: "iframe-route-change", path: location.pathname },
      "*",
    );
  }, [location.pathname]);

  // Restore scroll position to the top on route change.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  // Keep private/transactional routes out of search results.
  useEffect(() => {
    const privatePaths = [
      "/auth",
      "/login",
      "/app",
      "/dashboard",
      "/onboarding",
      "/quiz",
      "/account",
      "/school/admin",
      "/teacher",
      "/checkout",
      "/affiliate/dashboard",
      "/admin",
    ];
    const noindex = privatePaths.some((path) =>
      location.pathname.startsWith(path),
    );
    let meta = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "robots";
      document.head.appendChild(meta);
    }
    meta.content = noindex ? "noindex, nofollow" : "index, follow";
  }, [location.pathname]);

  useEffect(() => {
    function handleMessage(event: MessageEvent) {
      if (event.data?.type === "navigate") {
        if (event.data.direction === "back") window.history.back();
        if (event.data.direction === "forward") window.history.forward();
      }
    }
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, []);

  return null;
}


createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <RootErrorBoundary>
      <ToolbarErrorBoundary>
        <VlyToolbar />
      </ToolbarErrorBoundary>
      <ConvexAuthProvider client={convex}>
        <BrowserRouter>
          <RouteSyncer />
          <ReferralClaimer />
          <Suspense fallback={<RouteLoading />}>
            <Routes>
              <Route path="/" element={<Landing />} />
              <Route path="/features" element={<Features />} />
              <Route path="/tutor" element={<Tutor />} />
              <Route path="/leaderboards" element={<Leaderboards />} />
              <Route path="/schools" element={<Schools />} />
              <Route path="/schools/:slug" element={<SchoolProfile />} />
              <Route path="/competitions" element={<Competitions />} />
              <Route path="/blog" element={<Blog />} />
              <Route path="/blog/:slug" element={<BlogPost />} />
              <Route path="/pricing" element={<Pricing />} />
              <Route path="/about" element={<About />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/catalog" element={<Catalog />} />
              <Route path="/catalog/:slug" element={<ProductDetail />} />
              <Route path="/tutors" element={<Tutors />} />
              <Route path="/tutors/:id" element={<TutorProfile />} />
              <Route
                path="/tutors/workspace"
                element={
                  <RequireAuth>
                    <TutorWorkspace />
                  </RequireAuth>
                }
              />
              <Route path="/affiliate" element={<Affiliate />} />
              <Route
                path="/affiliate/dashboard"
                element={
                  <RequireAuth>
                    <AffiliateDashboard />
                  </RequireAuth>
                }
              />
              <Route path="/school-apply" element={<SchoolApply />} />
              <Route path="/school-waitlist/status" element={<SchoolWaitlistStatus />} />
              <Route path="/join" element={<Join />} />
              <Route path="/waitlist" element={<Waitlist />} />
              <Route path="/founding-schools" element={<FoundingSchools />} />
              <Route
                path="/school/partner"
                element={
                  <RequireAuth>
                    <PartnerPortal />
                  </RequireAuth>
                }
              />
              <Route path="/campus-partners" element={<CampusPartners />} />
              <Route
                path="/campus-partners/dashboard"
                element={
                  <RequireAuth>
                    <CampusPartnerDashboard />
                  </RequireAuth>
                }
              />
              <Route path="/game-demo" element={<GameDemo />} />
              <Route path="/founder-invite" element={<FounderInvite />} />
              <Route
                path="/onboarding"
                element={
                  <RequireAuth>
                    <Onboarding />
                  </RequireAuth>
                }
              />
              <Route
                path="/quiz/:id"
                element={
                  <RequireAuth>
                    <Quiz />
                  </RequireAuth>
                }
              />
              <Route
                path="/account"
                element={
                  <RequireAuth>
                    <Account />
                  </RequireAuth>
                }
              />
              <Route
                path="/school/admin"
                element={
                  <RequireAuth>
                    <SchoolAdmin />
                  </RequireAuth>
                }
              />
              <Route
                path="/teacher"
                element={
                  <RequireAuth>
                    <TeacherWorkspace />
                  </RequireAuth>
                }
              />
              <Route
                path="/competitions/:id/play"
                element={
                  <RequireAuth>
                    <CompetitionPlay />
                  </RequireAuth>
                }
              />
              <Route
                path="/admin"
                element={
                  <RequireAdmin>
                    <Admin />
                  </RequireAdmin>
                }
              />
              <Route
                path="/admin/blog"
                element={
                  <RequireAdmin>
                    <AdminBlog />
                  </RequireAdmin>
                }
              />
              <Route
                path="/admin/school-waitlist"
                element={
                  <RequireAdmin>
                    <AdminSchoolWaitlist />
                  </RequireAdmin>
                }
              />              <Route path="/login" element={<LoginPage />} />
              <Route
                path="/app"
                element={
                  <RequireAuth>
                    <CustomerApp />
                  </RequireAuth>
                }
              />
              <Route
                path="/auth"
                element={<AuthPage redirectAfterAuth="/app" />}
              />
              <Route
                path="/checkout/:slug"
                element={
                  <RequireAuth>
                    <Checkout />
                  </RequireAuth>
                }
              />
              <Route
                path="/dashboard"
                element={
                  <RequireAuth>
                    <Dashboard />
                  </RequireAuth>
                }
              />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
        <Toaster />
      </ConvexAuthProvider>
    </RootErrorBoundary>
  </StrictMode>,
);
