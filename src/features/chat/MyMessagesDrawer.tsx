import { MessageCircle, Store, Ticket, X } from 'lucide-react';
import { getSectorShortLabel } from '@/domain/constants';
import { formatCaracasShortDate } from '@/domain/time-caracas';
import { useBusinesses, useVisitorConversations } from '@/data/queries';
import { useAppStore } from '@/store/useAppStore';

export function MyMessagesDrawer() {
  const myMessagesOpen = useAppStore((s) => s.myMessagesOpen);
  const closeMyMessages = useAppStore((s) => s.closeMyMessages);
  const openChat = useAppStore((s) => s.openChat);
  const visitorIdentity = useAppStore((s) => s.visitorIdentity);

  const { data: conversations = [], isLoading } = useVisitorConversations(visitorIdentity.token);
  const { data: businesses = [] } = useBusinesses(true);

  if (!myMessagesOpen) return null;

  const businessById = new Map(businesses.map((b) => [b.id, b]));

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-asphalt/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Mis Mensajes en enCatia"
      onClick={closeMyMessages}
    >
      <div
        className="flex h-full w-full max-w-md flex-col border-l-2 border-border bg-card shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b-2 border-border bg-asphalt p-4 text-asphalt-foreground">
          <div className="flex items-center gap-2">
            <MessageCircle className="h-5 w-5 text-primary" />
            <div>
              <h2 className="font-display text-xl font-black uppercase leading-none">
                Mis Mensajes
              </h2>
              <p className="mt-1 text-[11px] text-asphalt-foreground/75">
                {visitorIdentity.name
                  ? `Chats de ${visitorIdentity.name}`
                  : 'Tus conversaciones con locales de Catia'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeMyMessages}
            aria-label="Cerrar Mis Mensajes"
            className="cursor-pointer rounded-lg p-1.5 text-asphalt-foreground/80 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-20 animate-pulse rounded-2xl border border-border-subtle bg-muted/60"
                />
              ))}
            </div>
          ) : conversations.length === 0 ? (
            <div className="rounded-2xl border-2 border-dashed border-border-subtle bg-muted/40 p-6 text-center">
              <Store className="mx-auto h-8 w-8 text-muted-foreground" />
              <h3 className="mt-2 font-display text-lg font-black uppercase text-foreground">
                Aún no tienes mensajes
              </h3>
              <p className="mt-1 text-xs text-muted-foreground">
                Toca <strong>Chat directo</strong> en cualquier oferta o comercio de Catia para
                escribirle al dueño.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {conversations.map((conv) => {
                const biz = businessById.get(conv.business_id);
                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() =>
                      openChat({
                        businessId: conv.business_id,
                        offerId: conv.offer_id,
                      })
                    }
                    className="w-full cursor-pointer rounded-2xl border-2 border-border bg-background-elevated p-3.5 text-left transition-all hover:border-primary hover:bg-muted/50"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="truncate font-display text-base font-black uppercase text-foreground">
                          {biz?.name ?? 'Comercio en Catia'}
                        </h3>
                        {biz && (
                          <p className="text-[11px] font-semibold text-primary">
                            {getSectorShortLabel(biz.sector)}
                          </p>
                        )}
                      </div>
                      <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                        {formatCaracasShortDate(conv.last_message_at)}
                      </span>
                    </div>

                    {conv.offer_title && (
                      <div className="mt-1.5 inline-flex items-center gap-1 rounded-md bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">
                        <Ticket className="h-3 w-3" />
                        <span className="truncate">{conv.offer_title}</span>
                      </div>
                    )}

                    <p className="mt-2 line-clamp-2 text-xs text-muted-foreground">
                      {conv.last_message_preview}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
