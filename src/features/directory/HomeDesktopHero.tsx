// Fecha y hora: 2026-12-20 10:12:00-04:00 (America/Caracas)
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  Heart,
  Megaphone,
  MessageCircle,
  Mic,
  Navigation,
  Search,
  Star,
  Store,
  Ticket,
  X,
} from 'lucide-react';
import { getCategoryShortLabel } from '@/domain/constants';
import { formatOfferPriceDisplay, offerHasNoInitial } from '@/domain/semantic-search';
import { isBusinessOpenNow } from '@/domain/time-caracas';
import type { PublicidadAd, RankedOffer } from '@/domain/types';
import { isGenericCategoryFallbackUrl } from '@/components/ui/SmartBusinessImage';

interface HomeDesktopHeroProps {
  zoneShortName: string;
  stateName: string;
  query: string;
  onQueryChange: (val: string) => void;
  onSubmitSearch: () => void;
  onClearSearch: () => void;
  onVoiceSearch: () => void;
  onPickPopular: (term: string) => void;
  nearMeActive: boolean;
  onToggleNearMe: () => void;
  offers: RankedOffer[];
  fallbackAd?: PublicidadAd;
  getDistance: (lat?: number, lng?: number) => string | undefined;
  favoriteOfferIds: string[];
  onToggleFeaturedFavorite: (offerId: string) => void;
  onOpenFeaturedChat: (businessId: string, offerId: string) => void;
}

const POPULAR_TERMS = ['Pollo asado', 'Barbería', 'Cashea', 'Panadería'];

