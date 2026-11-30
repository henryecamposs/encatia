import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAppStore } from '@/store/useAppStore';
import { MerchantDashboardPage } from '../MerchantDashboardPage';

function renderMerchant() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <MerchantDashboardPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('MerchantDashboardPage (/mi-negocio con PIN rápido)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useAppStore.getState().setMerchantSession(null);
  });

  it('authenticates with phone + PIN, shows 30-day metrics and creates a pending-moderation offer', async () => {
    const user = userEvent.setup();
    renderMerchant();

    expect(screen.getByText(/Acceso Comerciantes/i)).toBeInTheDocument();

    await user.type(screen.getByPlaceholderText(/0414-2101001/i), '0414-2101001');
    await user.type(screen.getByPlaceholderText('••••'), '1234');
    await user.click(screen.getByRole('button', { name: /Entrar a Mi Negocio/i }));

    expect(await screen.findByText(/Barbería El Bulevar/i)).toBeInTheDocument();
    expect(await screen.findByText(/Vistas a tu ficha/i)).toBeInTheDocument();

    // Open Mis Ofertas tab and create new offer
    await user.click(screen.getByRole('button', { name: /Mis Ofertas/i }));
    await user.click(screen.getByRole('button', { name: /Crear oferta nueva/i }));

    await user.type(
      screen.getByPlaceholderText(/Afeitado \+ Corte 2x1/i),
      'Promo Jueves de Barba',
    );
    await user.type(
      screen.getByPlaceholderText(/Vienen dos personas/i),
      'Descuento especial los jueves con código enCatia.',
    );
    await user.click(screen.getByRole('button', { name: /Enviar a aprobación/i }));

    await waitFor(() => {
      expect(screen.getByText('Promo Jueves de Barba')).toBeInTheDocument();
      expect(screen.getByText(/En revisión por enCatia/i)).toBeInTheDocument();
    });
  });
});
