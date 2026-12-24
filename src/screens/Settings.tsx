import { Minus, Plus } from 'lucide-react';
import { hijriDate } from '../prayer/hijri';
import { METHOD_NAMES, NAMES } from '../prayer/names';
import { METHODS, PRAYERS, dayTimes } from '../prayer/times';
import { update, useStore } from '../store/store';
import { clock, dayAt } from '../time';
import { APP_NAME, Page } from './Page';
import { Seal } from './Seal';

interface StepperProps {
  label: string;
  /** What the value gives, such as the time after the change. */
  detail: string;
  value: number;
  text: string;
  min: number;
  max: number;
  onChange: (value: number) => void;
}

function Stepper({ label, detail, value, text, min, max, onChange }: StepperProps) {
  return (
    <li>
      <div role="group" aria-label={label}>
        <span className="name">
          {label}
          <small>{detail}</small>
        </span>
        <button
          type="button"
          className="icon-button"
          aria-label={`Diminuer, ${label}`}
          disabled={value <= min}
          onClick={() => {
            onChange(value - 1);
          }}
        >
          <Minus size={18} aria-hidden="true" />
        </button>
        <output>{text}</output>
        <button
          type="button"
          className="icon-button"
          aria-label={`Augmenter, ${label}`}
          disabled={value >= max}
          onClick={() => {
            onChange(value + 1);
          }}
        >
          <Plus size={18} aria-hidden="true" />
        </button>
      </div>
    </li>
  );
}

const signed = (value: number, unit: string): string =>
  `${value > 0 ? '+' : value < 0 ? '−' : ''}${Math.abs(value)} ${unit}`;

export function Settings() {
  const state = useStore();
  const { place, method, offsets, iqama, hijriCorrection } = state;
  const today = dayAt(new Date(), place.timeZone);
  const times = dayTimes(today, place, state);
  const at = (time: Date | undefined, minutes = 0) =>
    time ? clock(new Date(time.getTime() + minutes * 60_000), place.timeZone) : '-';

  return (
    <Page title="Réglage des horaires">
      <div className="body">
        <fieldset className="options">
          <legend>Méthode de calcul</legend>
          {METHODS.map((name) => {
            const preview = dayTimes(today, place, { method: name, offsets });
            return (
              <label key={name}>
                <input
                  type="radio"
                  name="method"
                  checked={method === name}
                  onChange={() => {
                    update({ method: name });
                  }}
                />
                <span className="name">
                  {METHOD_NAMES[name].angles}
                  <small>
                    {METHOD_NAMES[name].origin}. Fajr {at(preview?.fajr)}, Isha {at(preview?.isha)}
                  </small>
                </span>
              </label>
            );
          })}
        </fieldset>
        <h2>Suivre ma mosquée</h2>
        <p className="hint">Ajustez à la minute près, d’après l’affichage de votre mosquée.</p>
        <ul className="steppers">
          {PRAYERS.map((prayer) => (
            <Stepper
              key={prayer}
              label={NAMES[prayer].fr}
              detail={at(times?.[prayer])}
              value={offsets[prayer]}
              text={signed(offsets[prayer], 'min')}
              min={-60}
              max={60}
              onChange={(value) => {
                update({ offsets: { ...offsets, [prayer]: value } });
              }}
            />
          ))}
        </ul>
        <h2>Iqama</h2>
        <p className="hint">Le temps entre l’appel et le début de la prière dans votre mosquée.</p>
        <ul className="steppers">
          {PRAYERS.map((prayer) => (
            <Stepper
              key={prayer}
              label={`Iqama ${NAMES[prayer].fr}`}
              detail={iqama[prayer] ? `Prière à ${at(times?.[prayer], iqama[prayer])}` : 'Non affichée'}
              value={iqama[prayer]}
              text={`${iqama[prayer]} min`}
              min={0}
              max={90}
              onChange={(value) => {
                update({ iqama: { ...iqama, [prayer]: value } });
              }}
            />
          ))}
        </ul>
        <h2>Date hégirienne</h2>
        <p className="hint">Elle est calculée. Corrigez-la selon l’observation de la lune dans votre pays.</p>
        <ul className="steppers">
          <Stepper
            label="Correction"
            detail={hijriDate(today, hijriCorrection)}
            value={hijriCorrection}
            text={signed(hijriCorrection, 'j')}
            min={-2}
            max={2}
            onChange={(value) => {
              update({ hijriCorrection: value });
            }}
          />
        </ul>
        <h2>Vos données</h2>
        <p className="hint">
          Tout reste sur ce téléphone : ni compte, ni publicité, ni statistiques. Pour télécharger les mosquées d’une
          ville, l’application envoie seulement une position arrondie à environ un kilomètre aux serveurs
          d’OpenStreetMap.
        </p>
        <p className="signature">
          <Seal size={112} />
          <strong>{APP_NAME}</strong>
          L’étoile qui guidait les voyageurs
        </p>
      </div>
    </Page>
  );
}