export function HomeDesktopHero({
  zoneShortName,
  stateName,
  query,
  onQueryChange,
  onSubmitSearch,
  onClearSearch,
  onVoiceSearch,
  onPickPopular,
  nearMeActive,
  onToggleNearMe,
  offers,
  fallbackAd,
  getDistance,
  favoriteOfferIds,
  onToggleFeaturedFavorite,
  onOpenFeaturedChat,
}: HomeDesktopHeroProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const safeLen = offers.length;
  const currentIdx = safeLen > 0 ? activeIndex % safeLen : 0;
  const featuredOffer = safeLen > 0 ? offers[currentIdx] : undefined;

  useEffect(() => {
    if (safeLen <= 1 || isPaused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % safeLen);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [safeLen, isPaused]);

  const handlePrev = () => {
    if (safeLen <= 1) return;
    setActiveIndex((prev) => (prev - 1 + safeLen) % safeLen);
  };

  const handleNext = () => {
    if (safeLen <= 1) return;
    setActiveIndex((prev) => (prev + 1) % safeLen);
  };

  const heroImg = featuredOffer
    ? (featuredOffer.image_url || featuredOffer.business.cover_image_url || '').trim()
    : '';
  const hasHeroImg = Boolean(heroImg && !isGenericCategoryFallbackUrl(heroImg));
  const heroPrice = featuredOffer ? formatOfferPriceDisplay(featuredOffer) : null;
  const heroCombined = featuredOffer
    ? `${featuredOffer.badge_label} ${featuredOffer.price_label ?? ''} ${featuredOffer.description ?? ''}`
    : '';
  const heroBeforeMatch = heroCombined.match(/antes\s*\$?\s*(\d+(?:[.,]\d{1,2})?)/i);
  const heroOldPrice = heroBeforeMatch ? `$${heroBeforeMatch[1]!.replace(',', '.')}` : null;
  const heroPctMatch = heroCombined.match(/(\d{1,2})\s*%/);
  const heroSavings =
    heroPctMatch && featuredOffer && !featuredOffer.badge_label.includes('0%')
      ? `-${heroPctMatch[1]}%`
      : /2x1/i.test(heroCombined)
        ? '-50%'
        : null;
  const heroOpen = featuredOffer?.business.schedule
    ? isBusinessOpenNow(featuredOffer.business.schedule)
    : true;
  const heroCashea = featuredOffer?.business.payment_methods.includes('cashea') ?? false;
  const heroNoInit = featuredOffer ? offerHasNoInitial(featuredOffer) : false;
  const featuredDistance = featuredOffer
    ? getDistance(featuredOffer.business.latitude, featuredOffer.business.longitude)
    : undefined;
  const isFeaturedFavorite = featuredOffer
    ? favoriteOfferIds.includes(featuredOffer.id)
    : false;

  return (
    <section
      aria-label={`Descubrir ofertas en ${zoneShortName}`}
      className="relative hidden overflow-hidden bg-primary pt-3 pb-6 text-primary-foreground sm:block lg:pt-4 lg:pb-7"
    >
      {/* Halo decorativo suave arriba a la derecha */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-36 -right-28 h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.12),transparent_66%)]"
      />

      <div className="relative mx-auto grid max-w-[1220px] grid-cols-1 items-center gap-10 px-5 lg:grid-cols-[1.02fr_0.98fr] lg:gap-12">
        {/* Columna izquierda: copy + buscador héroe + populares + confianza */}
        <div>
          <span className="inline-flex h-[30px] items-center gap-2 rounded-full border border-white/25 bg-white/15 px-3 text-[10.5px] font-extrabold tracking-[0.07em] text-white uppercase backdrop-blur-xs">
            <i className="h-1.5 w-1.5 rounded-full bg-white shadow-[0_0_0_3px_rgba(255,255,255,0.22)]" />
            {zoneShortName} · {stateName}
          </span>

          <h1 className="font-display mt-4 text-[44px] leading-[1.01] font-extrabold tracking-[-0.038em] text-white xl:text-[54px]">
            Lo que buscas en {zoneShortName}, más cerca y{' '}
            <em className="text-black underline decoration-black/40 underline-offset-4 not-italic">
              más barato.
            </em>
          </h1>

          <p className="mt-4 max-w-[490px] text-[15px] leading-[1.55] font-medium text-white/90">
            <b className="font-bold text-white">
              Ofertas reales, comercios verificados y todo para decidir
            </b>{' '}
            antes de salir de casa. Encuentra comida, servicios y repuestos a pocas cuadras de donde
            estás.
          </p>

          {/* Buscador héroe (60px alto, 18px radio) */}
          <form
            id="buscador-encatia"
            onSubmit={(e) => {
              e.preventDefault();
              onSubmitSearch();
            }}
            className="mt-6 flex h-[60px] max-w-[590px] items-center gap-2 rounded-[18px] border border-border bg-card pr-2 pl-4 shadow-[0_2px_4px_rgba(16,24,40,0.04),0_14px_30px_rgba(16,24,40,0.08)] transition-all focus-within:border-brand focus-within:shadow-[0_0_0_4px_var(--focus-halo),0_14px_30px_rgba(16,24,40,0.08)]"
          >
            <Search className="h-5 w-5 shrink-0 text-muted-foreground" />
            <input
              id="hero-search-input"
              type="search"
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              aria-label={`Buscar comercios, ofertas o categorías en ${zoneShortName}`}
              placeholder={`¿Qué buscas en ${zoneShortName}?`}
              autoComplete="off"
              className="h-full min-w-0 flex-1 bg-transparent text-[14.5px] font-semibold text-foreground placeholder:text-muted-foreground focus:outline-none"
            />
            {query.length > 0 && (
              <button
                type="button"
                onClick={onClearSearch}
                aria-label="Limpiar búsqueda"
                className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-soft-2 text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onVoiceSearch}
              aria-label="Buscar por voz"
              title="Buscar por voz"
              className="flex h-[42px] w-[42px] shrink-0 cursor-pointer items-center justify-center rounded-[12px] bg-brand-soft text-brand-strong transition-opacity hover:opacity-85"
            >
              <Mic className="h-4 w-4" />
            </button>
            <button
              type="submit"
              className="inline-flex h-[44px] shrink-0 cursor-pointer items-center justify-center rounded-[13px] bg-primary px-5 text-[13.5px] font-extrabold text-primary-foreground shadow-[0_6px_14px_rgba(201,52,14,0.22)] transition-colors hover:bg-primary-hover"
            >
              Buscar
            </button>
          </form>

          {/* Populares + Cerca de mí */}
          <div className="mt-4 flex max-w-[590px] flex-wrap items-center gap-1.5">
            <span className="mr-0.5 text-[11px] font-bold text-muted-2">Populares:</span>
            {POPULAR_TERMS.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => onPickPopular(term)}
                className="inline-flex h-[31px] cursor-pointer items-center rounded-full border border-border bg-card px-3 text-[11px] font-bold text-ink-2 transition-colors hover:border-[var(--line-2)] hover:text-foreground"
              >
                {term}
              </button>
            ))}
            <button
              type="button"
              onClick={onToggleNearMe}
              aria-pressed={nearMeActive}
              className={`inline-flex h-[31px] cursor-pointer items-center gap-1.5 rounded-full border px-3 text-[11px] font-bold transition-colors ${nearMeActive
                ? 'border-foreground bg-foreground text-background shadow-[0_3px_8px_rgba(17,24,39,0.18)]'
                : 'border-foreground bg-foreground text-background shadow-[0_3px_8px_rgba(17,24,39,0.14)] hover:opacity-90'
                }`}
            >
              <Navigation className="h-3 w-3 text-[#FF8E6C]" />
              Cerca de mí
            </button>
          </div>

          {/* Fila de señales de confianza */}
          <div className="mt-5 flex flex-wrap items-center gap-3.5 text-xs font-bold text-white/90">
            <span className="inline-flex items-center gap-1.5 text-white">
              <i className="h-1.5 w-1.5 rounded-full bg-white shadow-[0_0_0_3px_rgba(255,255,255,0.22)]" />
              {safeLen} {safeLen === 1 ? 'oferta activa' : 'ofertas activas'} en {zoneShortName}
            </span>
            <span className="h-3.5 w-px bg-white/30" aria-hidden="true" />
            <span className="inline-flex items-center gap-1.5">
              <BadgeCheck className="h-4 w-4 text-white" />
              Comercios verificados
            </span>
            <span className="h-3.5 w-px bg-white/30" aria-hidden="true" />
            <span className="inline-flex items-center gap-1.5">
              <MessageCircle className="h-4 w-4 text-white" />
              Pregunta por WhatsApp
            </span>
          </div>
        </div>

        {/* Columna derecha: tarjeta grande con flechas laterales + carrusel 3 + peek de la 4ta, o publicidad si no hay ofertas */}
        {featuredOffer ? (
          <div
            className="relative hidden pl-3 lg:block"
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-2 right-2.5 h-[390px] w-[390px] rounded-full bg-gradient-to-br from-[#FFE7DB] via-[#FFF1EB] to-transparent dark:from-brand-soft/60 dark:to-transparent"
            />

            <div className="relative z-10 ml-auto w-full max-w-[490px]">
              {/* Flechas laterales sobre la oferta vista */}
              {safeLen > 1 && (
                <>
                  <button
                    type="button"
                    onClick={handlePrev}
                    aria-label="Oferta anterior"
                    className="absolute top-1/2 -left-4 z-30 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-border bg-card text-ink-2 shadow-[var(--shadow-pop)] transition-colors hover:border-primary hover:text-primary"
                  >
                    <ChevronLeft className="h-4.5 w-4.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    aria-label="Siguiente oferta"
                    className="absolute top-1/2 -right-4 z-30 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-border bg-card text-ink-2 shadow-[var(--shadow-pop)] transition-colors hover:border-primary hover:text-primary"
                  >
                    <ChevronRight className="h-4.5 w-4.5" />
                  </button>
                </>
              )}

              <article
                key={`hero-card-${featuredOffer.id}`}
                className="relative overflow-hidden rounded-[22px] border border-border bg-card shadow-[0_16px_40px_rgba(16,24,40,0.12),0_3px_10px_rgba(16,24,40,0.05)] transition-all duration-300"
              >
                <div className="relative h-[190px] overflow-hidden bg-soft-2">
                  <Link to={`/comercio/${featuredOffer.business.slug}`} className="block h-full w-full">
                    {hasHeroImg ? (
                      <img
                        src={heroImg}
                        alt={featuredOffer.title}
                        width={470}
                        height={212}
                        fetchPriority="high"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-brand-soft">
                        <span className="font-display text-6xl font-extrabold text-brand-strong">
                          {featuredOffer.business.name.slice(0, 1).toUpperCase()}
                        </span>
                      </div>
                    )}
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/16 via-transparent to-black/12" />
                  </Link>

                  <span className="absolute top-3.5 left-3.5 z-10 inline-flex h-[27px] items-center gap-1 rounded-[8px] bg-accent-flash px-2.5 text-[10px] font-extrabold text-white shadow-[0_4px_10px_rgba(217,4,41,0.22)]">
                    <Ticket className="h-3 w-3" />
                    Oferta hoy
                  </span>

                  <button
                    type="button"
                    onClick={() => onToggleFeaturedFavorite(featuredOffer.id)}
                    aria-label="Guardar oferta destacada en favoritos"
                    className={`absolute top-3.5 right-3.5 z-10 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white/95 shadow-[0_3px_10px_rgba(0,0,0,0.14)] dark:bg-card/95 ${isFeaturedFavorite ? 'text-accent-flash' : 'text-ink-2 hover:text-accent-flash'
                      }`}
                  >
                    <Heart className={`h-4 w-4 ${isFeaturedFavorite ? 'fill-accent-flash' : ''}`} />
                  </button>
                </div>

                <div className="p-4 sm:p-[18px]">
                  <div className="flex items-center gap-2.5">
                    <span className="font-display inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] bg-[#FFF1E0] text-[17px] font-extrabold text-[#9A5B00] dark:bg-[#2F2112] dark:text-[#FFCC80]">
                      {featuredOffer.business.name.slice(0, 1).toUpperCase()}
                    </span>
                    <div className="min-w-0 flex-1">
                      <Link
                        to={`/comercio/${featuredOffer.business.slug}`}
                        className="flex items-center gap-1 text-[12.5px] font-extrabold text-foreground hover:text-primary"
                      >
                        <span className="truncate">{featuredOffer.business.name}</span>
                        {featuredOffer.business.is_verified && (
                          <BadgeCheck className="h-4 w-4 shrink-0 text-blue" />
                        )}
                      </Link>
                      <span className="mt-0.5 block truncate text-[10.5px] font-semibold text-muted-foreground">
                        {getCategoryShortLabel(featuredOffer.business.category)}
                        {featuredOffer.business.tagline ? ` · ${featuredOffer.business.tagline}` : ''}
                      </span>
                    </div>
                    {typeof featuredOffer.business.baseline_rating === 'number' && (
                      <span className="font-display inline-flex items-center gap-1 text-sm font-bold text-foreground">
                        <Star className="h-3.5 w-3.5 fill-warning text-warning" />
                        {featuredOffer.business.baseline_rating.toFixed(1)}
                      </span>
                    )}
                  </div>

                  <Link
                    to={`/comercio/${featuredOffer.business.slug}`}
                    className="font-display mt-3 line-clamp-1 block text-[24px] leading-[1.08] font-bold tracking-[-0.025em] text-foreground hover:text-primary"
                  >
                    {featuredOffer.title}
                  </Link>
                  <p className="mt-1 line-clamp-1 text-[11.5px] font-medium text-muted-foreground">
                    {featuredOffer.description &&
                      featuredOffer.description.trim().toLowerCase() !==
                      featuredOffer.title.trim().toLowerCase()
                      ? featuredOffer.description
                      : `Válido presentando el código en ${featuredOffer.business.name}.`}
                  </p>

                  {heroPrice?.text &&
                    heroPrice.text.trim().toLowerCase() !==
                    featuredOffer.title.trim().toLowerCase() && (
                      <div className="mt-2 flex items-baseline gap-2">
                        <span className="font-display text-[32px] leading-none font-extrabold tracking-[-0.035em] text-foreground tabular-nums">
                          {heroPrice.text}
                        </span>
                        {heroOldPrice && (
                          <span className="text-[13px] font-semibold text-muted-2 line-through">
                            {heroOldPrice}
                          </span>
                        )}
                        {heroSavings && (
                          <span className="rounded-[6px] bg-green-tint px-2 py-0.5 text-[10px] font-extrabold text-success">
                            {heroSavings}
                          </span>
                        )}
                      </div>
                    )}

                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-muted-foreground">
                    <span className={heroOpen ? 'enc-open font-extrabold' : 'inline-flex items-center gap-1'}>
                      <i className={`h-1.5 w-1.5 rounded-full ${heroOpen ? 'bg-success' : 'bg-muted-2'}`} />
                      {heroOpen ? 'Abierto ahora' : 'Cerrado'}
                    </span>
                    {featuredDistance && (
                      <>
                        <span>·</span>
                        <span>{featuredDistance}</span>
                      </>
                    )}
                    {heroCashea && (
                      <span className="rounded-[6px] bg-cashea px-1.5 py-0.5 text-[9.5px] font-extrabold text-cashea-ink">
                        {heroNoInit ? 'Cashea 0%' : 'Cashea'}
                      </span>
                    )}
                  </div>

                  <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-border-subtle pt-3">
                    <span className="truncate text-[11.5px] font-semibold text-muted-foreground">
                      {featuredOffer.badge_label}
                    </span>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <Link
                        to={`/comercio/${featuredOffer.business.slug}`}
                        className="inline-flex h-[38px] items-center justify-center gap-1.5 rounded-[11px] bg-primary px-4 text-[12.5px] font-extrabold text-primary-foreground shadow-[0_6px_14px_rgba(201,52,14,0.22)] transition-colors hover:bg-primary-hover"
                      >
                        <Ticket className="h-3.5 w-3.5" />
                        Ver oferta
                      </Link>
                      <button
                        type="button"
                        onClick={() => onOpenFeaturedChat(featuredOffer.business_id, featuredOffer.id)}
                        aria-label={`Preguntar por WhatsApp a ${featuredOffer.business.name}`}
                        className="inline-flex h-[38px] w-[38px] shrink-0 cursor-pointer items-center justify-center rounded-[11px] bg-green-tint text-success hover:opacity-85"
                      >
                        <MessageCircle className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </article>

              {/* Carrusel de 3 fichas visibles + comienzo de la 4ta debajo de la oferta grande */}
              {offers.length > 1 && (
                <div className="relative z-20 mt-3">
                  <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
                    {offers.map((off, idx) => {
                      const img = (off.image_url || off.business.cover_image_url || '').trim();
                      const hasImg = Boolean(img && !isGenericCategoryFallbackUrl(img));
                      const p = formatOfferPriceDisplay(off);
                      const isCurrent = idx === currentIdx;
                      return (
                        <button
                          key={`hero-mini-${off.id}`}
                          type="button"
                          onClick={() => setActiveIndex(idx)}
                          className={`flex w-[30%] min-w-[138px] shrink-0 cursor-pointer items-center gap-2 rounded-[14px] border p-2 text-left transition-all ${isCurrent
                            ? 'border-brand bg-[#FFF8F5] shadow-[0_4px_12px_rgba(201,52,14,0.14)] dark:bg-brand-soft/40'
                            : 'border-border bg-card shadow-[var(--shadow-soft)] hover:border-[var(--line-2)]'
                            }`}
                        >
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-[9px] bg-soft-2">
                            {hasImg ? (
                              <img
                                src={img}
                                alt={off.title}
                                width={40}
                                height={40}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <span className="font-display text-sm font-extrabold text-brand-strong">
                                {off.business.name.slice(0, 1).toUpperCase()}
                              </span>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <b className="block truncate text-[9.5px] font-extrabold text-foreground">
                              {off.business.name}
                            </b>
                            <span className="block truncate text-[9px] font-semibold text-muted-foreground">
                              {off.title}
                            </span>
                            <em className="font-display block truncate text-[11px] font-extrabold text-brand-strong not-italic tabular-nums">
                              {p.text}
                            </em>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Indicadores de barra */}
                  <div className="mt-1.5 flex items-center justify-center gap-1.5">
                    {offers.slice(0, 8).map((off, idx) => {
                      const isCurrent = idx === currentIdx % Math.min(offers.length, 8);
                      return (
                        <button
                          key={`hero-dot-${off.id}`}
                          type="button"
                          onClick={() => setActiveIndex(idx)}
                          aria-label={`Ver oferta ${idx + 1}: ${off.title}`}
                          className={`h-1.5 cursor-pointer rounded-full transition-all ${isCurrent ? 'w-5 bg-primary' : 'w-2.5 bg-[var(--line-2)] hover:bg-muted-foreground'
                            }`}
                        />
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="relative hidden pl-3 lg:block">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-2 right-2.5 h-[360px] w-[360px] rounded-full bg-gradient-to-br from-[#FFE7DB] via-[#FFF1EB] to-transparent dark:from-brand-soft/60 dark:to-transparent"
            />
            {fallbackAd ? (
              <Link
                to={fallbackAd.business_slug ? `/comercio/${fallbackAd.business_slug}` : '/publicar'}
                className="group relative z-10 ml-auto block w-full max-w-[490px] overflow-hidden rounded-[22px] border border-border bg-card shadow-[0_16px_40px_rgba(16,24,40,0.12)] transition-transform hover:-translate-y-0.5"
              >
                <div className="relative h-[220px] overflow-hidden bg-soft-2">
                  <img
                    src={fallbackAd.web_banner_url || '/ads/hero-web-seed.jpg'}
                    alt={fallbackAd.title}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <span className="absolute top-3.5 left-3.5 inline-flex h-[26px] items-center gap-1 rounded-[8px] bg-primary px-2.5 text-[10px] font-extrabold text-primary-foreground shadow-sm">
                    <Megaphone className="h-3 w-3" />
                    {fallbackAd.badge_label || 'PUBLICIDAD'}
                  </span>
                </div>
                <div className="space-y-2 p-5">
                  <p className="text-[11px] font-extrabold tracking-[0.04em] text-brand-strong uppercase">
                    {fallbackAd.business_name}
                  </p>
                  <h2 className="font-display text-2xl leading-tight font-bold text-foreground">
                    {fallbackAd.title}
                  </h2>
                  {fallbackAd.subtitle && (
                    <p className="line-clamp-2 text-xs font-medium text-muted-foreground">
                      {fallbackAd.subtitle}
                    </p>
                  )}
                  <div className="pt-2">
                    <span className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-[12px] bg-primary px-4 text-xs font-extrabold text-primary-foreground shadow-[0_6px_14px_rgba(201,52,14,0.22)]">
                      {fallbackAd.cta_label || 'Ver más'}
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  </div>
                </div>
              </Link>
            ) : (
              <div className="relative z-10 ml-auto flex w-full max-w-[490px] flex-col justify-between gap-4 overflow-hidden rounded-[22px] border border-[#FFDDD0] bg-gradient-to-br from-[#FFF5F0] via-[#FFEDE4] to-[#FFE2D4] p-7 shadow-[var(--shadow-card)] dark:border-brand-border dark:from-[#261813] dark:to-[#1C1310]">
                <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-card px-3 py-1 text-[10px] font-extrabold tracking-[0.06em] text-brand-strong uppercase">
                  <Megaphone className="h-3.5 w-3.5" />
                  Espacio publicitario · {zoneShortName}
                </span>
                <div>
                  <h2 className="font-display text-3xl leading-[1.08] font-extrabold text-foreground">
                    Destaca tu comercio aquí
                  </h2>
                  <p className="mt-2 text-xs leading-relaxed font-medium text-[#6B4A3E] dark:text-muted-foreground">
                    Sé el primero en publicar tus ofertas y anuncios en {zoneShortName} para que los
                    vecinos te encuentren hoy mismo.
                  </p>
                </div>
                <Link
                  to="/publicar"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-[13px] bg-primary px-5 text-sm font-extrabold text-primary-foreground shadow-[0_6px_14px_rgba(201,52,14,0.24)] hover:bg-primary-hover"
                >
                  <Store className="h-4 w-4" />
                  Publicar mi comercio
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
