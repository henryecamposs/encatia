// Fecha y hora: 2026-12-20 21:52:00-04:00 (America/Caracas)
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BadgeCheck,
  Crown,
  Flame,
  Heart,
  Inbox,
  Layers,
  Map as MapIcon,
  MapPin,
  MessageCircle,
  PauseCircle,
  Receipt,
  RefreshCw,
  Store,
} from 'lucide-react';
import { getSupabaseClient } from '@/data/supabase-client';
import type { Business, GeoBlock, GeoSector, Offer, ZoneConfig } from '@/domain/types';

interface AdminDashboardAnalytics {
  businesses_total: number;
  businesses_verified: number;
  businesses_vip: number;
  businesses_paused: number;
  businesses_aipos: number;
  total_likes: number;
  zones_total: number;
  sectors_total: number;
  blocks_total: number;
  offers_active: number;
  internal_messages_total: number;
  whatsapp_sent_total: number;
  aipos_leads_total: number;
  recent_businesses: Array<{
    id: string;
    name: string;
    slug: string;
    sector: string;
    plan: string;
    status: string;
    is_verified: boolean;
    created_at: string;
  }>;
}

interface AdminDashboardPanelProps {
  businesses: Business[];
  offers: Offer[];
  zones: ZoneConfig[];
  sectors: GeoSector[];
  blocks: GeoBlock[];
}

