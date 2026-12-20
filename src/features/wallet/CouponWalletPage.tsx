// Fecha y hora: 2026-12-06 12:20:00-04:00 (America/Caracas)
import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { QRCodeCanvas } from 'qrcode.react';
import { ArrowLeft, Download, ExternalLink, Ticket, Trash2, WifiOff } from 'lucide-react';
import { renderCouponCardPngDataUrl } from '@/domain/coupon-wallet';
import { formatCaracasShortDate, isExpiredTimestamp } from '@/domain/time-caracas';
import { buildWhatsAppUrl } from '@/domain/offer-ranking';
import type { SavedWalletCoupon } from '@/domain/types';
import { useAppStore } from '@/store/useAppStore';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

function WalletCouponCard({
  coupon,
  onRemove,
}: {
  coupon: SavedWalletCoupon;
  onRemove: (offerId: string) => void;
}) {
  const qrWrapperRef = useRef<HTMLDivElement>(null);
  const expired = isExpiredTimestamp(coupon.valid_until);

  const handleDownloadPng = () => {
    const qrCanvas = qrWrapperRef.current?.querySelector('canvas') ?? null;
    const dataUrl = renderCouponCardPngDataUrl(coupon, qrCanvas);
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `cupon-${coupon.coupon_code.toLowerCase()}.png`;
    a.click();
  };

  return (
    <article className="urban-card flex flex-col justify-between gap-4 rounded-[18px] p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant={expired ? 'muted' : 'flash'}>
              {expired ? 'Expirado' : coupon.discount_label || 'Vigente'}
            </Badge>
            <span className="text-[11px] font-semibold text-muted-foreground">
              {coupon.sector_label}
            </span>
          </div>
          <h2 className="mt-1.5 font-display text-xl font-extrabold tracking-[-0.02em] text-foreground">
            {coupon.business_name}
          </h2>
          <p className="text-sm font-semibold text-foreground/90">{coupon.offer_title}</p>
        </div>

        <div
          ref={qrWrapperRef}
          className="shrink-0 rounded-xl border border-border-subtle bg-white p-1.5"
        >
          <QRCodeCanvas value={coupon.qr_payload} size={76} level="M" />
        </div>
      </div>

      <div className="rounded-[14px] border border-dashed border-primary/35 bg-brand-soft/60 px-3 py-2 text-center">
        <p className="text-[10px] font-bold tracking-[0.02em] text-muted-foreground">
          Código de canje en tienda
        </p>
        <p className="mt-0.5 font-mono text-xl font-extrabold tracking-widest text-primary">
          {coupon.coupon_code}
        </p>
        <p className="mt-1 text-[11px] text-muted-foreground">
          Vence: {formatCaracasShortDate(coupon.valid_until)} (Hora VE)
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="primary"
          size="sm"
          className="flex-1"
          onClick={handleDownloadPng}
        >
          <Download className="h-3.5 w-3.5" />
          Guardar PNG
        </Button>

        <Link
          to={`/comercio/${coupon.business_slug}`}
          className="inline-flex h-8 items-center justify-center gap-1 rounded-xl border border-border bg-card px-2.5 text-xs font-bold text-foreground hover:border-primary/40 hover:text-primary"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          Vitrina
        </Link>

        {coupon.business_whatsapp && (
          <a
            href={buildWhatsAppUrl(
              coupon.business_whatsapp,
              `Hola ${coupon.business_name}, tengo guardado el cupón ${coupon.coupon_code} de "${coupon.offer_title}" desde esmasbarato.com.`,
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-8 items-center justify-center rounded-[11px] bg-green-tint px-2.5 text-xs font-bold text-success"
          >
            WhatsApp
          </a>
        )}

        <button
          type="button"
          onClick={() => onRemove(coupon.offer_id)}
          aria-label="Eliminar cupón de mi billetera"
          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-border text-muted-foreground hover:border-primary/40 hover:text-primary"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </article>
  );
}

export function CouponWalletPage() {
  const walletCoupons = useAppStore((s) => s.walletCoupons);
  const removeWalletCoupon = useAppStore((s) => s.removeWalletCoupon);
  const [filter, setFilter] = useState<'active' | 'all'>('active');

  const visibleCoupons = walletCoupons.filter((c) =>
    filter === 'active' ? !isExpiredTimestamp(c.valid_until) : true,
  );

  return (
    <div className="mx-auto max-w-5xl space-y-5 px-4 py-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            to="/"
            className="inline-flex items-center gap-1 text-xs font-bold text-muted-foreground hover:text-primary"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Volver a ofertas de mi zona
          </Link>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-[-0.025em] text-foreground">
            Mi Billetera de Cupones
          </h1>
          <p className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <WifiOff className="h-3.5 w-3.5 text-success" />
            Tus cupones se guardan en este teléfono para presentarlos en caja incluso sin internet.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setFilter('active')}
            className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-bold ${
              filter === 'active'
                ? 'bg-primary text-primary-foreground shadow-[0_3px_8px_rgba(201,52,14,0.2)]'
                : 'border border-border bg-card text-foreground hover:border-primary/30'
            }`}
          >
            Vigentes
          </button>
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-bold ${
              filter === 'all'
                ? 'bg-primary text-primary-foreground shadow-[0_3px_8px_rgba(201,52,14,0.2)]'
                : 'border border-border bg-card text-foreground hover:border-primary/30'
            }`}
          >
            Todos ({walletCoupons.length})
          </button>
        </div>
      </div>

      {visibleCoupons.length === 0 ? (
        <div className="urban-card rounded-[18px] p-8 text-center">
          <Ticket className="mx-auto h-10 w-10 text-primary" />
          <h2 className="mt-3 font-display text-xl font-extrabold tracking-[-0.02em] text-foreground">
            Aún no tienes cupones guardados aquí
          </h2>
          <p className="mx-auto mt-1 max-w-md text-xs text-muted-foreground">
            Toca <strong>Descubrir código</strong> en cualquier oferta caliente para guardarla automáticamente en tu billetera y descargarla en PNG.
          </p>
          <Link
            to="/"
            className="mt-4 inline-flex h-10 items-center justify-center rounded-[12px] bg-primary px-4 text-xs font-extrabold text-primary-foreground shadow-[0_5px_12px_rgba(201,52,14,0.22)]"
          >
            Explorar ofertas de hoy
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visibleCoupons.map((coupon) => (
            <WalletCouponCard
              key={coupon.id}
              coupon={coupon}
              onRemove={removeWalletCoupon}
            />
          ))}
        </div>
      )}
    </div>
  );
}
