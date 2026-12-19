// Fecha y hora: 2026-12-19 05:58:34-04:00 (America/Caracas)
/** Skeleton fiel a la geometría de OfferCard y BusinessCard. */
export function OfferCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="hard-card flex animate-pulse items-start gap-2.5 p-2.5 sm:p-3"
    >
      <div className="h-[60px] w-[60px] shrink-0 rounded-[12px] bg-muted" />
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 space-y-1.5">
            <div className="h-3.5 w-3/4 rounded bg-muted" />
            <div className="h-3 w-1/2 rounded bg-muted/70" />
          </div>
          <div className="h-5 w-14 shrink-0 rounded bg-muted" />
        </div>
        <div className="flex items-center justify-between gap-2 pt-1">
          <div className="flex gap-1.5">
            <div className="h-4 w-14 rounded-full bg-muted" />
            <div className="h-4 w-12 rounded-full bg-muted/70" />
          </div>
          <div className="flex gap-1.5">
            <div className="h-8 w-8 rounded-[10px] bg-muted" />
            <div className="h-8 w-20 rounded-[10px] bg-muted" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function CompactBusinessCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="hard-card flex animate-pulse flex-col gap-2 p-2.5"
    >
      <div className="flex items-start gap-2.5">
        <div className="h-[54px] w-[54px] shrink-0 rounded-[12px] bg-muted" />
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="h-3.5 w-2/3 rounded bg-muted" />
          <div className="h-3 w-1/2 rounded bg-muted/70" />
          <div className="h-3 w-4/5 rounded bg-muted/60" />
        </div>
      </div>
      <div className="flex items-center justify-between gap-2 border-t border-border-subtle/40 pt-2">
        <div className="h-7 w-28 rounded-[9px] bg-muted" />
        <div className="h-7 w-20 rounded-[9px] bg-muted" />
      </div>
    </div>
  );
}
