# Nusayb | Music

De vijf pagina’s zijn statische HTML. Het 3D-albumoverzicht gebruikt de meegeleverde Three.js-versie en schakelt zonder WebGL2 automatisch over op een lichtere weergave.

## Cloudflare Workers

Koppel in Workers & Pages de GitHub-repository `Nusayb-offical/MijnPortfolio` aan je Worker. Voor tijdelijke hosting kun je de `workers.dev`-URL van de Worker gebruiken.

| Instelling | Waarde |
| --- | --- |
| Naam van de Worker | `mijnportfolio` |
| Productiebranch | `main` |
| Root directory | Hoofdmap van de repository |
| Build command | `npm run build` |
| Deploy command | `npx wrangler deploy` |

Kies bij een eerdere fout over een ontbrekende `package.json` de nieuwste commit op `main`. Een herstart van de oude commit gebruikt de oude bestanden.

De build verzamelt de vijf pagina’s, stijlen, scripts en media in `dist/`. Wrangler publiceert uitsluitend die map. Als je het veld **Build command** leeg laat, voert [Wrangler](wrangler.jsonc) de build zelf uit tijdens het deployen. Bewerk de bronbestanden in de hoofdmap en bewaar media in `assets/` of `music-gallery/`. De map `dist/` wordt bij iedere build opnieuw aangemaakt.

Controleer de build lokaal met Node.js 24 en npm in de hoofdmap. Deze opdrachten publiceren niets.

```sh
npm ci
npm run build
npm run check:deploy
```

Voor **Cloudflare Pages** kies je geen framework. Gebruik `npm run build` als buildopdracht en `dist` als uitvoermap.

## Muziekpreviews

De 3D-galerij speelt alleen geselecteerde previews. Pas de hoes, titel en status aan in `music-gallery/tracks.js`. De speelduur en golfvorm horen bij de goedgekeurde preview. De speler haalt alleen na een klik tijdelijke, ondertekende toegang op bij de Cloudflare Worker van de officiële presskit. Beide websites gebruiken dezelfde beveiligde audiobron. In deze repository is geen opslagbinding of geheime sleutel nodig.

Plaats nooit opnames, losse audiofragmenten, toegangstokens of privésleutels in deze repository. De build weigert losse muziekbestanden in de assetmappen. De Worker heeft een vaste lijst van toegestane websiteadressen. Bij een domeinwijziging moet ook de Worker worden aangepast.

De vier nummers hebben nog geen officiële release. Laat de velden voor de releasedatum en streaminglinks leeg tot de nummers zijn uitgebracht. De platformknoppen openen nu een zoekopdracht.
