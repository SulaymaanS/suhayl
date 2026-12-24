import { useCallback, useEffect, useRef, useState } from 'react';
import { type Coordinates, normalize, turn } from '../geo';
import { type Orientation, trueHeading } from './heading';

/** `ask`: an iPhone wants a tap before giving its compass. `none`: no compass on this device. */
export type CompassState = 'waiting' | 'ask' | 'on' | 'none' | 'refused';

interface AskingEvent {
  requestPermission?: () => Promise<'granted' | 'denied'>;
}

const orientationEvent = (): AskingEvent | undefined =>
  'DeviceOrientationEvent' in window ? (DeviceOrientationEvent as unknown as AskingEvent) : undefined;

/** Time left to a compass to speak before saying that there is none. */
const SILENCE = 2500;
/** Share of each new measure: the needle stays calm and still follows the hand. */
const SMOOTHING = 0.25;

export function useHeading(place: Coordinates) {
  const [state, setState] = useState<CompassState>(() => (orientationEvent()?.requestPermission ? 'ask' : 'waiting'));
  const [heading, setHeading] = useState<number>();
  const declination = useRef(0);
  const { latitude, longitude } = place;

  useEffect(() => {
    let isCurrent = true;
    void import('geomagnetism').then(({ default: geomagnetism }) => {
      if (!isCurrent) return;
      declination.current = geomagnetism
        .model(new Date(), { allowOutOfBoundsModel: true })
        .point([latitude, longitude]).decl;
    });
    return () => {
      isCurrent = false;
    };
  }, [latitude, longitude]);

  // Even before being asked: some browsers offer the question without needing the answer.
  const isListening = state !== 'refused';
  useEffect(() => {
    if (!isListening) return;
    const listen = (event: Event) => {
      const found = trueHeading(event as unknown as Orientation, screen.orientation.angle, declination.current);
      if (found === undefined) return;
      setState('on');
      setHeading((before) => (before === undefined ? found : normalize(before + turn(before, found) * SMOOTHING)));
    };
    // Chrome gives the north in an event of its own, Safari in the usual one.
    const names = ['deviceorientationabsolute', 'deviceorientation'];
    for (const name of names) window.addEventListener(name, listen);
    const timer = setTimeout(() => {
      setState((now) => (now === 'waiting' ? 'none' : now));
    }, SILENCE);
    return () => {
      clearTimeout(timer);
      for (const name of names) window.removeEventListener(name, listen);
    };
  }, [isListening]);

  const ask = useCallback(async () => {
    try {
      const answer = await orientationEvent()?.requestPermission?.();
      setState(answer === 'granted' ? 'waiting' : 'refused');
    } catch {
      setState('refused');
    }
  }, []);

  return { state, heading, ask };
}
