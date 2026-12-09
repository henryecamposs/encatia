// Fecha y hora: 2026-12-03 09:52:00-04:00 (America/Caracas)
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DemoLocalRepository } from '@/data/demo-repository';
import { getRepository } from '@/data/queries';
import {
  activateSiteNotifications,
  flushUserActivityQueue,
  getLocalUserAnalyticsProfile,
  NOTIF_OPT_IN_STORAGE_KEY,
  NOTIF_PROMPT_DISMISSED_SESSION_KEY,
  registerAnalyticsSink,
  trackUserActivity,
  USER_ANALYTICS_STORAGE_KEY,
} from '@/domain/user-analytics';
import { AppShell } from '@/components/layout/AppShell';
import { useAppStore } from '@/store/useAppStore';

describe('User Analytics & Notifications Opt-In (Spec 13)', () => {
  let demoRepo: DemoLocalRepository;

  beforeEach(async () => {
    window.localStorage.removeItem(USER_ANALYTICS_STORAGE_KEY);
    window.localStorage.removeItem(NOTIF_OPT_IN_STORAGE_KEY);
    window.sessionStorage.removeItem(NOTIF_PROMPT_DISMISSED_SESSION_KEY);
    demoRepo = new DemoLocalRepository();
    await demoRepo.resetDemoData();
    registerAnalyticsSink({
      recordBatch: (events) => demoRepo.recordUserActivityBatch(events),
      upsertNotification: (input) => demoRepo.upsertNotificationSubscription(input),
    });
    useAppStore.getState().setNotificationsOptIn(false);
    useAppStore.getState().closeWelcomeSplash();
  });

  it('registra locales vistos, filtros usados, búsquedas y sincroniza resumen analítico', async () => {
    trackUserActivity({
      eventType: 'business_viewed',
      zoneId: 'zone-catia',
      sectorSlug: 'bulevar-catia',
      businessId: 'biz-demo-1',
      metadata: {
        business_slug: 'taller-catia',
        business_name: 'Taller Mecánico Catia',
        category: 'talleres',
      },
    });
    trackUserActivity({
      eventType: 'business_viewed',
      zoneId: 'zone-catia',
      sectorSlug: 'bulevar-catia',
      businessId: 'biz-demo-1',
      metadata: {
        business_slug: 'taller-catia',
        business_name: 'Taller Mecánico Catia',
        category: 'talleres',
      },
    });
    trackUserActivity({
      eventType: 'filter_applied',
      zoneId: 'zone-catia',
      metadata: { filter_key: 'category', filter_value: 'talleres' },
    });
    trackUserActivity({
      eventType: 'search_performed',
      zoneId: 'zone-catia',
      searchQuery: 'frenos',
    });
    trackUserActivity({
      eventType: 'site_favorited',
      zoneId: 'zone-catia',
      metadata: { favorited: true },
    });

    const localProfile = getLocalUserAnalyticsProfile();
    expect(localProfile.visited_businesses).toHaveLength(1);
    expect(localProfile.visited_businesses[0]?.views_count).toBe(2);
    expect(localProfile.used_filters[0]).toMatchObject({
      key: 'category',
      value: 'talleres',
      uses_count: 1,
    });
    expect(localProfile.recent_searches).toContain('frenos');
    expect(localProfile.site_favorited).toBe(true);

    const inserted = await flushUserActivityQueue();
    expect(inserted).toBe(5);

    const summary = await demoRepo.getUserAnalyticsSummary('zone-catia', 30);
    expect(summary.total_events).toBe(5);
    expect(summary.site_favorites).toBe(1);
    expect(summary.top_businesses[0]).toMatchObject({
      business_name: 'Taller Mecánico Catia',
      views_count: 2,
    });
    expect(summary.top_filters[0]).toMatchObject({
      filter_key: 'category',
      filter_value: 'talleres',
      uses_count: 1,
    });
    expect(summary.top_searches[0]).toMatchObject({
      query: 'frenos',
      searches_count: 1,
    });
  });

  it('solicita permiso de notificaciones y persiste suscripción activa', async () => {
    const requestPermission = vi.fn().mockResolvedValue('granted');
    const NotificationMock = Object.assign(vi.fn(), {
      permission: 'default',
      requestPermission,
    });
    vi.stubGlobal('Notification', NotificationMock);

    const result = await activateSiteNotifications({
      preferredZoneId: 'zone-catia',
      zoneName: 'enCatia',
    });

    expect(requestPermission).toHaveBeenCalledTimes(1);
    expect(result.optedIn).toBe(true);
    expect(result.permission).toBe('granted');
    await flushUserActivityQueue();

    const summary = await demoRepo.getUserAnalyticsSummary('zone-catia', 30);
    expect(summary.notifications_opted_in).toBe(1);

    vi.unstubAllGlobals();
  });

  it('despliega automáticamente el menú recibir notificaciones al iniciar si no están activas y permite activarlas', async () => {
    const requestPermission = vi.fn().mockResolvedValue('granted');
    const NotificationMock = Object.assign(vi.fn(), {
      permission: 'default',
      requestPermission,
    });
    vi.stubGlobal('Notification', NotificationMock);
    (window as unknown as { __ENABLE_AUTO_NOTIF_PROMPT__?: boolean }).__ENABLE_AUTO_NOTIF_PROMPT__ =
      true;

    // Re-vincular sink al repositorio global de pruebas
    registerAnalyticsSink({
      recordBatch: (events) => getRepository().recordUserActivityBatch(events),
      upsertNotification: (input) => getRepository().upsertNotificationSubscription(input),
    });

    const qc = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter initialEntries={['/']}>
          <AppShell>
            <div>Contenido de prueba</div>
          </AppShell>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    await waitFor(
      () => {
        expect(
          screen.getByText(/Que no se te escape ninguna oferta/i),
        ).toBeInTheDocument();
      },
      { timeout: 2500 },
    );

    const activateBtn = screen.getByRole('button', {
      name: /avísame cuando haya nuevas ofertas/i,
    });
    await userEvent.click(activateBtn);

    await waitFor(() => {
      expect(useAppStore.getState().notificationsOptIn).toBe(true);
    });

    delete (window as unknown as { __ENABLE_AUTO_NOTIF_PROMPT__?: boolean })
      .__ENABLE_AUTO_NOTIF_PROMPT__;
    vi.unstubAllGlobals();
  });
});
