# Nusayb | Music

De vijf pagina’s zijn statische HTML. Het 3D-albumoverzicht gebruikt de meegeleverde Three.js-versie en schakelt zonder WebGL2 automatisch over op een lichtere weergave.

## Cloudflare Workers

De bestaande Worker is gekoppeld aan `Nusayb-offical/MijnPortfolio`. Cloudflare beheert de koppeling met [nusayb.com](https://nusayb.com/). Houd ook het bestaande adres `mijnportfolio.nusaybkamil.workers.dev` onder dezelfde Access-toepassing voor het portfolio. De [presskit](https://presskit.nusayb.com/) heeft een eigen toegangsbeleid. De twee domeinen van het portfolio zijn expliciet toegestaan. De speler gebruikt altijd het domein van de geopende pagina.

| Instelling | Waarde |
| --- | --- |
| Naam van de Worker | `mijnportfolio` |
| Productiebranch | `main` |
| Root directory | Hoofdmap van de repository |
| Build command | `npm run build` |
| Deploy command | `npx wrangler deploy` |

Kies bij een eerdere fout over een ontbrekende `package.json` de nieuwste commit op `main`. Een herstart van de oude commit gebruikt de oude bestanden.

De build verzamelt de vijf pagina’s, stijlen, scripts en media in `dist/`. Wrangler publiceert die map en de Worker voor de afspeelroutes. Als je het veld **Build command** leeg laat, voert [Wrangler](wrangler.jsonc) de build zelf uit tijdens het deployen. Bewerk de bronbestanden in de hoofdmap en bewaar media in `assets/` of `music-gallery/`. De map `dist/` wordt bij iedere build opnieuw aangemaakt.

Controleer de build lokaal met Node.js 24 en npm in de hoofdmap. Deze opdrachten publiceren niets.

```sh
npm ci
npm run build
npm run check:deploy
```

Houd Cloudflare Access actief voor alle routes, ook voor de API. Gebruik de bestaande Worker met de ingestelde aanvraaglimieten.

## Muziekpreviews

De 3D-galerij speelt alleen geselecteerde previews. Pas de hoes, titel en status aan in `music-gallery/tracks.js`. De speelduur en golfvorm horen bij de goedgekeurde preview. De speler vraagt na een klik via het eigen domein een tijdelijk ticket aan. De centrale dienst controleert voor elk verzoek de digitale handtekening van Cloudflare Access, de geldigheidsduur en de juiste toepassing. De Worker stuurt geen cookies door. Beide websites gebruiken dezelfde beveiligde audiobron. In deze repository is geen opslagbinding of geheime sleutel nodig.

Plaats nooit opnames, losse audiofragmenten, toegangstokens of privésleutels in deze repository. De build weigert losse muziekbestanden in de assetmappen. De Worker heeft een vaste lijst van toegestane websiteadressen. Bij een domeinwijziging moet ook de Worker worden aangepast.

De vier nummers hebben nog geen officiële release. Laat de velden voor de releasedatum en streaminglinks leeg tot de nummers zijn uitgebracht. De knoppen voor Spotify en Apple Music tonen bij ieder nummer “Not yet available; coming soon.”. Het fragment blijft spelen.

### Controle vóór publicatie

Elke build controleert de vier goedgekeurde fragmentduren (27, 16, 20 en 19 seconden), de statussen, de hoezen en de afspeelknoppen. De controle weigert ook audiobestanden, gangbare audioformaten met een andere extensie, directe audiolinks en herkenbare privésleutels in de webmap. Bij een mislukte controle stopt de build.

De pagina gebruikt Web Audio en versleutelde fragmenten via de eigen Worker. De regels in `_headers` beperken het insluiten van de speler tot de eigen site. Bij een domeinwijziging moeten zowel de browserinstellingen in `music.html` als de toegestane adressen op de centrale Worker kloppen. Bewaar alle audio buiten Git en controleer bestanden altijd vóór het committen.
