import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCheck,
  Compass,
  Globe,
  Heart,
  LogOut,
  MapPin,
  Menu,
  MessageSquare,
  Moon,
  PlusCircle,
  RotateCcw,
  Search,
  ShieldCheck,
  Store,
  Sun,
  X,
} from 'lucide-react';
import { CATIA_SECTORS, DEFAULT_ZONES } from '@/domain/constants';
import { resolveZoneRedirectUrl } from '@/domain/geo-scanner';
import type { CatiaSector } from '@/domain/types';
import {
  getRepository,
  useResolvedTenant,
  useResolvedZone,
  useVisitorConversations,
} from '@/data/queries';
import { getSupabaseClient } from '@/data/supabase-client';
import { useAppStore } from '@/store/useAppStore';
import { ZoneCrosshairLogo } from '@/components/brand/ZoneCrosshairLogo';
import { Button } from '@/components/ui/Button';
import { AiposFooterBanner } from './AiposFooterBanner';
import { AiposLeadModal } from './AiposLeadModal';
import { ZoneWelcomeSplash } from './ZoneWelcomeSplash';
import { ImageViewerModal } from '@/components/ui/ImageViewerModal';
import { ChatDrawer } from '@/features/chat/ChatDrawer';
import { MyMessagesDrawer } from '@/features/chat/MyMessagesDrawer';
import { CouponRevealModal } from '@/features/directory/CouponRevealModal';
import { FavoritesDrawer } from '@/features/directory/FavoritesDrawer';
import { ReviewModal } from '@/features/directory/ReviewModal';
import { useQueryClient } from '@tanstack/react-query';

interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const menuCardRef = useRef<HTMLDivElement>(null);
  const notifCardRef = useRef<HTMLDivElement>(null);
  const menuBtnMobileRef = useRef<HTMLButtonElement>(null);
  const menuBtnDesktopRef = useRef<HTMLButtonElement>(null);
  const notifBtnMobileRef = useRef<HTMLButtonElement>(null);
  const notifBtnDesktopRef = useRef<HTMLButtonElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const theme = useAppStore((s) => s.theme);
  const toggleTheme = useAppStore((s) => s.toggleTheme);
  const filters = useAppStore((s) => s.filters);
  const setFilter = useAppStore((s) => s.setFilter);
  const notifications = useAppStore((s) => s.notifications);
  const markNotificationRead = useAppStore((s) => s.markNotificationRead);
  const markAllNotificationsRead = useAppStore((s) => s.markAllNotificationsRead);
  const openMyMessages = useAppStore((s) => s.openMyMessages);
  const openFavoritesDrawer = useAppStore((s) => s.openFavoritesDrawer);
  const favoriteBusinessIds = useAppStore((s) => s.favoriteBusinessIds);
  const favoriteOfferIds = useAppStore((s) => s.favoriteOfferIds);
  const totalFavoritesCount = favoriteBusinessIds.length + favoriteOfferIds.length;
  const openChat = useAppStore((s) => s.openChat);
  const openWelcomeSplash = useAppStore((s) => s.openWelcomeSplash);
  const activeZoneSlug = useAppStore((s) => s.activeZoneSlug);
  const activeStateSlug = useAppStore((s) => s.activeStateSlug);
  const merchantSession = useAppStore((s) => s.merchantSession);
  const adminSession = useAppStore((s) => s.adminSession);
  const logoutMerchant = useAppStore((s) => s.logoutMerchant);
  const logoutAdmin = useAppStore((s) => s.logoutAdmin);
  const logoutAllSessions = useAppStore((s) => s.logoutAllSessions);
  const stateHeaderZoneFilter = useAppStore((s) => s.stateHeaderZoneFilter);
  const setStateHeaderZoneFilter = useAppStore((s) => s.setStateHeaderZoneFilter);
  const { data: activeZone = DEFAULT_ZONES[0]! } = useResolvedZone(activeZoneSlug);
  const { data: tenant } = useResolvedTenant(activeZoneSlug, activeStateSlug);
  const isStateHubMode = tenant?.mode === 'state' && !activeZoneSlug;
  const visitorIdentity = useAppStore((s) => s.visitorIdentity);
  const { data: visitorConversations = [] } = useVisitorConversations(visitorIdentity.token);
  const repo = getRepository();
  const isHome = location.pathname === '/';
  const unreadNotifCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    if (typeof document !== 'undefined' && activeZone?.name) {
      document.title = `${activeZone.name} · Directorio y Ofertas Locales | esmasbarato.com`;
    }
  }, [activeZone?.name]);

  // Cierra los desplegables al hacer click fuera del modal en cualquier resolución o al presionar Escape
  useEffect(() => {
    if (!menuOpen && !notifOpen) return;

    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node | null;
      if (!target) return;

      if (
        menuOpen &&
        menuCardRef.current &&
        !menuCardRef.current.contains(target) &&
        !menuBtnMobileRef.current?.contains(target) &&
        !menuBtnDesktopRef.current?.contains(target)
      ) {
        setMenuOpen(false);
      }

      if (
        notifOpen &&
        notifCardRef.current &&
        !notifCardRef.current.contains(target) &&
        !notifBtnMobileRef.current?.contains(target) &&
        !notifBtnDesktopRef.current?.contains(target)
      ) {
        setNotifOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        setNotifOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen, notifOpen]);

  // Permite hacer scroll horizontal con la rueda del mouse al colocarse encima de cualquier carrusel en modo web
  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      if (e.ctrlKey || Math.abs(e.deltaY) <= Math.abs(e.deltaX) || e.deltaY === 0) {
        return;
      }

      const target = e.target as Element | null;
      let el = target?.closest('.overflow-x-auto') as HTMLElement | null;

      while (el) {
        if (el.scrollWidth > el.clientWidth + 2 && !el.querySelector('table')) {
          e.preventDefault();
          el.scrollBy({ left: e.deltaY, behavior: 'auto' });
          return;
        }
        el = el.parentElement?.closest('.overflow-x-auto') as HTMLElement | null;
      }
    };

    document.addEventListener('wheel', handleWheel, { passive: false });
    return () => document.removeEventListener('wheel', handleWheel);
  }, []);

  const handleResetDemo = async () => {
    if (repo.resetDemoData) {
      await repo.resetDemoData();
      await queryClient.invalidateQueries();
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col">
      {/* Cinta superior informativa de Modo Semilla Demo (solo visible en desarrollo local) */}
      {import.meta.env.DEV && repo.mode === 'demo' && (
        <div className="border-b border-border bg-asphalt px-3 py-1.5 text-[11px] text-asphalt-foreground">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded bg-primary px-1.5 py-0.5 font-mono text-[10px] font-bold text-primary-foreground uppercase">
                MODO SEMILLA CATIA
              </span>
              <span className="text-asphalt-foreground/85">
                Prueba Mi Negocio con <strong className="font-mono text-warning">0414-2101001</strong> · PIN{' '}
                <strong className="font-mono text-warning">1234</strong>
              </span>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => void handleResetDemo()}
                className="inline-flex cursor-pointer items-center gap-1 text-asphalt-foreground/80 underline-offset-2 hover:text-primary hover:underline"
              >
                <RotateCcw className="h-3 w-3" />
                Reiniciar datos
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Navbar Principal Urbano */}
      <header className="sticky top-0 z-40 border-b-2 border-border bg-card/95 backdrop-blur-sm">
        <div className="relative mx-auto flex max-w-7xl flex-col gap-2.5 px-4 py-2 sm:flex-row sm:items-center sm:gap-4 sm:py-2.5">
          {/* Fila superior en móvil: [Logo agrandado] [Publicar] [Menú de tres líneas] */}
          {/* En desktop: Todo se coloca en una sola fila centrada verticalmente */}
          <div className="flex w-full items-center justify-between gap-3 sm:w-auto">
            <Link
              to="/"
              className="relative -my-3 sm:-my-4 flex shrink-0 items-center overflow-visible focus:outline-none"
              aria-label={`Ir al inicio de ${activeZone.name}`}
            >
              <ZoneCrosshairLogo
                zone={activeZone.short_name}
                className="h-16 sm:h-20 w-auto drop-shadow-md transition-transform hover:scale-105"
              />
            </Link>

            {/* Acciones en móvil (centradas verticalmente con el logo) */}
            <div className="flex items-center gap-2 sm:hidden">
              <Link to="/publicar">
                <Button variant="primary" size="sm" className="h-9 px-3 text-xs">
                  <PlusCircle className="h-3.5 w-3.5" />
                  <span>Publicar</span>
                </Button>
              </Link>

              <button
                ref={menuBtnMobileRef}
                type="button"
                onClick={() => {
                  setNotifOpen(false);
                  setMenuOpen((prev) => !prev);
                }}
                aria-label="Abrir menú de tres líneas"
                aria-expanded={menuOpen}
                className="urban-btn inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl bg-muted text-foreground"
              >
                {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>

              <button
                ref={notifBtnMobileRef}
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setNotifOpen((prev) => !prev);
                }}
                aria-label="Notificaciones"
                aria-expanded={notifOpen}
                className="urban-btn relative inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl bg-muted text-foreground"
              >
                <Bell className="h-4.5 w-4.5" />
                {unreadNotifCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent-flash px-1 font-mono text-[10px] font-black text-white">
                    {unreadNotifCount}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Buscador global + Selector de Sub-sector (centrado verticalmente) */}
          <div
            id="buscador-encatia"
            className="flex w-full flex-1 items-center overflow-hidden rounded-xl border-2 border-border bg-card"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                ref={searchInputRef}
                type="search"
                value={filters.query}
                onChange={(e) => {
                  setFilter('query', e.target.value);
                  if (!isHome) navigate('/');
                }}
                placeholder={`¿Qué buscas hoy en ${activeZone.short_name}? Productos, servicios, talleres...`}
                className="h-10 w-full bg-transparent pr-3 pl-9 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
              />
            </div>

            <div className="flex h-10 shrink-0 items-center gap-1.5 border-l-2 border-border bg-muted/60 px-2.5">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
              {isStateHubMode ? (
                <select
                  aria-label={`Filtrar por zona de ${tenant?.activeState?.display_city ?? 'Caracas'}`}
                  value={stateHeaderZoneFilter}
                  onChange={(e) => {
                    const nextZoneId = e.target.value;
                    if (nextZoneId !== 'all') {
                      const chosen = (tenant?.availableZonesInScope ?? []).find((z) => z.id === nextZoneId);
                      if (chosen) {
                        const targetUrl = resolveZoneRedirectUrl(chosen);
                        if (targetUrl) {
                          window.location.assign(targetUrl);
                          return;
                        }
                      }
                    }
                    setStateHeaderZoneFilter(nextZoneId);
                    setFilter('sector', 'all');
                    if (!isHome) navigate('/');
                  }}
                  className="my-auto h-7 cursor-pointer bg-transparent pr-1 text-xs leading-normal font-bold whitespace-nowrap text-foreground focus:outline-none"
                >
                  <option key="all-zones" value="all">
                    Zonas {tenant?.activeState?.display_city ?? 'Caracas'}
                  </option>
                  {(tenant?.availableZonesInScope ?? []).map((z, idx) => (
                    <option key={`${z.id}-${idx}`} value={z.id}>
                      {z.short_name}
                    </option>
                  ))}
                </select>
              ) : (
                <select
                  aria-label={`Filtrar por sector de ${activeZone.short_name}`}
                  value={filters.sector}
                  onChange={(e) => {
                    setFilter('sector', e.target.value as CatiaSector | 'all');
                    if (!isHome) navigate('/');
                  }}
                  className="my-auto h-7 cursor-pointer bg-transparent pr-1 text-xs leading-normal font-bold whitespace-nowrap text-foreground focus:outline-none"
                >
                  <option key="all-sectors" value="all">
                    Todo {activeZone.short_name}
                  </option>
                  {(activeZone.sectors ?? CATIA_SECTORS).map((s, idx) => (
                    <option key={`${s.value ?? 'sec'}-${idx}`} value={s.value}>
                      {s.shortLabel}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {/* Controles en desktop: Publicar + Menú de 3 líneas + Notificaciones */}
          <div className="hidden items-center gap-2 sm:flex">
            <Link to="/publicar">
              <Button variant="primary" size="md" className="h-10 px-3.5 text-xs sm:text-sm">
                <PlusCircle className="h-4 w-4" />
                <span>Publica tu local</span>
              </Button>
            </Link>

            <button
              ref={menuBtnDesktopRef}
              type="button"
              onClick={() => {
                setNotifOpen(false);
                setMenuOpen((prev) => !prev);
              }}
              aria-label="Abrir menú de navegación y opciones"
              aria-expanded={menuOpen}
              className="urban-btn inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl bg-muted text-foreground hover:border-primary"
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>

            <button
              ref={notifBtnDesktopRef}
              type="button"
              onClick={() => {
                setMenuOpen(false);
                setNotifOpen((prev) => !prev);
              }}
              aria-label="Notificaciones"
              aria-expanded={notifOpen}
              className="urban-btn relative inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl bg-muted text-foreground hover:border-primary"
            >
              <Bell className="h-5 w-5" />
              {unreadNotifCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent-flash px-1 font-mono text-[10px] font-black text-white">
                  {unreadNotifCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Backdrop para cerrar al hacer click fuera en cualquier resolución */}
        {(menuOpen || notifOpen) && (
          <div
            className="fixed inset-0 z-40 bg-asphalt/40 backdrop-blur-[1px] sm:bg-transparent cursor-pointer"
            onClick={() => {
              setMenuOpen(false);
              setNotifOpen(false);
            }}
            aria-hidden="true"
          />
        )}

        {/* Desplegable del Menú de Tres Líneas */}
        {menuOpen && (
          <div
            ref={menuCardRef}
            className="fixed top-16 right-4 left-4 z-50 rounded-2xl border-2 border-border bg-card p-3 shadow-2xl sm:absolute sm:top-full sm:right-4 sm:left-auto sm:w-80"
          >
            {/* Encabezado del menú con iconos de Favoritos y Mensajes */}
            <div className="flex items-center justify-between border-b border-border-subtle pb-2.5">
              <span className="text-xs font-black uppercase tracking-wider text-muted-foreground">
                Menú enCatia
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    openFavoritesDrawer();
                  }}
                  aria-label="Mi Lista de Favoritos"
                  title="Mi Lista de Favoritos"
                  className="relative inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-border-subtle bg-muted/70 text-accent-flash transition-colors hover:border-primary hover:bg-muted"
                >
                  <Heart className="h-4 w-4" />
                  {totalFavoritesCount > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent-flash px-1 font-mono text-[9px] font-black text-white">
                      {totalFavoritesCount}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    openMyMessages();
                  }}
                  aria-label="Mis Mensajes"
                  title="Mis Mensajes"
                  className="relative inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-border-subtle bg-muted/70 text-primary transition-colors hover:border-primary hover:bg-muted"
                >
                  <MessageSquare className="h-4 w-4" />
                  {visitorConversations.length > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 font-mono text-[9px] font-black text-primary-foreground">
                      {visitorConversations.length}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-lg p-1 text-muted-foreground hover:bg-muted hover:text-foreground sm:hidden"
                  aria-label="Cerrar menú"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Conmutador de Modo Claro / Modo Oscuro */}
            <div className="mt-3 border-b border-border-subtle pb-3">
              <button
                type="button"
                onClick={toggleTheme}
                className="flex w-full cursor-pointer items-center justify-between rounded-xl bg-muted/70 px-3 py-2.5 text-xs font-bold text-foreground transition-colors hover:bg-muted"
              >
                <div className="flex items-center gap-2.5">
                  {theme === 'dark' ? (
                    <Sun className="h-4 w-4 text-warning" />
                  ) : (
                    <Moon className="h-4 w-4 text-primary" />
                  )}
                  <span>{theme === 'dark' ? 'Modo Oscuro (Asfalto)' : 'Modo Claro (Concreto)'}</span>
                </div>
                <span className="rounded-full border border-border-subtle bg-card px-2 py-0.5 text-[10px] font-mono font-bold uppercase text-primary">
                  Cambiar
                </span>
              </button>
            </div>

            {/* Portales de navegación */}
            <nav className="mt-3 space-y-1">
              {[
                {
                  to: '/',
                  label: 'Explorar Catia',
                  icon: Compass,
                  description: 'Directorio, ofertas calientes y mapa',
                },
                {
                  to: '/mi-negocio',
                  label: 'Mi Negocio (PIN)',
                  icon: Store,
                  description: 'Portal para dueños de comercios',
                },
                {
                  to: '/admin',
                  label: 'Admin Campo',
                  icon: ShieldCheck,
                  description: 'Censo, stickers QR y moderación',
                },
              ].map((item) => {
                const active =
                  item.to === '/'
                    ? location.pathname === '/' || location.pathname.startsWith('/comercio/')
                    : location.pathname.startsWith(item.to);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setMenuOpen(false)}
                    className={`flex items-start gap-3 rounded-xl p-2.5 text-xs font-bold transition-all ${
                      active
                        ? 'border border-primary/20 bg-primary text-primary-foreground shadow-sm'
                        : 'text-foreground hover:bg-muted'
                    }`}
                  >
                    <Icon className="mt-0.5 h-4 w-4 shrink-0" />
                    <div>
                      <div className="font-extrabold">{item.label}</div>
                      <div
                        className={`text-[10px] font-normal ${
                          active ? 'text-primary-foreground/90' : 'text-muted-foreground'
                        }`}
                      >
                        {item.description}
                      </div>
                    </div>
                  </Link>
                );
              })}

              {/* Más zonas (abre el Splash selector de zonas) */}
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  openWelcomeSplash();
                }}
                className="flex w-full cursor-pointer items-start justify-between gap-3 rounded-xl p-2.5 text-left text-xs font-bold text-foreground transition-all hover:bg-muted"
              >
                <div className="flex items-start gap-3">
                  <Globe className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <div>
                    <div className="font-extrabold">Más zonas</div>
                    <div className="text-[10px] font-normal text-muted-foreground">
                      Explora otros Estados y Zonas del Hub
                    </div>
                  </div>
                </div>
                <span className="rounded-full border border-border-subtle bg-card px-2 py-0.5 text-[10px] font-bold text-primary">
                  {activeZone.short_name}
                </span>
              </button>
            </nav>

            {/* Sesiones activas (Comerciante + Admin concurrentes) y Cerrar sesión */}
            {(merchantSession || adminSession.authenticated) && (
              <div className="mt-3 space-y-1.5 border-t border-border-subtle pt-2.5">
                <p className="px-2 text-[10px] font-black tracking-wider text-muted-foreground uppercase">
                  Sesiones activas
                </p>
                {merchantSession && (
                  <div className="flex items-center justify-between gap-2 rounded-xl bg-muted/60 px-2.5 py-1.5 text-xs">
                    <div className="min-w-0">
                      <p className="truncate font-extrabold text-foreground">
                        {merchantSession.businessName}
                      </p>
                      <p className="text-[10px] text-muted-foreground">Sesión Comerciante</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        logoutMerchant();
                        setMenuOpen(false);
                      }}
                      className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-border bg-card px-2 py-1 text-[11px] font-bold text-accent-flash hover:bg-accent-flash hover:text-white"
                    >
                      <LogOut className="h-3 w-3" />
                      Cerrar sesión
                    </button>
                  </div>
                )}
                {adminSession.authenticated && (
                  <div className="flex items-center justify-between gap-2 rounded-xl bg-muted/60 px-2.5 py-1.5 text-xs">
                    <div className="min-w-0">
                      <p className="truncate font-extrabold text-foreground">
                        {adminSession.role === 'data_loader'
                          ? 'Cargador de Datos'
                          : 'Administrador Maestro'}
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        {adminSession.email ?? 'Sesión Admin'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        void getSupabaseClient()?.auth.signOut();
                        logoutAdmin();
                        setMenuOpen(false);
                      }}
                      className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-border bg-card px-2 py-1 text-[11px] font-bold text-accent-flash hover:bg-accent-flash hover:text-white"
                    >
                      <LogOut className="h-3 w-3" />
                      Cerrar sesión
                    </button>
                  </div>
                )}
                {merchantSession && adminSession.authenticated && (
                  <button
                    type="button"
                    onClick={() => {
                      void getSupabaseClient()?.auth.signOut();
                      logoutAllSessions();
                      setMenuOpen(false);
                    }}
                    className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-accent-flash/40 px-2.5 py-1.5 text-[11px] font-extrabold text-accent-flash hover:bg-accent-flash/10"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Cerrar todas las sesiones
                  </button>
                )}
              </div>
            )}

            {/* Opción de reiniciar datos si está en demo */}
            {repo.mode === 'demo' && (
              <div className="mt-3 border-t border-border-subtle pt-2.5">
                <button
                  type="button"
                  onClick={() => {
                    void handleResetDemo();
                    setMenuOpen(false);
                  }}
                  className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-semibold text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reiniciar datos semilla demo</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* Desplegable de Notificaciones */}
        {notifOpen && (
          <div
            ref={notifCardRef}
            className="fixed top-16 right-4 left-4 z-50 rounded-2xl border-2 border-border bg-card p-3 shadow-2xl sm:absolute sm:top-full sm:right-4 sm:left-auto sm:w-88"
          >
            <div className="flex items-center justify-between border-b border-border-subtle pb-2.5">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-primary" />
                <span className="text-xs font-black uppercase tracking-wider text-foreground">
                  Notificaciones
                </span>
              </div>
              <div className="flex items-center gap-2">
                {unreadNotifCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold text-primary hover:bg-muted"
                  >
                    <CheckCheck className="h-3 w-3" />
                    Marcar leídas
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setNotifOpen(false)}
                  className="rounded-lg p-1 text-muted-foreground hover:bg-muted hover:text-foreground sm:hidden"
                  aria-label="Cerrar notificaciones"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="mt-2.5 max-h-80 space-y-2 overflow-y-auto pr-0.5">
              {notifications.length === 0 ? (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  No tienes notificaciones nuevas.
                </p>
              ) : (
                notifications.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => {
                      markNotificationRead(n.id);
                      setNotifOpen(false);
                      if (n.chatTarget) {
                        openChat(n.chatTarget);
                      } else if (n.linkTo) {
                        navigate(n.linkTo);
                      }
                    }}
                    className={`w-full cursor-pointer rounded-xl border p-2.5 text-left transition-colors ${
                      n.read
                        ? 'border-border-subtle bg-background-elevated/50 opacity-80 hover:bg-muted'
                        : 'border-primary/40 bg-primary/5 hover:bg-primary/10'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-extrabold text-foreground">{n.title}</span>
                      {!n.read && (
                        <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-accent-flash" />
                      )}
                    </div>
                    <p className="mt-1 text-[11px] leading-snug text-muted-foreground">{n.body}</p>
                  </button>
                ))
              )}
            </div>
          </div>
        )}
      </header>

      <main className="mx-auto w-full max-w-7xl min-w-0 flex-1 px-4 py-6">{children}</main>

      <AiposFooterBanner />

      {/* Botón Flotante Buscar: dirige al ancla del buscador y enfoca el input */}
      <button
        type="button"
        onClick={() => {
          const anchor = document.getElementById('buscador-encatia');
          anchor?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          window.setTimeout(() => {
            searchInputRef.current?.focus();
          }, 250);
        }}
        aria-label="Ir al buscador"
        title="Buscar productos, servicios o locales"
        className="urban-btn fixed right-4 bottom-5 z-30 inline-flex h-12 w-12 cursor-pointer items-center justify-center rounded-full bg-primary text-primary-foreground shadow-xl hover:scale-105"
      >
        <Search className="h-5 w-5" />
      </button>

      <ZoneWelcomeSplash />
      <ImageViewerModal />
      <ChatDrawer />
      <MyMessagesDrawer />
      <FavoritesDrawer />
      <ReviewModal />
      <CouponRevealModal />
      <AiposLeadModal />
    </div>
  );
}
