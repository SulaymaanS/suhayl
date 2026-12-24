import { Compass as CompassIcon, Sun } from 'lucide-react';
import { useEffect } from 'react';
import { distanceKm, turn } from '../geo';
import { useNow } from '../lib/useNow';
import { sunPosition } from '../prayer/sun';
import { KAABA, qibla } from '../qibla/heading';
import { useHeading } from '../qibla/useHeading';
import { useStore } from '../store/store';
import { clock } from '../time';
import { Page } from './Page';
import { polar, star } from './polar';

const CENTER = 180;
const RADIUS = 128;
/** Close enough: a hand does not hold a phone better than this. */
const ALIGNED = 4;

const point = (angle: number, radius: number) => polar(angle, radius, CENTER, CENTER);
const path = (...corners: { x: number; y: number }[]) => `M${corners.map(({ x, y }) => `${x} ${y}`).join('L')}Z`;
const MIDDLE = { x: CENTER, y: CENTER };

/** One point of a compass rose, lit on its left side. */
function Ray({ angle, length, width }: { angle: number; length: number; width: number }) {
  const tip = point(angle, length);
  return (
    <>
      <path d={path(MIDDLE, point(angle - 45, width), tip)} fill="url(#light)" />
      <path d={path(MIDDLE, point(angle + 45, width), tip)} fill="url(#shade)" />
    </>
  );
}

function Compass({ up, direction, left, sun }: { up: number; direction: number; left?: number; sun?: number }) {
  const goal = direction - up;
  const kaaba = point(goal, RADIUS + 9);
  const sunAt = sun === undefined ? undefined : point(sun - up, RADIUS + 9);
  const from = point(0, 162);
  const to = point(goal - Math.sign(left ?? 0) * 11, 162);
  return (
    <svg className="compass" viewBox="0 6 360 348" aria-hidden="true">
      <defs>
        <linearGradient id="light" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff1c9" />
          <stop offset="1" stopColor="#d9a94f" />
        </linearGradient>
        <linearGradient id="shade" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#b98436" />
          <stop offset="1" stopColor="#7a521d" />
        </linearGradient>
        <radialGradient id="halo">
          <stop offset=".62" stopColor="#dcb15c" stopOpacity="0" />
          <stop offset=".78" stopColor="#dcb15c" stopOpacity=".34" />
          <stop offset="1" stopColor="#dcb15c" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx={CENTER} cy={CENTER} r="172" fill="url(#halo)" />
      <circle cx={CENTER} cy={CENTER} r={RADIUS + 9} className="ring" />
      <circle cx={CENTER} cy={CENTER} r={RADIUS + 18} className="line" />
      <circle cx={CENTER} cy={CENTER} r={RADIUS} className="line" />
      <circle cx={CENTER} cy={CENTER} r="84" className="line faint" />
      {Array.from({ length: 72 }, (_, index) => index * 5).map((angle) => (
        <path
          key={angle}
          d={path(point(angle - up, RADIUS), point(angle - up, angle % 15 ? RADIUS - 5 : RADIUS - 10))}
          className={angle % 15 ? 'line faint' : 'line'}
        />
      ))}
      <g opacity=".62">
        {[45, 135, 225, 315].map((angle) => (
          <Ray key={angle} angle={angle - up} length={66} width={13} />
        ))}
        {[0, 90, 180, 270].map((angle) => (
          <Ray key={angle} angle={angle - up} length={90} width={17} />
        ))}
      </g>
      {(['N', 'E', 'S', 'O'] as const).map((name, index) => {
        const at = point(index * 90 - up, 104);
        return (
          <text key={name} x={at.x} y={at.y + 7} className={name === 'N' ? 'north' : undefined}>
            {name}
          </text>
        );
      })}
      <Ray angle={goal + 180} length={46} width={9} />
      <Ray angle={goal} length={RADIUS - 8} width={11} />
      <circle cx={CENTER} cy={CENTER} r="8" fill="url(#light)" stroke="#11122b" strokeWidth="2" />
      {sunAt && (
        <g transform={`translate(${sunAt.x} ${sunAt.y})`}>
          <circle r="11" fill="#11122b" stroke="#dcb15c" />
          <circle r="5" fill="#fff1c9" />
        </g>
      )}
      <g transform={`translate(${kaaba.x} ${kaaba.y})`}>
        <path d={star(25)} fill="url(#light)" stroke="#11122b" strokeWidth="2" />
        <path d="M-8 -6.5L0 -10 8 -6.5V7L0 10.5 -8 7Z" fill="#1c1530" />
        <path d="M-8 -3L0 .6 8 -3" fill="none" stroke="#e8c376" strokeWidth="1.8" />
      </g>
      {left !== undefined && Math.abs(left) > 16 && (
        <path d={`M${from.x} ${from.y}A162 162 0 0 ${left > 0 ? 1 : 0} ${to.x} ${to.y}`} className="turn" />
      )}
      {left !== undefined && <path d="M180 8l9 17-9-5-9 5z" fill="#fff1c9" />}
    </svg>
  );
}

