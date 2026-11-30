import { create } from 'zustand';
import type { BusinessCategory, CatiaSector, PaymentMethod, UserRole } from '@/domain/types';
import { SUGGESTED_BUSINESS_TAGS } from '@/domain/constants';

export type ThemeMode = 'light' | 'dark';

export interface ChatTarget {
  businessId: string;
  offerId?: string | null;
}

export interface ImageViewerState {
  isOpen: boolean;
  imageUrl: string;
  title?: string;
}

export interface DirectoryFilters {
  query: string;
  sector: CatiaSector | 'all';
  category: BusinessCategory | 'all';
  paymentMethod: PaymentMethod | 'all';
  onlyOpenNow: boolean;
  onlyVerified: boolean;
  onlyDelivery: boolean;
}

export interface MerchantSession {
  businessId: string;
  businessName: string;
  phone: string;
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
  linkTo?: string;
  chatTarget?: ChatTarget;
}

interface AppState {
  theme: ThemeMode;
  demoRole: UserRole;
  adminAuthenticated: boolean;
  merchantSession: MerchantSession | null;
  chatTarget: ChatTarget | null;
  myMessagesOpen: boolean;
  aiposModalOpen: boolean;
  aiposPreselectedBusinessId: string | null;
  filters: DirectoryFilters;
  notifications: AppNotification[];
  visitorIdentity: {
    token: string;
    name: string;
    phone: string;
  };
  activeZoneSlug: string | null;
  lastConsultedZoneSlug: string;
  hideWelcomeSplash: boolean;
  welcomeSplashOpen: boolean;
  imageViewer: ImageViewerState;
  globalTags: string[];
  setTheme: (theme: ThemeMode, persist?: boolean) => void;
  toggleTheme: () => void;
  setDemoRole: (role: UserRole) => void;
  setAdminAuthenticated: (ok: boolean) => void;
  setMerchantSession: (session: MerchantSession | null) => void;
  openChat: (target: ChatTarget) => void;
  closeChat: () => void;
  openMyMessages: () => void;
  closeMyMessages: () => void;
  openAiposModal: (businessId?: string | null) => void;
  closeAiposModal: () => void;
  openImageViewer: (imageUrl: string, title?: string) => void;
  closeImageViewer: () => void;
  addGlobalTag: (tag: string) => void;
  removeGlobalTag: (tag: string) => void;
  setFilter: <K extends keyof DirectoryFilters>(key: K, value: DirectoryFilters[K]) => void;
  resetFilters: () => void;
  setVisitorIdentity: (name: string, phone: string) => void;
  addNotification: (n: Omit<AppNotification, 'id' | 'createdAt' | 'read'>) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  setActiveZoneSlug: (slug: string) => void;
  setHideWelcomeSplash: (hide: boolean) => void;
  openWelcomeSplash: () => void;
  closeWelcomeSplash: () => void;
}

const THEME_STORAGE_KEY = 'encatia_theme_v1';
const VISITOR_STORAGE_KEY = 'encatia_visitor_v1';
const MERCHANT_SESSION_KEY = 'encatia_merchant_session_v1';
const NOTIFICATIONS_STORAGE_KEY = 'encatia_notifications_v1';
const LAST_ZONE_STORAGE_KEY = 'encatia_last_zone_v1';
const HIDE_SPLASH_STORAGE_KEY = 'encatia_hide_splash_v1';
const GLOBAL_TAGS_STORAGE_KEY = 'encatia_global_tags_v1';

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

const DEFAULT_NOTIFICATIONS: AppNotification[] = [
  {
    id: 'notif-welcome-1',
    title: 'Ofertas Calientes en Catia',
    body: '2x1 en Barbería El Bulevar y -30% Flash en TecnoCatia Express. ¡Saca tu código hoy!',
    createdAt: new Date().toISOString(),
    read: false,
    linkTo: '/',
  },
  {
    id: 'notif-welcome-2',
    title: '¿Tienes taller o comercio en Catia?',
    body: 'Publica tu vitrina gratis y recibe chats directos sin llenar inventario.',
    createdAt: new Date().toISOString(),
    read: false,
    linkTo: '/publicar',
  },
];

