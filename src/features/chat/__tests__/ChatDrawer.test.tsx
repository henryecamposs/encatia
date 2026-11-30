import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAppStore } from '@/store/useAppStore';
import { ChatDrawer } from '../ChatDrawer';

function renderDrawer() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <ChatDrawer />
    </QueryClientProvider>,
  );
}

describe('ChatDrawer (Chat Directo Híbrido)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useAppStore.getState().setVisitorIdentity('', '');
    useAppStore.getState().openChat({
      businessId: 'biz-barberia-bulevar',
      offerId: 'off-barberia-2x1',
    });
  });

  it('shows offer context, sends a live visitor message, and tracks WhatsApp handoff', async () => {
    const user = userEvent.setup();
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
    renderDrawer();

    expect(
      await screen.findByRole('heading', { name: /Barbería El Bulevar/i }),
    ).toBeInTheDocument();
    expect(await screen.findByText(/ENCATIA-2X1B/i)).toBeInTheDocument();

    await user.type(screen.getByLabelText(/Tu nombre/i), 'Luis');
    await user.type(
      screen.getByLabelText(/Escribe tu mensaje/i),
      '¿Hay silla libre a las 5?',
    );
    await user.click(screen.getByRole('button', { name: /Enviar mensaje/i }));

    await waitFor(() => {
      expect(screen.getByText('¿Hay silla libre a las 5?')).toBeInTheDocument();
    });

    await user.click(
      screen.getByRole('button', { name: /Seguir chat directo por WhatsApp/i }),
    );
    expect(openSpy).toHaveBeenCalledWith(
      expect.stringContaining('https://wa.me/584142101001?text='),
      '_blank',
      'noopener,noreferrer',
    );
    openSpy.mockRestore();
  });
});
