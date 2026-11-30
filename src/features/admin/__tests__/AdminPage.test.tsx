import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAppStore } from '@/store/useAppStore';
import { AdminPage } from '../AdminPage';

function renderAdmin() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <AdminPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('AdminPage (/admin — Campo, Moderación, Sticker QR y AIPOS Leads)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useAppStore.getState().setAdminAuthenticated(false);
  });

  it('logs into Admin Demo, registers a business in street quick-add and displays Sticker QR', async () => {
    const user = userEvent.setup({ delay: null });
    renderAdmin();

    await user.click(screen.getByRole('button', { name: /Entrar directo como Admin Demo/i }));
    expect(await screen.findByText(/Consola Admin y Fuerza de Ventas/i)).toBeInTheDocument();

    // Quick add a business in Catia
    await user.click(screen.getByRole('button', { name: /Alta Rápida en Calle/i }));
    await user.type(screen.getByPlaceholderText(/Latonería El Chamo/i), 'Latonería Catia Pro');
    await user.type(screen.getByPlaceholderText(/0414-1234567/i), '0424-7778899');
    await user.type(
      screen.getByPlaceholderText(/Pulitura, latonería/i),
      'Latonería y pintura rápida garantizada',
    );
    await user.type(
      screen.getByPlaceholderText(/Bajando por la esquina/i),
      'A 1 cuadra de Plaza Sucre, portón azul',
    );
    await user.click(screen.getByRole('button', { name: /Publicar local y generar PIN/i }));

    expect(await screen.findByText(/Latonería Catia Pro ya está en vivo/i)).toBeInTheDocument();

    // Open QR Sticker directly from creation confirmation
    await user.click(screen.getByRole('button', { name: /Abrir Sticker QR/i }));
    await waitFor(() => {
      expect(screen.getByText(/Generador de Sticker QR de Calle/i)).toBeInTheDocument();
      expect(screen.getByText(/latoneria-catia-pro/i)).toBeInTheDocument();
    });
  }, 15000);

  it('allows approving pending offers via the 3-dot MoreVertical action menu', async () => {
    const user = userEvent.setup();
    useAppStore.getState().setAdminAuthenticated(true);
    renderAdmin();

    await user.click(screen.getByRole('button', { name: /Ofertas & Boosts/i }));
    await user.click(screen.getByRole('button', { name: /Ver solo pendientes/i }));

    expect(await screen.findByText(/Mantenimiento Aire Split/i)).toBeInTheDocument();
    const menuButtons = screen.getAllByRole('button', { name: /Abrir menú de acciones/i });
    await user.click(menuButtons[0]!);
    await user.click(screen.getByRole('menuitem', { name: /Aprobar para portada/i }));

    await waitFor(() => {
      expect(screen.getByText(/aprobada y visible en portada/i)).toBeInTheDocument();
    });
  });
});
