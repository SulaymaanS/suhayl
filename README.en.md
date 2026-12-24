<img src="docs/logo.svg" alt="" width="112">

# Suhayl

[Version française](README.md)

Prayer times, qibla and nearby mosques, in Senegal and when travelling. The app works offline and without an account.
The interface is in French.

Suhayl (سهيل) is the Arabic name of Canopus, the star that the Bedouin of the Negev and Sinai used to find their way at night.

| Day                                                                                   | Night                                                                             | Qibla                                                                   | Mosques                                                                 | Travel                                                                     |
| ------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- | ----------------------------------------------------------------------- | ----------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| ![Next prayer, course of the sun and times of the day](docs/captures/heures-jour.png) | ![The same screen before dawn, in indigo and gold](docs/captures/heures-nuit.png) | ![Compass that tells how many degrees to turn](docs/captures/qibla.png) | ![Mosques around, on a radar and in a list](docs/captures/mosquees.png) | ![City search and cities to save before leaving](docs/captures/voyage.png) |

## Demo

**[Open Suhayl](https://suhayl-app.pages.dev)** (in French), then “Add to home screen” to use it offline.

## The problem

When travelling, people need the time of the prayer, the direction of Mecca and a mosque, often without a connection.
Many apps then ask for a network or an account, or show adverts, and their times do not always match those of the local
mosque.

## What the app does

- Next prayer, countdown and times of the day, drawn on the real course of the sun.
- Five calculation methods, with adjustments to the minute and iqama to follow one's mosque.
- Qibla with the compass: how many degrees to turn, and a way to check with the sun.
- 2,938 mosques of Senegal included; those of another city can be downloaded before leaving.
- 7,286 cities, each with its own time zone.
- Times of the month to share as a PDF, and a Hijri date that can be corrected.

Four areas are announced in the app and not built yet: Quran, Fatwa, Invocations and Takwin.

## Limits

- Times are calculated. If they differ, follow your mosque and adjust the minutes in the settings.
- The list of mosques comes from OpenStreetMap: it is not complete, and many have no name there.
- The compass of a phone is wrong near metal.

## Installation

Node.js 22.22 or later and pnpm 12 are required.

```bash
pnpm install
pnpm dev
```

| Command         | Purpose                                                   |
| --------------- | --------------------------------------------------------- |
| `pnpm check`    | types, linter, unit tests and build                       |
| `pnpm build`    | production version in `dist/`                             |
| `pnpm preview`  | serves `dist/` with the security headers of production    |
| `pnpm e2e`      | journeys in a real browser, after `pnpm build`            |
| `pnpm captures` | refreshes the pictures of this README, after `pnpm build` |

`pnpm e2e` needs the browsers of Playwright: `pnpm exec playwright install chromium webkit`. To use an installed browser,
set `E2E_CHANNEL` (`msedge` or `chrome`) and add `--project=chromium`.

## Technical choices

- **No server.** React and TypeScript, about 1 MB kept on the phone. Times and qibla are computed on the spot: nothing
  depends on the network.
- **Privacy.** Settings stay on the device. Only the download of the mosques of a city leaves the phone, with a position
  rounded to about one kilometre.
- **True north.** A compass gives the magnetic north; the difference at the place is corrected with the world magnetic
  model, about 5° in Dakar.
- **No made-up time.** Where the sun does not rise or set, the app says so.
- **Colours of the sky.** The look follows the real height of the sun at the chosen place
  ([decision, in French](docs/decisions/001-direction-visuelle.md)).
- **Accessibility**: rules checked by axe on every screen, by day, at dusk and at night; text enlarged to 200% without
  sideways scrolling.

## Sources

- Mosques: © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, under the
  [ODbL](https://opendatacommons.org/licenses/odbl/). `data/osm-sn.json` and `src/mosques/senegal.json` stay under this
  licence.
- Cities: [city-timezones](https://github.com/kevinroberts/city-timezones) (MIT), completed for Senegal.
- Prayer times: [adhan](https://github.com/batoulapps/adhan-js) (MIT).
- Merriweather, Source Sans 3 and Amiri typefaces (SIL Open Font License). The Arabic name in the logo is drawn from Amiri.

## Licence

The code is under the [MIT](LICENSE) licence. OpenStreetMap data keeps its own.
