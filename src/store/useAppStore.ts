import { create } from 'zustand';
import type {
  BusinessCategory,
  CatiaSector,
  PaymentMethod,
  SavedWalletCoupon,
  UserRole,
} from '@/domain/types';
import {
  readWalletCoupons,
  removeCouponFromWallet,
  saveCouponToWallet,
} from '@/domain/coupon-wallet';
import { SUGGESTED_BUSINESS_TAGS } from '@/domain/constants';
import { DEFAULT_HIDDEN_LOCATION_TERMS } from '@/domain/location-hygiene';
import type { DeviceInboxItem } from '@/domain/push-types';
import {
  ackNotificationsRead,
  syncDeviceFavoritesToPushEngine,
  updateAppBadgeCount,
} from '@/domain/push-client';
import { getOrCreateDeviceId, setCanonicalDeviceId } from '@/domain/reputation';
import {
  NOTIF_OPT_IN_STORAGE_KEY,
  readNotificationsOptInFlag,
  readSiteFavoritedFlag,
  SITE_FAVORITED_STORAGE_KEY,
  trackUserActivity,
} from '@/domain/user-analytics';

export type ThemeMode = 'light' | 'dark';

export interface ChatTarget {
  businessId: string;
  offerId?: string | null;
  internalOnly?: boolean;
}

export interface ReviewModalTarget {
  businessId: string;
  businessName: string;
}

export interface CouponLeadModalTarget {
  offerId: string;
  businessId: string;
  businessName: string;
  offerTitle: string;
  couponCode: string;
  businessSlug?: string;
  businessWhatsapp?: string;
  sectorLabel?: string;
  discountLabel?: string;
  validUntil?: string;
}

export interface ImageViewerState {
  isOpen: boolean;
  imageUrl: string;
  title?: string;
}

export type SearchSortMode = 'nearest' | 'relevant' | 'cheapest' | 'rating';

export interface DirectoryFilters {
  query: string;
  sector: CatiaSector | 'all';
  category: BusinessCategory | 'all';
  categories: BusinessCategory[];
  anchorId: string | 'all';
  anchorIds: string[];
  paymentMethod: PaymentMethod | 'all';
  onlyOpenNow: boolean;
  onlyVerified: boolean;
  onlyDelivery: boolean;
  nearMe: boolean;
  onlyDiscounted: boolean;
  onlyNoInitial: boolean;
  onlyVip: boolean;
  onlyCommunity: boolean;
  onlyWithPhone: boolean;
}

export interface MerchantSession {
  businessId: string;
  businessName: string;
  phone: string;
  pin?: string;
}

export type AdminRole = 'super_admin' | 'data_loader';

export interface AdminSessionInfo {
  authenticated: boolean;
  role: AdminRole;
  email?: string;
  fullName?: string;
}

export interface AppNotification {
  id: string;
  serverNotificationId?: string;
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
  readAt?: string | null;
  linkTo?: string;
  chatTarget?: ChatTarget;
}

export const NOTIFICATION_ARCHIVE_AFTER_MS = 7 * 24 * 60 * 60 * 1000;

export function isNotificationArchived(
  notification: Pick<AppNotification, 'read' | 'readAt' | 'createdAt'>,
  nowMs: number = Date.now(),
): boolean {
  if (!notification.read) return false;
  const referenceMs = Date.parse(notification.readAt || notification.createdAt);
  if (!Number.isFinite(referenceMs)) return false;
  return nowMs - referenceMs >= NOTIFICATION_ARCHIVE_AFTER_MS;
}

export function partitionNotificationsByArchiveAge<
  T extends Pick<AppNotification, 'read' | 'readAt' | 'createdAt'>,
>(items: T[], nowMs: number = Date.now()): { active: T[]; archived: T[] } {
  const active: T[] = [];
  const archived: T[] = [];
  for (const item of items) {
    if (isNotificationArchived(item, nowMs)) {
      archived.push(item);
    } else {
      active.push(item);
    }
  }
  return { active, archived };
}

