import { Download, MapPin, Navigation } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'wouter';
import { longDate } from '../lib/dates';
import { type NearbyMosque, formatDistance, nearby, walkingMinutes } from '../mosques/mosques';
import { useHeading } from '../qibla/useHeading';
import { SAVE_MESSAGES, useKnownMosques, useSaveArea } from '../store/areas';
import { useStore } from '../store/store';
import { Page } from './Page';
import { freeSpot, polar, spread, star } from './polar';

const ON_RADAR = 5;
const LISTED = 25;
const RINGS = [0.25, 0.5, 1, 2, 5, 10, 25, 50, 100, 250, 500];
const CENTER = { x: 180, y: 150 };

const directions = [
  'au nord',
  'au nord-est',
  'à l’est',
  'au sud-est',
  'au sud',
  'au sud-ouest',
  'à l’ouest',
  'au nord-ouest',
];
const direction = (bearing: number): string => directions[Math.round(bearing / 45) % 8] ?? '';

/** Opens the map app of the phone, on Android as on iPhone. */
const routeTo = ({ latitude, longitude }: NearbyMosque): string =>
  `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`;

function Radar({ mosques, heading }: { mosques: NearbyMosque[]; heading: number | undefined }) {
  const farthest = mosques.at(-1)?.distance ?? 1;
  const limit = RINGS.find((ring) => ring >= farthest) ?? farthest;
  const radius = (distance: number) => 32 + (distance / limit) * 94;
  const up = heading ?? 0;
  const at = (angle: number, distance: number) => polar(angle - up, distance, CENTER.x, CENTER.y);
  const dots = spread(
    mosques.map(({ distance, bearing }) => at(bearing, radius(distance))),
    29,
  );
  return (
    <svg className="radar" viewBox="0 -2 360 304" aria-hidden="true">
      <defs>
        <radialGradient id="spot">
          <stop offset=".3" stopColor="var(--sun)" stopOpacity=".8" />
          <stop offset="1" stopColor="var(--sun)" stopOpacity="0" />
        </radialGradient>
      </defs>
      {heading !== undefined && <path d="M180 150L134 33A126 126 0 0 1 226 33Z" fill="var(--sun)" fillOpacity=".25" />}
      {[0, 90].map((angle) => {
        const [from, to] = [at(angle, 126), at(angle + 180, 126)];
        return <path key={angle} d={`M${from.x} ${from.y}L${to.x} ${to.y}`} className="line faint" />;
      })}
      <circle cx={CENTER.x} cy={CENTER.y} r="131" className="line" />
      {[0, limit / 4, limit / 2, limit].map((ring) => (
        <circle key={ring} cx={CENTER.x} cy={CENTER.y} r={radius(ring)} className="line" />
      ))}
      {[limit / 2, limit].map((ring) => {
        const label = freeSpot(radius(ring) - 9, CENTER, dots);
        return (
          <text key={ring} x={label.x} y={label.y + 4} className="distance">
            {formatDistance(ring)}
          </text>
        );
      })}
      {(['N', 'E', 'S', 'O'] as const).map((name, index) => {
        const { x, y } = at(index * 90, 142);
        return (
          <text key={name} x={x} y={y + 5} className={name === 'N' ? 'north' : undefined}>
            {name}
          </text>
        );
      })}
      {dots.map(({ x, y }, index) => (
        <g key={index} transform={`translate(${x} ${y})`}>
          <circle r={index === 0 ? 27 : 20} fill="url(#spot)" />
          {index === 0 ? (
            <path d={star(18)} fill="var(--accent)" />
          ) : (
            <circle r="12" fill="var(--panel)" stroke="var(--gold)" strokeWidth="1.5" />
          )}
          <text y="5" className={index === 0 ? 'number first' : 'number'}>
            {index + 1}
          </text>
        </g>
      ))}
      {heading === undefined ? (
        <circle cx={CENTER.x} cy={CENTER.y} r="6" fill="var(--ink)" />
      ) : (
        <path d="M180 138l9 23-9-5-9 5z" fill="var(--ink)" />
      )}
    </svg>
  );
}

function Missing() {
  const { place } = useStore();
  const { state, save } = useSaveArea(place);
  return (
    <div className="body missing">
      <h2>Les mosquées de {place.name} ne sont pas encore sur ce téléphone</h2>
      <p>Téléchargez-les une fois avec une connexion. Elles resteront ensuite disponibles partout.</p>
      <button type="button" className="primary" disabled={state === 'loading'} onClick={save}>
        <Download size={20} aria-hidden="true" />
        Télécharger les mosquées
      </button>
      <p role="status">{SAVE_MESSAGES[state]}</p>
    </div>
  );
}

export function Mosques() {
  const state = useStore();
  const { place } = state;
  const { heading } = useHeading(place);
  const known = useKnownMosques(state);
  const [isLong, setIsLong] = useState(false);
  const all = known?.mosques;
  const found = useMemo(() => (all ? nearby(place, all, LISTED) : []), [all, place]);
  const [year = 0, month = 1, day = 1] = (known?.date ?? '2026-1-1').split('-').map(Number);

  return (
    <Page title="Mosquées proches" kind="prayers">
      {known === undefined && <Missing />}
      {known && found.length === 0 && (
        <div className="body missing">
          <h2>Aucune mosquée connue autour de {place.name}</h2>
          <p>
            La carte OpenStreetMap n’en mentionne pas dans un rayon de 12 km. Il peut en exister : demandez sur place.
          </p>
        </div>
      )}
      {known && found.length > 0 && (
        <>
          <Radar mosques={found.slice(0, ON_RADAR)} heading={heading} />
          <div className="sheet">
            <p className="hint origin">
              <MapPin size={16} aria-hidden="true" />
              <span>
                Autour de {place.name}. <Link href="/voyage">Utiliser ma position</Link>
              </span>
            </p>
            <ol className="mosques">
              {found.slice(0, isLong ? LISTED : ON_RADAR).map((mosque, index) => (
                <li key={`${mosque.latitude},${mosque.longitude}`}>
                  <span className={index === 0 ? 'number first' : 'number'} aria-hidden="true">
                    {index + 1}
                  </span>
                  <span className="name">
                    {mosque.name ?? 'Mosquée sans nom connu'}
                    <small>
                      {formatDistance(mosque.distance)} {direction(mosque.bearing)}
                      {mosque.distance < 5 && `, ${walkingMinutes(mosque.distance)}\u00a0min\u00a0à\u00a0pied`}
                    </small>
                  </span>
                  <a
                    href={routeTo(mosque)}
                    target="_blank"
                    rel="noreferrer"
                    className={index === 0 ? 'primary' : 'icon-button go'}
                    aria-label={`Y aller : ${mosque.name ?? `mosquée numéro ${index + 1}`}`}
                  >
                    {index === 0 ? 'Y aller' : <Navigation size={20} aria-hidden="true" />}
                  </a>
                </li>
              ))}
            </ol>
            {!isLong && found.length > ON_RADAR && (
              <button
                type="button"
                className="secondary wide"
                onClick={() => {
                  setIsLong(true);
                }}
              >
                Voir plus de mosquées
              </button>
            )}
            <p className="hint source">
              Données ©{' '}
              <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
                les contributeurs d’OpenStreetMap
              </a>
              , {longDate({ year, month, day }).split(' ').slice(1).join(' ')} {year}. La liste n’est pas complète.
            </p>
          </div>
        </>
      )}
    </Page>
  );
}