export function Qibla() {
  const { place } = useStore();
  const now = useNow();
  const { state, heading, ask } = useHeading(place);
  const direction = qibla(place);
  const sun = sunPosition(now, place);
  const left = heading === undefined ? undefined : Math.round(turn(heading, direction));
  const isAligned = left !== undefined && Math.abs(left) <= ALIGNED;

  useEffect(() => {
    // Missing on iPhones, despite its type.
    if (isAligned) (navigator as Partial<Navigator>).vibrate?.(60);
  }, [isAligned]);

  const fromShadow = Math.round(turn(sun.azimuth + 180, direction));

  return (
    <Page title="Qibla" kind="prayers" phase="night">
      <Compass
        up={heading ?? 0}
        direction={direction}
        {...(left !== undefined && { left })}
        {...(sun.altitude > 0 && { sun: sun.azimuth })}
      />
      <div className={isAligned ? 'instruction aligned' : 'instruction'}>
        <p role="status" className={isAligned ? 'headline' : 'hidden'}>
          {isAligned ? 'Vous êtes face à la qibla' : ''}
        </p>
        {!isAligned && (
          <p className="headline">
            {left === undefined ? `À ${Math.round(direction)}° du nord` : `Tournez de ${Math.abs(left)}°`}
          </p>
        )}
        {!isAligned && (
          <p>
            {left === undefined
              ? 'dans le sens des aiguilles d’une montre'
              : `vers la ${left > 0 ? 'droite' : 'gauche'}`}
          </p>
        )}
        {state === 'ask' && (
          <button type="button" className="primary" onClick={() => void ask()}>
            <CompassIcon size={20} aria-hidden="true" />
            Activer la boussole
          </button>
        )}
      </div>
      <div className="sheet">
        {(state === 'none' || state === 'refused') && (
          <p className="notice">
            {state === 'none'
              ? 'Cet appareil n’a pas de boussole. Le dessin est orienté vers le nord.'
              : 'La boussole a été refusée. Le dessin est orienté vers le nord.'}
          </p>
        )}
        {state === 'on' && (
          <p className="notice">
            Tenez le téléphone à plat, loin du métal. Si l’aiguille semble fausse, dessinez un huit en l’air.
          </p>
        )}
        <dl>
          <div>
            <dt>Depuis le nord</dt>
            <dd>{Math.round(direction)}°</dd>
          </div>
          <div>
            <dt>Distance de La Mecque</dt>
            <dd>{Math.round(distanceKm(place, KAABA)).toLocaleString('fr-FR')} km</dd>
          </div>
          <div>
            <dt>Lieu</dt>
            <dd>{place.name}</dd>
          </div>
        </dl>
        {/* Near the top of the sky the shadow is too short to give a direction. */}
        {sun.altitude > 4 && sun.altitude < 75 && (
          <div className="tip">
            <Sun size={22} aria-hidden="true" />
            <p>
              <strong>Vérifiez avec le soleil.</strong> À {clock(now, place.timeZone)}, placez-vous face à votre ombre
              {Math.abs(fromShadow) <= 2
                ? ' : vous êtes face à la qibla.'
                : `, puis tournez de ${Math.abs(fromShadow)}° vers la ${fromShadow > 0 ? 'droite' : 'gauche'}.`}
            </p>
          </div>
        )}
      </div>
    </Page>
  );
}
