import { CalendarDays, ChevronRight } from 'lucide-react';
import { Link } from 'wouter';
import { longDate } from '../lib/dates';
import { useNow } from '../lib/useNow';
import { hijriDate } from '../prayer/hijri';
import { NAMES } from '../prayer/names';
import { dayTimes, nextPrayer } from '../prayer/times';
import { useStore } from '../store/store';
import { clock, dayAt, duration } from '../time';
import { HomeFrame } from './Page';
import { Sky } from './Sky';
import { star } from './polar';

const ROWS = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;

export function Home() {
  const now = useNow();
  const state = useStore();
  const { place } = state;
  const next = nextPrayer(now, place, state);
  const times = next && dayTimes(next.day, place, state);
  const today = dayAt(now, place.timeZone);
  const isTomorrow = next !== undefined && next.day.day !== today.day && next.at > now && next.prayer === 'fajr';
  const iqama = next && state.iqama[next.prayer];

  return (
    <HomeFrame>
      <div className="hero">
        <p className="date">
          {longDate(today)}, {hijriDate(today, state.hijriCorrection)}
        </p>
        {next && (
          <>
            <p className="label">Prochaine prière</p>
            <h1>
              {NAMES[next.prayer].fr}
              {isTomorrow && ' demain'}
            </h1>
            <p className="big">{clock(next.at, place.timeZone)}</p>
            <p className="in">
              dans {duration(next.at.getTime() - now.getTime())}
              {iqama ? `, iqama à ${clock(new Date(next.at.getTime() + iqama * 60_000), place.timeZone)}` : ''}
            </p>
          </>
        )}
      </div>
      {next && times ? (
        <>
          <Sky now={now} times={times} next={next.prayer} location={place} timeZone={place.timeZone} />
          <ul className="times" aria-label={isTomorrow ? 'Horaires de demain' : 'Horaires du jour'}>
            {ROWS.map((name) => {
              const isNext = name === next.prayer;
              const state = isNext ? 'next' : times[name] < now ? 'past' : '';
              return (
                <li key={name} className={`${state} ${name}`} aria-current={isNext ? 'time' : undefined}>
                  <svg className="mark" viewBox="-10 -10 20 20" aria-hidden="true">
                    <path d={star(isNext ? 9 : 4.5)} />
                    {isNext && <circle r="3" />}
                  </svg>
                  <span className="name">
                    {NAMES[name].fr} <small lang="wo">{NAMES[name].wo}</small>
                  </span>
                  <span className="leader" />
                  <span className="arabic" lang="ar" dir="rtl">
                    {NAMES[name].ar}
                  </span>
                  <b>{clock(times[name], place.timeZone)}</b>
                </li>
              );
            })}
          </ul>
        </>
      ) : (
        <div className="body">
          <p role="alert">
            Ici et à cette date, le soleil ne se lève pas ou ne se couche pas : aucun horaire ne peut être calculé.
            Suivez la mosquée la plus proche.
          </p>
        </div>
      )}
      <Link href="/mois" className="more">
        <CalendarDays size={20} strokeWidth={1.7} aria-hidden="true" />
        <span>Horaires du mois</span>
        <ChevronRight size={18} aria-hidden="true" />
      </Link>
    </HomeFrame>
  );
}
