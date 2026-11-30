import { create } from 'zustand';
import type { BusinessCategory, CatiaSector, PaymentMethod, UserRole } from '@/domain/types';

export type ThemeMode = 'light' | 'dark';

export interface ChatTarget {
  businessId: string;
  offerId?: string | null;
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

interface AppState {
  theme: ThemeMode;
  demoRole: UserRole;
  adminAuthenticated: boolean;
  merchantSession: MerchantSession | null;
  chatTarget: ChatTarget | null;
  aiposModalOpen: boolean;
  aiposPreselectedBusinessId: string | null;
  filters: DirectoryFilters;
  visitorIdentity: {
    token: string;
    name: string;
    phone: string;
  };
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setDemoRole: (role: UserRole) => void;
  setAdminAuthenticated: (ok: boolean) => void;
  setMerchantSession: (session: MerchantSession | null) => void;
  openChat: (target: ChatTarget) => void;
  closeChat: () => void;
  openAiposModal: (businessId?: string | null) => void;
  closeAiposModal: () => void;
  setFilter: <K extends keyof DirectoryFilters>(key: K, value: DirectoryFilters[K]) => void;
  resetFilters: () => void;
  setVisitorIdentity: (name: string, phone: string) => void;
}

const THEME_STORAGE_KEY = 'encatia_theme_v1';
const VISITOR_STORAGE_KEY = 'encatia_visitor_v1';
const MERCHANT_SESSION_KEY = 'encatia_merchant_session_v1';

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

function readInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
  const resolved: ThemeMode = stored === 'dark' ? 'dark' : 'light';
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

export const useAppStore = create<AppState>((set, get) => ({
  theme: readInitialTheme(),
  demoRole: 'visitor',
  adminAuthenticated: false,
  merchantSession: readInitialMerchantSession(),
  chatTarget: null,
  aiposModalOpen: false,
  aiposPreselectedBusinessId: null,
  filters: { ...DEFAULT_FILTERS },
  visitorIdentity: readInitialVisitor(),

  setTheme: (theme) => {
    applyThemeToDom(theme);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    }
    set({ theme });
  },

  toggleTheme: () => {
    const next: ThemeMode = get().theme === 'light' ? 'dark' : 'light';
    get().setTheme(next);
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

  openChat: (chatTarget) => set({ chatTarget }),
  closeChat: () => set({ chatTarget: null }),

  openAiposModal: (businessId = null) =>
    set({ aiposModalOpen: true, aiposPreselectedBusinessId: businessId }),
  closeAiposModal: () => set({ aiposModalOpen: false, aiposPreselectedBusinessId: null }),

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
}));
