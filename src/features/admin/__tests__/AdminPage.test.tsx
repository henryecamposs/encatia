import { beforeEach, describe, expect, it, vi } from 'vitest';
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

    await user.click(screen.getByRole('button', { name: /Ofertas & Destacados/i }));
    await user.click(screen.getByRole('button', { name: /Ver solo pendientes/i }));

    expect(await screen.findByText(/Mantenimiento Aire Split/i)).toBeInTheDocument();
    const menuButtons = screen.getAllByRole('button', { name: /Abrir menú de acciones/i });
    await user.click(menuButtons[0]!);
    await user.click(screen.getByRole('menuitem', { name: /Aprobar para portada/i }));

    await waitFor(() => {
      expect(screen.getByText(/aprobada y visible en portada/i)).toBeInTheDocument();
    });
  });

  it('filters prospects in Búsqueda & Prospectos by sector + Cashea, runs search, and publishes in 1 click to Sticker QR', async () => {
    const user = userEvent.setup({ delay: null });
    useAppStore.getState().setAdminAuthenticated(true);
    renderAdmin();

    await user.click(await screen.findByRole('button', { name: /Búsqueda & Prospectos/i }));
    expect(
      await screen.findByText(/Explorador Comercial por Cuadras/i),
    ).toBeInTheDocument();

    // Filter by Cashea keyword chip inside Pérez Bonalde (default selected sector in tree)
    await user.click(screen.getByRole('button', { name: 'Cashea' }));
    expect(await screen.findByText(/Multitiendas Calzado Urbano PB/i)).toBeInTheDocument();

    // Trigger search on selected node and verify deduplication feedback
    await user.click(screen.getByRole('button', { name: /Buscar comercios aquí/i }));
    expect(await screen.findByText(/duplicados filtrados/i)).toBeInTheDocument();

    // Publish first prospect in 1 click via MoreVertical menu
    const actionMenus = screen.getAllByRole('button', { name: /Abrir menú de acciones/i });
    await user.click(actionMenus[0]!);
    await user.click(screen.getByRole('menuitem', { name: /Publicar en directorio \(1 clic\)/i }));

    const qrShortcut = await screen.findByRole('button', {
      name: /Generar Sticker QR ahora/i,
    });
    await user.click(qrShortcut);

    await waitFor(() => {
      expect(screen.getByText(/Generador de Sticker QR de Calle/i)).toBeInTheDocument();
    });
  }, 15000);

  it('requests master PIN inside Confirmar Eliminación dialog when deleting a sector without navigating away', async () => {
    vi.stubEnv('VITE_MASTER_PIN', '4321');
    try {
      const user = userEvent.setup({ delay: null });
      renderAdmin();

      await user.click(screen.getByRole('button', { name: /Entrar directo como Admin Demo/i }));
      const scannerTab = await screen.findByRole('button', { name: /Búsqueda & Prospectos/i });
      await user.click(scannerTab);

      const deleteSectorBtn = await screen.findByRole('button', {
        name: /Eliminar sector seleccionado/i,
      });
      await user.click(deleteSectorBtn);

      expect(await screen.findByRole('dialog', { name: /Confirmar Eliminación/i })).toBeInTheDocument();
      const pinInput = screen.getByLabelText(/PIN Maestro/i);
      await user.type(pinInput, '0000');
      await user.click(screen.getByRole('button', { name: /Confirmar y eliminar/i }));
      expect(await screen.findByText(/PIN maestro incorrecto/i)).toBeInTheDocument();

      await user.clear(pinInput);
      await user.type(pinInput, '4321');
      await user.click(screen.getByRole('button', { name: /Confirmar y eliminar/i }));

      await waitFor(() => {
        expect(screen.queryByRole('dialog', { name: /Confirmar Eliminación/i })).not.toBeInTheDocument();
      });
      expect(screen.getByText(/Ubicación de búsqueda/i)).toBeInTheDocument();
    } finally {
      vi.unstubAllEnvs();
    }
  }, 15000);
});
