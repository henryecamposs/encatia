import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Download, KeyRound, ShieldCheck, UserPlus, Zap } from 'lucide-react';
import {
  adminLoginSchema,
  adminRecoverSchema,
  adminRegisterSchema,
  type AdminLoginValues,
  type AdminRecoverValues,
  type AdminRegisterValues,
} from '@/domain/schemas';
import { getCaracasNow } from '@/domain/time-caracas';
import { getRepository } from '@/data/queries';
import { getSupabaseClient } from '@/data/supabase-client';
import { useAppStore } from '@/store/useAppStore';
import { Button } from '@/components/ui/Button';
import { TurnstileWidget } from '@/components/ui/TurnstileWidget';

const REMEMBERED_ADMIN_EMAIL_KEY = 'esmasbarato_admin_saved_email';

export interface SavedAdminCredentialsPayload {
  fullName: string;
  email: string;
  password: string;
  phone?: string;
}

/** Genera y descarga en la PC del usuario un archivo .txt con sus credenciales de administrador. */
export function downloadAdminCredentialsToPc(data: SavedAdminCredentialsPayload): void {
  const adminUrl =
    typeof window !== 'undefined' ? `${window.location.origin}/admin` : 'https://encatia.esmasbarato.com/admin';
  const nowCaracas = getCaracasNow().isoCaracas;

  const content = [
    '============================================================',
    '  CREDENCIALES DE ADMINISTRADOR — esmasbarato.com / enCatia',
    '============================================================',
    `Fecha de registro (VET): ${nowCaracas}`,
    `Panel de acceso:         ${adminUrl}`,
    `Nombre completo:         ${data.fullName}`,
    `Correo Admin:            ${data.email}`,
    `Contraseña:              ${data.password}`,
    `Teléfono / WhatsApp:     ${data.phone?.trim() || 'No especificado'}`,
    '------------------------------------------------------------',
    'Guarda este archivo en un lugar seguro de tu PC.',
    'Puedes iniciar sesión directamente en el enlace del panel.',
    '============================================================',
    '',
  ].join('\n');

  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const safeSlug = data.email.split('@')[0]?.replace(/[^a-z0-9_-]/gi, '-') || 'admin';
  link.href = url;
  link.download = `admin-esmasbarato-${safeSlug}.txt`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

interface RegisterAdminFormProps {
  requireSetupKey: boolean;
  onSuccess?: (payload: SavedAdminCredentialsPayload) => void;
}

export function RegisterAdminForm({ requireSetupKey, onSuccess }: RegisterAdminFormProps) {
  const repo = getRepository();
  const [createdCredentials, setCreatedCredentials] = useState<SavedAdminCredentialsPayload | null>(
    null,
  );
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<AdminRegisterValues>({
    resolver: zodResolver(adminRegisterSchema),
    defaultValues: {
      full_name: '',
      email: '',
      phone: '',
      password: '',
      setup_key: '',
      save_to_pc: true,
    },
  });

  const onSubmit = async (values: AdminRegisterValues) => {
    setServerError(null);
    if (requireSetupKey && !values.setup_key?.trim()) {
      setError('setup_key', { message: 'Ingresa la clave maestra de autorización.' });
      return;
    }

    const supa = getSupabaseClient();
    const payload: SavedAdminCredentialsPayload = {
      fullName: values.full_name.trim(),
      email: values.email.trim().toLowerCase(),
      password: values.password,
      phone: values.phone?.trim() || undefined,
    };

    if (supa) {
      const { data: signUpData, error: signUpError } = await supa.auth.signUp({
        email: payload.email,
        password: payload.password,
        options: {
          data: { full_name: payload.fullName },
        },
      });

      if (signUpError || !signUpData.user?.id) {
        setServerError(
          signUpError?.message || 'No se pudo registrar el usuario en la base de datos.',
        );
        return;
      }

      const { error: rpcErr } = await supa.rpc('promote_registered_admin_rpc', {
        p_user_id: signUpData.user.id,
        p_full_name: payload.fullName,
        p_phone: payload.phone ?? null,
        p_setup_key: values.setup_key?.trim() || null,
      });

      if (rpcErr) {
        setServerError(rpcErr.message || 'No se pudo asignar el rol de administrador.');
        return;
      }
    } else if (repo.mode === 'demo') {
      // Simulación local en modo Demo
    }

    if (typeof window !== 'undefined') {
      window.localStorage.setItem(REMEMBERED_ADMIN_EMAIL_KEY, payload.email);
    }

    setCreatedCredentials(payload);
    if (values.save_to_pc) {
      downloadAdminCredentialsToPc(payload);
    }
    onSuccess?.(payload);
  };

  return (
    <div className="space-y-3.5">
      {createdCredentials ? (
        <div className="space-y-3 rounded-2xl border-2 border-success/40 bg-success/10 p-4">
          <p className="text-xs font-black uppercase text-success">
            Administrador registrado en base de datos
          </p>
          <div className="space-y-1 font-mono text-xs text-foreground">
            <p>
              <strong>Nombre:</strong> {createdCredentials.fullName}
            </p>
            <p>
              <strong>Correo:</strong> {createdCredentials.email}
            </p>
          </div>
          <Button
            type="button"
            variant="asphalt"
            size="sm"
            className="w-full"
            onClick={() => downloadAdminCredentialsToPc(createdCredentials)}
          >
            <Download className="h-4 w-4" />
            Descargar credenciales para guardar en PC (.txt)
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3" noValidate>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-foreground">
              Nombre completo
            </label>
            <input
              {...register('full_name')}
              type="text"
              autoComplete="name"
              placeholder="Ej: Henry Campos"
              className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
            />
            {errors.full_name && (
              <p className="mt-1 text-xs font-semibold text-accent-flash">
                {errors.full_name.message}
              </p>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-foreground">
                Correo Admin
              </label>
              <input
                {...register('email')}
                type="email"
                autoComplete="email"
                placeholder="admin@esmasbarato.com"
                className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
              />
              {errors.email && (
                <p className="mt-1 text-xs font-semibold text-accent-flash">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-foreground">
                Teléfono (opcional)
              </label>
              <input
                {...register('phone')}
                type="tel"
                autoComplete="tel"
                placeholder="0414-3662876"
                className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-foreground">
              Contraseña
            </label>
            <input
              {...register('password')}
              type="password"
              autoComplete="new-password"
              placeholder="Mínimo 8 caracteres"
              className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
            />
            {errors.password && (
              <p className="mt-1 text-xs font-semibold text-accent-flash">
                {errors.password.message}
              </p>
            )}
          </div>

          {requireSetupKey && (
            <div>
              <label className="mb-1 flex items-center gap-1 text-xs font-bold uppercase text-foreground">
                <KeyRound className="h-3.5 w-3.5 text-primary" />
                Clave Maestra de Autorización
              </label>
              <input
                {...register('setup_key')}
                type="password"
                placeholder="Clave de autorización del servidor"
                className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
              />
              {errors.setup_key && (
                <p className="mt-1 text-xs font-semibold text-accent-flash">
                  {errors.setup_key.message}
                </p>
              )}
            </div>
          )}

          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-border-subtle bg-muted/40 px-3 py-2 text-xs font-semibold text-foreground">
            <input
              {...register('save_to_pc')}
              type="checkbox"
              className="h-4 w-4 accent-primary"
            />
            <span>Guardar respaldo de credenciales en mi PC (.txt) y recordar correo</span>
          </label>

          {serverError && (
            <p className="rounded-xl bg-accent-flash/10 px-3 py-2 text-xs font-semibold text-accent-flash">
              {serverError}
            </p>
          )}

          <Button type="submit" variant="primary" size="lg" className="w-full" disabled={isSubmitting}>
            <UserPlus className="h-4 w-4" />
            {isSubmitting ? 'Registrando en base de datos...' : 'Registrar Administrador'}
          </Button>
        </form>
      )}
    </div>
  );
}

function RecoverAdminForm({ onRecovered }: { onRecovered: (email: string) => void }) {
  const repo = getRepository();
  const [turnstileToken, setTurnstileToken] = useState('');
  const [serverError, setServerError] = useState<string | null>(null);
  const [recoveredEmail, setRecoveredEmail] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<AdminRecoverValues>({
    resolver: zodResolver(adminRecoverSchema),
    defaultValues: {
      email:
        typeof window !== 'undefined'
          ? window.localStorage.getItem(REMEMBERED_ADMIN_EMAIL_KEY) || 'admin@esmasbarato.com'
          : 'admin@esmasbarato.com',
      setup_key: '',
      new_password: '',
      save_to_pc: true,
    },
  });

  const onSubmit = async (values: AdminRecoverValues) => {
    setServerError(null);
    if (!turnstileToken) {
      setServerError('Completa la verificación anti-bot de Cloudflare.');
      return;
    }

    const cleanEmail = values.email.trim().toLowerCase();
    const scannerApi =
      (import.meta.env.VITE_SCANNER_API_URL as string | undefined)?.trim() ||
      (repo.mode === 'supabase' ? 'https://api.esmasbarato.com/scanner/v1' : '');

    if (scannerApi) {
      const res = await fetch(`${scannerApi.replace(/\/$/, '')}/public/admin/recover`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: cleanEmail,
          setup_key: values.setup_key.trim(),
          new_password: values.new_password,
          turnstileToken,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setServerError(json.error || 'No se pudo recuperar el usuario administrador.');
        return;
      }
    }

    if (typeof window !== 'undefined') {
      window.localStorage.setItem(REMEMBERED_ADMIN_EMAIL_KEY, cleanEmail);
    }
    if (values.save_to_pc) {
      downloadAdminCredentialsToPc({
        fullName: 'Administrador esmasbarato',
        email: cleanEmail,
        password: values.new_password,
      });
    }
    setRecoveredEmail(cleanEmail);
    onRecovered(cleanEmail);
  };

  if (recoveredEmail) {
    return (
      <div className="space-y-3 rounded-2xl border-2 border-success/40 bg-success/10 p-4 text-xs">
        <p className="font-black uppercase text-success">Contraseña actualizada</p>
        <p className="text-foreground">
          Ya puedes iniciar sesión con <strong>{recoveredEmail}</strong> usando tu nueva contraseña.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-3" noValidate>
      <div>
        <label className="mb-1 block text-xs font-bold uppercase text-foreground">
          Correo Admin registrado
        </label>
        <input
          {...register('email')}
          type="email"
          autoComplete="email"
          className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
        />
        {errors.email && (
          <p className="mt-1 text-xs font-semibold text-accent-flash">{errors.email.message}</p>
        )}
      </div>

      <div>
        <label className="mb-1 flex items-center gap-1 text-xs font-bold uppercase text-foreground">
          <KeyRound className="h-3.5 w-3.5 text-primary" />
          Clave Maestra de Autorización
        </label>
        <input
          {...register('setup_key')}
          type="password"
          placeholder="Clave de autorización del servidor"
          className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
        />
        {errors.setup_key && (
          <p className="mt-1 text-xs font-semibold text-accent-flash">{errors.setup_key.message}</p>
        )}
      </div>

      <div>
        <label className="mb-1 block text-xs font-bold uppercase text-foreground">
          Nueva Contraseña
        </label>
        <input
          {...register('new_password')}
          type="password"
          autoComplete="new-password"
          placeholder="Mínimo 8 caracteres"
          className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
        />
        {errors.new_password && (
          <p className="mt-1 text-xs font-semibold text-accent-flash">
            {errors.new_password.message}
          </p>
        )}
      </div>

      <TurnstileWidget action="recover_admin" onVerify={setTurnstileToken} />

      <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-border-subtle bg-muted/40 px-3 py-2 text-xs font-semibold text-foreground">
        <input {...register('save_to_pc')} type="checkbox" className="h-4 w-4 accent-primary" />
        <span>Guardar respaldo de nueva contraseña en mi PC (.txt)</span>
      </label>

      {serverError && (
        <p className="rounded-xl bg-accent-flash/10 px-3 py-2 text-xs font-semibold text-accent-flash">
          {serverError}
        </p>
      )}

      <Button type="submit" variant="primary" size="lg" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? 'Actualizando acceso...' : 'Restablecer Contraseña Admin'}
      </Button>
    </form>
  );
}

export function AdminAccessGate() {
  const setAdminAuthenticated = useAppStore((s) => s.setAdminAuthenticated);
  const repo = getRepository();
  const [mode, setMode] = useState<'login' | 'register' | 'recover'>('login');
  const [rememberEmail, setRememberEmail] = useState<boolean>(true);
  const [lastLoginData, setLastLoginData] = useState<SavedAdminCredentialsPayload | null>(null);

  const savedEmail =
    typeof window !== 'undefined'
      ? window.localStorage.getItem(REMEMBERED_ADMIN_EMAIL_KEY) || 'admin@esmasbarato.com'
      : 'admin@esmasbarato.com';

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<AdminLoginValues>({
    resolver: zodResolver(adminLoginSchema),
    defaultValues: {
      email: savedEmail,
      password: '',
    },
  });

  const onSubmit = async (values: AdminLoginValues) => {
    const cleanEmail = values.email.trim().toLowerCase();
    if (typeof window !== 'undefined') {
      if (rememberEmail) {
        window.localStorage.setItem(REMEMBERED_ADMIN_EMAIL_KEY, cleanEmail);
      } else {
        window.localStorage.removeItem(REMEMBERED_ADMIN_EMAIL_KEY);
      }
    }

    const supa = getSupabaseClient();
    if (supa) {
      const { error } = await supa.auth.signInWithPassword({
        email: cleanEmail,
        password: values.password,
      });
      if (error) {
        setError('password', { message: 'Correo o contraseña inválidos.' });
        return;
      }
      setLastLoginData({
        fullName: 'Administrador esmasbarato',
        email: cleanEmail,
        password: values.password,
      });
      setAdminAuthenticated(true);
      return;
    }

    // Modo semilla Demo
    if (
      (cleanEmail === 'admin@encatia.com' || cleanEmail === 'admin@esmasbarato.com') &&
      values.password === 'encatia2026'
    ) {
      setAdminAuthenticated(true);
      return;
    }
    setError('password', {
      message: 'En modo demo usa admin@encatia.com / encatia2026 o el botón de entrada rápida.',
    });
  };

  return (
    <div className="mx-auto max-w-md py-6">
      <div className="urban-card space-y-5 rounded-2xl p-6">
        <div className="space-y-1 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-border bg-asphalt text-primary">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h1 className="font-display text-3xl font-black uppercase text-foreground">
            Admin de Campo esmasbarato
          </h1>
          <p className="text-xs text-muted-foreground">
            Control de comercios, aprobación de ofertas, Stickers QR y Leads comerciales.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-border-subtle bg-muted/50 p-1">
          <button
            type="button"
            onClick={() => setMode('login')}
            className={`cursor-pointer rounded-lg py-2 text-[11px] font-black uppercase transition ${
              mode === 'login'
                ? 'bg-asphalt text-asphalt-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Ingresar
          </button>
          <button
            type="button"
            onClick={() => setMode('register')}
            className={`cursor-pointer rounded-lg py-2 text-[11px] font-black uppercase transition ${
              mode === 'register'
                ? 'bg-primary text-primary-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Registrar
          </button>
          <button
            type="button"
            onClick={() => setMode('recover')}
            className={`cursor-pointer rounded-lg py-2 text-[11px] font-black uppercase transition ${
              mode === 'recover'
                ? 'bg-asphalt text-asphalt-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Recuperar
          </button>
        </div>

        {mode === 'login' ? (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5" noValidate>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-foreground">
                Correo Admin
              </label>
              <input
                {...register('email')}
                type="email"
                autoComplete="email"
                className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
              />
              {errors.email && (
                <p className="mt-1 text-xs font-semibold text-accent-flash">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-foreground">
                Contraseña
              </label>
              <input
                {...register('password')}
                type="password"
                autoComplete="current-password"
                placeholder="••••••••"
                className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
              />
              {errors.password && (
                <p className="mt-1 text-xs font-semibold text-accent-flash">
                  {errors.password.message}
                </p>
              )}
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-muted-foreground">
              <input
                type="checkbox"
                checked={rememberEmail}
                onChange={(e) => setRememberEmail(e.target.checked)}
                className="h-4 w-4 accent-primary"
              />
              <span>Recordar correo en esta PC</span>
            </label>

            <Button type="submit" variant="asphalt" size="lg" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? 'Ingresando...' : 'Ingresar a Consola Admin'}
            </Button>

            {lastLoginData && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full"
                onClick={() => downloadAdminCredentialsToPc(lastLoginData)}
              >
                <Download className="h-4 w-4" />
                Guardar credenciales en PC (.txt)
              </Button>
            )}
          </form>
        ) : mode === 'register' ? (
          <RegisterAdminForm
            requireSetupKey={true}
            onSuccess={() => {
              // Permite descargar el respaldo y entrar inmediatamente si GoTrue devolvió sesión
              const supa = getSupabaseClient();
              if (supa) {
                void supa.auth.getSession().then(({ data }) => {
                  if (data.session) setAdminAuthenticated(true);
                });
              }
            }}
          />
        ) : (
          <RecoverAdminForm onRecovered={() => {}} />
        )}

        {repo.mode === 'demo' && (
          <div className="border-t border-border-subtle pt-4">
            <Button
              variant="primary"
              size="md"
              className="w-full"
              onClick={() => setAdminAuthenticated(true)}
            >
              <Zap className="h-4 w-4" />
              Entrar directo como Admin Demo (1 clic)
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
