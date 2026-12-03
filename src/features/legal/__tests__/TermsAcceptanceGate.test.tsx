import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { getRepository } from '@/data/queries';
import { TermsAcceptanceGate } from '../TermsAcceptanceGate';

function renderGate(initialEntry: string) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <TermsAcceptanceGate />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('TermsAcceptanceGate (Aceptación de términos por enlace)', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('does not show the modal when aceptar_terminos=1 is absent', async () => {
    renderGate('/comercio/taller-mecanico-los-flores');
    await new Promise((r) => setTimeout(r, 80));
    expect(
      screen.queryByRole('dialog', { name: /Aceptación de Términos y Condiciones/i }),
    ).not.toBeInTheDocument();
  });

  it('shows terms modal on first visit with aceptar_terminos=1, saves metadata on accept, and hides forever afterwards', async () => {
    const user = userEvent.setup();
    renderGate('/comercio/taller-mecanico-los-flores?aceptar_terminos=1');

    const dialog = await screen.findByRole('dialog', {
      name: /Aceptación de Términos y Condiciones/i,
    });
    expect(dialog).toBeInTheDocument();

    const acceptBtn = screen.getByRole('button', { name: /Aceptar términos/i });
    expect(acceptBtn).toBeDisabled();

    const checkbox = screen.getByRole('checkbox');
    await user.click(checkbox);
    expect(acceptBtn).toBeEnabled();

    await user.click(acceptBtn);

    await waitFor(() => {
      expect(
        screen.queryByRole('dialog', { name: /Aceptación de Términos y Condiciones/i }),
      ).not.toBeInTheDocument();
    });

    const updatedBiz = await getRepository().getBusinessBySlug('taller-mecanico-los-flores');
    expect(updatedBiz?.metadata?.terms_acceptance?.accepted).toBe(true);
    expect(updatedBiz?.metadata?.terms_acceptance?.accepted_at).toBeTruthy();
    expect(updatedBiz?.metadata?.terms_acceptance?.terms_version).toBe('2026-11');
    expect(updatedBiz?.metadata?.terms_acceptance?.terms_snapshot?.length).toBeGreaterThan(0);

    // Second visit with the same URL parameter must NOT show the modal again
    renderGate('/comercio/taller-mecanico-los-flores?aceptar_terminos=1');
    await new Promise((r) => setTimeout(r, 80));
    expect(
      screen.queryByRole('dialog', { name: /Aceptación de Términos y Condiciones/i }),
    ).not.toBeInTheDocument();
  });
});