interface AppState {
  theme: ThemeMode;
  demoRole: UserRole;
  adminAuthenticated: boolean;
  adminSession: AdminSessionInfo;
  merchantSession: MerchantSession | null;
  chatTarget: ChatTarget | null;
  myMessagesOpen: boolean;
  aiposModalOpen: boolean;
  aiposPreselectedBusinessId: string | null;
  filters: DirectoryFilters;
  notifications: AppNotification[];
  visitorIdentity: {
    deviceId: string;
    token: string;
    name: string;
    phone: string;
  };
  favoriteBusinessIds: string[];
  favoriteOfferIds: string[];
  likedBusinessIds: string[];
  revealedOfferIds: string[];
  favoritesDrawerOpen: boolean;
  radarDrawerOpen: boolean;
  searchViewMode: boolean;
  searchSort: SearchSortMode;
  reviewModalTarget: ReviewModalTarget | null;
  couponLeadModalTarget: CouponLeadModalTarget | null;
  activeZoneSlug: string | null;
  activeStateSlug: string | null;
  stateHeaderZoneFilter: string; // 'all' o zone.id cuando está en subdominio Estado (ej. encaracas)
  lastConsultedZoneSlug: string;
  hideWelcomeSplash: boolean;
  welcomeSplashOpen: boolean;
  imageViewer: ImageViewerState;
  globalTags: string[];
  hiddenLocationTerms: string[];
  hideNoPhonePublic: boolean;
  hideLowConfidencePublic: boolean;
  addHiddenLocationTerm: (term: string) => void;
  removeHiddenLocationTerm: (term: string) => void;
  resetHiddenLocationTerms: () => void;
  setHideNoPhonePublic: (hide: boolean) => void;
  setHideLowConfidencePublic: (hide: boolean) => void;
  setTheme: (theme: ThemeMode, persist?: boolean) => void;
  toggleTheme: () => void;
  setDemoRole: (role: UserRole) => void;
  setAdminAuthenticated: (ok: boolean) => void;
  setAdminSession: (session: AdminSessionInfo) => void;
  setMerchantSession: (session: MerchantSession | null) => void;
  logoutMerchant: () => void;
  logoutAdmin: () => void;
  logoutAllSessions: () => void;
  openChat: (target: ChatTarget) => void;
  closeChat: () => void;
  openMyMessages: () => void;
  closeMyMessages: () => void;
  openFavoritesDrawer: () => void;
  closeFavoritesDrawer: () => void;
  openRadarDrawer: () => void;
  closeRadarDrawer: () => void;
  setSearchViewMode: (active: boolean) => void;
  setSearchSort: (mode: SearchSortMode) => void;
  openReviewModal: (target: ReviewModalTarget) => void;
  closeReviewModal: () => void;
  openCouponLeadModal: (target: CouponLeadModalTarget) => void;
  closeCouponLeadModal: () => void;
  toggleFavoriteBusiness: (businessId: string) => boolean;
  toggleFavoriteOffer: (offerId: string) => boolean;
  setLikedBusinessState: (businessId: string, liked: boolean) => void;
  markOfferRevealed: (offerId: string) => void;
  openAiposModal: (businessId?: string | null) => void;
  closeAiposModal: () => void;
  openImageViewer: (imageUrl: string, title?: string) => void;
  closeImageViewer: () => void;
  addGlobalTag: (tag: string) => void;
  removeGlobalTag: (tag: string) => void;
  setFilter: <K extends keyof DirectoryFilters>(key: K, value: DirectoryFilters[K]) => void;
  toggleCategoryFilter: (category: BusinessCategory | 'all') => void;
  setCategoriesFilter: (categories: BusinessCategory[]) => void;
  toggleAnchorFilter: (anchorId: string | 'all') => void;
  resetFilters: () => void;
  setVisitorIdentity: (name: string, phone: string) => void;
  syncCanonicalDeviceId: (deviceId: string) => void;
  gpsIntervalMinutes: number;
  setGpsIntervalMinutes: (minutes: number, persistUserOverride?: boolean) => void;
  addNotification: (n: Omit<AppNotification, 'id' | 'createdAt' | 'read'>) => void;
  syncServerInboxNotifications: (items: DeviceInboxItem[]) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  setActiveZoneSlug: (slug: string | null) => void;
  setActiveStateSlug: (slug: string | null) => void;
  setStateHeaderZoneFilter: (zoneIdOrAll: string) => void;
  setHideWelcomeSplash: (hide: boolean) => void;
  openWelcomeSplash: () => void;
  closeWelcomeSplash: () => void;
  adminQueueMode: boolean;
  setAdminQueueMode: (enabled: boolean) => void;
  outboundDeliveryChannel: 'whatsapp_web' | 'botdpanasoft';
  setOutboundDeliveryChannel: (channel: 'whatsapp_web' | 'botdpanasoft') => void;
  siteFavorited: boolean;
  toggleSiteFavorite: (zoneId?: string | null, zoneName?: string) => boolean;
  notificationsOptIn: boolean;
  setNotificationsOptIn: (optedIn: boolean) => void;
  notifMenuOpen: boolean;
  setNotifMenuOpen: (open: boolean) => void;
  walletCoupons: SavedWalletCoupon[];
  saveWalletCoupon: (
    input: Omit<SavedWalletCoupon, 'id' | 'saved_at' | 'qr_payload'>,
  ) => SavedWalletCoupon[];
  removeWalletCoupon: (offerId: string) => void;
}

