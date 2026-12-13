# Nusayb | Music

De vijf pagina’s zijn statische HTML. Het 3D-albumoverzicht gebruikt de meegeleverde Three.js-versie en schakelt zonder WebGL2 automatisch over op een lichtere weergave.

## Cloudflare Workers

Koppel in Workers & Pages de GitHub-repository `Nusayb-offical/MijnPortfolio` aan een Worker met de volgende instellingen.

| Instelling | Waarde |
| --- | --- |
| Naam van de Worker | `nusayb-music` |
| Productiebranch | `main` |
| Root directory | Hoofdmap van de repository |
| Build command | Leeg laten |
| Deploy command | `npx wrangler deploy` |

De configuratie in [wrangler.jsonc](wrangler.jsonc) laat Wrangler zelf `node scripts/build.mjs` uitvoeren. Het script verzamelt alle openbare websitebestanden in `dist/`. De map wordt bij iedere build opnieuw aangemaakt. Bewerk de bronbestanden in de hoofdmap en bewaar media in `assets/` of `music-gallery/`.

Voor **Cloudflare Pages** kun je dezelfde bronbestanden gebruiken. Kies geen framework, gebruik `node scripts/build.mjs` als buildopdracht en `dist` als uitvoermap.

Voor een lokale controle zonder publicatie kun je met Node.js 22 of 24 en npm deze opdracht in de hoofdmap uitvoeren.

```sh
npx wrangler deploy --dry-run
```

## De muziek bijwerken

Open [music-gallery/tracks.js](music-gallery/tracks.js) en pas het blok van het nummer aan. Kopieer een blok om een nieuwe plaat toe te voegen.

- Plak in `spotify` en `appleMusic` de officiële links van het nummer op `open.spotify.com` en `music.apple.com`. Een leeg veld opent op dat platform een zoekopdracht met artiest en titel. De knoppen werken onafhankelijk van elkaar.
- Vervang `cover` en `audio` door de juiste bestanden. Paden beginnen bij de hoofdmap van de site.
- Stel `previewStart` in op de gewenste starttijd in seconden. Er moeten nog minstens twintig seconden geluid volgen. Gebruik een apart fragment als je de volledige opname privé wilt houden. De audiobestanden zelf zijn na openbare publicatie toegankelijk.
- Zet `demo` op `false` zodra de tijdelijke opname en hoes zijn vervangen. Vul `releaseDate` in als `YYYY-MM-DD` of laat de waarde op `null` staan zolang de datum onbekend is.

## Voor de openbare lancering

De drie huidige opnames zijn instrumentale voorbeelden met tijdelijke covers. De profielkoppelingen in het menu en de footer en de videolinks zijn nog niet ingevuld. Het contactformulier verstuurt nog geen berichten.
