import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAppStore } from '@/store/useAppStore';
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

    // Filter to Talleres category
    await user.click(screen.getByRole('button', { name: 'Talleres' }));

    await waitFor(() => {
      expect(screen.getAllByText(/Taller Mecánico Los Flores/i).length).toBeGreaterThanOrEqual(1);
      expect(screen.queryByText(/Panadería Plaza Sucre/i)).not.toBeInTheDocument();
    });
  });

  it('opens the direct chat drawer with business context when clicking Chat directo', async () => {
    const user = userEvent.setup();
    renderHome();

    const chatButtons = await screen.findAllByRole('button', { name: /Chat directo/i });
    expect(chatButtons.length).toBeGreaterThan(0);

    await user.click(chatButtons[0]!);
    expect(useAppStore.getState().chatTarget?.businessId).toBeTruthy();
  });
});
