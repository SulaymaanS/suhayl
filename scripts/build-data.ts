/**
 * Writes the two data files of the app:
 * - src/places/cities.json, from the `city-timezones` package (MIT) and the additions below;
 * - src/mosques/senegal.json, from data/osm-sn.json, an answer of the Overpass API (© OpenStreetMap contributors, ODbL)
 *   reduced to positions and names: the full one also holds e-mail addresses and phone numbers.
 * Run: node scripts/build-data.ts
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { cityMapping } from 'city-timezones';
import { parseOverpass } from '../src/mosques/mosques.ts';
import type { PackedCity } from '../src/places/cities.ts';

/** Cities of Senegal missing from the package. */
const SENEGAL: [string, number, number, number][] = [
  ['Touba', 14.8667, -15.8833, 1_000_000],
  ['Pikine', 14.755, -17.393, 900_000],
  ['Guédiawaye', 14.776, -17.397, 330_000],
  ['Mbour', 14.422, -16.9637, 280_000],
  ['Rufisque', 14.7167, -17.2667, 260_000],
  ['Saint-Louis', 16.0326, -16.4818, 230_000],
  ['Mbacké', 14.793, -15.908, 80_000],
  ['Tivaouane', 14.953, -16.817, 70_000],
  ['Richard-Toll', 16.4625, -15.7008, 60_000],
  ['Joal-Fadiouth', 14.1667, -16.8333, 45_000],
  ['Kaffrine', 14.1059, -15.5508, 45_000],
  ['Bignona', 12.8103, -16.2264, 30_000],
  ['Vélingara', 13.15, -14.117, 30_000],
  ['Sédhiou', 12.7081, -15.5569, 25_000],
  ['Matam', 15.6559, -13.2554, 20_000],
  ['Saly', 14.4417, -17.0106, 20_000],
  ['Linguère', 15.395, -15.119, 16_000],
  ['Podor', 16.652, -14.96, 12_000],
];

/** Usual French names, keyed by "name|country code". The original name stays searchable. */
const FRENCH: Record<string, string> = {
  'Thies|SN': 'Thiès',
  'Kedougou|SN': 'Kédougou',
  'Makkah|SA': 'La Mecque',
  'Medina|SA': 'Médine',
  'Jeddah|SA': 'Djeddah',
  'Riyadh|SA': 'Riyad',
  'Cairo|EG': 'Le Caire',
  'Alexandria|EG': 'Alexandrie',
  'London|GB': 'Londres',
  'Edinburgh|GB': 'Édimbourg',
  'Brussels|BE': 'Bruxelles',
  'Antwerpen|BE': 'Anvers',
  'Geneva|CH': 'Genève',
  'Zürich|CH': 'Zurich',
  'Algiers|DZ': 'Alger',
  'Barcelona|ES': 'Barcelone',
  'Seville|ES': 'Séville',
  'Lisbon|PT': 'Lisbonne',
  'Milan|IT': 'Milan',
  'Athens|GR': 'Athènes',
  'Vienna|AT': 'Vienne',
  'Warsaw|PL': 'Varsovie',
  'Copenhagen|DK': 'Copenhague',
  'Moscow|RU': 'Moscou',
  'Beijing|CN': 'Pékin',
  'Dubai|AE': 'Dubaï',
  'Abu Dhabi|AE': 'Abou Dabi',
  'Beirut|LB': 'Beyrouth',
  'Damascus|SY': 'Damas',
  'Baghdad|IQ': 'Bagdad',
  'Tehran|IR': 'Téhéran',
  'Kuwait|KW': 'Koweït',
  'Tangier|MA': 'Tanger',
  'Fez|MA': 'Fès',
  'Marrakesh|MA': 'Marrakech',
  'Singapore|SG': 'Singapour',
  'Addis Ababa|ET': 'Addis-Abeba',
  'Cape Town|ZA': 'Le Cap',
  'Mogadishu|SO': 'Mogadiscio',
};

const countryNames = new Intl.DisplayNames('fr', { type: 'region' });
const zones: string[] = [];
const countries: Record<string, string> = {};
const seen = new Set<string>();

const rows = [
  ...SENEGAL.map(([city, lat, lng, pop]) => ({
    city,
    city_ascii: city,
    lat,
    lng,
    pop,
    iso2: 'SN',
    timezone: 'Africa/Dakar',
  })),
  ...cityMapping,
];
const cities: PackedCity[] = rows
  .filter(({ iso2, timezone }) => /^[A-Z]{2}$/.test(iso2) && timezone)
  // The package places Kaedi, a town of Mauritania, in Senegal.
  .filter(({ city, iso2 }) => !(city === 'Kaedi' && iso2 === 'SN'))
  .sort((a, b) => b.pop - a.pop)
  .flatMap(({ city, city_ascii, lat, lng, iso2, timezone }): PackedCity[] => {
    const key = `${city}|${iso2}|${Math.round(lat)}|${Math.round(lng)}`;
    if (seen.has(key)) return [];
    seen.add(key);
    countries[iso2] ??= countryNames.of(iso2) ?? iso2;
    if (!zones.includes(timezone)) zones.push(timezone);
    const name = FRENCH[`${city}|${iso2}`] ?? city;
    const other = name === city ? city_ascii : city;
    const [latitude, longitude] = [Math.round(lat * 1e4) / 1e4, Math.round(lng * 1e4) / 1e4];
    const zone = zones.indexOf(timezone);
    return [other === name ? [name, iso2, latitude, longitude, zone] : [name, iso2, latitude, longitude, zone, other]];
  });

const missing = Object.keys(FRENCH).filter((key) => !cityMapping.some(({ city, iso2 }) => `${city}|${iso2}` === key));
if (missing.length > 0) console.warn('French names without a city:', missing.join(', '));

writeFileSync('src/places/cities.json', JSON.stringify({ zones, countries, cities }));
const osm = JSON.parse(readFileSync('data/osm-sn.json', 'utf8')) as { osm3s: { timestamp_osm_base: string } };
const mosques = parseOverpass(osm).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
writeFileSync('src/mosques/senegal.json', JSON.stringify({ date: osm.osm3s.timestamp_osm_base.slice(0, 10), mosques }));
console.log(cities.length, 'cities,', mosques.length, 'mosques');
