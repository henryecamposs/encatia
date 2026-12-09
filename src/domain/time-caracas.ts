import type { DayKey, WeeklySchedule } from './types';

export const CARACAS_TIMEZONE = 'America/Caracas';

const WEEKDAY_MAP: Record<string, DayKey> = {
  Mon: 'mon',
  Tue: 'tue',
  Wed: 'wed',
  Thu: 'thu',
  Fri: 'fri',
  Sat: 'sat',
  Sun: 'sun',
};

const PREVIOUS_DAY: Record<DayKey, DayKey> = {
  mon: 'sun',
  tue: 'mon',
  wed: 'tue',
  thu: 'wed',
  fri: 'thu',
  sat: 'fri',
  sun: 'sat',
};

export interface CaracasTimeParts {
  dayKey: DayKey;
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  minutesSinceMidnight: number;
  isoCaracas: string;
}

/**
 * Obtiene fecha y hora actual estrictamente en America/Caracas (UTC-4),
 * independiente de la zona horaria del navegador o del servidor de pruebas.
 */
export function getCaracasNow(now: Date = new Date()): CaracasTimeParts {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: CARACAS_TIMEZONE,
    weekday: 'short',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });

  const parts = formatter.formatToParts(now);
  const pick = (type: Intl.DateTimeFormatPartTypes): string =>
    parts.find((p) => p.type === type)?.value ?? '';

  const weekdayShort = pick('weekday');
  const dayKey: DayKey = WEEKDAY_MAP[weekdayShort] ?? 'mon';
  const year = Number(pick('year'));
  const month = Number(pick('month'));
  const day = Number(pick('day'));
  const hourRaw = Number(pick('hour'));
  const hour = hourRaw === 24 ? 0 : hourRaw;
  const minute = Number(pick('minute'));
  const second = pick('second') || '00';

  const pad = (n: number) => String(n).padStart(2, '0');
  const isoCaracas = `${year}-${pad(month)}-${pad(day)}T${pad(hour)}:${pad(minute)}:${second}-04:00`;

  return {
    dayKey,
    year,
    month,
    day,
    hour,
    minute,
    minutesSinceMidnight: hour * 60 + minute,
    isoCaracas,
  };
}

export function parseTimeToMinutes(hhmm: string): number {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

/**
 * Determina si un comercio está abierto en este momento (hora Venezuela UTC-4).
 * Soporta turnos diurnos normales y turnos nocturnos que cruzan medianoche (ej. 18:00 - 01:00).
 */
export function isBusinessOpenNow(schedule?: WeeklySchedule | null, now: Date = new Date()): boolean {
  if (!schedule) return false;
  const { dayKey, minutesSinceMidnight } = getCaracasNow(now);

  // 1) Evaluar horario del día actual
  const todaySlot = schedule[dayKey];
  if (todaySlot && !todaySlot.closed) {
    const openMin = parseTimeToMinutes(todaySlot.open);
    const closeMin = parseTimeToMinutes(todaySlot.close);

    if (closeMin > openMin) {
      // Horario diurno estándar (ej. 08:00 - 18:00)
      if (minutesSinceMidnight >= openMin && minutesSinceMidnight < closeMin) {
        return true;
      }
    } else if (closeMin < openMin) {
      // Horario nocturno que abre hoy y cierra mañana (ej. 18:00 - 01:00)
      if (minutesSinceMidnight >= openMin) {
        return true;
      }
    }
  }

  // 2) Evaluar si el día anterior tenía turno nocturno aún vigente pasada la medianoche
  const prevDayKey = PREVIOUS_DAY[dayKey];
  const prevSlot = schedule[prevDayKey];
  if (prevSlot && !prevSlot.closed) {
    const prevOpenMin = parseTimeToMinutes(prevSlot.open);
    const prevCloseMin = parseTimeToMinutes(prevSlot.close);
    if (prevCloseMin < prevOpenMin && minutesSinceMidnight < prevCloseMin) {
      return true;
    }
  }

  return false;
}

export function isExpiredTimestamp(iso: string | null | undefined, now: Date = new Date()): boolean {
  if (!iso) return true;
  const targetMs = Date.parse(iso);
  if (Number.isNaN(targetMs)) return true;
  return targetMs <= now.getTime();
}

export function addHoursCaracasIso(hours: number, baseDate: Date = new Date()): string {
  const future = new Date(baseDate.getTime() + hours * 3_600_000);
  return getCaracasNow(future).isoCaracas;
}

export function formatCaracasShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('es-VE', {
    timeZone: CARACAS_TIMEZONE,
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(date);
}

/**
 * Formatea el tiempo restante para ofertas:
 * "Quedan 2h", "Quedan 4 días", "Queda 1 semana", "Queda 1 mes", etc.
 */
export function formatRemainingTimeCaracas(iso: string, now: Date = new Date()): string {
  const targetMs = Date.parse(iso);
  if (Number.isNaN(targetMs)) return '—';

  const diffMs = targetMs - now.getTime();
  if (diffMs <= 0) return 'Vencida';

  const diffMinutes = Math.round(diffMs / 60_000);
  const diffHours = Math.round(diffMs / 3_600_000);
  const diffDays = Math.round(diffMs / 86_400_000);

  if (diffMinutes < 60) {
    return diffMinutes <= 1 ? 'Queda 1 min' : `Quedan ${diffMinutes} min`;
  }

  if (diffHours < 24) {
    return diffHours === 1 ? 'Queda 1h' : `Quedan ${diffHours}h`;
  }

  if (diffDays < 7) {
    return diffDays === 1 ? 'Queda 1 día' : `Quedan ${diffDays} días`;
  }

  const diffWeeks = Math.round(diffDays / 7);
  if (diffDays < 30) {
    return diffWeeks === 1 ? 'Queda 1 semana' : `Quedan ${diffWeeks} semanas`;
  }

  const diffMonths = Math.round(diffDays / 30);
  if (diffMonths <= 1) {
    return 'Queda 1 mes';
  }

  return `Quedan ${diffMonths} meses`;
}

/**
 * Formatea la antigüedad de suscripción o publicación ("Hace 5 días", "Hoy").
 * Si tiene 4 días o menos (`<= 4`), marca `isNew: true` para mostrar el badge "Nuevo".
 */
export function formatPublishedAgeCaracas(
  iso: string,
  now: Date = new Date(),
): { label: string; isNew: boolean } {
  const createdMs = Date.parse(iso);
  if (Number.isNaN(createdMs)) return { label: 'Reciente', isNew: false };

  const diffMs = Math.max(0, now.getTime() - createdMs);
  const diffDays = Math.floor(diffMs / 86_400_000);
  const isNew = diffDays <= 4;

  if (diffDays === 0) return { label: 'Hoy', isNew };
  if (diffDays === 1) return { label: 'Hace 1 día', isNew };
  if (diffDays < 30) return { label: `Hace ${diffDays} días`, isNew };

  const diffMonths = Math.max(1, Math.floor(diffDays / 30));
  return {
    label: diffMonths === 1 ? 'Hace 1 mes' : `Hace ${diffMonths} meses`,
    isNew: false,
  };
}
