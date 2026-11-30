import { useMemo } from 'react';
import {
  BadgeCheck,
  Clock,
  Flame,
  RotateCcw,
  SlidersHorizontal,
  Truck,
} from 'lucide-react';
import {
  BUSINESS_CATEGORIES,
  getSectorLabel,
} from '@/domain/constants';
import { isBusinessOpenNow } from '@/domain/time-caracas';
import { useBusinesses, useRankedOffers } from '@/data/queries';
import { useAppStore } from '@/store/useAppStore';
import { Button } from '@/components/ui/Button';
import { BusinessCard } from './BusinessCard';
import { OfferCard } from './OfferCard';

export function HomePage() {
  const filters = useAppStore((s) => s.filters);
  const setFilter = useAppStore((s) => s.setFilter);
  const resetFilters = useAppStore((s) => s.resetFilters);

  const { data: rankedOffers = [], isLoading: loadingOffers } = useRankedOffers();
  const { data: businesses = [], isLoading: loadingBusinesses } = useBusinesses(false);

  const normalizedQuery = filters.query.trim().toLowerCase();

  const filteredOffers = useMemo(() => {
    return rankedOffers.filter((offer) => {
      if (filters.sector !== 'all' && offer.business.sector !== filters.sector) {
        return false;
      }
      if (filters.category !== 'all' && offer.business.category !== filters.category) {
        return false;
      }
      if (normalizedQuery) {
        const haystack = `${offer.title} ${offer.description} ${offer.business.name} ${offer.business.landmark_reference}`.toLowerCase();
        if (!haystack.includes(normalizedQuery)) return false;
      }
      return true;
    });
  }, [rankedOffers, filters.sector, filters.category, normalizedQuery]);

  const filteredBusinesses = useMemo(() => {
    return businesses.filter((biz) => {
      if (filters.sector !== 'all' && biz.sector !== filters.sector) return false;
      if (filters.category !== 'all' && biz.category !== filters.category) return false;
      if (
        filters.paymentMethod !== 'all' &&
        !biz.payment_methods.includes(filters.paymentMethod)
      ) {
        return false;
      }
      if (filters.onlyOpenNow && !isBusinessOpenNow(biz.schedule)) return false;
      if (filters.onlyVerified && !biz.is_verified) return false;
      if (filters.onlyDelivery && !biz.has_delivery) return false;
      if (normalizedQuery) {
        const servicesText = biz.services.map((s) => s.title).join(' ');
        const haystack =
          `${biz.name} ${biz.tagline} ${biz.description} ${biz.landmark_reference} ${servicesText}`.toLowerCase();
        if (!haystack.includes(normalizedQuery)) return false;
      }
      return true;
    });
  }, [businesses, filters, normalizedQuery]);

  const hasActiveFilters =
    filters.query !== '' ||
    filters.sector !== 'all' ||
    filters.category !== 'all' ||
    filters.paymentMethod !== 'all' ||
    filters.onlyOpenNow ||
    filters.onlyVerified ||
    filters.onlyDelivery;

  return (
    <div className="w-full max-w-full min-w-0 space-y-8">
      {/* Sección 1: Barra de Categorías en Carrusel Móvil + Filtros Rápidos */}
      <section aria-label="Filtros por categoría y pagos" className="w-full max-w-full min-w-0 space-y-3">
        {/* Carrusel horizontal de Categorías en móvil / Flex-wrap en escritorio */}
        <div className="no-scrollbar flex w-full max-w-full min-w-0 items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap">
          <button
            type="button"
            onClick={() => setFilter('category', 'all')}
            className={`urban-btn h-10 shrink-0 cursor-pointer rounded-full px-4 text-xs font-extrabold transition-colors ${
              filters.category === 'all'
                ? 'bg-asphalt text-asphalt-foreground'
                : 'bg-card text-foreground hover:bg-muted'
            }`}
          >
            <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-primary" />
            Todos
          </button>

          {BUSINESS_CATEGORIES.map((cat) => {
            const active = filters.category === cat.value;
            return (
              <button
                key={cat.value}
                type="button"
                onClick={() => setFilter('category', cat.value)}
                className={`urban-btn h-10 shrink-0 cursor-pointer rounded-full px-4 text-xs font-bold transition-colors ${
                  active
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-card text-foreground hover:bg-muted'
                }`}
              >
                {cat.shortLabel}
              </button>
            );
          })}
        </div>

        {/* Filtros rápidos locales */}
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border-2 border-border bg-card/85 p-3">
          <span className="inline-flex items-center gap-1.5 pr-1 text-xs font-extrabold text-muted-foreground uppercase">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Filtros rápidos:
          </span>

          <button
            type="button"
            onClick={() => setFilter('onlyOpenNow', !filters.onlyOpenNow)}
            className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-xs font-bold transition-colors ${
              filters.onlyOpenNow
                ? 'border-border bg-success text-success-foreground'
                : 'border-border-subtle bg-muted text-foreground hover:border-border'
            }`}
          >
            <Clock className="h-3.5 w-3.5" />
            Abierto ahora (VE)
          </button>

          <button
            type="button"
            onClick={() =>
              setFilter(
                'paymentMethod',
                filters.paymentMethod === 'cashea' ? 'all' : 'cashea',
              )
            }
            className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-xs font-bold transition-colors ${
              filters.paymentMethod === 'cashea'
                ? 'border-border bg-primary text-primary-foreground'
                : 'border-border-subtle bg-muted text-foreground hover:border-border'
            }`}
          >
            Acepta Cashea
          </button>

          <button
            type="button"
            onClick={() =>
              setFilter(
                'paymentMethod',
                filters.paymentMethod === 'pago-movil' ? 'all' : 'pago-movil',
              )
            }
            className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-xs font-bold transition-colors ${
              filters.paymentMethod === 'pago-movil'
                ? 'border-border bg-primary text-primary-foreground'
                : 'border-border-subtle bg-muted text-foreground hover:border-border'
            }`}
          >
            Pago Móvil
          </button>

          <button
            type="button"
            onClick={() => setFilter('onlyDelivery', !filters.onlyDelivery)}
            className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-xs font-bold transition-colors ${
              filters.onlyDelivery
                ? 'border-border bg-asphalt text-asphalt-foreground'
                : 'border-border-subtle bg-muted text-foreground hover:border-border'
            }`}
          >
            <Truck className="h-3.5 w-3.5" />
            Con Delivery
          </button>

          <button
            type="button"
            onClick={() => setFilter('onlyVerified', !filters.onlyVerified)}
            className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-xs font-bold transition-colors ${
              filters.onlyVerified
                ? 'border-border bg-success text-success-foreground'
                : 'border-border-subtle bg-muted text-foreground hover:border-border'
            }`}
          >
            <BadgeCheck className="h-3.5 w-3.5" />
            Solo verificados
          </button>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="ml-auto inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg px-2.5 text-xs font-bold text-accent-flash hover:bg-accent-flash/10"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Limpiar filtros
            </button>
          )}
        </div>
      </section>

      {/* Sección 2: OFERTAS CALIENTES HOY (Prioridad Boost > VIP > Comercio > Free) */}
      <section aria-labelledby="offers-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <h2
                id="offers-heading"
                className="font-display text-3xl font-black tracking-tight text-foreground uppercase sm:text-4xl"
              >
                Ofertas Calientes Hoy
              </h2>
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border-2 border-border bg-accent-flash text-accent-flash-foreground">
                <Flame className="h-5 w-5" />
              </span>
            </div>
            <p className="text-xs font-medium text-muted-foreground sm:text-sm">
              Promociones reales en Catia ordenadas por prioridad VIP y Flash · Saca tu código o chatea directo.
            </p>
          </div>

          {filters.sector !== 'all' && (
            <span className="rounded-lg border border-border bg-card px-2.5 py-1 text-xs font-bold text-foreground">
              Zona: {getSectorLabel(filters.sector)}
            </span>
          )}
        </div>

        {loadingOffers ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="urban-card h-72 animate-pulse rounded-2xl bg-card/70"
              />
            ))}
          </div>
        ) : filteredOffers.length === 0 ? (
          <div className="urban-card-sm rounded-2xl p-5 text-center text-sm text-muted-foreground">
            No hay ofertas activas con los filtros actuales.{' '}
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="cursor-pointer font-bold text-primary underline"
              >
                Ver todas las ofertas de Catia
              </button>
            )}
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredOffers.slice(0, 6).map((offer) => (
              <OfferCard key={offer.id} offer={offer} />
            ))}
          </div>
        )}
      </section>

      {/* Sección 3: COMERCIOS Y TALLERES VERIFICADOS */}
      <section aria-labelledby="businesses-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2
              id="businesses-heading"
              className="font-display text-3xl font-black tracking-tight text-foreground uppercase sm:text-4xl"
            >
              Comercios y Talleres Verificados
            </h2>
            <p className="text-xs font-medium text-muted-foreground sm:text-sm">
              Mostrando <strong className="text-foreground">{filteredBusinesses.length}</strong>{' '}
              locales y talleres de Catia listos para atenderte directo.
            </p>
          </div>
        </div>

        {loadingBusinesses ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="urban-card h-72 animate-pulse rounded-2xl bg-card/70"
              />
            ))}
          </div>
        ) : filteredBusinesses.length === 0 ? (
          <div className="urban-card rounded-2xl p-8 text-center">
            <p className="font-display text-2xl font-extrabold uppercase text-foreground">
              No conseguimos locales con ese filtro
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Prueba buscando otro oficio, cambia el sector de Catia o limpia los filtros activos.
            </p>
            <Button variant="primary" className="mt-4" onClick={resetFilters}>
              Ver todo Catia
            </Button>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredBusinesses.map((biz) => (
              <BusinessCard key={biz.id} business={biz} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