const DEFAULT_FILTERS: DirectoryFilters = {
  query: '',
  sector: 'all',
  category: 'all',
  paymentMethod: 'all',
  onlyOpenNow: false,
  onlyVerified: false,
  onlyDelivery: false,
};

function applyThemeToDom(theme: ThemeMode): void {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle('dark', theme === 'dark');
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', theme === 'dark' ? '#121417' : '#E3E6EA');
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
  const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
  const resolved: ThemeMode =
    stored === 'dark' || stored === 'light' ? stored : getSystemTheme();
  applyThemeToDom(resolved);
  return resolved;
}

function readInitialVisitor(): { token: string; name: string; phone: string } {
  const fallback = {
    token: `vis_${Math.random().toString(36).slice(2, 10)}`,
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
    return {
      token: typeof parsed.token === 'string' && parsed.token.length > 0 ? parsed.token : fallback.token,
      name: typeof parsed.name === 'string' ? parsed.name : '',
      phone: typeof parsed.phone === 'string' ? parsed.phone : '',
    };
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
    return Array.isArray(parsed) ? (parsed as AppNotification[]) : DEFAULT_NOTIFICATIONS;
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

export const useAppStore = create<AppState>((set, get) => ({
  theme: readInitialTheme(),
  demoRole: 'visitor',
  adminAuthenticated: false,
  merchantSession: readInitialMerchantSession(),
  chatTarget: null,
  myMessagesOpen: false,
  aiposModalOpen: false,
  aiposPreselectedBusinessId: null,
  filters: { ...DEFAULT_FILTERS },
  notifications: readInitialNotifications(),
  visitorIdentity: readInitialVisitor(),
  activeZoneSlug:
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('zona')
      : null,
  lastConsultedZoneSlug: readInitialLastZone(),
  hideWelcomeSplash: readInitialHideSplash(),
  welcomeSplashOpen: !readInitialHideSplash(),
  imageViewer: { isOpen: false, imageUrl: '', title: '' },
  globalTags: readInitialGlobalTags(),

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

  setAdminAuthenticated: (adminAuthenticated) => set({ adminAuthenticated }),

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

  openChat: (chatTarget) => set({ chatTarget, myMessagesOpen: false }),
  closeChat: () => set({ chatTarget: null }),

  openMyMessages: () => set({ myMessagesOpen: true }),
  closeMyMessages: () => set({ myMessagesOpen: false }),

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

  setFilter: (key, value) =>
    set((state) => ({
      filters: {
        ...state.filters,
        [key]: value,
      },
    })),

  resetFilters: () => set({ filters: { ...DEFAULT_FILTERS } }),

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

  addNotification: (n) => {
    const next: AppNotification = {
      ...n,
      id: `notif-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      createdAt: new Date().toISOString(),
      read: false,
    };
    const updated = [next, ...get().notifications].slice(0, 20);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(updated));
    }
    set({ notifications: updated });
  },

  markNotificationRead: (id) => {
    const updated = get().notifications.map((n) => (n.id === id ? { ...n, read: true } : n));
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(updated));
    }
    set({ notifications: updated });
  },

  markAllNotificationsRead: () => {
    const updated = get().notifications.map((n) => ({ ...n, read: true }));
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(updated));
    }
    set({ notifications: updated });
  },

  setActiveZoneSlug: (slug) => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(LAST_ZONE_STORAGE_KEY, slug);
    }
    set({
      activeZoneSlug: slug,
      lastConsultedZoneSlug: slug,
      welcomeSplashOpen: false,
    });
  },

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
}));

// Escucha reactiva en tiempo real del tema configurado en el navegador o dispositivo
if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
  try {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleSystemThemeChange = (e: MediaQueryListEvent) => {
      const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (!stored) {
        useAppStore.getState().setTheme(e.matches ? 'dark' : 'light', false);
      }
    };
    mediaQuery.addEventListener?.('change', handleSystemThemeChange);
  } catch {
    // Compatibilidad con navegadores antiguos
  }
}
