import { Check, Download, LocateFixed, Navigation, Search, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { distanceKm } from '../geo';
import { type CityFile, type Place, nearestCity, searchCities } from '../places/cities';
import { dayTimes } from '../prayer/times';
import { qibla } from '../qibla/heading';
import { SAVE_MESSAGES, findArea, isBundled, useSaveArea } from '../store/areas';
import { update, useStore } from '../store/store';
import { clock, dayAt } from '../time';
import { Page } from './Page';

const SUGGESTED = ['La Mecque', 'Médine', 'Touba', 'Casablanca', 'Istanbul', 'Paris'];
/** Beyond this, the closest city would give a misleading name. */
const SAME_CITY_KM = 40;

const LOCATION_ERRORS: Record<number, string> = {
  1: 'La position est refusée. Autorisez-la dans les réglages du navigateur, ou cherchez votre ville.',
  2: 'La position est introuvable. Sortez à l’air libre, ou cherchez votre ville.',
  3: 'La position met trop de temps à arriver. Réessayez, ou cherchez votre ville.',
};

function City({ place, onChoose }: { place: Place; onChoose: (place: Place) => void }) {
  const settings = useStore();
  const { state, save } = useSaveArea(place);
  const times = dayTimes(dayAt(new Date(), place.timeZone), place, settings);
  const area = findArea(settings.areas, place);
  const isReady = area !== undefined || isBundled(place);
  return (
    <li>
      <button
        type="button"
        className="city"
        onClick={() => {
          onChoose(place);
        }}
      >
        <span className="direction" aria-hidden="true">
          <Navigation size={18} style={{ rotate: `${qibla(place) - 45}deg` }} />
        </span>
        <span className="name">
          {place.name}
          <small>
            {place.country}
            {times && `, Maghrib\u00a0à\u00a0${clock(times.maghrib, place.timeZone)}`}
          </small>
        </span>
      </button>
      {isReady ? (
        <span className="ready">
          <Check size={17} strokeWidth={2.4} aria-hidden="true" />
          Prête
        </span>
      ) : (
        <button
          type="button"
          className="save"
          disabled={state === 'loading'}
          onClick={save}
          aria-label={`Enregistrer ${place.name}`}
        >
          <Download size={18} aria-hidden="true" />
          {state === 'loading' ? 'En cours' : 'Enregistrer'}
        </button>
      )}
      {area && (
        <button
          type="button"
          className="icon-button"
          aria-label={`Retirer ${place.name} du téléphone`}
          onClick={() => {
            update({ areas: settings.areas.filter((other) => other !== area) });
          }}
        >
          <Trash2 size={18} aria-hidden="true" />
        </button>
      )}
      <p role="status" className="message">
        {SAVE_MESSAGES[state]}
      </p>
    </li>
  );
}

export function Travel() {
  const { areas } = useStore();
  const [, navigate] = useLocation();
  const [file, setFile] = useState<CityFile>();
  const [text, setText] = useState('');
  const [isLocating, setIsLocating] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    void import('../places/cities.json').then(({ default: cities }) => {
      setFile(cities as unknown as CityFile);
    });
  }, []);

  const choose = (place: Place) => {
    update({ place });
    navigate('/');
  };

  const locate = () => {
    if (!file) return;
    setError('');
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords: { latitude, longitude } }) => {
        const nearest = nearestCity(file, { latitude, longitude });
        const isClose = nearest && distanceKm(nearest, { latitude, longitude }) <= SAME_CITY_KM;
        choose({
          name: isClose ? nearest.name : 'Ma position',
          country: nearest?.country ?? '',
          countryCode: nearest?.countryCode ?? '',
          latitude,
          longitude,
          // On the spot, the clock of the phone is the one people live by, even close to a border.
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        });
      },
      ({ code }) => {
        setIsLocating(false);
        setError(LOCATION_ERRORS[code] ?? 'La position est introuvable. Cherchez votre ville.');
      },
      { enableHighAccuracy: true, timeout: 20_000, maximumAge: 60_000 },
    );
  };

  const isSearching = text.trim() !== '';
  const found = file && isSearching ? searchCities(file, text, 12) : [];
  const saved = areas.map(({ place }) => place);
  const suggested = file
    ? SUGGESTED.flatMap((name) => searchCities(file, name, 1)).filter(
        (place) => !saved.some((other) => distanceKm(other, place) < 1),
      )
    : [];

  return (
    <Page title="Voyage">
      <div className="body">
        <h2 className="question">Où allez-vous ?</h2>
        <div className="field">
          <Search size={20} aria-hidden="true" />
          <input
            type="search"
            aria-label="Ville ou pays"
            placeholder="Ville ou pays"
            autoComplete="off"
            value={text}
            onChange={(event) => {
              setText(event.target.value);
            }}
          />
        </div>
        <button type="button" className="row" disabled={isLocating || !file} onClick={locate}>
          <LocateFixed size={21} aria-hidden="true" />
          {isLocating ? 'Recherche de la position...' : 'Utiliser ma position'}
        </button>
        <p role="alert" className="error">
          {error}
        </p>
        {isSearching ? (
          <>
            <p role="status" className="hint">
              {file && found.length === 0
                ? 'Aucune ville trouvée. Essayez une grande ville voisine, ou utilisez votre position.'
                : `${found.length} ${found.length > 1 ? 'villes trouvées' : 'ville trouvée'}`}
            </p>
            <ul className="cities">
              {found.map((place) => (
                <City key={`${place.name}${place.latitude}`} place={place} onChoose={choose} />
              ))}
            </ul>
          </>
        ) : (
          <>
            <h2>Avant de partir</h2>
            <p className="hint">
              Horaires et qibla marchent partout sans connexion. Enregistrez une ville pour garder aussi ses mosquées.
            </p>
            <ul className="cities">
              {[...saved, ...suggested].map((place) => (
                <City key={`${place.name}${place.latitude}`} place={place} onChoose={choose} />
              ))}
            </ul>
          </>
        )}
      </div>
    </Page>
  );
}
