# FestivalLab

Nederlandstalige festivalsimulator bij `Werkplan_website_festivalsimulator.md`.

## Starten

Node.js 22.12+ (getest met 24.22). Vanuit deze map:

```sh
npm ci
npm run dev
```

Open de aangeboden Cloud-preview (poort 3000), of lokaal http://localhost:3000. Productie: `npm run build`; `npm run preview` serveert `dist/`. De server gebruikt strikt poort 3000. De website heeft geen backend, accounts, analytics of externe API nodig. Lettertypes en illustraties worden meegeleverd.

`FestivalLab-offline.html` is de zelfstandige versie: dubbelklik en gebruik een moderne browser. Exporteer geregeld JSON, omdat opslag bij lokale HTML-bestanden per browser kan verschillen.

## In de les

Volg de zes navigatiestappen. De simulatie wordt beschikbaar na twee correcte kolommen en een ingediende handberekening. Artiestkaarten zijn te slepen én met een knop te verplaatsen, met bevestigde wissels. Sla drie plannen op (twee met dezelfde acts maar andere plaatsing), kies een beginplan en open de afzegging op het teken van de leerkracht. Er is geen verbinding tussen apparaten.

Onder **Voor de leerkracht** staan oplossingen, referenties, lesplanning en een afzonderlijke demonstratiesessie. De demonstratie registreert geen leerlingpoging als correct. Daar is ook printbaar offline lesmateriaal met referentietijdreeksen en individuele transfer beschikbaar. De oorspronkelijke UGent-documenten zijn niet aangepast.

**Mijn sessie** biedt JSON-export, gecontroleerde import en afdrukken/PDF. Leerlingwerk wordt lokaal bewaard. Bij opslagproblemen blijft het venster bruikbaar en verschijnt een exportmelding. De optionele verdieping werkt met een aparte kopie; download het verdiepingsonderzoek voordat je het venster sluit.

## Rekenen en broncode

- `src/model.ts`: centrale onderwijsgegevens, 8×8-model, validatie, crisis, 24×24-groepsmodel.
- `src/session.ts`: versie 1 / scenario festival-1, importvalidatie en onafhankelijke plansnapshots.
- `src/visuals.tsx`: eigen SVG-illustraties, kaarten, grafieken, tabellen en toegankelijke dialogen.
- `src/screens.tsx`, `research.tsx`, `extras.tsx`: zes stappen, leerkracht, verdieping, afdruk.
- `src/App.tsx`: navigatie, opslag, import/export en aparte demonstratie.

Volledige rekenprecisie blijft behouden; alleen presentatie wordt afgerond. Kolomtolerantie 1e-12, capaciteitstolerantie 1e-7. Alle 13 toestanden worden gecontroleerd. Herstel bewaart x0…x8 exact, geeft geen terugbetaling en activeert nieuwe capaciteit pas op t=9.

## Controles

```sh
npm test
npm run test:browser
npm run build
```

De browsertests verwachten een actieve server op poort 3000 en `/usr/bin/chromium`. Pas het pad in `playwright.config.ts` aan op andere computers.

De rekentests controleren de neutrale stap, alle vier referenties, populatiebehoud, absorberende U, matrixvolgorde, pieken, crisisgeschiedenis/kosten/capaciteit, foutieve invoer, imports, onafhankelijke snapshots en de gelijkheid van het 24×24-product met drie groepsproducten.

Screenshots en een voorbeeldafdruk staan in `screenshots/`. Dit is functioneel en visueel getest lesmateriaal; een echte proefles met leerlingen is nog niet uitgevoerd. De motivatieverantwoording en verwijzingen naar het handboek in de universitaire indienopdracht blijven afzonderlijk werk.
