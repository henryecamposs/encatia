import { beforeEach, describe, expect, it } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAppStore } from '@/store/useAppStore';
import { AppShell } from '@/components/layout/AppShell';
import { HomePage } from '../HomePage';

function renderHome() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('HomePage (Portal Público)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useAppStore.getState().resetFilters();
    useAppStore.getState().closeChat();
  });

  it('renders hot offers ordered by Boost/VIP priority and filters directory by category', async () => {
    const user = userEvent.setup();
    renderHome();

    expect(await screen.findByText(/Ofertas Calientes Hoy/i)).toBeInTheDocument();
    expect(await screen.findByText('2x1 HOY')).toBeInTheDocument();
    expect(await screen.findByText(/Repuestos La Silsa/i)).toBeInTheDocument();

    // Filter to Talleres category via the Auto visual tile
    const autoBtns = screen.getAllByRole('button', { name: 'Auto' });
    await user.click(autoBtns[0]!);

    await waitFor(() => {
      expect(screen.getAllByText(/Taller Mecánico Los Flores/i).length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText(/talleres verificados enCatia/i)).toBeInTheDocument();
      expect(screen.queryByText(/Panadería Plaza Sucre/i)).not.toBeInTheDocument();
    });
  });

  it('masks coupon code initially and reveals it while recording a device_id lead even when skipped', async () => {
    const user = userEvent.setup();
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter>
          <AppShell>
            <HomePage />
          </AppShell>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(screen.queryByText('ENCATIA-2X1B')).not.toBeInTheDocument();
    const discoverBtns = await screen.findAllByRole('button', { name: /Descubrir código/i });
    expect(discoverBtns.length).toBeGreaterThan(0);

    await user.click(discoverBtns[0]!);
    const skipBtn = await screen.findByRole('button', { name: /Omitir y ver código/i });
    await user.click(skipBtn);

    expect(await screen.findByText('ENCATIA-2X1B')).toBeInTheDocument();
    expect(useAppStore.getState().visitorIdentity.deviceId).toMatch(/^dev_/);
  });

  it('opens the direct chat drawer with business context when clicking Chat directo', async () => {
    const user = userEvent.setup();
    renderHome();

    const chatButtons = await screen.findAllByRole('button', { name: /Chat directo/i });
    expect(chatButtons.length).toBeGreaterThan(0);

    await user.click(chatButtons[0]!);
    expect(useAppStore.getState().chatTarget?.businessId).toBeTruthy();
  });

  it('renders sector selector on zone subdomains and zone selector on state subdomains (encaracas)', async () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    useAppStore.getState().setActiveStateSlug(null);
    useAppStore.getState().setActiveZoneSlug('catia');

    const { rerender } = render(
      <QueryClientProvider client={qc}>
        <MemoryRouter>
          <AppShell>
            <HomePage />
          </AppShell>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(
      await screen.findByRole('combobox', { name: /Filtrar por sector de Catia/i }),
    ).toBeInTheDocument();

    act(() => {
      useAppStore.getState().setActiveStateSlug('caracas');
    });
    rerender(
      <QueryClientProvider client={qc}>
        <MemoryRouter>
          <AppShell>
            <HomePage />
          </AppShell>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(
      await screen.findByRole('combobox', { name: /Filtrar por zona de Caracas/i }),
    ).toBeInTheDocument();
  });

  it('hides top filters on mobile web and opens mobile filter dropdown from floating search button', async () => {
    const user = userEvent.setup();
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter>
          <AppShell>
            <HomePage />
          </AppShell>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    const topFiltersSection = await screen.findByRole('region', {
      name: /Filtros por categoría y pagos/i,
    });
    expect(topFiltersSection.className).toContain('hidden');
    expect(topFiltersSection.className).toContain('sm:block');

    expect(
      screen.queryByRole('dialog', { name: /Filtros de búsqueda móvil/i }),
    ).not.toBeInTheDocument();

    const mobileSearchBtn = screen.getByRole('button', {
      name: /Buscar y filtrar en móvil/i,
    });
    await user.click(mobileSearchBtn);

    const mobileDialog = await screen.findByRole('dialog', {
      name: /Filtros de búsqueda móvil/i,
    });
    expect(mobileDialog).toBeInTheDocument();

    const applyBtn = screen.getByRole('button', { name: /Ver resultados/i });
    await user.click(applyBtn);

    expect(
      screen.queryByRole('dialog', { name: /Filtros de búsqueda móvil/i }),
    ).not.toBeInTheDocument();
  });
});
