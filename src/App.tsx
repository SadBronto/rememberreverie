import { useEffect, lazy, Suspense } from 'react'
import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { flushPendingUploads } from '@/lib/recovery'

// ── Guest-critical path: eager, so a guest who scans the QR loads instantly ──
import LandingPage from '@/pages/LandingPage'
import CameraPage from '@/pages/CameraPage'
import AnnotatePage from '@/pages/AnnotatePage'
import ConfirmationPage from '@/pages/ConfirmationPage'
import DemoLandingPage from '@/pages/demo/DemoLandingPage'
import DemoMenuBar from '@/demo/DemoMenuBar'
import DemoSplash from '@/demo/DemoSplash'
// ── Everything else: lazy-loaded on demand (keeps the guest bundle small) ──
const SlideshowSlugPage  = lazy(() => import('@/pages/SlideshowSlugPage'))
const DemoHome           = lazy(() => import('@/demo/DemoHome'))
const SlideshowPage      = lazy(() => import('@/pages/SlideshowPage'))
const DemoGalleryPage    = lazy(() => import('@/pages/demo/DemoGalleryPage'))
const LoginPage          = lazy(() => import('@/pages/couple/LoginPage'))
const AuthCallbackPage   = lazy(() => import('@/pages/couple/AuthCallbackPage'))
const ApproveDisplayPage = lazy(() => import('@/pages/couple/ApproveDisplayPage'))
const CoupleSetupPage    = lazy(() => import('@/pages/couple/CoupleSetupPage'))
const CoupleGalleryPage  = lazy(() => import('@/pages/couple/GalleryPage'))
const CoupleSettingsPage = lazy(() => import('@/pages/couple/CoupleSettingsPage'))
const CouplePrintPage    = lazy(() => import('@/pages/couple/CouplePrintPage'))
const NoWeddingPage      = lazy(() => import('@/pages/couple/NoWeddingPage'))
const AdminLoginPage     = lazy(() => import('@/pages/admin/AdminLoginPage'))
const EventsPage         = lazy(() => import('@/pages/admin/EventsPage'))
const NewEventPage       = lazy(() => import('@/pages/admin/NewEventPage'))
const AlbumPage          = lazy(() => import('@/pages/AlbumPage'))
const EventDetailPage    = lazy(() => import('@/pages/admin/EventDetailPage'))
const AdminGalleryPage   = lazy(() => import('@/pages/admin/AdminGalleryPage'))
const HealthPage         = lazy(() => import('@/pages/admin/HealthPage'))
const PrintSignPage      = lazy(() => import('@/pages/admin/PrintSignPage'))
const StaffSheetPage     = lazy(() => import('@/pages/admin/StaffSheetPage'))
const SlugPage           = lazy(() => import('@/pages/SlugPage'))
const SignatureLabPage   = lazy(() => import('@/pages/SignatureLabPage'))
const PrivacyPage        = lazy(() => import('@/pages/PrivacyPage'))
const TermsPage          = lazy(() => import('@/pages/TermsPage'))
const FilterDemoPage     = lazy(() => import('@/pages/FilterDemoPage'))
const PricingPage        = lazy(() => import('@/pages/PricingPage'))
const StaffPage          = lazy(() => import('@/pages/StaffPage'))
const TourPage           = lazy(() => import('@/pages/tour/TourPage'))

function Loading() {
  return (
    <div className="min-h-dvh bg-ink flex items-center justify-center">
      <div className="w-7 h-7 rounded-full border-2 border-cream/20 border-t-cream/60 animate-spin" />
    </div>
  )
}

// Old bookmarks: /admin/weddings/... now lives at /admin/events/...
function OldAdminRedirect() {
  const { pathname } = useLocation()
  return <Navigate to={pathname.replace('/admin/weddings', '/admin/events')} replace />
}

export default function App() {
  // Retry any photos stranded by a bad connection - the moment the device comes
  // back online, and whenever the app returns to the foreground.
  useEffect(() => {
    const flush = () => { void flushPendingUploads() }
    flush()
    window.addEventListener('online', flush)
    const onVisible = () => { if (document.visibilityState === 'visible') flush() }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.removeEventListener('online', flush)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])

  // slideshow.rememberreverie.com/:slug → resolve slug and show slideshow directly
  if (window.location.hostname === 'slideshow.rememberreverie.com') {
    const slug = window.location.pathname.replace(/^\/+|\/+$/g, '')
    return (
      <Suspense fallback={<Loading />}>
        <SlideshowSlugPage slug={slug} />
      </Suspense>
    )
  }

  return (
    <>
    <Suspense fallback={<Loading />}>
      <Routes>
        <Route path="/" element={<DemoLandingPage />} />
        <Route path="/demo" element={<DemoHome />} />
        <Route path="/demo/setup" element={<CoupleSetupPage />} />
        <Route path="/demo/gallery" element={<DemoGalleryPage />} />
        <Route path="/w/:weddingId" element={<LandingPage />} />
        <Route path="/w/:weddingId/camera" element={<CameraPage />} />
        <Route path="/w/:weddingId/annotate" element={<AnnotatePage />} />
        <Route path="/w/:weddingId/done" element={<ConfirmationPage />} />
        <Route path="/w/:weddingId/slideshow" element={<SlideshowPage />} />
        {/* Client portal - /host (neutral, canonical). */}
        <Route path="/host/login" element={<LoginPage />} />
        <Route path="/host/approve" element={<ApproveDisplayPage />} />
        <Route path="/host/setup" element={<CoupleSetupPage />} />
        <Route path="/host/no-wedding" element={<NoWeddingPage />} />
        <Route path="/host/:weddingId" element={<CoupleGalleryPage />} />
        <Route path="/host/:weddingId/settings" element={<CoupleSettingsPage />} />
        <Route path="/host/:weddingId/print" element={<CouplePrintPage />} />
        <Route path="/auth/callback" element={<AuthCallbackPage />} />
        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route path="/admin" element={<EventsPage />} />
        <Route path="/admin/weddings" element={<Navigate to="/admin" replace />} />
        <Route path="/admin/health" element={<HealthPage />} />
        <Route path="/admin/events/new" element={<NewEventPage />} />
        <Route path="/admin/events/:id" element={<EventDetailPage />} />
        <Route path="/admin/events/:id/gallery" element={<AdminGalleryPage />} />
        <Route path="/admin/events/:id/print" element={<PrintSignPage />} />
        <Route path="/admin/events/:id/staff-sheet" element={<StaffSheetPage />} />
        <Route path="/admin/signature-lab" element={<SignatureLabPage />} />
        <Route path="/admin/weddings/*" element={<OldAdminRedirect />} />
        <Route path="/album/:token" element={<AlbumPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="/pricing" element={<PricingPage />} />
        {/* New guided demo (v2), parallel to /demo while it's in review. */}
        <Route path="/tour" element={<TourPage />} />
        <Route path="/filterdemos" element={<FilterDemoPage />} />
        {/* On-site staff moderation (password-gated, no login) */}
        <Route path="/staff/:slug" element={<StaffPage />} />
        {/* Vanity slug - must be last; only matches single-segment paths not caught above */}
        <Route path="/:slug" element={<SlugPage />} />
      </Routes>
    </Suspense>
    {/* Persistent demo persona menu - self-hides outside the demo */}
    <DemoMenuBar />
    {/* First-time-per-persona intro splash */}
    <DemoSplash />
    </>
  )
}
