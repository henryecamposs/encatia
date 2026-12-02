import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AppShell } from '@/components/layout/AppShell';
import { BusinessDetailPage } from '@/features/directory/BusinessDetailPage';
import { HomePage } from '@/features/directory/HomePage';
import { PublishBusinessPage } from '@/features/onboarding/PublishBusinessPage';
import { TermsPage } from '@/features/legal/TermsPage';

const AdminPage = lazy(() =>
  import('@/features/admin/AdminPage').then((m) => ({ default: m.AdminPage })),
);
const MerchantDashboardPage = lazy(() =>
  import('@/features/merchant/MerchantDashboardPage').then((m) => ({
    default: m.MerchantDashboardPage,
  })),
);
const ExploreVenezuelaPage = lazy(() => import('@/features/directory/ExploreVenezuelaPage'));
const LogoShowcasePage = lazy(() =>
  import('@/features/brand/LogoShowcasePage').then((m) => ({ default: m.LogoShowcasePage })),
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 20,
      retry: 1,
    },
  },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AppShell>
          <Suspense
            fallback={<div className="urban-card h-64 animate-pulse rounded-2xl bg-card/70" />}
          >
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/explorar" element={<ExploreVenezuelaPage />} />
              <Route path="/estado/:stateSlug" element={<ExploreVenezuelaPage />} />
              <Route path="/zona/:zoneSlug" element={<ExploreVenezuelaPage />} />
              <Route
                path="/zona/:zoneSlug/sector/:sectorSlug"
                element={<ExploreVenezuelaPage />}
              />
              <Route path="/referencia/:anchorSlug" element={<ExploreVenezuelaPage />} />
              <Route path="/comercio/:slug" element={<BusinessDetailPage />} />
              <Route path="/publicar" element={<PublishBusinessPage />} />
              <Route path="/mi-negocio" element={<MerchantDashboardPage />} />
              <Route path="/admin" element={<AdminPage />} />
              <Route path="/logos" element={<LogoShowcasePage />} />
              <Route path="/terminos" element={<TermsPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </AppShell>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
