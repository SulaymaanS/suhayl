import { extractText } from 'unpdf';
import { expect, test } from 'vitest';
import { methodLabel, monthPdf, monthRows } from './month';
import type { PrayerSettings } from './times';

const settings: PrayerSettings = { method: 'mwl', offsets: { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } };
const dakar = { name: 'Dakar', latitude: 14.6928, longitude: -17.4467, timeZone: 'Africa/Dakar' };

const read = async (file: File) =>
  (await extractText(new Uint8Array(await file.arrayBuffer()), { mergePages: true })).text;

test('writes a readable PDF with every day of the month', async () => {
  const file = monthPdf(monthRows(2026, 12, dakar, settings), dakar, settings);
  expect([file.name, file.type]).toEqual(['priere-dakar-2026-12.pdf', 'application/pdf']);
  const text = await read(file);
  expect(text).toContain('Horaires de prière, Dakar');
  expect(text).toContain('Décembre 2026');
  expect(text).toMatch(/je 24\s+06:15\s+07:32\s+13:10\s+16:23\s+18:47\s+19:59/);
  expect(text).toContain('je 31');
});

test('survives names that the font cannot write', async () => {
  const place = { ...dakar, name: 'Łódź (test) المدينة' };
  const text = await read(monthPdf(monthRows(2026, 2, place, settings), place, settings));
  expect(text).toContain('?ódz (test) ???????');
});

test('says when the user moved the times', () => {
  expect(methodLabel(settings)).toBe('Méthode 18° / 17°');
  expect(methodLabel({ ...settings, offsets: { ...settings.offsets, isha: 3 } })).toContain('horaires ajustés');
});
