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

## De muziek bijwerken

Open [music-gallery/tracks.js](music-gallery/tracks.js) en pas het blok van het nummer aan. Kopieer een blok om een nieuwe plaat toe te voegen.

- Plak in `spotify` en `appleMusic` de officiële links van het nummer op `open.spotify.com` en `music.apple.com`. Een leeg veld opent op dat platform een zoekopdracht met artiest en titel. De knoppen werken onafhankelijk van elkaar.
- Vervang `cover` en `audio` door de juiste bestanden. Paden beginnen bij de hoofdmap van de site.
- Stel `previewStart` in op de gewenste starttijd in seconden. Er moeten nog minstens twintig seconden geluid volgen. Gebruik een apart fragment als je de volledige opname privé wilt houden. De audiobestanden zelf zijn na openbare publicatie toegankelijk.
- Zet `demo` op `false` zodra de tijdelijke opname en hoes zijn vervangen. Vul `releaseDate` in als `YYYY-MM-DD` of laat de waarde op `null` staan zolang de datum onbekend is.

## Voor de openbare lancering

De drie huidige opnames zijn instrumentale voorbeelden met tijdelijke covers. De profielkoppelingen in het menu en de footer en de videolinks zijn nog niet ingevuld. Het contactformulier verstuurt nog geen berichten.
