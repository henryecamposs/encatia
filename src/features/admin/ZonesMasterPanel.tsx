import { useState } from 'react';
import { Globe, MapPin, Save } from 'lucide-react';
import type { ZoneConfig } from '@/domain/types';
import { useUpsertZoneMutation, useZones } from '@/data/queries';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

export function ZonesMasterPanel({ onSaved }: { onSaved?: (msg: string) => void }) {
  const { data: zones = [] } = useZones();
  const upsertZone = useUpsertZoneMutation();
  const [editingZone, setEditingZone] = useState<ZoneConfig | null>(null);

  const handleSave = async () => {
    if (!editingZone) return;
    await upsertZone.mutateAsync(editingZone);
    onSaved?.(`Zona "${editingZone.name}" actualizada en el Maestro del Hub.`);
    setEditingZone(null);
  };

  return (
    <div className="space-y-4">
      <div className="urban-card rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-3">
          <div>
            <h2 className="font-display text-2xl font-black uppercase text-foreground">
              Maestro de Zonas y Cercos Geográficos
            </h2>
            <p className="text-xs text-muted-foreground">
              Configura dominios del Hub (ej. encatia.dpana.com.ve, enelvalle.dpana.com.ve), rango geográfico N/S/E/O y datos de pago.
            </p>
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {zones.map((z) => (
            <div
              key={z.id}
              className="urban-card-sm flex flex-col justify-between gap-3 rounded-2xl bg-background-elevated p-4"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-xl font-black uppercase text-foreground">
                    {z.name}
                  </span>
                  <Badge
                    variant={
                      z.status === 'active'
                        ? 'verified'
                        : z.status === 'pending'
                          ? 'warning'
                          : 'closed'
                    }
                  >
                    {z.status === 'active'
                      ? 'Activa'
                      : z.status === 'pending'
                        ? 'En espera'
                        : 'Inactiva'}
                  </Badge>
                </div>
                <p className="inline-flex items-center gap-1 text-xs font-bold text-primary">
                  <Globe className="h-3.5 w-3.5" />
                  {z.domain}
                </p>
                <p className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                  <MapPin className="h-3.5 w-3.5" />
                  {z.city}, {z.state} · Badge {z.badge_count_label}
                </p>
                <p className="font-mono text-[10px] text-muted-foreground">
                  Cerco N:{z.bounds.north} S:{z.bounds.south} E:{z.bounds.east} O:{z.bounds.west}
                </p>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setEditingZone(structuredClone(z))}
              >
                Configurar zona y pagos
              </Button>
            </div>
          ))}
        </div>
      </div>

      {editingZone && (
        <div className="urban-card space-y-4 rounded-2xl border-primary p-5">
          <div className="flex items-center justify-between border-b border-border-subtle pb-3">
            <h3 className="font-display text-2xl font-black uppercase text-primary">
              Editando {editingZone.name} ({editingZone.slug})
            </h3>
            <Button variant="ghost" size="sm" onClick={() => setEditingZone(null)}>
              Cancelar
            </Button>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-foreground">
                Dominio principal
              </label>
              <input
                type="text"
                value={editingZone.domain}
                onChange={(e) =>
                  setEditingZone({ ...editingZone, domain: e.target.value })
                }
                className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-xs text-foreground"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-foreground">
                Estado de la zona
              </label>
              <select
                value={editingZone.status}
                onChange={(e) =>
                  setEditingZone({
                    ...editingZone,
                    status: e.target.value as ZoneConfig['status'],
                  })
                }
                className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-xs text-foreground"
              >
                <option value="active">Activa</option>
                <option value="pending">En espera</option>
                <option value="inactive">Inactiva</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-foreground">
                Badge contador (ej. +100)
              </label>
              <input
                type="text"
                value={editingZone.badge_count_label}
                onChange={(e) =>
                  setEditingZone({ ...editingZone, badge_count_label: e.target.value })
                }
                className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-xs text-foreground"
              />
            </div>
          </div>

          {/* Cerco geográfico */}
          <div>
            <p className="mb-2 text-xs font-black uppercase text-foreground">
              Cerco geográfico (Topes Norte / Sur / Este / Oeste)
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {(['north', 'south', 'east', 'west'] as const).map((dir) => (
                <div key={dir}>
                  <label className="mb-1 block text-[11px] font-bold uppercase text-muted-foreground">
                    Tope {dir === 'north' ? 'Norte' : dir === 'south' ? 'Sur' : dir === 'east' ? 'Este' : 'Oeste'}
                  </label>
                  <input
                    type="number"
                    step="0.001"
                    value={editingZone.bounds[dir]}
                    onChange={(e) =>
                      setEditingZone({
                        ...editingZone,
                        bounds: {
                          ...editingZone.bounds,
                          [dir]: Number(e.target.value),
                        },
                      })
                    }
                    className="h-9 w-full rounded-xl border-2 border-border bg-card px-2.5 font-mono text-xs text-foreground"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Datos de Pago de enCatia */}
          <div>
            <p className="mb-2 text-xs font-black uppercase text-foreground">
              Datos de Pago enCatia (mostrados al activar plan)
            </p>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase text-muted-foreground">
                  Titular
                </label>
                <input
                  type="text"
                  value={editingZone.payment_info.holder_name}
                  onChange={(e) =>
                    setEditingZone({
                      ...editingZone,
                      payment_info: {
                        ...editingZone.payment_info,
                        holder_name: e.target.value,
                      },
                    })
                  }
                  className="h-9 w-full rounded-xl border-2 border-border bg-card px-3 text-xs text-foreground"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase text-muted-foreground">
                  CI / RIF
                </label>
                <input
                  type="text"
                  value={editingZone.payment_info.holder_id}
                  onChange={(e) =>
                    setEditingZone({
                      ...editingZone,
                      payment_info: {
                        ...editingZone.payment_info,
                        holder_id: e.target.value,
                      },
                    })
                  }
                  className="h-9 w-full rounded-xl border-2 border-border bg-card px-3 text-xs text-foreground"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase text-muted-foreground">
                  Banco Pago Móvil
                </label>
                <input
                  type="text"
                  value={editingZone.payment_info.pago_movil_bank}
                  onChange={(e) =>
                    setEditingZone({
                      ...editingZone,
                      payment_info: {
                        ...editingZone.payment_info,
                        pago_movil_bank: e.target.value,
                      },
                    })
                  }
                  className="h-9 w-full rounded-xl border-2 border-border bg-card px-3 text-xs text-foreground"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase text-muted-foreground">
                  Teléfono Pago Móvil
                </label>
                <input
                  type="text"
                  value={editingZone.payment_info.pago_movil_phone}
                  onChange={(e) =>
                    setEditingZone({
                      ...editingZone,
                      payment_info: {
                        ...editingZone.payment_info,
                        pago_movil_phone: e.target.value,
                      },
                    })
                  }
                  className="h-9 w-full rounded-xl border-2 border-border bg-card px-3 text-xs text-foreground"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase text-muted-foreground">
                  Zelle
                </label>
                <input
                  type="text"
                  value={editingZone.payment_info.zelle_email ?? ''}
                  onChange={(e) =>
                    setEditingZone({
                      ...editingZone,
                      payment_info: {
                        ...editingZone.payment_info,
                        zelle_email: e.target.value,
                      },
                    })
                  }
                  className="h-9 w-full rounded-xl border-2 border-border bg-card px-3 text-xs text-foreground"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase text-muted-foreground">
                  Binance Pay
                </label>
                <input
                  type="text"
                  value={editingZone.payment_info.binance_id ?? ''}
                  onChange={(e) =>
                    setEditingZone({
                      ...editingZone,
                      payment_info: {
                        ...editingZone.payment_info,
                        binance_id: e.target.value,
                      },
                    })
                  }
                  className="h-9 w-full rounded-xl border-2 border-border bg-card px-3 text-xs text-foreground"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="button" variant="primary" size="md" onClick={() => void handleSave()}>
              <Save className="h-4 w-4" />
              Guardar configuración de zona
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
