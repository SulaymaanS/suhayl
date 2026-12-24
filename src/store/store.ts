import { useSyncExternalStore } from 'react';
import { z } from 'zod';
import { packedMosque } from '../mosques/mosques';
import { METHODS, PRAYERS } from '../prayer/times';

const place = z.object({
  name: z.string(),
  country: z.string(),
  countryCode: z.string(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  timeZone: z.string().refine((timeZone) => {
    try {
      new Intl.DateTimeFormat('fr', { timeZone });
      return true;
    } catch {
      return false;
    }
  }),
});

const perPrayer = z.record(z.enum(PRAYERS), z.number().int().min(-60).max(90));

const state = z.object({
  place,
  method: z.enum(METHODS),
  offsets: perPrayer,
  /** Minutes between the call and the iqama in the mosque of the user. 0 hides it. */
  iqama: perPrayer,
  hijriCorrection: z.number().int().min(-2).max(2),
  /** Cities whose mosques were downloaded. */
  areas: z.array(z.object({ place, date: z.string(), mosques: z.array(packedMosque) })),
});

export type State = z.infer<typeof state>;
export type Area = State['areas'][number];

const NONE = { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 };

export const DEFAULTS: State = {
  place: {
    name: 'Dakar',
    country: 'Sénégal',
    countryCode: 'SN',
    latitude: 14.6928,
    longitude: -17.4467,
    timeZone: 'Africa/Dakar',
  },
  method: 'mwl',
  offsets: NONE,
  iqama: NONE,
  hijriCorrection: 0,
  areas: [],
};

const KEY = 'suhayl';

/** Each part is read on its own: one damaged setting must not erase the others. */
export function readState(stored: string | null): State {
  let raw: unknown;
  try {
    raw = JSON.parse(stored ?? '{}');
  } catch {
    return DEFAULTS;
  }
  if (typeof raw !== 'object' || raw === null) return DEFAULTS;
  const found: Record<string, unknown> = { ...DEFAULTS };
  for (const [name, schema] of Object.entries(state.shape)) {
    const parsed = schema.safeParse((raw as Record<string, unknown>)[name]);
    if (parsed.success) found[name] = parsed.data;
  }
  return found as State;
}

function load(): State {
  try {
    return readState(localStorage.getItem(KEY));
  } catch {
    // Storage refused by the browser: the app still works, without remembering.
    return DEFAULTS;
  }
}

let current: State | undefined;
const listeners = new Set<() => void>();
const getState = (): State => (current ??= load());

/** Returns false when the phone has no room left: nothing changes then. */
export function update(change: Partial<State>): boolean {
  const next = { ...getState(), ...change };
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    if (change.areas) return false;
  }
  current = next;
  for (const listener of listeners) listener();
  return true;
}

export function useStore(): State {
  return useSyncExternalStore((listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }, getState);
}
