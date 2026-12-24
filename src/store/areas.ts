import { useCallback, useEffect, useRef, useState } from 'react';
import { type Coordinates, distanceKm } from '../geo';
import { downloadMosques } from '../mosques/download';
import { type Mosque, unpack } from '../mosques/mosques';
import type { Place } from '../places/cities';
import { type Area, type State, update, useStore } from './store';

/** A saved city answers for the places around it. */
const COVERED_KM = 10;

export const isBundled = (place: Pick<Place, 'countryCode'>): boolean => place.countryCode === 'SN';

export function findArea(areas: readonly Area[], from: Coordinates): Area | undefined {
  return areas
    .filter((area) => distanceKm(area.place, from) <= COVERED_KM)
    .sort((a, b) => distanceKm(a.place, from) - distanceKm(b.place, from))[0];
}

export interface KnownMosques {
  mosques: Mosque[];
  date: string;
}

/** The mosques stored on the phone for a place. `null` while reading, `undefined` when there are none. */
export function useKnownMosques({ areas, place }: State): KnownMosques | null | undefined {
  const [bundled, setBundled] = useState<KnownMosques>();
  const area = findArea(areas, place);
  const needsBundle = !area && isBundled(place);
  useEffect(() => {
    if (!needsBundle) return;
    void import('../mosques/senegal.json').then(({ default: { date, mosques } }) => {
      setBundled({ date, mosques: (mosques as Area['mosques']).map(unpack) });
    });
  }, [needsBundle]);
  if (area) return { date: area.date, mosques: area.mosques.map(unpack) };
  return needsBundle ? (bundled ?? null) : undefined;
}

export type SaveState = 'idle' | 'loading' | 'failed' | 'full';

/** Downloads the mosques of a city and keeps them for a trip without connection. */
export function useSaveArea(place: Place): { state: SaveState; save: () => void } {
  const { areas } = useStore();
  const [state, setState] = useState<SaveState>('idle');
  const controller = useRef<AbortController>(undefined);
  useEffect(
    () => () => {
      controller.current?.abort();
    },
    [],
  );
  const save = useCallback(() => {
    const { signal } = (controller.current = new AbortController());
    setState('loading');
    downloadMosques(place, signal).then(
      (mosques) => {
        const area = { place, date: new Date().toISOString().slice(0, 10), mosques };
        const others = areas.filter((other) => distanceKm(other.place, place) > 1);
        setState(update({ areas: [...others, area] }) ? 'idle' : 'full');
      },
      () => {
        if (!signal.aborted) setState('failed');
      },
    );
  }, [place, areas]);
  return { state, save };
}

export const SAVE_MESSAGES: Record<SaveState, string> = {
  idle: '',
  loading: 'Téléchargement des mosquées...',
  failed: 'Aucun serveur de carte ne répond. Vérifiez la connexion, puis réessayez dans quelques minutes.',
  full: 'Le téléphone n’a plus assez de place. Retirez une ville enregistrée.',
};
