<img src="docs/logo.svg" alt="" width="112">

# Suhayl

[English version](README.en.md)

Horaires de prière, qibla et mosquées proches, au Sénégal comme en voyage. L'application fonctionne sans connexion et
sans compte.

Suhayl (سهيل) est le nom arabe de Canopus, l'étoile sur laquelle les Bédouins du Néguev et du Sinaï se guidaient la nuit.

| Le jour                                                                                  | La nuit                                                                          | Qibla                                                                         | Mosquées                                                                          | Voyage                                                                                     |
| ---------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| ![Prochaine prière, course du soleil et horaires du jour](docs/captures/heures-jour.png) | ![Le même écran avant l'aube, en bleu nuit et or](docs/captures/heures-nuit.png) | ![Boussole qui indique de combien de degrés tourner](docs/captures/qibla.png) | ![Mosquées autour de soi, sur un radar puis en liste](docs/captures/mosquees.png) | ![Recherche d'une ville et villes à enregistrer avant de partir](docs/captures/voyage.png) |

## Démonstration

**[Ouvrir Suhayl](https://suhayl-app.pages.dev)**, puis « Ajouter à l'écran d'accueil » pour l'utiliser sans connexion.

## Le problème

En voyage, il faut retrouver l'heure de la prière, la direction de La Mecque et une mosquée, souvent sans connexion.
Beaucoup d'applications demandent alors un réseau, un compte ou affichent de la publicité, et leurs horaires ne suivent
pas toujours ceux de la mosquée du quartier.

## Ce que fait l'application

- Prochaine prière, compte à rebours et horaires du jour, posés sur la vraie course du soleil.
- Cinq méthodes de calcul, avec réglage à la minute et iqama pour suivre sa mosquée.
- Qibla à la boussole : de combien de degrés tourner, et vérification possible avec le soleil.
- 2 938 mosquées du Sénégal incluses ; celles d'une autre ville se téléchargent avant le départ.
- 7 286 villes, avec leur propre fuseau horaire.
- Horaires du mois à partager en PDF, et date hégirienne corrigeable.

Quatre rubriques sont annoncées dans l'application et pas encore construites : Coran, Fatwa, Invocations et Takwin.

## Limites

- Les horaires sont calculés. En cas d'écart, suivez votre mosquée et ajustez les minutes dans les réglages.
- La liste des mosquées vient d'OpenStreetMap : elle n'est pas complète, et beaucoup n'y ont pas de nom.
- La boussole d'un téléphone se trompe près du métal.

## Installation

Il faut Node.js 22.22 ou plus récent et pnpm 12.

```bash
pnpm install
pnpm dev
```

| Commande        | Rôle                                                     |
| --------------- | -------------------------------------------------------- |
| `pnpm check`    | types, linter, tests unitaires et compilation            |
| `pnpm build`    | version de production dans `dist/`                       |
| `pnpm preview`  | sert `dist/` avec les en-têtes de sécurité de production |
| `pnpm e2e`      | parcours dans un vrai navigateur, après `pnpm build`     |
| `pnpm captures` | refait les images de ce README, après `pnpm build`       |

`pnpm e2e` demande les navigateurs de Playwright : `pnpm exec playwright install chromium webkit`. Pour utiliser un
navigateur déjà installé, définissez `E2E_CHANNEL` (`msedge` ou `chrome`) et ajoutez `--project=chromium`.

## Choix techniques

- **Sans serveur.** React et TypeScript, environ 1 Mo gardé sur le téléphone. Les horaires et la qibla se calculent sur
  place : rien ne dépend du réseau.
- **Vie privée.** Les réglages restent sur l'appareil. Seul le téléchargement des mosquées d'une ville sort du téléphone,
  avec une position arrondie à environ un kilomètre.
- **Nord géographique.** La boussole donne le nord magnétique ; l'écart du lieu est corrigé par le modèle magnétique
  mondial, environ 5° à Dakar.
- **Pas d'horaire inventé.** Là où le soleil ne se lève pas ou ne se couche pas, l'application le dit.
- **Couleurs du ciel.** L'habillage suit la hauteur réelle du soleil au lieu choisi
  ([décision](docs/decisions/001-direction-visuelle.md)).
- **Accessibilité** : règles contrôlées par axe sur chaque écran, de jour, au crépuscule et de nuit ; texte agrandi à
  200 % sans défilement horizontal.

## Sources

- Mosquées : © les contributeurs d'[OpenStreetMap](https://www.openstreetmap.org/copyright), sous licence
  [ODbL](https://opendatacommons.org/licenses/odbl/). `data/osm-sn.json` et `src/mosques/senegal.json` restent sous cette
  licence.
- Villes : [city-timezones](https://github.com/kevinroberts/city-timezones) (MIT), complété pour le Sénégal.
- Calcul des horaires : [adhan](https://github.com/batoulapps/adhan-js) (MIT).
- Polices Merriweather, Source Sans 3 et Amiri (SIL Open Font License). Le nom arabe du logo est tracé d'après Amiri.

## Licence

Le code est sous licence [MIT](LICENSE). Les données d'OpenStreetMap gardent la leur.
