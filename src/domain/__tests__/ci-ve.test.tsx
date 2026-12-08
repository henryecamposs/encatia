// Fecha y hora: 2026-12-06 13:59:20-04:00
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { lookupVenezuelanCedula, normalizeCedulaDigits } from '../ci-ve';
import { TurnstileWidget } from '@/components/ui/TurnstileWidget';
import { CompactBusinessCard } from '@/features/directory/CompactBusinessCard';
import { PublishBusinessPage } from '@/features/onboarding/PublishBusinessPage';
import { getRepository } from '@/data/queries';
import type { Business } from '@/domain/types';

const HENRY_CAMPOS_RECORD = {
  status: 200,
  nombres: 'HENRY EULICES',
  apellidos: 'CAMPOS SUNIAGA',
  rif: 'V127647166',
  cedula: '12764716',
  estado: 'DTTO. CAPITAL',
};

describe('CI-VE (aipos-api) y Flujo de Verificación de Comercio', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('normalizes Venezuelan cedula formats to digits only', () => {
    expect(normalizeCedulaDigits('V-12.764.716')).toBe('12764716');
    expect(normalizeCedulaDigits('e 12767160 ')).toBe('12767160');
  });

  it('requires a valid Turnstile CAPTCHA token before calling CI-VE', async () => {
    const fetchMock = vi.fn();

    await expect(
      lookupVenezuelanCedula({
        cedula: '12764716',
        turnstileToken: '',
        fetchImpl: fetchMock as unknown as typeof fetch,
      }),
    ).rejects.toThrow(/CAPTCHA/i);

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rejects malformed cedula inputs cleanly', async () => {
    const fetchMock = vi.fn();
    await expect(
      lookupVenezuelanCedula({
        cedula: '123',
        turnstileToken: 'demo-turnstile-ok',
        fetchImpl: fetchMock as unknown as typeof fetch,
      }),
    ).rejects.toThrow(/válido/i);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('validates cedula 12764716 (Henry Campos) and surfaces 404/429 errors', async () => {
    const fetchOk = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(HENRY_CAMPOS_RECORD), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    const record = await lookupVenezuelanCedula({
      cedula: 'V-12.764.716',
      turnstileToken: 'demo-local-pass-token',
      fetchImpl: fetchOk as unknown as typeof fetch,
    });

    expect(record).toEqual(HENRY_CAMPOS_RECORD);
    expect(fetchOk).toHaveBeenCalledTimes(1);

    const fetchNotFound = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({ status: 404, error: 'Cédula no encontrada en el registro civil.' }),
        { status: 404, headers: { 'Content-Type': 'application/json' } },
      ),
    );
    await expect(
      lookupVenezuelanCedula({
        cedula: '99999999',
        turnstileToken: 'demo-local-pass-token',
        fetchImpl: fetchNotFound as unknown as typeof fetch,
      }),
    ).rejects.toThrow(/no encontrada/i);

    const fetchRateLimited = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({ status: 429, error: 'Límite de consultas alcanzado. Intente en 10 segundos.' }),
        { status: 429, headers: { 'Content-Type': 'application/json' } },
      ),
    );
    await expect(
      lookupVenezuelanCedula({
        cedula: '12764716',
        turnstileToken: 'demo-local-pass-token',
        fetchImpl: fetchRateLimited as unknown as typeof fetch,
      }),
    ).rejects.toThrow(/Límite de consultas/i);
  });

  it('resets TurnstileWidget state when resetSignal increments so every lookup requires a fresh CAPTCHA', async () => {
    const user = userEvent.setup();
    const onVerify = vi.fn();

    const { rerender } = render(<TurnstileWidget action="verify_ci_ve" onVerify={onVerify} resetSignal={0} />);
    const checkbox = screen.getByRole('checkbox');
    expect(checkbox).not.toBeChecked();

    await user.click(checkbox);
    expect(checkbox).toBeChecked();
    expect(onVerify).toHaveBeenLastCalledWith('demo-turnstile-ok');

    rerender(<TurnstileWidget action="verify_ci_ve" onVerify={onVerify} resetSignal={1} />);
    expect(checkbox).not.toBeChecked();
    expect(onVerify).toHaveBeenLastCalledWith('');
  });

  it('links community card Verificar comercio directly to /publicar?verificar=<slug>', () => {
    const communityBiz: Business = {
      id: 'biz-free-2',
      slug: 'comercio-estandar-2-taller-el-padrino',
      owner_id: null,
      name: 'Taller El Padrino',
      tagline: 'Comercio local registrado en enCatia',
      description: 'Descripción de prueba',
      category: 'tecnicos-reparacion',
      sector: 'plaza-sucre',
      landmark_reference: 'Frente a Plaza Sucre',
      whatsapp_phone: '584120000002',
      merchant_pin: '0000',
      cover_image_url: '',
      gallery_urls: [],
      payment_methods: ['pago-movil'],
      has_delivery: false,
      schedule: {} as Business['schedule'],
      welcome_message: 'Hola',
      plan: 'free',
      is_verified: false,
      has_aipos_express: false,
      status: 'active',
      zone_id: 'zone-catia',
      services: [],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter>
          <CompactBusinessCard business={communityBiz} />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    const verifyLink = screen.getByRole('link', { name: /Verificar comercio/i });
    expect(verifyLink).toHaveAttribute('href', '/publicar?verificar=comercio-estandar-2-taller-el-padrino');
  });

  it('preloads existing business in /publicar?verificar=<slug>, validates cedula 12764716 with CAPTCHA reset, and updates existing business', async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify(HENRY_CAMPOS_RECORD), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter initialEntries={['/publicar?verificar=comercio-estandar-29-auto-frenos-casalta']}>
          <Routes>
            <Route path="/publicar" element={<PublishBusinessPage />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(await screen.findByText(/Verificar Comercio: Auto-Frenos Casalta/i)).toBeInTheDocument();

    const cedulaInput = screen.getByPlaceholderText(/12764716/i);
    const validateBtn = screen.getByRole('button', { name: /Validar Cédula con CAPTCHA/i });
    expect(validateBtn).toBeDisabled();

    await user.type(cedulaInput, '12764716');
    const captchaCheckboxes = screen.getAllByLabelText(/No soy un robot/i);
    // First TurnstileWidget belongs to CI-VE block, second to publish form footer
    const ciCaptchaCheckbox = captchaCheckboxes[0]!;
    await user.click(ciCaptchaCheckbox);
    expect(validateBtn).toBeEnabled();

    await user.click(validateBtn);

    expect(await screen.findByText(/Identidad verificada/i)).toBeInTheDocument();
    expect(screen.getByText(/HENRY EULICES CAMPOS SUNIAGA/i)).toBeInTheDocument();
    expect(screen.getAllByText(/V127647166/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/DTTO\. CAPITAL/i)).toBeInTheDocument();

    // Every cédula lookup resets its CAPTCHA so bots cannot reuse one token
    await waitFor(() => {
      expect(ciCaptchaCheckbox).not.toBeChecked();
      expect(validateBtn).toBeDisabled();
    });

    // Complete required real contact details + cover photo & submit
    const phoneInputs = screen.getAllByPlaceholderText(/0414-1234567/i);
    const whatsappInput = phoneInputs[0]!;
    const ownerPhoneInput = phoneInputs[1]!;
    await user.clear(whatsappInput);
    await user.type(whatsappInput, '0414-7462136');
    await user.clear(ownerPhoneInput);
    await user.type(ownerPhoneInput, '0414-7462136');

    const emailInput = screen.getByPlaceholderText(/contacto@negocio\.com/i);
    await user.type(emailInput, 'henry@encatia.com');

    // Complete footer Turnstile if required and submit
    const submitBtn = screen.getByRole('button', { name: /Activar Plan .* y publicar/i });
    await user.click(submitBtn);

    expect(await screen.findByText(/¡Anuncia tu nueva vitrina en tus redes sociales!/i)).toBeInTheDocument();

    const updated = await getRepository().getBusinessById('biz-free-29');
    expect(updated?.owner_info?.full_name).toBe('HENRY EULICES CAMPOS SUNIAGA');
    expect(updated?.owner_info?.document_id).toBe('V-12764716');
    expect(updated?.owner_info?.owner_email).toBe('henry@encatia.com');
    expect((updated?.metadata?.identity_verification as Record<string, unknown>)?.rif).toBe('V127647166');

    const queued = await getRepository().listMessageQueue('queued');
    expect(queued.some((q) => q.business_id === 'biz-free-29')).toBe(true);
  });
});
