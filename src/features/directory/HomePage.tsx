import { useEffect, useMemo, useRef, useState } from 'react';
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
  DEFAULT_ZONES,
  getSectorLabel,
} from '@/domain/constants';
import { isBusinessOpenNow } from '@/domain/time-caracas';
import { useBusinesses, useRankedOffers, useResolvedZone } from '@/data/queries';
import { useAppStore } from '@/store/useAppStore';
import { Button } from '@/components/ui/Button';
import { SectionPagination } from '@/components/ui/SectionPagination';
import { BusinessCard } from './BusinessCard';
import { CompactBusinessCard } from './CompactBusinessCard';
import { OfferCard } from './OfferCard';

const OFFERS_PAGE_SIZE = 10;
const VERIFIED_PAGE_SIZE = 20;
const COMMUNITY_PAGE_SIZE = 50;

export function HomePage() {
  const filters = useAppStore((s) => s.filters);
  const setFilter = useAppStore((s) => s.setFilter);
  const resetFilters = useAppStore((s) => s.resetFilters);
  const activeZoneSlug = useAppStore((s) => s.activeZoneSlug);
  const theme = useAppStore((s) => s.theme);

  const { data: activeZone = DEFAULT_ZONES[0]! } = useResolvedZone(activeZoneSlug);
  const { data: rankedOffers = [], isLoading: loadingOffers } = useRankedOffers();
  const { data: businesses = [], isLoading: loadingBusinesses } = useBusinesses(
    false,
    activeZone.id,
  );

  const offersSectionRef = useRef<HTMLElement>(null);
  const verifiedSectionRef = useRef<HTMLElement>(null);
  const communitySectionRef = useRef<HTMLElement>(null);

  const [offersPage, setOffersPage] = useState(1);
  const [verifiedPage, setVerifiedPage] = useState(1);
  const [communityPage, setCommunityPage] = useState(1);

  // Al cambiar filtros o zona, resetear a página 1
  useEffect(() => {
    setOffersPage(1);
    setVerifiedPage(1);
    setCommunityPage(1);
  }, [filters, activeZone.id]);

  const handleOffersPageChange = (page: number) => {
    setOffersPage(page);
    window.setTimeout(() => {
      offersSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 40);
  };

  const handleVerifiedPageChange = (page: number) => {
    setVerifiedPage(page);
    window.setTimeout(() => {
      verifiedSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 40);
  };

  const handleCommunityPageChange = (page: number) => {
    setCommunityPage(page);
    window.setTimeout(() => {
      communitySectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 40);
  };

  const activeZoneLogoUrl = activeZone?.logo_url
    ? theme === 'dark'
      ? activeZone.logo_url.replace('-light.svg', '-dark.svg')
      : activeZone.logo_url.replace('-dark.svg', '-light.svg')
    : undefined;

  const normalizedQuery = filters.query.trim().toLowerCase();

  const filteredOffers = useMemo(() => {
    return rankedOffers.filter((offer) => {
      if ((offer.business.zone_id ?? 'zone-catia') !== activeZone.id) {
        return false;
      }
      if (filters.sector !== 'all' && offer.business.sector !== filters.sector) {
        return false;
      }
      if (filters.category !== 'all' && offer.business.category !== filters.category) {
        return false;
      }
      if (normalizedQuery) {
        const servicesText = (offer.business.services ?? [])
          .map((s) => `${s.title} ${s.description ?? ''}`)
          .join(' ');
        const tagsText = (offer.business.tags ?? []).join(' ');
        const haystack =
          `${offer.title} ${offer.description} ${offer.business.name} ${offer.business.landmark_reference} ${servicesText} ${tagsText}`.toLowerCase();
        if (!haystack.includes(normalizedQuery)) return false;
      }
      return true;
    });
  }, [rankedOffers, activeZone.id, filters.sector, filters.category, normalizedQuery]);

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
        const servicesText = biz.services
          .map((s) => `${s.title} ${s.description ?? ''}`)
          .join(' ');
        const tagsText = (biz.tags ?? []).join(' ');
        const haystack =
          `${biz.name} ${biz.tagline} ${biz.description} ${biz.landmark_reference} ${servicesText} ${tagsText}`.toLowerCase();
        if (!haystack.includes(normalizedQuery)) return false;
      }
      return true;
    });
  }, [businesses, filters, normalizedQuery]);

  const verifiedBusinesses = useMemo(
    () => filteredBusinesses.filter((b) => b.is_verified),
    [filteredBusinesses],
  );
  const unverifiedBusinesses = useMemo(
    () => filteredBusinesses.filter((b) => !b.is_verified),
    [filteredBusinesses],
  );

  // Paginación: Ofertas Calientes (10 por página)
  const totalOffersPages = Math.max(1, Math.ceil(filteredOffers.length / OFFERS_PAGE_SIZE));
  const safeOffersPage = Math.min(offersPage, totalOffersPages);
  const visibleOffers = useMemo(() => {
    const start = (safeOffersPage - 1) * OFFERS_PAGE_SIZE;
    return filteredOffers.slice(start, start + OFFERS_PAGE_SIZE);
  }, [filteredOffers, safeOffersPage]);

  // Paginación: Comercios Verificados (20 por página)
  const totalVerifiedPages = Math.max(1, Math.ceil(verifiedBusinesses.length / VERIFIED_PAGE_SIZE));
  const safeVerifiedPage = Math.min(verifiedPage, totalVerifiedPages);
  const visibleVerified = useMemo(() => {
    const start = (safeVerifiedPage - 1) * VERIFIED_PAGE_SIZE;
    return verifiedBusinesses.slice(start, start + VERIFIED_PAGE_SIZE);
  }, [verifiedBusinesses, safeVerifiedPage]);

  // Paginación: Directorio Comunitario (50 por página)
  const totalCommunityPages = Math.max(
    1,
    Math.ceil(unverifiedBusinesses.length / COMMUNITY_PAGE_SIZE),
  );
  const safeCommunityPage = Math.min(communityPage, totalCommunityPages);
  const visibleCommunity = useMemo(() => {
    const start = (safeCommunityPage - 1) * COMMUNITY_PAGE_SIZE;
    return unverifiedBusinesses.slice(start, start + COMMUNITY_PAGE_SIZE);
  }, [unverifiedBusinesses, safeCommunityPage]);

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

      {/* Sección 2: OFERTAS CALIENTES HOY (Paginación de 10 en 10) */}
      <section ref={offersSectionRef} aria-labelledby="offers-heading" className="space-y-4 scroll-mt-20">
        <div className="flex flex-wrap items-center justify-between gap-3">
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
              Promociones reales en {activeZone.short_name} ordenadas por prioridad VIP y Flash · Chatea directo o canjea.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {filters.sector !== 'all' && (
              <span className="hidden sm:inline-flex rounded-lg border border-border bg-card px-2.5 py-1 text-xs font-bold text-foreground">
                Zona: {getSectorLabel(filters.sector)}
              </span>
            )}
            {totalOffersPages > 1 && (
              <SectionPagination
                currentPage={safeOffersPage}
                totalPages={totalOffersPages}
                onPageChange={handleOffersPageChange}
                variant="header"
              />
            )}
          </div>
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
                Ver todas las ofertas de {activeZone.short_name}
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {visibleOffers.map((offer) => (
                <OfferCard key={offer.id} offer={offer} />
              ))}
            </div>

            {/* Paginación al Pie a la Derecha */}
            {totalOffersPages > 1 && (
              <div className="flex flex-wrap items-center justify-between border-t border-border-subtle pt-3 text-xs gap-2">
                <span className="font-semibold text-muted-foreground">
                  {filteredOffers.length} ofertas · Página {safeOffersPage} de {totalOffersPages}
                </span>
                <SectionPagination
                  currentPage={safeOffersPage}
                  totalPages={totalOffersPages}
                  onPageChange={handleOffersPageChange}
                  variant="footer"
                />
              </div>
            )}
          </div>
        )}
      </section>

      {/* Sección 3: COMERCIOS Y TALLERES VERIFICADOS (Paginación de 20 en 20) */}
      <section ref={verifiedSectionRef} aria-labelledby="businesses-heading" className="space-y-4 scroll-mt-20">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2
              id="businesses-heading"
              className="font-display text-3xl font-black tracking-tight text-foreground uppercase sm:text-4xl"
            >
              Comercios y Talleres Verificados
            </h2>
            <p className="text-xs font-medium text-muted-foreground sm:text-sm">
              Mostrando <strong className="text-foreground">{visibleVerified.length}</strong> de{' '}
              <strong className="text-foreground">{verifiedBusinesses.length}</strong>{' '}
              locales verificados en {activeZone.short_name}.
            </p>
          </div>

          {totalVerifiedPages > 1 && (
            <SectionPagination
              currentPage={safeVerifiedPage}
              totalPages={totalVerifiedPages}
              onPageChange={handleVerifiedPageChange}
              variant="header"
            />
          )}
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
        ) : verifiedBusinesses.length === 0 && unverifiedBusinesses.length === 0 ? (
          <div className="urban-card rounded-2xl p-8 text-center">
            <p className="font-display text-2xl font-extrabold uppercase text-foreground">
              No conseguimos locales con ese filtro
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Prueba buscando otro producto, servicio o limpia los filtros activos.
            </p>
            <Button variant="primary" className="mt-4" onClick={resetFilters}>
              Ver todo {activeZone.short_name}
            </Button>
          </div>
        ) : verifiedBusinesses.length === 0 ? (
          <div className="urban-card-sm rounded-2xl p-5 text-center text-sm text-muted-foreground">
            No hay locales verificados con ese filtro, revisa el Directorio Comunitario abajo.
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {visibleVerified.map((biz) => (
                <BusinessCard key={biz.id} business={biz} />
              ))}
            </div>

            {/* Paginación al Pie a la Derecha */}
            {totalVerifiedPages > 1 && (
              <div className="flex flex-wrap items-center justify-between border-t border-border-subtle pt-3 text-xs gap-2">
                <span className="font-semibold text-muted-foreground">
                  {verifiedBusinesses.length} comercios verificados · Página {safeVerifiedPage} de {totalVerifiedPages}
                </span>
                <SectionPagination
                  currentPage={safeVerifiedPage}
                  totalPages={totalVerifiedPages}
                  onPageChange={handleVerifiedPageChange}
                  variant="footer"
                />
              </div>
            )}
          </div>
        )}
      </section>

      {/* Sección 4: DIRECTORIO COMUNITARIO (COMERCIOS ESTÁNDAR / GRATIS — Paginación de 50 en 50) */}
      {!filters.onlyVerified && unverifiedBusinesses.length > 0 && (
        <section ref={communitySectionRef} aria-labelledby="community-heading" className="space-y-4 scroll-mt-20">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h2
                  id="community-heading"
                  className="font-display text-2xl font-black tracking-tight text-foreground uppercase sm:text-3xl"
                >
                  Directorio Comunitario ({activeZone.short_name})
                </h2>
                <span className="inline-flex h-7 items-center rounded-md border border-border-subtle bg-muted/70 px-2 font-mono text-[10px] font-black uppercase text-muted-foreground">
                  Estándar
                </span>
              </div>
              <p className="text-xs text-muted-foreground sm:text-sm">
                Comercios y oficios registrados de la comunidad · Fichas de contacto telefónico directo.
              </p>
            </div>

            {totalCommunityPages > 1 && (
              <SectionPagination
                currentPage={safeCommunityPage}
                totalPages={totalCommunityPages}
                onPageChange={handleCommunityPageChange}
                variant="header"
              />
            )}
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {visibleCommunity.map((biz) => (
                <CompactBusinessCard
                  key={biz.id}
                  business={biz}
                  zoneLogoUrl={activeZoneLogoUrl}
                />
              ))}
            </div>

            {/* Paginación al Pie a la Derecha */}
            {totalCommunityPages > 1 && (
              <div className="flex flex-wrap items-center justify-between border-t border-border-subtle pt-3 text-xs gap-2">
                <span className="font-semibold text-muted-foreground">
                  {unverifiedBusinesses.length} locales comunitarios · Página {safeCommunityPage} de {totalCommunityPages}
                </span>
                <SectionPagination
                  currentPage={safeCommunityPage}
                  totalPages={totalCommunityPages}
                  onPageChange={handleCommunityPageChange}
                  variant="footer"
                />
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