const THEME_STORAGE_KEY = 'encatia_theme_v1';
const VISITOR_STORAGE_KEY = 'encatia_visitor_v1';
const MERCHANT_SESSION_KEY = 'encatia_merchant_session_v1';
const NOTIFICATIONS_STORAGE_KEY = 'encatia_notifications_v1';
const LAST_ZONE_STORAGE_KEY = 'encatia_last_zone_v1';
const HIDE_SPLASH_STORAGE_KEY = 'encatia_hide_splash_v1';
const GLOBAL_TAGS_STORAGE_KEY = 'encatia_global_tags_v1';
const FAV_BIZ_STORAGE_KEY = 'encatia_fav_businesses_v1';
const FAV_OFFERS_STORAGE_KEY = 'encatia_fav_offers_v1';
const LIKED_BIZ_STORAGE_KEY = 'encatia_liked_businesses_v1';
const REVEALED_OFFERS_STORAGE_KEY = 'encatia_revealed_offers_v1';
const ADMIN_QUEUE_MODE_KEY = 'encatia_admin_queue_mode_v1';
const OUTBOUND_CHANNEL_KEY = 'encatia_outbound_channel_v1';
const GPS_INTERVAL_STORAGE_KEY = 'encatia_gps_interval_min_v1';
const HIDDEN_LOCATION_TERMS_KEY = 'encatia_hidden_location_terms_v1';
const HIDE_NO_PHONE_KEY = 'encatia_hide_no_phone_public_v1';
const HIDE_LOW_CONF_KEY = 'encatia_hide_low_conf_public_v1';

function readInitialHiddenLocationTerms(): string[] {
  if (typeof window === 'undefined') return DEFAULT_HIDDEN_LOCATION_TERMS;
  try {
    const raw = window.localStorage.getItem(HIDDEN_LOCATION_TERMS_KEY);
    if (!raw) return DEFAULT_HIDDEN_LOCATION_TERMS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((x): x is string => typeof x === 'string' && x.trim().length > 0);
    }
  } catch {
    // ignore
  }
  return DEFAULT_HIDDEN_LOCATION_TERMS;
}

function readBoolKey(key: string, fallback: boolean): boolean {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === 'true') return true;
    if (raw === 'false') return false;
  } catch {
    // ignore
  }
  return fallback;
}

function readInitialGpsIntervalMinutes(): number {
  if (typeof window === 'undefined') return 3;
  try {
    const raw = window.localStorage.getItem(GPS_INTERVAL_STORAGE_KEY);
    const num = raw ? Number(raw) : 3;
    if (Number.isFinite(num) && num >= 1 && num <= 60) return Math.round(num);
  } catch {
    // ignore
  }
  return 3;
}

function readInitialAdminQueueMode(): boolean {
  if (typeof window === 'undefined') return true;
  const saved = window.localStorage.getItem(ADMIN_QUEUE_MODE_KEY);
  if (saved === 'false') return false;
  return true;
}

function readInitialOutboundChannel(): 'whatsapp_web' | 'botdpanasoft' {
  if (typeof window === 'undefined') return 'whatsapp_web';
  const saved = window.localStorage.getItem(OUTBOUND_CHANNEL_KEY);
  return saved === 'botdpanasoft' ? 'botdpanasoft' : 'whatsapp_web';
}

function readStringArray(key: string): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function writeStringArray(key: string, items: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(items));
  } catch {
    // ignore quota errors
  }
}

function readInitialGlobalTags(): string[] {
  if (typeof window === 'undefined') return SUGGESTED_BUSINESS_TAGS;
  try {
    const raw = window.localStorage.getItem(GLOBAL_TAGS_STORAGE_KEY);
    if (!raw) return SUGGESTED_BUSINESS_TAGS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
  } catch {
    // fallback
  }
  return SUGGESTED_BUSINESS_TAGS;
}

const DEFAULT_NOTIFICATIONS: AppNotification[] = [];

const DEFAULT_FILTERS: DirectoryFilters = {
  query: '',
  sector: 'all',
  category: 'all',
  categories: [],
  anchorId: 'all',
  anchorIds: [],
  paymentMethod: 'all',
  onlyOpenNow: false,
  onlyVerified: false,
  onlyDelivery: false,
  nearMe: false,
  onlyDiscounted: false,
  onlyNoInitial: false,
  onlyVip: false,
  onlyCommunity: false,
  onlyWithPhone: false,
};

function applyThemeToDom(theme: ThemeMode): void {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle('dark', theme === 'dark');
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', theme === 'dark' ? '#1C2026' : '#FFFFFF');
  }
}

export function getSystemTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  return typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

function readInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  window.localStorage.setItem(THEME_STORAGE_KEY, 'light');
  applyThemeToDom('light');
  return 'light';
}

function readInitialVisitor(): { deviceId: string; token: string; name: string; phone: string } {
  const deviceId = getOrCreateDeviceId();
  const fallback = {
    deviceId,
    token: deviceId,
    name: '',
    phone: '',
  };
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(VISITOR_STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(VISITOR_STORAGE_KEY, JSON.stringify(fallback));
      return fallback;
    }
    const parsed = JSON.parse(raw) as Partial<typeof fallback>;
    const resolved = {
      deviceId,
      token:
        typeof parsed.token === 'string' && parsed.token.length > 0
          ? parsed.token
          : deviceId,
      name: typeof parsed.name === 'string' ? parsed.name : '',
      phone: typeof parsed.phone === 'string' ? parsed.phone : '',
    };
    window.localStorage.setItem(VISITOR_STORAGE_KEY, JSON.stringify(resolved));
    return resolved;
  } catch {
    return fallback;
  }
}

