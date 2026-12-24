import { ChevronLeft, ChevronRight, Share2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { isFriday, monthName, shortWeekday } from '../lib/dates';
import { shareFile } from '../lib/share';
import { methodLabel, monthPdf, monthRows } from '../prayer/month';
import { NAMES } from '../prayer/names';
import { PRAYERS } from '../prayer/times';
import { useStore } from '../store/store';
import { clock, dayAt } from '../time';
import { Page } from './Page';

export function Month() {
  const state = useStore();
  const { place } = state;
  const today = dayAt(new Date(), place.timeZone);
  const [shift, setShift] = useState(0);
  const todayRow = useRef<HTMLTableRowElement>(null);
  const [message, setMessage] = useState('');
  const index = today.year * 12 + today.month - 1 + shift;
  const [year, month] = [Math.floor(index / 12), (index % 12) + 1];
  const rows = monthRows(year, month, place, state);

  useEffect(() => {
    todayRow.current?.scrollIntoView({ block: 'center' });
  }, []);

  const share = async () => {
    const result = await shareFile(monthPdf(rows, place, state));
    setMessage(result === 'downloaded' ? 'Le PDF est dans vos téléchargements.' : '');
  };

  return (
    <Page title="Mois">
      <div className="month-picker">
        <button
          type="button"
          className="icon-button"
          aria-label="Mois précédent"
          onClick={() => {
            setShift(shift - 1);
          }}
        >
          <ChevronLeft size={22} aria-hidden="true" />
        </button>
        <h2 aria-live="polite">{monthName({ year, month, day: 1 })}</h2>
        <button
          type="button"
          className="icon-button"
          aria-label="Mois suivant"
          onClick={() => {
            setShift(shift + 1);
          }}
        >
          <ChevronRight size={22} aria-hidden="true" />
        </button>
      </div>
      <p className="hint center">
        {place.name}, {methodLabel(state).toLowerCase()}
      </p>
      <div className="table" role="region" aria-label="Horaires du mois" tabIndex={0}>
        <table>
          <thead>
            <tr>
              <th scope="col">
                <span className="hidden">Jour</span>
              </th>
              {PRAYERS.map((name) => (
                <th key={name} scope="col">
                  {name === 'maghrib' ? <abbr title="Maghrib">Magh.</abbr> : NAMES[name].fr}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ day, times }) => {
              const isToday = shift === 0 && day.day === today.day;
              return (
                <tr
                  key={day.day}
                  ref={isToday ? todayRow : undefined}
                  className={isToday ? 'today' : isFriday(day) ? 'friday' : ''}
                  aria-current={isToday ? 'date' : undefined}
                >
                  <th scope="row">
                    {shortWeekday(day)} {day.day}
                  </th>
                  {PRAYERS.map((name) => (
                    <td key={name}>{times ? clock(times[name], place.timeZone) : '-'}</td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="foot">
        <p role="status" className="hint center">
          {message}
        </p>
        <button type="button" className="primary wide" onClick={() => void share()}>
          <Share2 size={20} aria-hidden="true" />
          Partager le mois en PDF
        </button>
      </div>
    </Page>
  );
}
