import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  DATA_FRESHNESS_MS,
  DATA_RETENTION_MS,
  hydrateQueryClientFromStorage,
  subscribeQueryClientPersistence,
} from '@/data/query-persister';
import { notifyServiceWorkerInvalidateCache } from '@/data/queries';
import { hasSupabaseEnv } from '@/data/supabase-client';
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

const APP_BUILD_ID =
  typeof __APP_BUILD_ID__ !== 'undefined' ? __APP_BUILD_ID__ : 'dev';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: DATA_FRESHNESS_MS, // 5 minutos de frescura
      gcTime: DATA_RETENTION_MS, // 24 horas de retención
      refetchOnWindowFocus: true,
      refetchOnReconnect: true,
      retry: 1,
    },
  },
});

if (import.meta.env.MODE !== 'test') {
  hydrateQueryClientFromStorage(queryClient, APP_BUILD_ID);
}

export function App() {
  useEffect(() => {
    if (import.meta.env.MODE === 'test') return;
    const unsubscribePersist = subscribeQueryClientPersistence(queryClient, APP_BUILD_ID);
    const unsubscribeMutations = queryClient.getMutationCache().subscribe((event) => {
      if (event.type === 'updated' && event.mutation.state.status === 'success') {
        notifyServiceWorkerInvalidateCache();
      }
    });
    return () => {
      unsubscribePersist();
      unsubscribeMutations();
    };
  }, []);

  if (import.meta.env.MODE !== 'test' && !hasSupabaseEnv()) {
    return (
      <main className="mx-auto flex min-h-screen max-w-lg items-center justify-center p-6">
        <div className="urban-card space-y-3 rounded-2xl border-2 border-accent-flash bg-card p-6 text-center">
          <h1 className="font-display text-2xl font-black text-accent-flash uppercase">
            Conexión de Producción No Configurada
          </h1>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Esta compilación no incluye las credenciales públicas de conexión a{' '}
            <code className="font-mono font-bold text-foreground">api.esmasbarato.com</code>{' '}
            (<code>VITE_ESMASBARATO_ANON_KEY</code>). Configura las variables de entorno en tu plataforma de despliegue y vuelve a publicar.
          </p>
        </div>
      </main>
    );
  }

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
              <Route path="/categoria/:categorySlug" element={<ExploreVenezuelaPage />} />
              <Route path="/tag/:tagSlug" element={<ExploreVenezuelaPage />} />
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