const ADMIN_SESSION_KEY = 'encatia_admin_session_v1';

function readInitialAdminSession(): AdminSessionInfo {
  const fallback: AdminSessionInfo = { authenticated: false, role: 'super_admin' };
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(ADMIN_SESSION_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<AdminSessionInfo>;
    if (parsed.authenticated) {
      return {
        authenticated: true,
        role: parsed.role === 'data_loader' ? 'data_loader' : 'super_admin',
        email: typeof parsed.email === 'string' ? parsed.email : undefined,
        fullName: typeof parsed.fullName === 'string' ? parsed.fullName : undefined,
      };
    }
    return fallback;
  } catch {
    return fallback;
  }
}

function readInitialMerchantSession(): MerchantSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(MERCHANT_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<MerchantSession>;
    if (parsed.businessId && parsed.businessName && parsed.phone) {
      return {
        businessId: parsed.businessId,
        businessName: parsed.businessName,
        phone: parsed.phone,
      };
    }
    return null;
  } catch {
    return null;
  }
}

function readInitialNotifications(): AppNotification[] {
  if (typeof window === 'undefined') return DEFAULT_NOTIFICATIONS;
  try {
    const raw = window.localStorage.getItem(NOTIFICATIONS_STORAGE_KEY);
    if (!raw) return DEFAULT_NOTIFICATIONS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return DEFAULT_NOTIFICATIONS;
    // Purgar notificaciones semilla antiguas si quedaron guardadas en dispositivos móviles
    const cleaned = (parsed as AppNotification[]).filter(
      (n) => n && !String(n.id).startsWith('notif-welcome-'),
    );
    if (cleaned.length !== parsed.length) {
      window.localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(cleaned));
    }
    return cleaned;
  } catch {
    return DEFAULT_NOTIFICATIONS;
  }
}

function readInitialLastZone(): string {
  if (typeof window === 'undefined') return 'catia';
  const params = new URLSearchParams(window.location.search);
  const fromQuery = params.get('zona');
  if (fromQuery) return fromQuery;
  return window.localStorage.getItem(LAST_ZONE_STORAGE_KEY) || 'catia';
}

function readInitialHideSplash(): boolean {
  if (typeof window === 'undefined') return true;
  if (import.meta.env.MODE === 'test') return true;
  return window.localStorage.getItem(HIDE_SPLASH_STORAGE_KEY) === 'true';
}

function shouldOpenSplashInitially(): boolean {
  if (typeof window === 'undefined') return false;
  if (import.meta.env.MODE === 'test') return false;
  if (readInitialHideSplash()) return false;

  const params = new URLSearchParams(window.location.search);
  if (params.get('zona')) return false;
  if (params.get('estado') || params.get('hub') === 'nacional') return true;

  const host = window.location.hostname.toLowerCase().trim();
  if (host === 'esmasbarato.com' || host === 'www.esmasbarato.com') {
    return true;
  }
  // Subdominios de Estado (las 24 entidades de Venezuela)
  const statePrefixes = [
    'encaracas.',
    'enlaguaira.',
    'enmiranda.',
    'enzulia.',
    'encarabobo.',
    'enlara.',
    'enaragua.',
    'enanzoategui.',
    'enbolivar.',
    'entachira.',
    'enmerida.',
    'enmargarita.',
    'ennuevaesparta.',
    'enfalcon.',
    'enmonagas.',
    'ensucre.',
    'enportuguesa.',
    'enbarinas.',
    'enguarico.',
    'entrujillo.',
    'enyaracuy.',
    'enapure.',
    'encojedes.',
    'endelta.',
    'endeltaamacuro.',
    'enamazonas.',
  ];
  if (statePrefixes.some((p) => host.startsWith(p))) {
    return true;
  }
  // Subdominios por Zona (ej. encatia.esmasbarato.com): NO mostrar modal automático al entrar
  return false;
}

const initialAdminSession = readInitialAdminSession();

