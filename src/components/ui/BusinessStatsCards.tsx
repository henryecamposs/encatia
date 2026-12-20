import { Flame, Eye, MessageCircle, Phone, ThumbsUp } from 'lucide-react';
import type { BusinessMetricsSummary } from '@/domain/types';

interface BusinessStatsCardsProps {
  metrics?: BusinessMetricsSummary | null;
  isLoading?: boolean;
  likesCount?: number;
  compact?: boolean;
}

export function BusinessStatsCards({
  metrics,
  isLoading = false,
  likesCount,
  compact = false,
}: BusinessStatsCardsProps) {
  const kpis = [
    {
      label: compact ? 'Vistas (30d)' : 'Vistas a tu ficha (30d)',
      value: metrics?.profile_views ?? 0,
      icon: Eye,
      accent: 'text-foreground',
    },
    {
      label: compact ? 'Códigos descubiertos' : 'Códigos descubiertos (Leads)',
      value: metrics?.coupon_leads ?? 0,
      icon: Flame,
      accent: 'text-accent-flash',
    },
    {
      label: compact ? 'Clics a WhatsApp' : 'Clics a tu WhatsApp',
      value: metrics?.whatsapp_clicks ?? 0,
      icon: Phone,
      accent: 'text-success',
    },
    {
      label: 'Chats iniciados',
      value: metrics?.chats_started ?? 0,
      icon: MessageCircle,
      accent: 'text-primary',
    },
  ];

  if (typeof likesCount === 'number' && compact) {
    kpis.push({
      label: 'Me gusta',
      value: likesCount,
      icon: ThumbsUp,
      accent: 'text-primary',
    });
  }

  return (
    <div
      className={
        compact
          ? 'grid grid-cols-2 gap-2'
          : 'grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4'
      }
    >
      {kpis.map((kpi) => {
        const Icon = kpi.icon;
        return (
          <div
            key={kpi.label}
            className={
              compact
                ? 'rounded-xl border border-border-subtle bg-background-elevated p-2.5'
                : 'urban-card rounded-2xl p-4'
            }
          >
            <div className="flex items-start justify-between gap-1.5">
              <span
                className={`font-bold text-muted-foreground ${
                  compact ? 'text-[11px] leading-tight' : 'text-xs'
                }`}
              >
                {kpi.label}
              </span>
              <Icon className={`${compact ? 'h-3.5 w-3.5' : 'h-4 w-4'} shrink-0 ${kpi.accent}`} />
            </div>
            <p
              className={`font-mono font-extrabold text-foreground ${
                compact ? 'mt-1 text-lg' : 'mt-2 text-3xl'
              }`}
            >
              {isLoading ? '—' : kpi.value}
            </p>
          </div>
        );
      })}
    </div>
  );
}
