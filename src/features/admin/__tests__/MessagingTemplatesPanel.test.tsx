// Fecha y hora: 2026-12-02 15:57:40-04:00 (America/Caracas)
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

describe('MessagingTemplatesPanel & Cola de Envíos Móvil', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useAppStore.getState().setAdminSession({
      authenticated: true,
      role: 'super_admin',
      email: 'admin@esmasbarato.com',
      fullName: 'Admin Maestro',
    });
    useAppStore.getState().setAdminQueueMode(true);
  });

  it('queues scanner welcome message when migrating prospect in PC mode, dispatches 1-by-1 from queue, and logs to browser history', async () => {
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
    const user = userEvent.setup({ delay: null });
    renderAdmin();

    // 1. Go to Búsqueda & Prospectos and publish a prospect with PC Queue mode active
    await user.click(await screen.findByRole('button', { name: /Búsqueda & Prospectos/i }));
    expect(await screen.findByText(/Explorador Comercial por Cuadras/i)).toBeInTheDocument();

    const menus = screen.getAllByRole('button', { name: /Abrir menú de acciones/i });
    await user.click(menus[0]!);
    await user.click(screen.getByRole('menuitem', { name: /Publicar en directorio \(1 clic\)/i }));

    expect(
      await screen.findByText(/Bienvenida \+ AIPOS \+ referidos puesta en Cola de Envíos Móvil/i),
    ).toBeInTheDocument();

    // 2. Open Cola & Plantillas tab and confirm badge (1)
    await user.click(screen.getByRole('button', { name: /Cola & Plantillas \(1\)/i }));
    expect(await screen.findByText(/Despacho 1 a 1 · Mensaje 1 de 1/i)).toBeInTheDocument();

    // 3. Dispatch from mobile queue
    await user.click(screen.getByRole('button', { name: /Abrir WhatsApp y Marcar Enviado/i }));

    await waitFor(() => {
      expect(openSpy).toHaveBeenCalledTimes(1);
      expect(openSpy.mock.calls[0]?.[0]).toContain('https://wa.me/');
      expect(screen.getByText(/¡Cola al día! No hay mensajes pendientes/i)).toBeInTheDocument();
    });

    // 4. Verify Bitácora del Navegador recorded the browser send
    await user.click(screen.getByRole('button', { name: /Bitácora del Navegador/i }));
    await waitFor(() => {
      expect(screen.getByText(/queue_mobile_dispatch:admin_scanner_approve_migrate/i)).toBeInTheDocument();
    });

    openSpy.mockRestore();
  }, 15000);

  it('allows editing a programmable template and saving changes live', async () => {
    const user = userEvent.setup({ delay: null });
    renderAdmin();

    await user.click(await screen.findByRole('button', { name: /Cola & Plantillas/i }));
    await user.click(screen.getByRole('button', { name: /Plantillas Programables/i }));

    expect(await screen.findByText(/Escáner Aprobado → Bienvenida/i)).toBeInTheDocument();
    const rowMenus = screen.getAllByRole('button', { name: /Abrir menú de acciones/i });
    await user.click(rowMenus[0]!);
    await user.click(screen.getByRole('menuitem', { name: /Editar texto y variables/i }));

    const bodyInput = await screen.findByDisplayValue(/FELICITACIONES/i);
    await user.clear(bodyInput);
    await user.type(bodyInput, 'Hola {{nombre_comercio}} bienvenido a {{nombre_sector}} con AIPOS');

    await user.click(screen.getByRole('button', { name: /Guardar cambios/i }));

    await waitFor(() => {
      expect(screen.getByText(/actualizada y activa en toda la plataforma/i)).toBeInTheDocument();
    });
  }, 15000);

  it('sends a template test message by entering only a phone number from the dropdown menu', async () => {
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
    const user = userEvent.setup({ delay: null });
    renderAdmin();

    await user.click(await screen.findByRole('button', { name: /Cola & Plantillas/i }));
    await user.click(screen.getByRole('button', { name: /Plantillas Programables/i }));

    expect(await screen.findByText(/Escáner Aprobado → Bienvenida/i)).toBeInTheDocument();
    const rowMenus = screen.getAllByRole('button', { name: /Abrir menú de acciones/i });
    await user.click(rowMenus[0]!);
    await user.click(screen.getByRole('menuitem', { name: /Enviar prueba/i }));

    const phoneInput = await screen.findByPlaceholderText(/0414-1234567/i);
    await user.type(phoneInput, '0414-5559988');
    await user.click(screen.getByRole('button', { name: /^Enviar prueba$/i }));

    await waitFor(() => {
      expect(openSpy).toHaveBeenCalledTimes(1);
      expect(openSpy.mock.calls[0]?.[0]).toContain('https://wa.me/584145559988?text=');
      expect(screen.getByText(/Prueba de .* enviada a \+584145559988/i)).toBeInTheDocument();
    });

    openSpy.mockRestore();
  }, 15000);
});