export function AdminDashboardPanel({
  businesses,
  offers,
  zones,
  sectors,
  blocks,
}: AdminDashboardPanelProps) {
  const [rpcData, setRpcData] = useState<AdminDashboardAnalytics | null>(null);
  const [loading, setLoading] = useState(false);

  const loadAnalytics = async () => {
    const sb = getSupabaseClient();
    if (!sb) return;
    setLoading(true);
    try {
      const { data, error } = await sb.rpc('get_admin_dashboard_analytics');
      if (!error && data && typeof data === 'object') {
        setRpcData(data as AdminDashboardAnalytics);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAnalytics();
  }, []);

  const fallback: AdminDashboardAnalytics = {
    businesses_total: businesses.length,
    businesses_verified: businesses.filter((b) => b.is_verified).length,
    businesses_vip: businesses.filter((b) => b.plan === 'vip').length,
    businesses_paused: businesses.filter((b) => b.status === 'paused').length,
    businesses_aipos: businesses.filter((b) => b.has_aipos_express).length,
    total_likes: businesses.reduce((acc, b) => acc + (b.likes_count ?? 0), 0),
    zones_total: zones.length,
    sectors_total: sectors.length,
    blocks_total: blocks.length,
    offers_active: offers.filter((o) => o.is_active && o.moderation_status === 'approved').length,
    internal_messages_total: 0,
    whatsapp_sent_total: 0,
    aipos_leads_total: 0,
    recent_businesses: [...businesses]
      .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
      .slice(0, 8)
      .map((b) => ({
        id: b.id,
        name: b.name,
        slug: b.slug,
        sector: b.sector,
        plan: b.plan,
        status: b.status,
        is_verified: b.is_verified,
        created_at: b.created_at,
      })),
  };

  const stats = rpcData ?? fallback;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-extrabold text-foreground">
            Dashboard Analítico
          </h2>
          <p className="text-xs font-medium text-muted-foreground">
            Resumen general de comercios, cobertura geográfica, interacción y mensajería.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadAnalytics()}
          disabled={loading}
          className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-border bg-card px-3 text-xs font-extrabold text-foreground hover:border-primary/40 hover:text-primary disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Actualizar
        </button>
      </div>

      {/* Categoría 1: Comercios */}
      <section className="space-y-2.5">
        <h3 className="text-xs font-extrabold tracking-wider text-muted-foreground uppercase">
          Comercios
        </h3>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <div className="rounded-2xl border border-border bg-card p-3.5 shadow-[var(--shadow-card)]">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-[11px] font-bold">Total</span>
              <Store className="h-4 w-4 text-primary" />
            </div>
            <p className="font-display mt-1.5 text-2xl font-extrabold text-foreground tabular-nums">
              {stats.businesses_total}
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-3.5 shadow-[var(--shadow-card)]">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-[11px] font-bold">Verificados</span>
              <BadgeCheck className="h-4 w-4 text-blue" />
            </div>
            <p className="font-display mt-1.5 text-2xl font-extrabold text-foreground tabular-nums">
              {stats.businesses_verified}
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-3.5 shadow-[var(--shadow-card)]">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-[11px] font-bold">VIP</span>
              <Crown className="h-4 w-4 text-warning" />
            </div>
            <p className="font-display mt-1.5 text-2xl font-extrabold text-foreground tabular-nums">
              {stats.businesses_vip}
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-3.5 shadow-[var(--shadow-card)]">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-[11px] font-bold">Pausados</span>
              <PauseCircle className="h-4 w-4 text-muted-foreground" />
            </div>
            <p className="font-display mt-1.5 text-2xl font-extrabold text-foreground tabular-nums">
              {stats.businesses_paused}
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-3.5 shadow-[var(--shadow-card)]">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-[11px] font-bold">AIPOS Express</span>
              <Receipt className="h-4 w-4 text-brand-strong" />
            </div>
            <p className="font-display mt-1.5 text-2xl font-extrabold text-foreground tabular-nums">
              {stats.businesses_aipos}
            </p>
          </div>
        </div>
      </section>

      {/* Categoría 2: Zonas */}
      <section className="space-y-2.5">
        <h3 className="text-xs font-extrabold tracking-wider text-muted-foreground uppercase">
          Zonas y Cobertura
        </h3>
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-2xl border border-border bg-card p-3.5 shadow-[var(--shadow-card)]">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-[11px] font-bold">Zonas</span>
              <MapIcon className="h-4 w-4 text-primary" />
            </div>
            <p className="font-display mt-1.5 text-2xl font-extrabold text-foreground tabular-nums">
              {stats.zones_total}
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-3.5 shadow-[var(--shadow-card)]">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-[11px] font-bold">Sectores</span>
              <MapPin className="h-4 w-4 text-success" />
            </div>
            <p className="font-display mt-1.5 text-2xl font-extrabold text-foreground tabular-nums">
              {stats.sectors_total}
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-3.5 shadow-[var(--shadow-card)]">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-[11px] font-bold">Cuadras</span>
              <Layers className="h-4 w-4 text-blue" />
            </div>
            <p className="font-display mt-1.5 text-2xl font-extrabold text-foreground tabular-nums">
              {stats.blocks_total}
            </p>
          </div>
        </div>
      </section>

      {/* Categoría 3: Interacción y Mensajería */}
      <section className="space-y-2.5">
        <h3 className="text-xs font-extrabold tracking-wider text-muted-foreground uppercase">
          Interacción y Mensajería
        </h3>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-border bg-card p-3.5 shadow-[var(--shadow-card)]">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-[11px] font-bold">Me gustas</span>
              <Heart className="h-4 w-4 text-accent-flash" />
            </div>
            <p className="font-display mt-1.5 text-2xl font-extrabold text-foreground tabular-nums">
              {stats.total_likes}
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-3.5 shadow-[var(--shadow-card)]">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-[11px] font-bold">Mensajes internos</span>
              <Inbox className="h-4 w-4 text-primary" />
            </div>
            <p className="font-display mt-1.5 text-2xl font-extrabold text-foreground tabular-nums">
              {stats.internal_messages_total}
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-3.5 shadow-[var(--shadow-card)]">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-[11px] font-bold">Enviados WhatsApp</span>
              <MessageCircle className="h-4 w-4 text-success" />
            </div>
            <p className="font-display mt-1.5 text-2xl font-extrabold text-foreground tabular-nums">
              {stats.whatsapp_sent_total}
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-3.5 shadow-[var(--shadow-card)]">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-[11px] font-bold">Ofertas activas</span>
              <Flame className="h-4 w-4 text-accent-flash" />
            </div>
            <p className="font-display mt-1.5 text-2xl font-extrabold text-foreground tabular-nums">
              {stats.offers_active}
            </p>
          </div>
        </div>
      </section>

      {/* Lista de recientes */}
      <section className="space-y-2.5">
        <h3 className="text-xs font-extrabold tracking-wider text-muted-foreground uppercase">
          Lista de recientes
        </h3>
        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--shadow-card)]">
          <div className="divide-y divide-border-subtle">
            {stats.recent_businesses.map((biz) => (
              <div
                key={biz.id}
                className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <Link
                    to={`/comercio/${biz.slug}`}
                    className="font-extrabold text-foreground hover:text-primary"
                  >
                    {biz.name}
                  </Link>
                  <p className="text-[11px] text-muted-foreground">
                    {biz.sector} · {biz.plan.toUpperCase()}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  {biz.is_verified && (
                    <span className="rounded-full bg-blue-tint px-2 py-0.5 text-[10px] font-extrabold text-blue">
                      Verificado
                    </span>
                  )}
                  <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-bold text-foreground">
                    {biz.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
