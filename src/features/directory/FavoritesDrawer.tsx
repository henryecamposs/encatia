// Fecha y hora: 2026-12-01 18:09:00-04:00
import { Link } from 'react-router-dom';
import { ExternalLink, Heart, MapPin, MessageCircle, Trash2, X } from 'lucide-react';
import { getCategoryShortLabel, getSectorShortLabel } from '@/domain/constants';
import { stripSystemGeoCodes } from '@/domain/geo-scanner';
import { useBusinesses, useRankedOffers } from '@/data/queries';
import { useAppStore } from '@/store/useAppStore';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

export function FavoritesDrawer() {
  const isOpen = useAppStore((s) => s.favoritesDrawerOpen);
  const closeDrawer = useAppStore((s) => s.closeFavoritesDrawer);
  const openChat = useAppStore((s) => s.openChat);
  const favoriteBusinessIds = useAppStore((s) => s.favoriteBusinessIds);
  const favoriteOfferIds = useAppStore((s) => s.favoriteOfferIds);
  const toggleFavoriteBusiness = useAppStore((s) => s.toggleFavoriteBusiness);
  const toggleFavoriteOffer = useAppStore((s) => s.toggleFavoriteOffer);

  const { data: businesses = [] } = useBusinesses(false);
  const { data: offers = [] } = useRankedOffers();

  if (!isOpen) return null;

  const savedBusinesses = businesses.filter((b) => favoriteBusinessIds.includes(b.id));
  const savedOffers = offers.filter((o) => favoriteOfferIds.includes(o.id));
  const totalSaved = savedBusinesses.length + savedOffers.length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-asphalt/60 backdrop-blur-[2px] sm:items-stretch sm:justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Mi Lista de Favoritos"
      onClick={closeDrawer}
    >
      <div
        className="enc-sheet flex max-h-[88dvh] w-full flex-col overflow-hidden sm:h-full sm:max-h-none sm:max-w-md sm:rounded-none sm:border-t-0 sm:border-l-2 sm:border-border sm:bg-card sm:shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mt-2.5 h-1.5 w-12 shrink-0 rounded-full bg-line-soft sm:hidden" aria-hidden="true" />
        <div className="flex items-center justify-between border-b-[1.5px] border-border bg-card p-4 text-foreground">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-[10px] border-[1.5px] border-border bg-red-tint text-accent-flash">
              <Heart className="h-4.5 w-4.5 fill-accent-flash" />
            </span>
            <div>
              <h2 className="enc-display text-2xl font-black">
                Mi lista
              </h2>
              <p className="text-[11px] font-semibold text-muted-foreground">
                Guardados en este dispositivo ({totalSaved})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            aria-label="Cerrar favoritos"
            className="hard-icon-btn h-9 w-9"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto overscroll-contain bg-background p-4">
          {totalSaved === 0 ? (
            <div className="rounded-2xl border border-dashed border-border-subtle bg-card p-8 text-center">
              <Heart className="mx-auto h-8 w-8 text-muted-foreground/50" />
              <p className="mt-2 font-display text-xl font-black uppercase text-foreground">
                Aún no tienes favoritos
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Pulsa el corazón (♥) en cualquier comercio u oferta caliente para armar tu directorio personal.
              </p>
            </div>
          ) : (
            <>
              {savedBusinesses.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="text-xs font-black tracking-wider text-muted-foreground uppercase">
                    Comercios Guardados ({savedBusinesses.length})
                  </h3>
                  {savedBusinesses.map((biz) => (
                    <div
                      key={biz.id}
                      className="urban-card-sm flex items-center justify-between gap-3 rounded-xl bg-card p-3"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 text-[10px] font-bold text-primary uppercase">
                          <span>{getCategoryShortLabel(biz.category)}</span>
                          <span>·</span>
                          <span className="text-muted-foreground">
                            {getSectorShortLabel(biz.sector)}
                          </span>
                        </div>
                        <Link
                          to={`/comercio/${biz.slug}`}
                          onClick={closeDrawer}
                          className="block truncate text-sm font-extrabold text-foreground hover:text-primary"
                        >
                          {biz.name}
                        </Link>
                        <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-muted-foreground">
                          <MapPin className="h-3 w-3 shrink-0 text-accent-flash" />
                          <span className="truncate">{stripSystemGeoCodes(biz.landmark_reference) || 'Ubicación local'}</span>
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        {biz.is_verified && (
                          <Button
                            variant="success"
                            size="icon"
                            className="h-8 w-8"
                            title="Abrir chat directo"
                            onClick={() => {
                              closeDrawer();
                              openChat({ businessId: biz.id });
                            }}
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                          </Button>
                        )}
                        <Link to={`/comercio/${biz.slug}`} onClick={closeDrawer}>
                          <Button variant="outline" size="icon" className="h-8 w-8" title="Ver ficha">
                            <ExternalLink className="h-3.5 w-3.5" />
                          </Button>
                        </Link>
                        <button
                          type="button"
                          onClick={() => toggleFavoriteBusiness(biz.id)}
                          title="Quitar de favoritos"
                          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-border-subtle text-muted-foreground hover:border-accent-flash hover:text-accent-flash"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {savedOffers.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="text-xs font-black tracking-wider text-muted-foreground uppercase">
                    Ofertas Guardadas ({savedOffers.length})
                  </h3>
                  {savedOffers.map((off) => (
                    <div
                      key={off.id}
                      className="urban-card-sm flex items-center justify-between gap-3 rounded-xl bg-card p-3"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <Badge variant="flash" className="text-[9px]">
                            {off.badge_label}
                          </Badge>
                          {off.price_label && (
                            <span className="font-mono text-xs font-black text-primary">
                              {off.price_label}
                            </span>
                          )}
                        </div>
                        <Link
                          to={`/comercio/${off.business.slug}`}
                          onClick={closeDrawer}
                          className="mt-1 block truncate text-xs font-extrabold text-foreground hover:text-primary"
                        >
                          {off.title}
                        </Link>
                        <p className="truncate text-[11px] text-muted-foreground">
                          {off.business.name}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <Button
                          variant="primary"
                          size="icon"
                          className="h-8 w-8"
                          title="Consultar oferta"
                          onClick={() => {
                            closeDrawer();
                            openChat({ businessId: off.business_id, offerId: off.id });
                          }}
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                        </Button>
                        <button
                          type="button"
                          onClick={() => toggleFavoriteOffer(off.id)}
                          title="Quitar oferta de favoritos"
                          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-border-subtle text-muted-foreground hover:border-accent-flash hover:text-accent-flash"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
