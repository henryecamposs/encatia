// Fecha y hora: 2026-12-19 09:08:00-04:00 (America/Caracas)
import { useMemo, useState } from 'react';
import {
  BellRing,
  Check,
  Copy,
  Download,
  Mail,
  MessageCircle,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import {
  useContactMessages,
  useDeleteNewsletterSubscriberMutation,
  useNewsletterSubscribers,
  useUpdateContactMessageStatusMutation,
} from '@/data/queries';
import type { ContactMessageStatus, ZoneConfig } from '@/domain/types';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

interface ContactsNewsletterPanelProps {
  zones: ZoneConfig[];
  onNotify: (msg: string) => void;
}

const STATUS_LABEL: Record<ContactMessageStatus, string> = {
  new: 'Nuevo',
  contacted: 'Atendido',
  resolved: 'Resuelto',
};

export function ContactsNewsletterPanel({ zones, onNotify }: ContactsNewsletterPanelProps) {
  const { data: messages = [], isLoading: loadingMsgs } = useContactMessages();
  const { data: subscribers = [], isLoading: loadingSubs } = useNewsletterSubscribers();
  const updateStatus = useUpdateContactMessageStatusMutation();
  const deleteSub = useDeleteNewsletterSubscriberMutation();

  const [subTab, setSubTab] = useState<'contacts' | 'newsletter'>('contacts');
  const [search, setSearch] = useState('');

  const zoneMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const z of zones) map.set(z.id, z.short_name || z.name);
    return map;
  }, [zones]);

  const newMsgsCount = useMemo(
    () => messages.filter((m) => m.status === 'new').length,
    [messages],
  );

  const filteredMessages = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return messages;
    return messages.filter(
      (m) =>
        m.sender_name.toLowerCase().includes(q) ||
        m.sender_contact.toLowerCase().includes(q) ||
        m.message.toLowerCase().includes(q),
    );
  }, [messages, search]);

  const filteredSubs = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return subscribers;
    return subscribers.filter(
      (s) =>
        s.email.toLowerCase().includes(q) ||
        (zoneMap.get(s.zone_id) ?? s.zone_id).toLowerCase().includes(q),
    );
  }, [subscribers, search, zoneMap]);

  const handleCopyEmails = async () => {
    if (filteredSubs.length === 0) return;
    const list = filteredSubs.map((s) => s.email).join(', ');
    await navigator.clipboard.writeText(list);
    onNotify(`Copiados ${filteredSubs.length} correos al portapapeles.`);
  };

  const handleExportCsv = () => {
    if (filteredSubs.length === 0) return;
    const header = 'email,zona,fecha_registro\n';
    const rows = filteredSubs
      .map((s) => `${s.email},"${zoneMap.get(s.zone_id) ?? s.zone_id}",${s.created_at}`)
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `boletin-suscriptores-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('CSV de suscriptores descargado.');
  };

  return (
    <div className="space-y-4">
      {/* KPIs */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="urban-card-sm bg-card p-3">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-muted-foreground uppercase">
            <BellRing className="h-3.5 w-3.5 text-primary" />
            Contactos nuevos
          </div>
          <p className="mt-1 font-mono text-xl font-black text-primary">{newMsgsCount}</p>
        </div>
        <div className="urban-card-sm bg-card p-3">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-muted-foreground uppercase">
            <MessageCircle className="h-3.5 w-3.5 text-foreground" />
            Total mensajes
          </div>
          <p className="mt-1 font-mono text-xl font-black text-foreground">{messages.length}</p>
        </div>
        <div className="urban-card-sm bg-card p-3">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-muted-foreground uppercase">
            <Users className="h-3.5 w-3.5 text-success" />
            Suscritos boletín
          </div>
          <p className="mt-1 font-mono text-xl font-black text-success">{subscribers.length}</p>
        </div>
      </div>

      {/* Selector de sub-vista + Buscador */}
      <div className="urban-card-sm flex flex-wrap items-center justify-between gap-2 bg-card p-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSubTab('contacts')}
            className={`hard-pill px-3 py-1.5 text-xs ${
              subTab === 'contacts' ? 'hard-pill-active' : 'text-foreground hover:bg-muted'
            }`}
          >
            <BellRing className="h-3.5 w-3.5" />
            Contáctanos ({messages.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('newsletter')}
            className={`hard-pill px-3 py-1.5 text-xs ${
              subTab === 'newsletter' ? 'hard-pill-active' : 'text-foreground hover:bg-muted'
            }`}
          >
            <Mail className="h-3.5 w-3.5" />
            Suscritos Boletín ({subscribers.length})
          </button>
        </div>

        <div className="flex flex-1 flex-wrap items-center justify-end gap-2">
          <div className="relative min-w-[200px] max-w-xs flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nombre, correo o mensaje..."
              className="h-9 w-full rounded-xl border border-border-subtle bg-background pr-3 pl-8 text-xs text-foreground focus:border-primary focus:outline-none"
            />
          </div>
          {subTab === 'newsletter' && (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void handleCopyEmails()}
                disabled={filteredSubs.length === 0}
              >
                <Copy className="h-3.5 w-3.5" />
                Copiar correos
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleExportCsv}
                disabled={filteredSubs.length === 0}
              >
                <Download className="h-3.5 w-3.5" />
                Exportar CSV
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Contenido de Contáctanos */}
      {subTab === 'contacts' && (
        <div className="space-y-2.5">
          {loadingMsgs ? (
            <div className="urban-card p-6 text-center text-xs text-muted-foreground">
              Cargando mensajes de contacto...
            </div>
          ) : filteredMessages.length === 0 ? (
            <div className="urban-card p-6 text-center text-xs text-muted-foreground">
              Aún no hay mensajes en Contáctanos.
            </div>
          ) : (
            filteredMessages.map((msg) => (
              <div
                key={msg.id}
                className="urban-card-sm flex flex-col gap-2 bg-card p-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-sm font-black text-foreground">{msg.sender_name}</span>
                    <Badge variant={msg.channel === 'whatsapp_mobile' ? 'open' : 'primary'}>
                      {msg.channel === 'whatsapp_mobile' ? 'WhatsApp Móvil' : 'Notificación Web'}
                    </Badge>
                    <Badge
                      variant={
                        msg.status === 'resolved'
                          ? 'verified'
                          : msg.status === 'contacted'
                            ? 'warning'
                            : 'flash'
                      }
                    >
                      {STATUS_LABEL[msg.status]}
                    </Badge>
                    <span className="text-[10.5px] text-muted-foreground">
                      {zoneMap.get(msg.zone_id) ?? msg.zone_id} ·{' '}
                      {new Date(msg.created_at).toLocaleString('es-VE')}
                    </span>
                  </div>
                  {msg.sender_contact && (
                    <p className="text-xs font-bold text-primary">Contacto: {msg.sender_contact}</p>
                  )}
                  <p className="text-xs text-foreground">{msg.message}</p>
                </div>

                <div className="flex shrink-0 items-center gap-1.5 self-end sm:self-center">
                  <select
                    value={msg.status}
                    onChange={(e) =>
                      updateStatus.mutate(
                        { id: msg.id, status: e.target.value as ContactMessageStatus },
                        { onSuccess: () => onNotify('Estado del contacto actualizado.') },
                      )
                    }
                    aria-label="Cambiar estado del mensaje"
                    className="h-8 rounded-lg border border-border-subtle bg-background px-2 text-xs font-bold text-foreground"
                  >
                    <option value="new">Nuevo</option>
                    <option value="contacted">Atendido</option>
                    <option value="resolved">Resuelto</option>
                  </select>
                  {msg.status !== 'resolved' && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        updateStatus.mutate(
                          { id: msg.id, status: 'resolved' },
                          { onSuccess: () => onNotify('Contacto marcado como resuelto.') },
                        )
                      }
                    >
                      <Check className="h-3.5 w-3.5 text-success" />
                      Resolver
                    </Button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Contenido de Suscriptores al Boletín */}
      {subTab === 'newsletter' && (
        <div className="space-y-2">
          {loadingSubs ? (
            <div className="urban-card p-6 text-center text-xs text-muted-foreground">
              Cargando suscriptores...
            </div>
          ) : filteredSubs.length === 0 ? (
            <div className="urban-card p-6 text-center text-xs text-muted-foreground">
              Aún no hay suscriptores registrados en el boletín.
            </div>
          ) : (
            <div className="urban-card overflow-hidden bg-card">
              <div className="divide-y divide-border-subtle">
                {filteredSubs.map((sub) => (
                  <div
                    key={sub.id}
                    className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Mail className="h-4 w-4 shrink-0 text-primary" />
                      <span className="truncate font-mono font-bold text-foreground">
                        {sub.email}
                      </span>
                      <Badge variant="verified">
                        {zoneMap.get(sub.zone_id) ?? sub.zone_id}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-muted-foreground">
                        {new Date(sub.created_at).toLocaleDateString('es-VE')}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          deleteSub.mutate(sub.id, {
                            onSuccess: () => onNotify(`Suscriptor ${sub.email} eliminado.`),
                          })
                        }
                        aria-label={`Eliminar suscriptor ${sub.email}`}
                        className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-accent-flash"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
