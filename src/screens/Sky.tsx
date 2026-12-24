import { NAMES } from '../prayer/names';
import type { SunPosition } from '../prayer/sun';
import { sunPosition } from '../prayer/sun';
import { type DayTimes, type Location, PRAYERS, type Prayer } from '../prayer/times';
import { clock } from '../time';
import { star } from './polar';

const WIDTH = 360;
const HORIZON = 106;
const HEIGHT = 174;
const RULER = 152;
const HOUR = 3_600_000;

interface Props {
  now: Date;
  times: DayTimes;
  next: Prayer;
  location: Location;
  timeZone: string;
}

/** Where the name of a prayer stands around its point. */
const LABELS: Record<Prayer, { dx: number; dy: number; anchor: 'start' | 'middle' }> = {
  fajr: { dx: 0, dy: 20, anchor: 'middle' },
  dhuhr: { dx: 0, dy: -13, anchor: 'middle' },
  asr: { dx: 12, dy: -1, anchor: 'start' },
  maghrib: { dx: 12, dy: -6, anchor: 'start' },
  isha: { dx: 0, dy: 20, anchor: 'middle' },
};

/** The course of the sun through the day of the place. Prayers are positions of the sun, so they sit on it. */
export function Sky({ now, times, next, location, timeZone }: Props) {
  const noon = times.dhuhr.getTime();
  const half = Math.max(8 * HOUR, noon - times.fajr.getTime(), times.isha.getTime() - noon);
  const scale = (WIDTH / 2 - 27) / half;
  const highest = sunPosition(times.dhuhr, location).altitude;
  const above = Math.min(1.75, 82 / highest);
  const x = (time: number) => WIDTH / 2 + (time - noon) * scale;
  const y = ({ altitude }: SunPosition) => HORIZON - altitude * (altitude > 0 ? above : 1.15);
  const at = (time: number) => ({ cx: x(time), cy: y(sunPosition(new Date(time), location)) });

  const edge = WIDTH / 2 / scale;
  const curve = Array.from({ length: 121 }, (_, index) => at(noon + (index / 60 - 1) * edge))
    .map(({ cx, cy }) => `${cx.toFixed(1)},${cy.toFixed(1)}`)
    .join(' ');
  const sun = at(now.getTime());
  const isUp = sun.cy < HORIZON + 3;

  // The ruler: whole hours on the clock of the place.
  const [hour = 0, minute = 0] = clock(times.dhuhr, timeZone).split(':').map(Number);
  const hours = Array.from({ length: 25 }, (_, index) => {
    const shift = index - 12;
    return { name: (hour + shift + 24) % 24, at: x(noon + shift * HOUR - minute * 60_000) };
  }).filter((mark) => mark.at > 12 && mark.at < WIDTH - 12);

  return (
    <svg className="arc" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} aria-hidden="true">
      <defs>
        <radialGradient id="glow">
          <stop offset="0" stopColor="var(--sun)" stopOpacity=".95" />
          <stop offset=".4" stopColor="var(--sun)" stopOpacity=".35" />
          <stop offset="1" stopColor="var(--sun)" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="hill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--sun)" stopOpacity=".5" />
          <stop offset="1" stopColor="var(--sun)" stopOpacity=".04" />
        </linearGradient>
        <clipPath id="above">
          <rect y="-60" width={WIDTH} height={HORIZON + 60} />
        </clipPath>
        <clipPath id="below">
          <rect y={HORIZON} width={WIDTH} height="30" />
        </clipPath>
      </defs>
      <g clipPath="url(#above)">
        <polygon points={`0,${HEIGHT} ${curve} ${WIDTH},${HEIGHT}`} fill="url(#hill)" />
        <polyline points={curve} fill="none" stroke="var(--gold)" strokeWidth="1.8" />
        <circle {...sun} r="40" fill="url(#glow)" />
      </g>
      <polyline
        points={curve}
        clipPath="url(#below)"
        fill="none"
        stroke="var(--gold)"
        strokeWidth="1.6"
        strokeDasharray="1 5"
        strokeLinecap="round"
      />
      <path d={`M0 ${HORIZON}H${WIDTH}`} stroke="var(--gold)" strokeOpacity=".55" />
      <path d={`M${x(noon)} ${at(noon).cy}V${RULER}`} stroke="var(--gold)" strokeOpacity=".6" strokeDasharray="2 3" />
      <path d={`M0 ${RULER}H${WIDTH}`} stroke="var(--gold)" strokeOpacity=".55" />
      {hours.map((mark) => (
        <g key={mark.name}>
          <path d={`M${mark.at} ${RULER}v${mark.name % 3 ? 4 : 7}`} stroke="var(--gold)" />
          {mark.name % 3 === 0 && (
            <text x={mark.at} y={HEIGHT - 3} className="hour">
              {String(mark.name).padStart(2, '0')}
            </text>
          )}
        </g>
      ))}
      {isUp ? (
        <circle {...sun} r="9" fill="var(--sun)" stroke="var(--ground)" strokeWidth="2" />
      ) : (
        sun.cy < HORIZON + 30 && <circle {...sun} r="7" fill="var(--ground)" stroke="var(--gold)" strokeWidth="2" />
      )}
      {PRAYERS.map((prayer) => {
        const { cx, cy } = at(times[prayer].getTime());
        const { dx, dy, anchor } = LABELS[prayer];
        return (
          <g key={prayer} transform={`translate(${cx} ${cy})`}>
            <path
              d={star(prayer === next ? 9 : 5)}
              fill={prayer === next ? 'var(--accent)' : 'var(--gold)'}
              stroke="var(--ground)"
              strokeWidth="1.5"
            />
            <text x={dx} y={dy} textAnchor={anchor} className={prayer === next ? 'is-next' : undefined}>
              {NAMES[prayer].fr}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
