import { describe, expect, it } from 'vitest';
import { getCaracasNow, isBusinessOpenNow } from '../time-caracas';
import type { WeeklySchedule } from '../types';

const DAYTIME_SCHEDULE: WeeklySchedule = {
  mon: { open: '08:00', close: '18:00' },
  tue: { open: '08:00', close: '18:00' },
  wed: { open: '08:00', close: '18:00' },
  thu: { open: '08:00', close: '18:00' },
  fri: { open: '08:00', close: '18:00' },
  sat: { open: '09:00', close: '15:00' },
  sun: { open: '09:00', close: '13:00', closed: true },
};

const NIGHT_AREPERA_SCHEDULE: WeeklySchedule = {
  mon: { open: '18:00', close: '01:00' },
  tue: { open: '18:00', close: '01:00' },
  wed: { open: '18:00', close: '01:00' },
  thu: { open: '18:00', close: '01:00' },
  fri: { open: '18:00', close: '02:00' },
  sat: { open: '18:00', close: '02:00' },
  sun: { open: '18:00', close: '00:00', closed: true },
};

describe('time-caracas (America/Caracas UTC-4)', () => {
  it('evaluates regular daytime schedule strictly in Caracas UTC-4', () => {
    // 2026-11-30 is Monday. 18:00Z = 14:00 Caracas (open)
    const twoPmCaracas = new Date('2026-11-30T18:00:00Z');
    expect(getCaracasNow(twoPmCaracas).dayKey).toBe('mon');
    expect(isBusinessOpenNow(DAYTIME_SCHEDULE, twoPmCaracas)).toBe(true);

    // 2026-12-01T00:00:00Z = Monday 20:00 Caracas (closed)
    const eightPmCaracas = new Date('2026-12-01T00:00:00Z');
    expect(isBusinessOpenNow(DAYTIME_SCHEDULE, eightPmCaracas)).toBe(false);
  });

  it('respects closed days', () => {
    // 2026-11-29 is Sunday. 14:00Z = 10:00 Caracas
    const sundayMorning = new Date('2026-11-29T14:00:00Z');
    expect(getCaracasNow(sundayMorning).dayKey).toBe('sun');
    expect(isBusinessOpenNow(DAYTIME_SCHEDULE, sundayMorning)).toBe(false);
  });

  it('handles overnight schedules crossing midnight in Caracas UTC-4 (Review Focus #1)', () => {
    // Monday 23:30 Caracas = Tuesday 03:30Z -> OPEN
    const monLateNight = new Date('2026-12-01T03:30:00Z');
    expect(isBusinessOpenNow(NIGHT_AREPERA_SCHEDULE, monLateNight)).toBe(true);

    // Tuesday 00:30 Caracas (spillover from Monday 18:00-01:00) = Tuesday 04:30Z -> OPEN
    const tueAfterMidnight = new Date('2026-12-01T04:30:00Z');
    expect(isBusinessOpenNow(NIGHT_AREPERA_SCHEDULE, tueAfterMidnight)).toBe(true);

    // Tuesday 02:00 Caracas = Tuesday 06:00Z -> CLOSED
    const tueTwoAm = new Date('2026-12-01T06:00:00Z');
    expect(isBusinessOpenNow(NIGHT_AREPERA_SCHEDULE, tueTwoAm)).toBe(false);
  });
});
