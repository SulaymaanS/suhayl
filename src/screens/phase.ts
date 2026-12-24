import { useEffect } from 'react';
import { useNow } from '../lib/useNow';
import { type SunPosition, sunPosition } from '../prayer/sun';
import { useStore } from '../store/store';

export type Phase = 'day' | 'dusk' | 'night';

/** The look of the app follows the real height of the sun, at dawn as in the evening. */
export function skyPhase({ altitude }: SunPosition): Phase {
  if (altitude > 6) return 'day';
  return altitude > -6 ? 'dusk' : 'night';
}

const BAR_COLORS: Record<Phase, string> = { day: '#faf4e4', dusk: '#fbeedd', night: '#11122b' };

/** The look of a screen. Some, such as the qibla, always wear the one of the night. */
export function usePhase(forced?: Phase): Phase {
  const now = useNow();
  const { place } = useStore();
  const phase = forced ?? skyPhase(sunPosition(now, place));
  useEffect(() => {
    // The status bar of the phone continues the page.
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BAR_COLORS[phase]);
    document.body.dataset['phase'] = phase;
  }, [phase]);
  return phase;
}
