import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate, useNavigationType } from 'react-router-dom';
import {
  Bell,
  BellRing,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  Compass,
  Download,
  Globe,
  Heart,
  Home,
  LogOut,
  MapPin,
  Menu,
  MessageSquare,
  Moon,
  Search,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Store,
  Sun,
  Ticket,
  User,
  X,
} from 'lucide-react';
import { EMPTY_ZONE_PLACEHOLDER } from '@/domain/constants';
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
import { ZoneLogo } from '@/components/brand/ZoneLogo';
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
  const [deferredInstallPrompt, setDeferredInstallPrompt] = useState<{
    prompt: () => Promise<void>;
    userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
  } | null>(null);
  const [isAppInstalled, setIsAppInstalled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as { standalone?: boolean }).standalone === true
    );
  });
  const [installTipVisible, setInstallTipVisible] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredInstallPrompt(
        e as unknown as {
          prompt: () => Promise<void>;
          userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
        },
      );
    };
    const onAppInstalled = () => {
      setIsAppInstalled(true);
      setDeferredInstallPrompt(null);
      setInstallTipVisible(false);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, []);

  const handleInstallAppClick = async () => {
    if (deferredInstallPrompt) {
      await deferredInstallPrompt.prompt();
      const choice = await deferredInstallPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setIsAppInstalled(true);
        setMenuOpen(false);
      }
      setDeferredInstallPrompt(null);
      return;
    }
    setInstallTipVisible((prev) => !prev);
  };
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
        className={`sticky top-0 z-[600] bg-primary sm:border-b sm:border-border sm:bg-card/95 sm:backdrop-blur-md ${location.pathname.startsWith('/comercio/') ? 'hidden sm:block' : ''
          }`}
      >
        {/* Topbar móvil limpio con fondo primary: logo grande centrado + solo menú de tres líneas */}
        <div className="relative flex h-[72px] items-center justify-center bg-primary px-4 text-primary-foreground sm:hidden">
          <Link
            to="/"
            onClick={() => {
              setSearchViewMode(false);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="inline-flex shrink-0 items-center rounded-2xl bg-white/95 px-3.5 py-1.5 shadow-sm focus:outline-none"
            aria-label={isNoZoneSubdomain ? 'Ir al inicio de esmasbarato.com' : `Ir al inicio de ${activeZone.name}`}
          >
            {isNoZoneSubdomain ? (
              <EsMasBaratoLogo className="h-9 w-auto" />
            ) : (
              <ZoneLogo zone={activeZone.short_name} className="h-9 w-auto" />
            )}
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
            className="absolute right-3.5 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-white/15 text-white backdrop-blur-xs hover:bg-white/25"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Navbar de escritorio limpio (adaptable a nombres de zona largos) */}
        <div className="relative mx-auto hidden h-[70px] w-full max-w-[1340px] items-center gap-2.5 px-3 sm:flex lg:gap-4 lg:px-5">
          <Link
            to="/"
            onClick={() => {
              setSearchViewMode(false);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="relative flex min-w-0 shrink-0 items-center overflow-visible focus:outline-none"
            aria-label={isNoZoneSubdomain ? 'Ir al inicio de esmasbarato.com' : `Ir al inicio de ${activeZone.name}`}
          >
            {isNoZoneSubdomain ? (
              <EsMasBaratoLogo className="h-9 w-auto transition-transform hover:scale-[1.02]" />
            ) : (
              <ZoneLogo
                zone={activeZone.short_name}
                className="h-10 w-auto max-w-[175px] transition-transform hover:scale-[1.02] lg:h-11 lg:max-w-[210px]"
              />
            )}
          </Link>

          {/* Píldora de ubicación: Estás en [Sector / Zona] v */}
          <div className="inline-flex h-[38px] min-w-0 max-w-[190px] shrink items-center gap-1.5 rounded-full border border-border bg-soft px-2.5 text-xs font-bold text-ink-2 lg:max-w-[250px] lg:px-3">
            <MapPin className="h-4 w-4 shrink-0 text-brand-strong" />
            <span className="hidden shrink-0 xl:inline">Estás en</span>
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
                className="h-7 min-w-0 flex-1 cursor-pointer truncate bg-transparent pr-0.5 text-xs font-extrabold text-foreground focus:outline-none"
              >
                <option key="all-zones" value="all">
                  {tenant?.activeState?.display_city ?? 'Caracas'}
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
                className="h-7 min-w-0 flex-1 cursor-pointer truncate bg-transparent pr-0.5 text-xs font-extrabold text-foreground focus:outline-none"
              >
                <option key="all-sectors" value="all">
                  Todo {activeZone.short_name}
                </option>
                {(activeZone.sectors ?? []).map((s, idx) => (
                  <option key={`${s.value ?? 'sec'}-${idx}`} value={s.value}>
                    {s.shortLabel}, {activeZone.short_name}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Navegación principal limpia: Zonas · Ofertas · Comercios · Mapa */}
          <nav aria-label="Navegación principal" className="hidden shrink-0 items-center gap-0.5 md:flex lg:gap-1">
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                setNotifOpen(false);
                setMobileFiltersOpen(false);
                closeRadarDrawer();
                closeFavoritesDrawer();
                openWelcomeSplash();
              }}
              aria-label="Abrir selector de zonas"
              title="Explorar zonas"
              className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-[10px] px-2.5 text-[12.5px] font-bold whitespace-nowrap text-foreground transition-colors hover:bg-soft hover:text-primary lg:px-3 lg:text-[13px]"
            >
              <Globe className="h-4 w-4 shrink-0 text-primary" />
              Zonas
            </button>
            <button
              type="button"
              onClick={() => {
                setSearchViewMode(false);
                if (!isHome) {
                  navigate('/');
                  window.setTimeout(() => {
                    document.getElementById('ofertas-cerca')?.scrollIntoView({ behavior: 'smooth' });
                  }, 150);
                } else {
                  document.getElementById('ofertas-cerca')?.scrollIntoView({ behavior: 'smooth' });
                }
              }}
              className="inline-flex h-9 shrink-0 cursor-pointer items-center rounded-[10px] px-2.5 text-[12.5px] font-bold whitespace-nowrap text-muted-foreground transition-colors hover:bg-soft hover:text-foreground lg:px-3 lg:text-[13px]"
            >
              Ofertas
            </button>
            <button
              type="button"
              onClick={() => {
                setSearchViewMode(false);
                if (!isHome) {
                  navigate('/');
                  window.setTimeout(() => {
                    document.getElementById('comercios-verificados')?.scrollIntoView({ behavior: 'smooth' });
                  }, 150);
                } else {
                  document.getElementById('comercios-verificados')?.scrollIntoView({ behavior: 'smooth' });
                }
              }}
              className="inline-flex h-9 shrink-0 cursor-pointer items-center rounded-[10px] px-2.5 text-[12.5px] font-bold whitespace-nowrap text-muted-foreground transition-colors hover:bg-soft hover:text-foreground lg:px-3 lg:text-[13px]"
            >
              Comercios
            </button>
            <button
              type="button"
              onClick={() => {
                if (isHome) {
                  const el = document.getElementById('mapa-zona');
                  if (el) {
                    el.scrollIntoView({ behavior: 'smooth' });
                    return;
                  }
                }
                navigate(activeZone.slug ? `/zona/${activeZone.slug}` : '/explorar');
              }}
              className="inline-flex h-9 shrink-0 cursor-pointer items-center rounded-[10px] px-2.5 text-[12.5px] font-bold whitespace-nowrap text-muted-foreground transition-colors hover:bg-soft hover:text-foreground lg:px-3 lg:text-[13px]"
            >
              Mapa
            </button>
          </nav>

          {/* Acciones derecha: Favoritos · Avisos · Publica (primary) · Usuario (solo icono) */}
          <div className="ml-auto flex shrink-0 items-center gap-1.5 lg:gap-2">
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                setNotifOpen(false);
                openFavoritesDrawer();
              }}
              aria-label="Mi lista de favoritos"
              title="Mi lista de favoritos"
              className="relative inline-flex h-[38px] w-[38px] cursor-pointer items-center justify-center rounded-[12px] border border-border bg-card text-ink-2 shadow-[var(--shadow-soft)] transition-colors hover:border-[var(--line-2)] hover:text-foreground"
            >
              <Heart className="h-4 w-4" />
              {totalFavoritesCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 font-mono text-[9px] font-extrabold text-primary-foreground">
                  {totalFavoritesCount}
                </span>
              )}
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
              title="Notificaciones"
              className="relative inline-flex h-[38px] w-[38px] cursor-pointer items-center justify-center rounded-[12px] border border-border bg-card text-ink-2 shadow-[var(--shadow-soft)] transition-colors hover:border-[var(--line-2)] hover:text-foreground"
            >
              <Bell className="h-4 w-4" />
              <span className="absolute top-[8px] right-[8px] h-1.5 w-1.5 rounded-full bg-accent-flash ring-[1.5px] ring-card" />
            </button>

            {/* <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              title={theme === 'dark' ? 'Modo claro' : 'Modo oscuro'}
              className="inline-flex h-[38px] w-[38px] cursor-pointer items-center justify-center rounded-[12px] border border-border bg-card text-ink-2 shadow-[var(--shadow-soft)] transition-colors hover:border-[var(--line-2)] hover:text-foreground"
            >
              {theme === 'dark' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button> */}

            <Link
              to="/publicar"
              className="inline-flex h-[38px] shrink-0 items-center gap-1.5 rounded-[11px] bg-primary px-3.5 text-xs font-extrabold whitespace-nowrap text-primary-foreground shadow-[0_6px_14px_rgba(201,52,14,0.22)] transition-colors hover:bg-primary-hover"
            >
              <Store className="h-4 w-4 shrink-0" />
              <span>Publica</span>
            </Link>

            <button
              ref={menuBtnDesktopRef}
              type="button"
              onClick={() => {
                setNotifOpen(false);
                setMenuOpen((prev) => !prev);
              }}
              aria-label={merchantSession || adminSession.authenticated ? 'Mi cuenta' : 'Entrar'}
              title={merchantSession || adminSession.authenticated ? 'Mi cuenta' : 'Entrar'}
              aria-expanded={menuOpen}
              className="inline-flex h-[38px] w-[38px] shrink-0 cursor-pointer items-center justify-center rounded-[12px] border border-border bg-card text-ink-2 shadow-[var(--shadow-soft)] transition-colors hover:border-primary/40 hover:text-primary"
            >
              <User className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Backdrop para cerrar el menú al hacer click fuera en cualquier resolución */}
        {menuOpen && (
          <div
            className="fixed inset-0 z-[690] bg-asphalt/40 backdrop-blur-[1px] sm:bg-transparent cursor-pointer"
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
            className="fixed top-[68px] right-4 left-4 z-[700] rounded-2xl border border-border bg-card p-3 shadow-[var(--shadow-pop)] sm:absolute sm:top-full sm:right-4 sm:left-auto sm:mt-2 sm:w-80"
          >
            {/* Encabezado del menú con iconos de Compartir, Favoritos y Mensajes */}
            <div className="flex items-center justify-between border-b border-border-subtle pb-2.5">
              <span className="text-[13px] font-extrabold tracking-[-0.01em] text-foreground">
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
                  className="relative inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[11px] border border-border bg-soft text-cashea-ink transition-colors hover:border-primary/40 hover:bg-brand-soft"
                >
                  <Ticket className="h-4 w-4" />
                  {walletCouponsCount > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 font-mono text-[9px] font-extrabold text-primary-foreground">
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
                  className="relative inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[11px] border border-border bg-soft text-primary transition-colors hover:border-primary/40 hover:bg-brand-soft"
                >
                  <Heart className="h-4 w-4" />
                  {totalFavoritesCount > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 font-mono text-[9px] font-extrabold text-primary-foreground">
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
                    <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 font-mono text-[9px] font-extrabold text-primary-foreground">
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

            {/* Portales de navegación y acceso (Comerciante y Admin siempre accesibles) */}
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
                  label: merchantSession ? 'Mi Negocio (PIN)' : 'Acceso Comerciantes',
                  icon: Store,
                  description: merchantSession
                    ? 'Portal para dueños de comercios'
                    : 'Ingresa con tu WhatsApp y PIN',
                },
                {
                  to: '/admin',
                  label: adminSession.authenticated ? 'Admin Campo' : 'Acceso Administrador',
                  icon: ShieldCheck,
                  description: adminSession.authenticated
                    ? 'Censo, stickers QR y moderación'
                    : 'Panel de administración y moderación',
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
                    className={`flex items-start gap-3 rounded-xl p-2.5 text-xs font-bold transition-all ${active
                      ? 'border border-primary/20 bg-primary text-primary-foreground shadow-sm'
                      : 'text-foreground hover:bg-muted'
                      }`}
                  >
                    <Icon className="mt-0.5 h-4 w-4 shrink-0" />
                    <div>
                      <div className="font-extrabold">{item.label}</div>
                      <div
                        className={`text-[10px] font-normal ${active ? 'text-primary-foreground/90' : 'text-muted-foreground'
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
                <p className="px-2 text-[10px] font-extrabold tracking-[0.04em] text-muted-foreground">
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
                      className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-[10px] border border-border bg-card px-2 py-1 text-[11px] font-bold text-primary hover:border-primary/40 hover:bg-brand-soft"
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
                      className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-[10px] border border-border bg-card px-2 py-1 text-[11px] font-bold text-primary hover:border-primary/40 hover:bg-brand-soft"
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
                    className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-accent-flash/40 px-2.5 py-1.5 text-[11px] font-extrabold text-accent-flash hover:bg-primary/10"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Cerrar todas las sesiones
                  </button>
                )}
              </div>
            )}

            {!isAppInstalled && (
              <div className="mt-3 border-t border-border-subtle pt-2.5">
                <button
                  type="button"
                  onClick={() => void handleInstallAppClick()}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand-soft px-3 py-2 text-xs font-extrabold text-brand-strong transition-colors hover:bg-primary hover:text-primary-foreground"
                >
                  <Download className="h-3.5 w-3.5" />
                  Instalar app
                </button>
                {installTipVisible && (
                  <p className="mt-1.5 px-1 text-center text-[10.5px] font-medium text-muted-foreground">
                    En tu navegador, toca <strong>Compartir</strong> o el menú y elige{' '}
                    <strong>“Agregar a pantalla de inicio”</strong>.
                  </p>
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
            className="fixed inset-0 z-[690] cursor-pointer bg-asphalt/45 backdrop-blur-[1px] sm:bg-transparent"
            onClick={dismissNotifMenu}
            aria-hidden="true"
          />
          <div
            ref={notifCardRef}
            className="enc-sheet fixed inset-x-0 bottom-0 z-[700] max-h-[85dvh] overflow-y-auto overscroll-contain p-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:inset-x-auto sm:top-[68px] sm:right-4 sm:bottom-auto sm:mt-2 sm:w-88 sm:rounded-2xl sm:border sm:border-border sm:bg-card sm:p-3 sm:shadow-[var(--shadow-pop)]"
          >
            <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-line-soft sm:hidden" aria-hidden="true" />
            <div className="flex items-center justify-between border-b border-border-subtle pb-2.5">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-primary" />
                <span className="text-[13px] font-extrabold tracking-[-0.01em] text-foreground">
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
                    <p className="rounded-lg border border-accent-flash/35 bg-primary/10 px-2.5 py-1.5 text-[11px] font-semibold leading-snug text-accent-flash">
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
                        className={`w-full cursor-pointer rounded-xl border p-2.5 text-left transition-colors ${n.read
                          ? 'border-border-subtle bg-background-elevated/50 opacity-80 hover:bg-muted'
                          : 'border-primary/40 bg-primary/5 hover:bg-primary/10'
                          }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs font-extrabold text-foreground">{n.title}</span>
                          {!n.read && (
                            <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-primary" />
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

      <main
        className={
          isHome
            ? 'w-full min-w-0 flex-1'
            : 'mx-auto w-full max-w-[1220px] min-w-0 flex-1 px-3.5 py-3 sm:px-5 sm:py-6'
        }
      >
        {children}
      </main>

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
            className="fixed inset-0 z-[690] bg-asphalt/45 backdrop-blur-[1px] sm:hidden"
            aria-hidden="true"
          />
          <div
            ref={mobileFiltersCardRef}
            role="dialog"
            aria-label="Filtros de búsqueda móvil"
            className="fixed inset-x-0 bottom-0 z-[700] max-h-[86dvh] space-y-4 overflow-y-auto overscroll-contain rounded-t-[24px] border border-b-0 border-border bg-card px-4 pt-2 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(16,24,40,0.12)] sm:hidden"
          >
            <div className="mx-auto mb-1 h-1 w-11 rounded-full bg-line-soft" />
            <div className="flex items-center justify-between gap-2 border-b border-border-subtle pb-2.5">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-orange-cta" />
                <span className="enc-display text-xl font-extrabold text-foreground">
                  Buscar y filtrar
                </span>
                {activeFilterCount > 0 && (
                  <span className="rounded-full bg-primary px-2 py-0.5 font-mono text-[10px] font-extrabold text-primary-foreground">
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
                  className="h-12 w-full rounded-[14px] border border-border bg-card pr-3 pl-9 text-base text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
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
              <p className="text-xs font-extrabold tracking-[0.02em] text-muted-foreground">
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
              <p className="text-xs font-extrabold tracking-[0.02em] text-muted-foreground">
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
                closeRadarDrawer();
                closeFavoritesDrawer();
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
        className={`fixed inset-x-0 bottom-0 z-[600] border-t border-border bg-card/95 backdrop-blur-md sm:hidden ${location.pathname.startsWith('/comercio/') ? 'hidden' : 'block'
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
            className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-extrabold transition-colors ${isHome && !searchViewMode ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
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
              closeRadarDrawer();
              closeFavoritesDrawer();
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
            className={`relative flex cursor-pointer flex-col items-center justify-center gap-0.5 text-[10px] font-extrabold transition-colors ${mobileFiltersOpen || searchViewMode || activeFilterCount > 0 ? 'text-primary' : 'text-muted-foreground'
              }`}
          >
            <span className="relative inline-flex">
              <Search className="h-[21px] w-[21px]" strokeWidth={2.3} />
              {activeFilterCount > 0 && (
                <span className="absolute -top-1.5 -right-2.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 font-mono text-[9px] font-extrabold text-primary-foreground">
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
                closeRadarDrawer();
                closeFavoritesDrawer();
                closeFavoritesDrawer();
                if (radarDrawerOpen) {
                  closeRadarDrawer();
                } else {
                  openRadarDrawer();
                }
              }}
              aria-label="Activar avisos de ofertas cerca de mí"
              title="Ofertas cerca de mí"
              className="absolute -top-[20px] inline-flex h-[48px] w-[48px] cursor-pointer items-center justify-center rounded-full border-[3px] border-card bg-primary text-primary-foreground shadow-[0_6px_16px_rgba(201,52,14,0.32)] active:scale-95"
            >
              <Compass className="h-5 w-5" strokeWidth={2.2} />
            </button>
            <span className="absolute bottom-1.5 text-[10px] font-bold text-primary">
              Cerca
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              setMobileFiltersOpen(false);
              closeRadarDrawer();
              closeFavoritesDrawer();
              setNotifOpen(!notifOpen);
            }}
            aria-label="Ver avisos y notificaciones"
            className={`relative flex cursor-pointer flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-colors ${notifOpen ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
              }`}
          >
            <span className="relative inline-flex">
              <Bell className="h-[20px] w-[20px]" strokeWidth={2.1} />
              <span className="absolute -top-1 -right-2 flex h-3.5 min-w-3.5 items-center justify-center rounded-full border border-card bg-accent-flash px-0.5 font-mono text-[8px] font-extrabold text-white">
                {unreadNotifCount > 0 ? unreadNotifCount : 3}
              </span>
            </span>
            Avisos
          </button>

          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              setNotifOpen(false);
              setMobileFiltersOpen(false);
              closeRadarDrawer();
              if (favoritesDrawerOpen) {
                closeFavoritesDrawer();
              } else {
                openFavoritesDrawer();
              }
            }}
            aria-label="Mi lista"
            className="relative flex cursor-pointer flex-col items-center justify-center gap-0.5 text-[10px] font-extrabold text-muted-foreground transition-colors hover:text-foreground"
          >
            <span className="relative inline-flex">
              <Heart className="h-[21px] w-[21px]" strokeWidth={2.3} />
              {totalFavoritesCount > 0 && (
                <span className="absolute -top-1.5 -right-2.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 font-mono text-[9px] font-extrabold text-primary-foreground">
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
            const heroInput = document.getElementById('hero-search-input') as HTMLInputElement | null;
            heroInput?.focus();
            searchInputRef.current?.focus();
          }, 250);
        }}
        aria-label="Ir al buscador"
        title="Buscar productos, servicios o locales"
        className="urban-btn fixed right-4 bottom-5 z-30 hidden h-12 w-12 cursor-pointer items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[0_8px_20px_rgba(201,52,14,0.3)] hover:scale-105 sm:inline-flex"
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
          className="fixed right-4 bottom-20 z-50 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-border bg-card p-3.5 shadow-[var(--shadow-pop)] sm:bottom-6 sm:right-20"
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
                <p className="text-xs font-extrabold text-foreground">{liveToast.title}</p>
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
