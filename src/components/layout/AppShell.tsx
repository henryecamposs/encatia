import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate, useNavigationType } from 'react-router-dom';
import {
  Bell,
  BellRing,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  Compass,
  Flame,
  Globe,
  Heart,
  Home,
  LocateFixed,
  LogOut,
  MapPin,
  Menu,
  MessageSquare,
  Moon,
  PlusCircle,
  Search,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Store,
  Sun,
  Ticket,
  X,
} from 'lucide-react';
import { EMPTY_ZONE_PLACEHOLDER, getSectorShortLabel } from '@/domain/constants';
import { resolveZoneRedirectUrl } from '@/domain/geo-scanner';
import { appendUtmToUrl } from '@/domain/message-templates';
import {
  activateSiteNotifications,
  getBrowserNotificationPermission,
  NOTIF_PROMPT_DISMISSED_SESSION_KEY,
  pauseSiteNotifications,
  syncExistingPushSubscriptionSilently,
  trackUserActivity,
} from '@/domain/user-analytics';
import type { CatiaSector } from '@/domain/types';
import { useProgrammedMessenger } from '@/features/messaging/useProgrammedMessenger';
import {
  useResolvedTenant,
  useResolvedZone,
  useVisitorConversations,
} from '@/data/queries';
import { getSupabaseClient } from '@/data/supabase-client';
import { partitionNotificationsByArchiveAge, useAppStore } from '@/store/useAppStore';
import { EsMasBaratoLogo } from '@/components/brand/EsMasBaratoLogo';
import { ZoneCrosshairLogo } from '@/components/brand/ZoneCrosshairLogo';
import { Button } from '@/components/ui/Button';
import { AiposFooterBanner } from './AiposFooterBanner';
import { AiposLeadModal } from './AiposLeadModal';
import { ZoneWelcomeSplash } from './ZoneWelcomeSplash';
import { ImageViewerModal } from '@/components/ui/ImageViewerModal';
import { ChatDrawer } from '@/features/chat/ChatDrawer';
import { MyMessagesDrawer } from '@/features/chat/MyMessagesDrawer';
import { CouponRevealModal } from '@/features/directory/CouponRevealModal';
import {
  CategoryFilterPills,
  countActiveDirectoryFilters,
  QuickFilterButtons,
} from '@/features/directory/DirectoryFiltersControls';
import { FavoritesDrawer } from '@/features/directory/FavoritesDrawer';
import { ReviewModal } from '@/features/directory/ReviewModal';
import { TermsAcceptanceGate } from '@/features/legal/TermsAcceptanceGate';
import { usePushRealtime } from '@/features/push/usePushRealtime';
import { LocationRadarDrawer } from '@/features/radar/LocationRadarDrawer';

interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const notifOpen = useAppStore((s) => s.notifMenuOpen);
  const setNotifOpen = useAppStore((s) => s.setNotifMenuOpen);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const menuCardRef = useRef<HTMLDivElement>(null);
  const notifCardRef = useRef<HTMLDivElement>(null);
  const mobileFiltersCardRef = useRef<HTMLDivElement>(null);
  const menuBtnMobileRef = useRef<HTMLButtonElement>(null);
  const menuBtnDesktopRef = useRef<HTMLButtonElement>(null);
  const notifBtnMobileRef = useRef<HTMLButtonElement>(null);
  const notifBtnDesktopRef = useRef<HTMLButtonElement>(null);
  const mobileFiltersBtnRef = useRef<HTMLButtonElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const mobileSearchInputRef = useRef<HTMLInputElement>(null);

  const location = useLocation();
  const navigate = useNavigate();
  const navigationType = useNavigationType();
  const theme = useAppStore((s) => s.theme);
  const toggleTheme = useAppStore((s) => s.toggleTheme);
  const filters = useAppStore((s) => s.filters);
  const setFilter = useAppStore((s) => s.setFilter);
  const resetFilters = useAppStore((s) => s.resetFilters);
  const [searchDraft, setSearchDraft] = useState(filters.query);
  const headerDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastHeaderQueryRef = useRef(filters.query);

  useEffect(() => {
    if (filters.query !== lastHeaderQueryRef.current) {
      lastHeaderQueryRef.current = filters.query;
      setSearchDraft(filters.query);
    }
  }, [filters.query]);

  useEffect(() => {
    return () => {
      if (headerDebounceRef.current !== null) clearTimeout(headerDebounceRef.current);
    };
  }, []);

  const commitHeaderSearch = (nextVal: string, immediate = false) => {
    setSearchDraft(nextVal);
    if (headerDebounceRef.current !== null) clearTimeout(headerDebounceRef.current);
    const trimmed = nextVal.trim();
    const run = () => {
      lastHeaderQueryRef.current = nextVal;
      setFilter('query', nextVal);
      if (trimmed.length > 3 && location.pathname !== '/') navigate('/');
    };
    if (immediate || trimmed.length === 0) {
      run();
    } else if (trimmed.length > 3) {
      headerDebounceRef.current = setTimeout(run, 380);
    }
  };
  const notifications = useAppStore((s) => s.notifications);
  const addNotification = useAppStore((s) => s.addNotification);
  const markNotificationRead = useAppStore((s) => s.markNotificationRead);
  const markAllNotificationsRead = useAppStore((s) => s.markAllNotificationsRead);
  const notificationsOptIn = useAppStore((s) => s.notificationsOptIn);
  const setNotificationsOptIn = useAppStore((s) => s.setNotificationsOptIn);
  const welcomeSplashOpen = useAppStore((s) => s.welcomeSplashOpen);
  const [activatingNotifs, setActivatingNotifs] = useState(false);
  const [notifFeedbackError, setNotifFeedbackError] = useState<string | null>(null);
  const openMyMessages = useAppStore((s) => s.openMyMessages);
  const openFavoritesDrawer = useAppStore((s) => s.openFavoritesDrawer);
  const openRadarDrawer = useAppStore((s) => s.openRadarDrawer);
  const searchViewMode = useAppStore((s) => s.searchViewMode);
  const setSearchViewMode = useAppStore((s) => s.setSearchViewMode);
  const favoriteBusinessIds = useAppStore((s) => s.favoriteBusinessIds);
  const favoriteOfferIds = useAppStore((s) => s.favoriteOfferIds);
  const walletCouponsCount = useAppStore((s) => s.walletCoupons.length);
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
  const { data: activeZone = EMPTY_ZONE_PLACEHOLDER } = useResolvedZone(activeZoneSlug);
  const { data: tenant } = useResolvedTenant(activeZoneSlug, activeStateSlug);
  const isStateHubMode = tenant?.mode === 'state' && !activeZoneSlug;
  const isNoZoneSubdomain = tenant?.mode !== 'zone' && !activeZoneSlug;
  const visitorIdentity = useAppStore((s) => s.visitorIdentity);
  const { data: visitorConversations = [] } = useVisitorConversations(visitorIdentity.token);
  const { dispatchMessage } = useProgrammedMessenger();
  const isHome = location.pathname === '/';
  const unreadNotifCount = notifications.filter((n) => !n.read).length;
  const { active: activeNotifications, archived: archivedNotifications } = useMemo(
    () => partitionNotificationsByArchiveAge(notifications),
    [notifications],
  );
  const [archivedNotifsOpen, setArchivedNotifsOpen] = useState(false);
  const activeFilterCount = countActiveDirectoryFilters(filters);
  const syncCanonicalDeviceId = useAppStore((s) => s.syncCanonicalDeviceId);
  const { liveToast, dismissLiveToast, openLiveToast } = usePushRealtime();

  useEffect(() => {
    if (typeof document !== 'undefined' && activeZone?.name) {
      document.title = `${activeZone.name} · Directorio y Ofertas Locales | esmasbarato.com`;
    }
  }, [activeZone?.name]);

  // Auto-reconexión silenciosa VAPID si el dispositivo ya otorgó permiso (cero fricción)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (getBrowserNotificationPermission() !== 'granted') return;
    void syncExistingPushSubscriptionSilently({
      preferredZoneId: activeZone.id || null,
      preferredSectorSlug: filters.sector !== 'all' ? filters.sector : null,
      favoriteBusinessIds,
      subscriberRole: merchantSession ? 'merchant' : 'visitor',
      merchantBusinessId: merchantSession?.businessId ?? null,
    });
  }, [activeZone.id, filters.sector, favoriteBusinessIds, merchantSession]);

  // Primera visita: ya NO abrimos el panel de notificaciones a pantalla completa.
  // La activación de avisos se ofrece de forma no bloqueante (RadarBanner en inicio y campana del header).
  // El auto-open solo se conserva bajo el flag de pruebas __ENABLE_AUTO_NOTIF_PROMPT__.
  useEffect(() => {
    if (welcomeSplashOpen || notificationsOptIn) return;
    if (typeof window === 'undefined') return;

    const forceInTest = Boolean(
      (window as unknown as { __ENABLE_AUTO_NOTIF_PROMPT__?: boolean })
        .__ENABLE_AUTO_NOTIF_PROMPT__,
    );
    if (!forceInTest) return;
    const isJsdom = /jsdom/i.test(window.navigator?.userAgent || '');
    if (isJsdom && !forceInTest) return;

    const browserPerm = getBrowserNotificationPermission();
    if (browserPerm === 'granted' || browserPerm === 'denied') return;

    try {
      if (window.sessionStorage.getItem(NOTIF_PROMPT_DISMISSED_SESSION_KEY) === '1') {
        return;
      }
    } catch {
      // ignore
    }

    const timer = window.setTimeout(() => {
      setNotifOpen(true);
    }, 450);

    return () => window.clearTimeout(timer);
  }, [welcomeSplashOpen, notificationsOptIn]);

  const dismissNotifMenu = () => {
    setNotifOpen(false);
    if (!notificationsOptIn && typeof window !== 'undefined') {
      try {
        window.sessionStorage.setItem(NOTIF_PROMPT_DISMISSED_SESSION_KEY, '1');
      } catch {
        // ignore
      }
      trackUserActivity({
        eventType: 'notifications_dismissed',
        zoneId: activeZone.id || null,
      });
    }
  };

  const handleActivateNotifications = async () => {
    setActivatingNotifs(true);
    setNotifFeedbackError(null);
    try {
      const res = await activateSiteNotifications({
        preferredZoneId: activeZone.id || null,
        preferredSectorSlug: filters.sector !== 'all' ? filters.sector : null,
        favoriteBusinessIds,
        subscriberRole: merchantSession ? 'merchant' : 'visitor',
        merchantBusinessId: merchantSession?.businessId ?? null,
        zoneName: activeZone.name,
      });
      if (res.canonicalDeviceId) {
        syncCanonicalDeviceId(res.canonicalDeviceId);
      }
      setNotificationsOptIn(res.optedIn);
      if (res.optedIn) {
        addNotification({
          title: `🔥 Avisos activos en ${activeZone.short_name}`,
          body: `Te avisaremos cuando los comercios de ${activeZone.short_name} publiquen ofertas calientes y cupones.`,
        });
      } else if (res.failureMessage) {
        setNotifFeedbackError(res.failureMessage);
      }
    } finally {
      setActivatingNotifs(false);
    }
  };

  const handlePauseNotifications = async () => {
    setNotifFeedbackError(null);
    setNotificationsOptIn(false);
    await pauseSiteNotifications();
  };

  // Cierra los desplegables al hacer click fuera del modal en cualquier resolución o al presionar Escape
  useEffect(() => {
    if (!menuOpen && !notifOpen && !mobileFiltersOpen) return;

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

      if (
        mobileFiltersOpen &&
        mobileFiltersCardRef.current &&
        !mobileFiltersCardRef.current.contains(target) &&
        !mobileFiltersBtnRef.current?.contains(target)
      ) {
        setMobileFiltersOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        setNotifOpen(false);
        setMobileFiltersOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen, notifOpen, mobileFiltersOpen]);

  // Permite hacer scroll horizontal con la rueda del mouse al colocarse encima de cualquier carrusel en modo web
  const scrollPositionsRef = useRef<Map<string, number>>(new Map());
  const currentScrollKeyRef = useRef<string>(location.key || `${location.pathname}${location.search}`);
  const lastBackAtRef = useRef<number>(0);
  const allowExitRef = useRef<boolean>(false);
  const overlayGuardPushedRef = useRef<boolean>(false);
  const [exitToastVisible, setExitToastVisible] = useState(false);

  const chatTarget = useAppStore((s) => s.chatTarget);
  const closeChat = useAppStore((s) => s.closeChat);
  const myMessagesOpen = useAppStore((s) => s.myMessagesOpen);
  const closeMyMessages = useAppStore((s) => s.closeMyMessages);
  const favoritesDrawerOpen = useAppStore((s) => s.favoritesDrawerOpen);
  const closeFavoritesDrawer = useAppStore((s) => s.closeFavoritesDrawer);
  const radarDrawerOpen = useAppStore((s) => s.radarDrawerOpen);
  const closeRadarDrawer = useAppStore((s) => s.closeRadarDrawer);
  const reviewModalTarget = useAppStore((s) => s.reviewModalTarget);
  const closeReviewModal = useAppStore((s) => s.closeReviewModal);
  const couponLeadModalTarget = useAppStore((s) => s.couponLeadModalTarget);
  const closeCouponLeadModal = useAppStore((s) => s.closeCouponLeadModal);
  const aiposModalOpen = useAppStore((s) => s.aiposModalOpen);
  const closeAiposModal = useAppStore((s) => s.closeAiposModal);
  const imageViewerOpen = useAppStore((s) => s.imageViewer.isOpen);
  const closeImageViewer = useAppStore((s) => s.closeImageViewer);
  const closeWelcomeSplash = useAppStore((s) => s.closeWelcomeSplash);

  const hasOpenOverlay =
    imageViewerOpen ||
    Boolean(reviewModalTarget) ||
    Boolean(couponLeadModalTarget) ||
    aiposModalOpen ||
    Boolean(chatTarget) ||
    myMessagesOpen ||
    favoritesDrawerOpen ||
    radarDrawerOpen ||
    mobileFiltersOpen ||
    notifOpen ||
    menuOpen ||
    welcomeSplashOpen;

  const closeTopmostOverlayRef = useRef<() => boolean>(() => false);
  closeTopmostOverlayRef.current = () => {
    if (imageViewerOpen) {
      closeImageViewer();
      return true;
    }
    if (reviewModalTarget) {
      closeReviewModal();
      return true;
    }
    if (couponLeadModalTarget) {
      closeCouponLeadModal();
      return true;
    }
    if (aiposModalOpen) {
      closeAiposModal();
      return true;
    }
    if (chatTarget) {
      closeChat();
      return true;
    }
    if (myMessagesOpen) {
      closeMyMessages();
      return true;
    }
    if (favoritesDrawerOpen) {
      closeFavoritesDrawer();
      return true;
    }
    if (radarDrawerOpen) {
      closeRadarDrawer();
      return true;
    }
    if (mobileFiltersOpen) {
      setMobileFiltersOpen(false);
      return true;
    }
    if (notifOpen) {
      setNotifOpen(false);
      return true;
    }
    if (menuOpen) {
      setMenuOpen(false);
      return true;
    }
    if (welcomeSplashOpen) {
      closeWelcomeSplash();
      return true;
    }
    return false;
  };

  // Guardar posición de scroll continua por clave de historial
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const key = location.key || `${location.pathname}${location.search}`;
    currentScrollKeyRef.current = key;
    const onScroll = () => {
      scrollPositionsRef.current.set(currentScrollKeyRef.current, window.scrollY);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [location.key, location.pathname, location.search]);

  // Restaurar scroll en navegación POP (Atrás) y subir al inicio en PUSH/REPLACE
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const key = location.key || `${location.pathname}${location.search}`;
    if (navigationType === 'POP') {
      const savedY = scrollPositionsRef.current.get(key);
      if (typeof savedY === 'number' && savedY > 0) {
        let attempts = 0;
        const tryRestore = () => {
          window.scrollTo({ top: savedY, behavior: 'auto' });
          attempts += 1;
          if (attempts < 4 && document.documentElement.scrollHeight < savedY + 120) {
            window.setTimeout(tryRestore, 75);
          }
        };
        window.requestAnimationFrame(tryRestore);
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [location.key, location.pathname, location.search, navigationType]);

  // Interceptar botón físico/gesto Atrás en móvil:
  // 1) Si hay un modal/drawer abierto, lo cierra en lugar de salir.
  // 2) En la raíz (/), exige doble pulsación de Atrás dentro de 2.2s para cerrar la app.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (hasOpenOverlay && !overlayGuardPushedRef.current) {
      window.history.pushState({ ...window.history.state, encOverlayGuard: true }, '');
      overlayGuardPushedRef.current = true;
    } else if (!hasOpenOverlay) {
      overlayGuardPushedRef.current = false;
    }
  }, [hasOpenOverlay]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const isMobileOrStandalone =
      window.innerWidth < 640 ||
      Boolean(window.matchMedia?.('(display-mode: standalone)').matches);

    if (isMobileOrStandalone && location.pathname === '/' && !window.history.state?.encRootGuard) {
      window.history.pushState({ ...window.history.state, encRootGuard: true }, '');
    }

    const onPopState = () => {
      if (closeTopmostOverlayRef.current()) {
        overlayGuardPushedRef.current = false;
        return;
      }

      if (allowExitRef.current) {
        allowExitRef.current = false;
        return;
      }

      const mobileNow =
        window.innerWidth < 640 ||
        Boolean(window.matchMedia?.('(display-mode: standalone)').matches);

      if (mobileNow && window.location.pathname === '/') {
        const now = Date.now();
        if (now - lastBackAtRef.current < 2200) {
          allowExitRef.current = true;
          setExitToastVisible(false);
          window.history.back();
          return;
        }
        lastBackAtRef.current = now;
        setExitToastVisible(true);
        window.setTimeout(() => setExitToastVisible(false), 2200);
        window.history.pushState({ ...window.history.state, encRootGuard: true }, '');
      }
    };

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [location.pathname]);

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

  return (
    <div className="flex min-h-screen w-full flex-col overflow-x-clip pb-[calc(4rem+env(safe-area-inset-bottom))] sm:pb-0">
      {/* Navbar Principal Urbano (en móvil en /comercio/:slug cedemos el header a la vitrina estilo mockup 3) */}
      <header
        className={`sticky top-0 z-40 border-b-[1.5px] border-border bg-card/95 backdrop-blur-sm ${
          location.pathname.startsWith('/comercio/') ? 'hidden sm:block' : ''
        }`}
      >
        {/* Topbar móvil estilo mockup: logo más grande + selector de zona/filtros amplio con icono filtro + campana + menú */}
        <div className="flex h-[60px] items-center gap-2 px-3 sm:hidden">
          <Link
            to="/"
            onClick={() => {
              setSearchViewMode(false);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex shrink-0 items-center focus:outline-none"
            aria-label={isNoZoneSubdomain ? 'Ir al inicio de esmasbarato.com' : `Ir al inicio de ${activeZone.name}`}
          >
            {isNoZoneSubdomain ? (
              <EsMasBaratoLogo className="h-12 w-auto" />
            ) : (
              <ZoneCrosshairLogo zone={activeZone.short_name} className="h-12 w-auto" />
            )}
          </Link>

          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              setNotifOpen(false);
              setMobileFiltersOpen(true);
            }}
            className="hard-pill h-10 min-w-0 flex-1 justify-between border-border px-3 text-[13px] shadow-[2px_2px_0_var(--border)]"
            aria-label={`Cambiar sector o filtrar en ${activeZone.short_name}`}
            title="Cambiar sector y filtros"
          >
            <span className="flex min-w-0 items-center gap-1.5">
              <MapPin className="h-4 w-4 shrink-0 text-primary" />
              <span className="truncate font-extrabold">
                {filters.sector !== 'all'
                  ? getSectorShortLabel(filters.sector)
                  : activeZone.short_name}
              </span>
            </span>
            <span className="flex shrink-0 items-center gap-1 text-muted-foreground">
              <SlidersHorizontal className="h-3.5 w-3.5 text-primary" />
              {activeFilterCount > 0 && (
                <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-accent-flash px-1 font-mono text-[9px] font-black text-white">
                  {activeFilterCount}
                </span>
              )}
              <ChevronDown className="h-3.5 w-3.5" />
            </span>
          </button>

          <button
            ref={notifBtnMobileRef}
            type="button"
            onClick={() => {
              setMenuOpen(false);
              setNotifOpen(!notifOpen);
            }}
            aria-label="Notificaciones"
            aria-expanded={notifOpen}
            className="hard-icon-btn h-10 w-10"
          >
            <Bell className="h-[18px] w-[18px]" />
            {unreadNotifCount > 0 ? (
              <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full border-[1.5px] border-card bg-accent-flash px-1 font-mono text-[9px] font-black text-white">
                {unreadNotifCount}
              </span>
            ) : (
              <span className="absolute -top-1 -right-1 h-[11px] w-[11px] rounded-full border-[1.5px] border-card bg-accent-flash" />
            )}
          </button>

          <button
            ref={menuBtnMobileRef}
            type="button"
            onClick={() => {
              setNotifOpen(false);
              setMenuOpen((prev) => !prev);
            }}
            aria-label="Abrir menú de tres líneas"
            aria-expanded={menuOpen}
            className="hard-icon-btn h-10 w-10"
          >
            {menuOpen ? <X className="h-[18px] w-[18px]" /> : <Menu className="h-[18px] w-[18px]" />}
          </button>
        </div>

        {/* Navbar de escritorio */}
        <div className="relative mx-auto hidden max-w-7xl flex-col gap-2.5 px-4 py-2.5 sm:flex sm:flex-row sm:items-center sm:gap-4">
          <Link
            to="/"
            onClick={() => {
              setSearchViewMode(false);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="relative -my-4 flex shrink-0 items-center overflow-visible focus:outline-none"
            aria-label={isNoZoneSubdomain ? 'Ir al inicio de esmasbarato.com' : `Ir al inicio de ${activeZone.name}`}
          >
            {isNoZoneSubdomain ? (
              <EsMasBaratoLogo className="h-20 w-auto drop-shadow-md transition-transform hover:scale-105" />
            ) : (
              <ZoneCrosshairLogo
                zone={activeZone.short_name}
                className="h-20 w-auto drop-shadow-md transition-transform hover:scale-105"
              />
            )}
          </Link>

          {/* Buscador global + Selector de Sub-sector (centrado verticalmente) */}
          <div
            id="buscador-encatia"
            className="flex w-full flex-1 items-center overflow-hidden rounded-xl border-2 border-border bg-card"
          >
            <div className="relative flex flex-1 items-center">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                ref={searchInputRef}
                type="search"
                value={searchDraft}
                onChange={(e) => {
                  commitHeaderSearch(e.target.value);
                }}
                onKeyDown={(e) => {
                  if (e.key !== 'Enter') return;
                  e.preventDefault();
                  if (searchDraft.trim().length <= 3 && searchDraft.trim().length > 0) return;
                  commitHeaderSearch(searchDraft, true);
                  e.currentTarget.blur();
                }}
                aria-label={`Buscar comercios, ofertas o categorías en ${activeZone.short_name}`}
                enterKeyHint="search"
                autoComplete="off"
                placeholder="Buscar: pollo, faros, peluquería…"
                className="h-11 w-full bg-transparent pr-24 pl-9 text-base text-foreground placeholder:text-muted-foreground focus:outline-none sm:h-10 sm:text-sm"
              />
              {searchDraft.trim().length > 0 && searchDraft.trim().length <= 3 && (
                <span className="pointer-events-none absolute top-1/2 right-10 -translate-y-1/2 text-[10px] font-bold text-warning">
                  Mín. 4 letras
                </span>
              )}
              <div className="absolute top-1/2 right-2 flex -translate-y-1/2 items-center gap-1">
                {searchDraft.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      commitHeaderSearch('', true);
                      setSearchViewMode(false);
                      searchInputRef.current?.focus();
                    }}
                    aria-label="Limpiar búsqueda"
                    title="Limpiar búsqueda"
                    className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-muted text-foreground hover:bg-border-subtle"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
                {activeFilterCount > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      resetFilters();
                      commitHeaderSearch('', true);
                      setSearchViewMode(false);
                    }}
                    aria-label={`Limpiar ${activeFilterCount} filtros activos`}
                    title="Limpiar todos los filtros"
                    className="inline-flex h-6 cursor-pointer items-center gap-1 rounded-full bg-orange-tint px-2 text-[10.5px] font-extrabold text-primary hover:opacity-85"
                  >
                    <SlidersHorizontal className="h-3 w-3" />
                    <span>{activeFilterCount}</span>
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex h-11 shrink-0 items-center gap-1.5 border-l-2 border-border bg-muted/60 px-2.5 sm:h-10">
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
                  {(activeZone.sectors ?? []).map((s, idx) => (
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
                setNotifOpen(!notifOpen);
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

        {/* Backdrop para cerrar el menú al hacer click fuera en cualquier resolución */}
        {menuOpen && (
          <div
            className="fixed inset-0 z-40 bg-asphalt/40 backdrop-blur-[1px] sm:bg-transparent cursor-pointer"
            onClick={() => {
              setMenuOpen(false);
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
            {/* Encabezado del menú con iconos de Compartir, Favoritos y Mensajes */}
            <div className="flex items-center justify-between border-b border-border-subtle pb-2.5">
              <span className="text-xs font-black uppercase tracking-wider text-muted-foreground">
                Menú {activeZone.name}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    const originUrl =
                      typeof window !== 'undefined'
                        ? window.location.origin
                        : 'https://esmasbarato.com';
                    const hubHost =
                      typeof window !== 'undefined'
                        ? window.location.hostname
                        : 'esmasbarato.com';
                    const shareUrl = appendUtmToUrl(originUrl, 'whatsapp', 'compartir_sitio_menu');
                    void dispatchMessage({
                      templateKey: 'share_site_with_users',
                      recipientLabel: `Compartir ${activeZone.name}`,
                      shareUrl,
                      useNativeShare: true,
                      sourceContext: 'appshell_menu_header_share',
                      variables: {
                        nombre_zona: activeZone.name,
                        dominio_hub: hubHost,
                        nombre_sector: activeZone.short_name,
                        url_sitio: shareUrl,
                      },
                    });
                  }}
                  aria-label={`Compartir ${activeZone.name}`}
                  title={`Compartir ${activeZone.name}`}
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-border-subtle bg-muted/70 text-success transition-colors hover:border-primary hover:bg-muted"
                >
                  <Share2 className="h-4 w-4" />
                </button>
                <Link
                  to="/mi-billetera"
                  onClick={() => setMenuOpen(false)}
                  aria-label="Mi Billetera de Cupones"
                  title="Mi Billetera de Cupones"
                  className="relative inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-border-subtle bg-muted/70 text-warning transition-colors hover:border-primary hover:bg-muted"
                >
                  <Ticket className="h-4 w-4" />
                  {walletCouponsCount > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-warning px-1 font-mono text-[9px] font-black text-asphalt">
                      {walletCouponsCount}
                    </span>
                  )}
                </Link>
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

            {/* Apariencia: modo claro / oscuro */}
            <div className="mt-3 border-b border-border-subtle pb-3">
              <button
                type="button"
                onClick={toggleTheme}
                aria-pressed={theme === 'dark'}
                aria-label={theme === 'dark' ? 'Apariencia: modo oscuro activo. Cambiar a modo claro' : 'Apariencia: modo claro activo. Cambiar a modo oscuro'}
                className="flex w-full cursor-pointer items-center justify-between rounded-xl bg-muted/70 px-3 py-2.5 text-xs font-bold text-foreground transition-colors hover:bg-muted"
              >
                <div className="flex items-center gap-2.5">
                  {theme === 'dark' ? (
                    <Sun className="h-4 w-4 text-warning" />
                  ) : (
                    <Moon className="h-4 w-4 text-primary" />
                  )}
                  <span>Apariencia</span>
                </div>
                <span className="rounded-full border border-border-subtle bg-card px-2 py-0.5 text-[11px] font-bold text-foreground">
                  {theme === 'dark' ? 'Modo oscuro' : 'Modo claro'} · Cambiar
                </span>
              </button>
            </div>

            {/* Portales de navegación (los accesos internos solo aparecen con sesión activa) */}
            <nav className="mt-3 space-y-1">
              {[
                {
                  to: '/',
                  label: 'Explorar Catia',
                  icon: Compass,
                  description: 'Directorio, ofertas calientes y mapa',
                },
                ...(merchantSession
                  ? [
                      {
                        to: '/mi-negocio',
                        label: 'Mi Negocio (PIN)',
                        icon: Store,
                        description: 'Portal para dueños de comercios',
                      },
                    ]
                  : []),
                ...(adminSession.authenticated
                  ? [
                      {
                        to: '/admin',
                        label: 'Admin Campo',
                        icon: ShieldCheck,
                        description: 'Censo, stickers QR y moderación',
                      },
                    ]
                  : []),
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
          </div>
        )}

        {/* (El drawer de notificaciones se renderiza fuera de <header> para no quedar atrapado por backdrop-blur-sm) */}
      </header>

      {/* Desplegable de Notificaciones: bottom-sheet drawer en móvil / popover en escritorio */}
      {notifOpen && (
        <>
          <div
            className="fixed inset-0 z-40 cursor-pointer bg-asphalt/45 backdrop-blur-[1px] sm:bg-transparent"
            onClick={dismissNotifMenu}
            aria-hidden="true"
          />
          <div
            ref={notifCardRef}
            className="enc-sheet fixed inset-x-0 bottom-0 z-50 max-h-[85dvh] overflow-y-auto overscroll-contain p-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:inset-x-auto sm:top-[68px] sm:right-4 sm:bottom-auto sm:w-88 sm:rounded-2xl sm:border-2 sm:border-border sm:bg-card sm:p-3 sm:shadow-2xl"
          >
            <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-line-soft sm:hidden" aria-hidden="true" />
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
                  onClick={dismissNotifMenu}
                  className="rounded-lg p-1 text-muted-foreground hover:bg-muted hover:text-foreground sm:hidden"
                  aria-label="Cerrar notificaciones"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Bloque amigable para activar avisos de nuevas ofertas */}
            <div className="mt-2.5 rounded-xl border border-primary/35 bg-primary/8 p-3">
              {!notificationsOptIn ? (
                <div className="space-y-2">
                  <div className="flex items-start gap-2">
                    <BellRing className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <div>
                      <p className="text-xs font-extrabold text-foreground">
                        🔥 ¡Que no se te escape ninguna oferta!
                      </p>
                      <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
                        Te avisamos de una vez cuando salgan ofertas calientes, descuentos y nuevos locales cerca de ti en {activeZone.short_name}.
                      </p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    className="w-full"
                    disabled={activatingNotifs}
                    onClick={() => {
                      void handleActivateNotifications();
                    }}
                  >
                    <BellRing className="h-3.5 w-3.5" />
                    {activatingNotifs ? 'Activando avisos...' : '¡Sí, avísame cuando haya nuevas ofertas!'}
                  </Button>
                  {notifFeedbackError && (
                    <p className="rounded-lg border border-accent-flash/35 bg-accent-flash/10 px-2.5 py-1.5 text-[11px] font-semibold leading-snug text-accent-flash">
                      {notifFeedbackError}
                    </p>
                  )}
                </div>
              ) : (
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-extrabold text-success">
                    <BellRing className="h-3.5 w-3.5 shrink-0" />
                    ¡Listo! Te avisamos de ofertas en {activeZone.short_name}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handlePauseNotifications()}
                    className="cursor-pointer rounded-md px-1.5 py-0.5 text-[10px] font-bold text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    Pausar
                  </button>
                </div>
              )}
            </div>

            <div className="mt-2.5 max-h-80 space-y-2 overflow-y-auto pr-0.5">
              {notifications.length === 0 ? (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  No tienes notificaciones nuevas.
                </p>
              ) : (
                <>
                  {activeNotifications.length === 0 ? (
                    <p className="py-3 text-center text-xs text-muted-foreground">
                      No tienes notificaciones recientes.
                    </p>
                  ) : (
                    activeNotifications.map((n) => (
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

                  {archivedNotifications.length > 0 && (
                    <div className="border-t border-border-subtle pt-2">
                      <button
                        type="button"
                        onClick={() => setArchivedNotifsOpen((prev) => !prev)}
                        aria-expanded={archivedNotifsOpen}
                        className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-border-subtle bg-muted/50 px-2.5 py-2 text-[11px] font-bold text-muted-foreground hover:bg-muted hover:text-foreground"
                      >
                        <span>
                          Archivadas ({archivedNotifications.length}) · +7 días vistas
                        </span>
                        {archivedNotifsOpen ? (
                          <ChevronDown className="h-3.5 w-3.5 shrink-0" />
                        ) : (
                          <ChevronRight className="h-3.5 w-3.5 shrink-0" />
                        )}
                      </button>

                      {archivedNotifsOpen && (
                        <div className="mt-1.5 space-y-1.5">
                          {archivedNotifications.map((n) => (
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
                              className="w-full cursor-pointer rounded-xl border border-border-subtle bg-background-elevated/40 p-2 text-left opacity-70 transition-colors hover:bg-muted hover:opacity-100"
                            >
                              <span className="block text-[11px] font-bold text-foreground">
                                {n.title}
                              </span>
                              <p className="mt-0.5 text-[10px] leading-snug text-muted-foreground">
                                {n.body}
                              </p>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </>
      )}

      <main className="mx-auto w-full max-w-7xl min-w-0 flex-1 px-3.5 py-3 sm:px-4 sm:py-6">{children}</main>

      <AiposFooterBanner />

      {/* Toast móvil de doble pulsación Atrás para salir */}
      {exitToastVisible && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-full border border-border bg-foreground px-4 py-2 text-xs font-extrabold whitespace-nowrap text-background shadow-lg sm:hidden"
        >
          Presiona atrás de nuevo para salir
        </div>
      )}

      {/* Desplegable de filtros en modo móvil al tocar el botón flotante Buscar */}
      {mobileFiltersOpen && (
        <>
          <div
            onClick={() => setMobileFiltersOpen(false)}
            className="fixed inset-0 z-40 bg-asphalt/45 backdrop-blur-[1px] sm:hidden"
            aria-hidden="true"
          />
          <div
            ref={mobileFiltersCardRef}
            role="dialog"
            aria-label="Filtros de búsqueda móvil"
            className="fixed inset-x-0 bottom-0 z-50 max-h-[86dvh] space-y-4 overflow-y-auto overscroll-contain rounded-t-[22px] border-2 border-b-0 border-border bg-card px-4 pt-2 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-[0_-4px_0_rgba(18,20,23,0.9)] sm:hidden"
          >
            <div className="mx-auto mb-1 h-1 w-11 rounded-full bg-line-soft" />
            <div className="flex items-center justify-between gap-2 border-b border-border-subtle pb-2.5">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-orange-cta" />
                <span className="enc-display text-xl font-extrabold text-foreground">
                  Buscar y filtrar
                </span>
                {activeFilterCount > 0 && (
                  <span className="rounded-full bg-accent-flash px-2 py-0.5 font-mono text-[10px] font-black text-white">
                    {activeFilterCount}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Cerrar filtros móviles"
                className="hard-icon-btn"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  ref={mobileSearchInputRef}
                  type="search"
                  value={searchDraft}
                  onChange={(e) => {
                    commitHeaderSearch(e.target.value);
                  }}
                  aria-label={`Buscar comercios, ofertas o categorías en ${activeZone.short_name}`}
                  enterKeyHint="search"
                  autoComplete="off"
                  placeholder="¿Qué buscas? pollo, faros, peluquería…"
                  className="h-12 w-full rounded-[13px] border-[1.5px] border-border bg-card pr-3 pl-9 text-base text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
                />
                {searchDraft.trim().length > 0 && searchDraft.trim().length <= 3 && (
                  <p className="mt-1 text-[10px] font-bold text-warning">
                    Escribe más de 3 letras para iniciar la búsqueda semántica.
                  </p>
                )}
              </div>

              {!isStateHubMode && (
                <div className="flex items-center gap-2 rounded-xl border border-border-subtle bg-muted/60 px-3 py-2">
                  <MapPin className="h-4 w-4 shrink-0 text-primary" />
                  <select
                    aria-label={`Filtrar por sector móvil de ${activeZone.short_name}`}
                    value={filters.sector}
                    onChange={(e) => {
                      setFilter('sector', e.target.value as CatiaSector | 'all');
                      if (!isHome) navigate('/');
                    }}
                    className="w-full cursor-pointer bg-transparent text-base font-bold text-foreground focus:outline-none"
                  >
                    <option value="all">Todo {activeZone.short_name}</option>
                    {(activeZone.sectors ?? []).map((s, idx) => (
                      <option key={`mob-${s.value ?? 'sec'}-${idx}`} value={s.value}>
                        {s.shortLabel}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <p className="text-xs font-extrabold tracking-wide text-muted-foreground uppercase">
                Categorías
              </p>
              <CategoryFilterPills
                wrap
                onSelect={() => {
                  if (!isHome) navigate('/');
                }}
              />
            </div>

            <div className="space-y-2">
              <p className="text-xs font-extrabold tracking-wide text-muted-foreground uppercase">
                Filtros rápidos
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <QuickFilterButtons showReset />
              </div>
            </div>

            <Button
              type="button"
              variant="primary"
              className="h-12 w-full rounded-[13px] text-sm"
              onClick={() => {
                setMobileFiltersOpen(false);
                setSearchViewMode(true);
                if (!isHome) navigate('/');
              }}
            >
              Ver resultados
            </Button>
          </div>
        </>
      )}

      {/* Navegación inferior móvil estilo mockup: Inicio · Buscar · Cerca (FAB central) · Avisos · Mi lista */}
      <nav
        aria-label="Navegación principal móvil"
        className={`fixed inset-x-0 bottom-0 z-40 border-t-2 border-border bg-card sm:hidden ${
          location.pathname.startsWith('/comercio/') ? 'hidden' : 'block'
        }`}
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="grid h-[68px] grid-cols-5 items-center">
          <Link
            to="/"
            onClick={() => {
              setSearchViewMode(false);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            aria-current={isHome && !searchViewMode ? 'page' : undefined}
            className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-extrabold transition-colors ${
              isHome && !searchViewMode ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Home className="h-[21px] w-[21px]" strokeWidth={2.3} />
            Inicio
          </Link>

          <button
            ref={mobileFiltersBtnRef}
            type="button"
            onClick={() => {
              setMenuOpen(false);
              setNotifOpen(false);
              setMobileFiltersOpen((prev) => {
                const next = !prev;
                if (next) {
                  window.setTimeout(() => {
                    mobileSearchInputRef.current?.focus();
                  }, 120);
                }
                return next;
              });
            }}
            aria-label="Buscar y filtrar en móvil"
            aria-expanded={mobileFiltersOpen}
            title="Buscar y filtrar"
            className={`relative flex cursor-pointer flex-col items-center justify-center gap-0.5 text-[10px] font-extrabold transition-colors ${
              mobileFiltersOpen || searchViewMode || activeFilterCount > 0 ? 'text-primary' : 'text-muted-foreground'
            }`}
          >
            <span className="relative inline-flex">
              <Search className="h-[21px] w-[21px]" strokeWidth={2.3} />
              {activeFilterCount > 0 && (
                <span className="absolute -top-1.5 -right-2.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent-flash px-1 font-mono text-[9px] font-black text-white">
                  {activeFilterCount}
                </span>
              )}
            </span>
            Buscar
          </button>

          <div className="relative flex h-full items-center justify-center">
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                setNotifOpen(false);
                setMobileFiltersOpen(false);
                openRadarDrawer();
              }}
              aria-label="Activar avisos de ofertas cerca de mí"
              title="Ofertas cerca de mí"
              className="absolute -top-[18px] inline-flex h-[54px] w-[54px] cursor-pointer items-center justify-center rounded-full border-2 border-border bg-primary text-primary-foreground shadow-[2px_2px_0_var(--border)] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none"
            >
              <LocateFixed className="h-6 w-6" strokeWidth={2.2} />
            </button>
            <span className="absolute bottom-1.5 text-[10px] font-extrabold text-foreground">
              Cerca
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              setNotifOpen(false);
              setMobileFiltersOpen(false);
              setSearchViewMode(false);
              if (location.pathname !== '/') {
                navigate('/');
                window.setTimeout(() => {
                  document.getElementById('ofertas-cerca')?.scrollIntoView({ behavior: 'smooth' });
                }, 140);
              } else {
                document.getElementById('ofertas-cerca')?.scrollIntoView({ behavior: 'smooth' });
              }
            }}
            aria-label="Ver ofertas calientes"
            className="relative flex cursor-pointer flex-col items-center justify-center gap-0.5 text-[10px] font-extrabold text-muted-foreground transition-colors hover:text-primary"
          >
            <Flame className="h-[21px] w-[21px] text-primary" strokeWidth={2.3} />
            Ofertas
          </button>

          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              setNotifOpen(false);
              setMobileFiltersOpen(false);
              openFavoritesDrawer();
            }}
            aria-label="Mi lista"
            className="relative flex cursor-pointer flex-col items-center justify-center gap-0.5 text-[10px] font-extrabold text-muted-foreground transition-colors hover:text-foreground"
          >
            <span className="relative inline-flex">
              <Heart className="h-[21px] w-[21px]" strokeWidth={2.3} />
              {totalFavoritesCount > 0 && (
                <span className="absolute -top-1.5 -right-2.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent-flash px-1 font-mono text-[9px] font-black text-white">
                  {totalFavoritesCount}
                </span>
              )}
            </span>
            Mi lista
          </button>
        </div>
      </nav>

      {/* Botón Flotante Buscar en Escritorio: dirige al ancla del buscador y enfoca el input */}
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
        className="urban-btn fixed right-4 bottom-5 z-30 hidden h-12 w-12 cursor-pointer items-center justify-center rounded-full bg-primary text-primary-foreground shadow-xl hover:scale-105 sm:inline-flex"
      >
        <Search className="h-5 w-5" />
      </button>

      <ZoneWelcomeSplash />
      <ImageViewerModal />
      <ChatDrawer />
      <MyMessagesDrawer />
      <FavoritesDrawer />
      <LocationRadarDrawer />
      <ReviewModal />
      <CouponRevealModal />
      <AiposLeadModal />
      <TermsAcceptanceGate />

      {/* Alerta Flotante en Vivo (WebSocket + Push Nativo) */}
      {liveToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-4 bottom-20 z-50 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border-2 border-primary bg-card p-3.5 shadow-2xl sm:bottom-6 sm:right-20"
        >
          <div className="flex items-start justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                const url = liveToast.targetUrl || '/';
                openLiveToast();
                navigate(url);
              }}
              className="flex flex-1 cursor-pointer items-start gap-2.5 text-left"
            >
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <BellRing className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-black text-foreground">{liveToast.title}</p>
                <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-muted-foreground">
                  {liveToast.body}
                </p>
              </div>
            </button>
            <button
              type="button"
              onClick={dismissLiveToast}
              aria-label="Cerrar alerta"
              className="rounded-lg p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