export const useAppStore = create<AppState>((set, get) => ({
  theme: readInitialTheme(),
  demoRole: 'visitor',
  adminAuthenticated: initialAdminSession.authenticated,
  adminSession: initialAdminSession,
  merchantSession: readInitialMerchantSession(),
  chatTarget: null,
  myMessagesOpen: false,
  aiposModalOpen: false,
  aiposPreselectedBusinessId: null,
  filters: { ...DEFAULT_FILTERS },
  notifications: readInitialNotifications(),
  visitorIdentity: readInitialVisitor(),
  favoriteBusinessIds: readStringArray(FAV_BIZ_STORAGE_KEY),
  favoriteOfferIds: readStringArray(FAV_OFFERS_STORAGE_KEY),
  likedBusinessIds: readStringArray(LIKED_BIZ_STORAGE_KEY),
  revealedOfferIds: readStringArray(REVEALED_OFFERS_STORAGE_KEY),
  favoritesDrawerOpen: false,
  radarDrawerOpen: false,
  searchViewMode: false,
  searchSort: 'nearest',
  reviewModalTarget: null,
  couponLeadModalTarget: null,
  activeZoneSlug:
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('zona')
      : null,
  activeStateSlug:
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('estado')
      : null,
  stateHeaderZoneFilter: 'all',
  lastConsultedZoneSlug: readInitialLastZone(),
  hideWelcomeSplash: readInitialHideSplash(),
  welcomeSplashOpen: shouldOpenSplashInitially(),
  imageViewer: { isOpen: false, imageUrl: '', title: '' },
  globalTags: readInitialGlobalTags(),
  hiddenLocationTerms: readInitialHiddenLocationTerms(),
  hideNoPhonePublic: readBoolKey(HIDE_NO_PHONE_KEY, false),
  hideLowConfidencePublic: readBoolKey(HIDE_LOW_CONF_KEY, false),

  addHiddenLocationTerm: (term) => {
    const clean = term.trim().toLowerCase();
    if (clean.length < 2) return;
    const current = get().hiddenLocationTerms;
    if (current.some((t) => t.toLowerCase() === clean)) return;
    const next = [...current, clean];
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(HIDDEN_LOCATION_TERMS_KEY, JSON.stringify(next));
    }
    set({ hiddenLocationTerms: next });
  },

  removeHiddenLocationTerm: (term) => {
    const next = get().hiddenLocationTerms.filter(
      (t) => t.toLowerCase() !== term.trim().toLowerCase(),
    );
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(HIDDEN_LOCATION_TERMS_KEY, JSON.stringify(next));
    }
    set({ hiddenLocationTerms: next });
  },

  resetHiddenLocationTerms: () => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(
        HIDDEN_LOCATION_TERMS_KEY,
        JSON.stringify(DEFAULT_HIDDEN_LOCATION_TERMS),
      );
    }
    set({ hiddenLocationTerms: [...DEFAULT_HIDDEN_LOCATION_TERMS] });
  },

  setHideNoPhonePublic: (hide) => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(HIDE_NO_PHONE_KEY, hide ? 'true' : 'false');
    }
    set({ hideNoPhonePublic: hide });
  },

  setHideLowConfidencePublic: (hide) => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(HIDE_LOW_CONF_KEY, hide ? 'true' : 'false');
    }
    set({ hideLowConfidencePublic: hide });
  },

  setTheme: (theme, persist = true) => {
    applyThemeToDom(theme);
    if (typeof window !== 'undefined' && persist) {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    }
    set({ theme });
  },

  toggleTheme: () => {
    const next: ThemeMode = get().theme === 'light' ? 'dark' : 'light';
    get().setTheme(next, true);
  },

  setDemoRole: (demoRole) => set({ demoRole }),

  setAdminAuthenticated: (adminAuthenticated) => {
    const next: AdminSessionInfo = adminAuthenticated
      ? { ...get().adminSession, authenticated: true }
      : { authenticated: false, role: 'super_admin' };
    if (typeof window !== 'undefined') {
      if (next.authenticated) {
        window.localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(next));
      } else {
        window.localStorage.removeItem(ADMIN_SESSION_KEY);
      }
    }
    set({ adminAuthenticated: next.authenticated, adminSession: next });
  },

  setAdminSession: (adminSession) => {
    if (typeof window !== 'undefined') {
      if (adminSession.authenticated) {
        window.localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(adminSession));
      } else {
        window.localStorage.removeItem(ADMIN_SESSION_KEY);
      }
    }
    set({ adminAuthenticated: adminSession.authenticated, adminSession });
  },

  setMerchantSession: (merchantSession) => {
    if (typeof window !== 'undefined') {
      if (merchantSession) {
        window.localStorage.setItem(MERCHANT_SESSION_KEY, JSON.stringify(merchantSession));
      } else {
        window.localStorage.removeItem(MERCHANT_SESSION_KEY);
      }
    }
    set({ merchantSession });
  },

  logoutMerchant: () => {
    get().setMerchantSession(null);
  },

  logoutAdmin: () => {
    get().setAdminSession({ authenticated: false, role: 'super_admin' });
  },

  logoutAllSessions: () => {
    get().setMerchantSession(null);
    get().setAdminSession({ authenticated: false, role: 'super_admin' });
  },

  openChat: (chatTarget) => set({ chatTarget, myMessagesOpen: false }),
  closeChat: () => set({ chatTarget: null }),

  openMyMessages: () => set({ myMessagesOpen: true, favoritesDrawerOpen: false }),
  closeMyMessages: () => set({ myMessagesOpen: false }),

  openFavoritesDrawer: () => set({ favoritesDrawerOpen: true, myMessagesOpen: false, radarDrawerOpen: false }),
  closeFavoritesDrawer: () => set({ favoritesDrawerOpen: false }),

  openRadarDrawer: () => set({ radarDrawerOpen: true, myMessagesOpen: false, favoritesDrawerOpen: false }),
  closeRadarDrawer: () => set({ radarDrawerOpen: false }),

  setSearchViewMode: (searchViewMode) => set({ searchViewMode }),
  setSearchSort: (searchSort) => set({ searchSort }),

  openReviewModal: (reviewModalTarget) => set({ reviewModalTarget }),
  closeReviewModal: () => set({ reviewModalTarget: null }),

  openCouponLeadModal: (couponLeadModalTarget) => set({ couponLeadModalTarget }),
  closeCouponLeadModal: () => set({ couponLeadModalTarget: null }),

  toggleFavoriteBusiness: (businessId) => {
    const current = get().favoriteBusinessIds;
    const exists = current.includes(businessId);
    const next = exists ? current.filter((id) => id !== businessId) : [businessId, ...current];
    writeStringArray(FAV_BIZ_STORAGE_KEY, next);
    set({ favoriteBusinessIds: next });
    void syncDeviceFavoritesToPushEngine(next, get().visitorIdentity.deviceId);
    trackUserActivity({
      eventType: 'business_favorited',
      businessId,
      metadata: { favorited: !exists },
    });
    return !exists;
  },

  toggleFavoriteOffer: (offerId) => {
    const current = get().favoriteOfferIds;
    const exists = current.includes(offerId);
    const next = exists ? current.filter((id) => id !== offerId) : [offerId, ...current];
    writeStringArray(FAV_OFFERS_STORAGE_KEY, next);
    set({ favoriteOfferIds: next });
    trackUserActivity({
      eventType: 'offer_favorited',
      offerId,
      metadata: { favorited: !exists },
    });
    return !exists;
  },

  setLikedBusinessState: (businessId, liked) => {
    const current = get().likedBusinessIds;
    const next = liked
      ? Array.from(new Set([businessId, ...current]))
      : current.filter((id) => id !== businessId);
    writeStringArray(LIKED_BIZ_STORAGE_KEY, next);
    set({ likedBusinessIds: next });
  },

  markOfferRevealed: (offerId) => {
    const current = get().revealedOfferIds;
    if (current.includes(offerId)) return;
    const next = [offerId, ...current];
    writeStringArray(REVEALED_OFFERS_STORAGE_KEY, next);
    set({ revealedOfferIds: next });
  },

  openAiposModal: (businessId = null) =>
    set({ aiposModalOpen: true, aiposPreselectedBusinessId: businessId }),
  closeAiposModal: () => set({ aiposModalOpen: false, aiposPreselectedBusinessId: null }),

  openImageViewer: (imageUrl, title) =>
    set({ imageViewer: { isOpen: true, imageUrl, title } }),
  closeImageViewer: () =>
    set((state) => ({ imageViewer: { ...state.imageViewer, isOpen: false } })),

  addGlobalTag: (tag) => {
    const clean = tag.trim();
    if (!clean) return;
    const current = get().globalTags;
    if (current.some((t) => t.toLowerCase() === clean.toLowerCase())) return;
    const next = [...current, clean];
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(GLOBAL_TAGS_STORAGE_KEY, JSON.stringify(next));
    }
    set({ globalTags: next });
  },

  removeGlobalTag: (tag) => {
    const next = get().globalTags.filter((t) => t !== tag);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(GLOBAL_TAGS_STORAGE_KEY, JSON.stringify(next));
    }
    set({ globalTags: next });
  },

  setFilter: (key, value) => {
    const prev = get().filters;
    const nextFilters: DirectoryFilters = {
      ...prev,
      [key]: value,
    };

    if (key === 'category') {
      const single = value as BusinessCategory | 'all';
      nextFilters.categories = single === 'all' ? [] : [single];
    } else if (key === 'categories') {
      const list = Array.from(new Set(value as BusinessCategory[]));
      nextFilters.categories = list;
      nextFilters.category = list.length === 1 ? list[0]! : 'all';
    } else if (key === 'anchorId') {
      const single = value as string | 'all';
      nextFilters.anchorIds = single === 'all' ? [] : [single];
    } else if (key === 'anchorIds') {
      const list = Array.from(new Set(value as string[]));
      nextFilters.anchorIds = list;
      nextFilters.anchorId = list.length === 1 ? list[0]! : 'all';
    } else if (key === 'onlyCommunity' && value === true) {
      nextFilters.onlyVerified = false;
    } else if (key === 'onlyVerified' && value === true) {
      nextFilters.onlyCommunity = false;
    } else if (key === 'onlyNoInitial' && value === true) {
      nextFilters.paymentMethod = 'cashea';
    }

    set({ filters: nextFilters });
    if (key !== 'query') {
      trackUserActivity({
        eventType: 'filter_applied',
        sectorSlug: nextFilters.sector !== 'all' ? nextFilters.sector : null,
        anchorId: nextFilters.anchorIds[0] ?? (nextFilters.anchorId !== 'all' ? nextFilters.anchorId : null),
        filtersSnapshot: nextFilters as unknown as Record<string, unknown>,
        metadata: {
          filter_key: key,
          filter_value: Array.isArray(value) ? value.join(',') : String(value),
        },
      });
    }
  },

  toggleCategoryFilter: (category) => {
    const prev = get().filters;
    let nextCategories: BusinessCategory[];
    if (category === 'all') {
      nextCategories = [];
    } else if (prev.categories.includes(category)) {
      nextCategories = prev.categories.filter((c) => c !== category);
    } else {
      nextCategories = [...prev.categories, category];
    }
    const nextFilters: DirectoryFilters = {
      ...prev,
      categories: nextCategories,
      category: nextCategories.length === 1 ? nextCategories[0]! : 'all',
    };
    set({ filters: nextFilters });
    trackUserActivity({
      eventType: 'filter_applied',
      sectorSlug: nextFilters.sector !== 'all' ? nextFilters.sector : null,
      anchorId: nextFilters.anchorIds[0] ?? null,
      filtersSnapshot: nextFilters as unknown as Record<string, unknown>,
      metadata: {
        filter_key: 'categories',
        filter_value: nextCategories.join(',') || 'all',
      },
    });
  },

  setCategoriesFilter: (categories) => {
    const clean = Array.from(new Set(categories));
    const prev = get().filters;
    const nextFilters: DirectoryFilters = {
      ...prev,
      categories: clean,
      category: clean.length === 1 ? clean[0]! : 'all',
    };
    set({ filters: nextFilters });
  },

  toggleAnchorFilter: (anchorId) => {
    const prev = get().filters;
    let nextAnchors: string[];
    if (anchorId === 'all') {
      nextAnchors = [];
    } else if (prev.anchorIds.includes(anchorId)) {
      nextAnchors = prev.anchorIds.filter((id) => id !== anchorId);
    } else {
      nextAnchors = [...prev.anchorIds, anchorId];
    }
    const nextFilters: DirectoryFilters = {
      ...prev,
      anchorIds: nextAnchors,
      anchorId: nextAnchors.length === 1 ? nextAnchors[0]! : 'all',
    };
    set({ filters: nextFilters });
    trackUserActivity({
      eventType: 'filter_applied',
      sectorSlug: nextFilters.sector !== 'all' ? nextFilters.sector : null,
      anchorId: nextAnchors[0] ?? null,
      filtersSnapshot: nextFilters as unknown as Record<string, unknown>,
      metadata: {
        filter_key: 'anchorIds',
        filter_value: nextAnchors.join(',') || 'all',
      },
    });
  },

  resetFilters: () => {
    set({ filters: { ...DEFAULT_FILTERS } });
    trackUserActivity({
      eventType: 'filter_cleared',
      filtersSnapshot: { ...DEFAULT_FILTERS } as unknown as Record<string, unknown>,
    });
  },

  setVisitorIdentity: (name, phone) => {
    const updated = {
      ...get().visitorIdentity,
      name: name.trim(),
      phone: phone.trim(),
    };
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(VISITOR_STORAGE_KEY, JSON.stringify(updated));
    }
    set({ visitorIdentity: updated });
  },

  syncCanonicalDeviceId: (deviceId) => {
    if (!deviceId || deviceId === get().visitorIdentity.deviceId) return;
    setCanonicalDeviceId(deviceId);
    const prev = get().visitorIdentity;
    const updated = {
      ...prev,
      deviceId,
      token: prev.token.startsWith('dev_') ? deviceId : prev.token,
    };
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(VISITOR_STORAGE_KEY, JSON.stringify(updated));
    }
    set({ visitorIdentity: updated });
  },

  gpsIntervalMinutes: readInitialGpsIntervalMinutes(),
  setGpsIntervalMinutes: (minutes, persistUserOverride = false) => {
    const clamped = Math.max(1, Math.min(60, Math.round(minutes)));
    if (persistUserOverride && typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(GPS_INTERVAL_STORAGE_KEY, String(clamped));
      } catch {
        // ignore
      }
    }
    set({ gpsIntervalMinutes: clamped });
  },

  addNotification: (n) => {
    const current = get().notifications;
    if (
      n.serverNotificationId &&
      current.some((item) => item.serverNotificationId === n.serverNotificationId)
    ) {
      return;
    }
    const next: AppNotification = {
      ...n,
      id: n.serverNotificationId
        ? `srv-${n.serverNotificationId}`
        : `notif-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      createdAt: new Date().toISOString(),
      read: false,
    };
    const updated = [next, ...current].slice(0, 40);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(updated));
    }
    updateAppBadgeCount(updated.filter((x) => !x.read).length);
    set({ notifications: updated });
  },

  syncServerInboxNotifications: (items) => {
    const existing = get().notifications;
    const localOnly = existing.filter((n) => !n.serverNotificationId);
    const serverMapped: AppNotification[] = items.map((item) => ({
      id: `srv-${item.id}`,
      serverNotificationId: item.id,
      title: item.title,
      body: item.body,
      createdAt: item.created_at,
      read: Boolean(item.is_read),
      readAt: item.read_at ?? (item.is_read ? item.created_at : null),
      linkTo: item.target_url || '/',
    }));
    const merged = [...serverMapped, ...localOnly]
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
      .slice(0, 40);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(merged));
    }
    updateAppBadgeCount(merged.filter((x) => !x.read).length);
    set({ notifications: merged });
  },

  markNotificationRead: (id) => {
    const target = get().notifications.find((n) => n.id === id);
    const nowIso = new Date().toISOString();
    const updated = get().notifications.map((n) =>
      n.id === id ? { ...n, read: true, readAt: n.readAt ?? nowIso } : n,
    );
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(updated));
    }
    updateAppBadgeCount(updated.filter((x) => !x.read).length);
    set({ notifications: updated });
    if (target?.serverNotificationId) {
      void ackNotificationsRead({
        deviceId: get().visitorIdentity.deviceId,
        notificationIds: [target.serverNotificationId],
        clicked: true,
      });
    }
  },

  markAllNotificationsRead: () => {
    const nowIso = new Date().toISOString();
    const updated = get().notifications.map((n) => ({
      ...n,
      read: true,
      readAt: n.readAt ?? nowIso,
    }));
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(updated));
    }
    updateAppBadgeCount(0);
    set({ notifications: updated });
    void ackNotificationsRead({
      deviceId: get().visitorIdentity.deviceId,
      markAll: true,
    });
  },

  setActiveZoneSlug: (slug) => {
    if (typeof window !== 'undefined' && slug) {
      window.localStorage.setItem(LAST_ZONE_STORAGE_KEY, slug);
    }
    set((state) => ({
      activeZoneSlug: slug,
      lastConsultedZoneSlug: slug ?? state.lastConsultedZoneSlug,
      welcomeSplashOpen: false,
    }));
    if (slug) {
      trackUserActivity({
        eventType: 'zone_selected',
        metadata: { zone_slug: slug },
      });
    }
  },

  setActiveStateSlug: (slug) =>
    set({
      activeStateSlug: slug,
      activeZoneSlug: null,
      stateHeaderZoneFilter: 'all',
    }),

  setStateHeaderZoneFilter: (zoneIdOrAll) =>
    set({
      stateHeaderZoneFilter: zoneIdOrAll,
    }),

  setHideWelcomeSplash: (hide) => {
    if (typeof window !== 'undefined') {
      if (hide) {
        window.localStorage.setItem(HIDE_SPLASH_STORAGE_KEY, 'true');
      } else {
        window.localStorage.removeItem(HIDE_SPLASH_STORAGE_KEY);
      }
    }
    set({ hideWelcomeSplash: hide });
  },

  openWelcomeSplash: () => set({ welcomeSplashOpen: true }),
  closeWelcomeSplash: () => set({ welcomeSplashOpen: false }),
  adminQueueMode: readInitialAdminQueueMode(),
  setAdminQueueMode: (enabled) => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(ADMIN_QUEUE_MODE_KEY, enabled ? 'true' : 'false');
    }
    set({ adminQueueMode: enabled });
  },
  outboundDeliveryChannel: readInitialOutboundChannel(),
  setOutboundDeliveryChannel: (channel) => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(OUTBOUND_CHANNEL_KEY, channel);
    }
    set({ outboundDeliveryChannel: channel });
  },

  siteFavorited: readSiteFavoritedFlag(),
  toggleSiteFavorite: (zoneId = null, zoneName = 'esmasbarato.com') => {
    const next = !get().siteFavorited;
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(SITE_FAVORITED_STORAGE_KEY, next ? 'true' : 'false');
    }
    set({ siteFavorited: next });
    trackUserActivity({
      eventType: 'site_favorited',
      zoneId,
      metadata: { favorited: next, zone_name: zoneName },
    });
    return next;
  },

  notificationsOptIn: readNotificationsOptInFlag(),
  setNotificationsOptIn: (optedIn) => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(NOTIF_OPT_IN_STORAGE_KEY, optedIn ? 'true' : 'false');
    }
    set({ notificationsOptIn: optedIn });
  },
  notifMenuOpen: false,
  setNotifMenuOpen: (open) => set({ notifMenuOpen: open }),
  walletCoupons: readWalletCoupons(),
  saveWalletCoupon: (input) => {
    const deviceId = get().visitorIdentity.deviceId;
    const next = saveCouponToWallet({ ...input, deviceId });
    set({ walletCoupons: next });
    trackUserActivity({
      eventType: 'coupon_saved_wallet',
      businessId: input.business_id,
      offerId: input.offer_id,
      metadata: { coupon_code: input.coupon_code },
    });
    return next;
  },
  removeWalletCoupon: (offerId) => {
    const next = removeCouponFromWallet(offerId);
    set({ walletCoupons: next });
  },
}));
