# Spec 27 — Archivo Automático de Notificaciones Vistas (+7 Días)

- **Fecha y hora:** 2026-12-17 20:33:00-04:00 (`America/Caracas`, UTC-4)
- **Módulos afectados:** `src/store/useAppStore.ts`, `src/components/layout/AppShell.tsx`, `src/domain/user-analytics.ts` (o helper puro `partitionNotificationsByArchiveAge`).
- **Estado:** Aprobado por el usuario.

---

## a) Reglas de Negocio

1. **Criterio de Archivo Automático (> 1 Semana Vista):**
   - Una notificación pasa automáticamente a la sección **Archivadas** cuando cumple **ambas** condiciones:
     1. Fue leída/vista (`read === true`).
     2. Han transcurrido más de **7 días** (`7 * 24 * 60 * 60 * 1000` ms) desde su fecha de lectura (`readAt`, o en su defecto `createdAt` para notificaciones previas que no tenían `readAt` persistido).
   - Las notificaciones **no leídas** (`read === false`) nunca se archivan automáticamente, sin importar su antigüedad.

2. **Trazabilidad de `readAt` en el Store:**
   - Se añade el campo opcional `readAt?: string | null` a `AppNotification` en `src/store/useAppStore.ts`.
   - `syncServerInboxNotifications` mapea `readAt: item.read_at ?? (item.is_read ? item.created_at : null)`.
   - `markNotificationRead` y `markAllNotificationsRead` registran `readAt: n.readAt ?? new Date().toISOString()`.

3. **Comportamiento Contraído en la Campanita (`AppShell.tsx`):**
   - El popover de **Notificaciones** muestra arriba las notificaciones **recientes / activas** (`activeNotifications`).
   - Cuando existan notificaciones archivadas (`archivedNotifications.length > 0`), se muestra al pie de la lista un bloque **contraído por defecto** (`archivedOpen = false`):
     - Botón desplegable: **`Archivadas (N) · +7 días vistas`** con indicador de flecha (`ChevronDown` / `ChevronRight`).
     - Al hacer clic, se expande/contrae la lista de notificaciones archivadas con estilo atenuado (`opacity-70`).
   - Al cerrar el popover de notificaciones, `archivedOpen` vuelve a su estado contraído por defecto.

---

## b) Contratos de Datos / Función Pura

En `src/domain/user-analytics.ts` (o `src/store/useAppStore.ts` exportado para pruebas):

```ts
export const NOTIFICATION_ARCHIVE_AFTER_MS = 7 * 24 * 60 * 60 * 1000;

export function isNotificationArchived(
  notification: Pick<AppNotification, 'read' | 'readAt' | 'createdAt'>,
  nowMs?: number,
): boolean;

export function partitionNotificationsByArchiveAge<
  T extends Pick<AppNotification, 'read' | 'readAt' | 'createdAt'>,
>(items: T[], nowMs?: number): { active: T[]; archived: T[] };
```

---

## Criterios de Verificación (QA)

1. Pruebas unitarias en `src/domain/__tests__/push-identity-and-inbox.test.ts` verificando:
   - Notificación vista hace `> 7 días` se clasifica en `archived`.
   - Notificación vista hace `< 7 días` permanece en `active`.
   - Notificación no leída hace `> 7 días` permanece en `active` (nunca se archiva sin leer).
   - Fallback a `createdAt` cuando `read === true` y `readAt` es nulo/indefinido.
2. Compuerta QA completa (`oxlint`, `tsc --noEmit`, `vitest run`, `npm run build`).
