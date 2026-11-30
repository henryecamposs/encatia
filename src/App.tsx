import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AppShell } from '@/components/layout/AppShell';
import { AdminPage } from '@/features/admin/AdminPage';
import { BusinessDetailPage } from '@/features/directory/BusinessDetailPage';
import { HomePage } from '@/features/directory/HomePage';
import { MerchantDashboardPage } from '@/features/merchant/MerchantDashboardPage';
import { PublishBusinessPage } from '@/features/onboarding/PublishBusinessPage';
import { TermsPage } from '@/features/legal/TermsPage';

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
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/comercio/:slug" element={<BusinessDetailPage />} />
            <Route path="/publicar" element={<PublishBusinessPage />} />
            <Route path="/mi-negocio" element={<MerchantDashboardPage />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route path="/terminos" element={<TermsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AppShell>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
