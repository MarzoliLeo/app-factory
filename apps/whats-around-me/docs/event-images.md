# Immagini illustrative degli eventi

Le foto delle fonti spesso non si possono usare per scopi commerciali, e molte fonti non ne hanno. Ogni card avrà
quindi un'immagine nostra, generata con ChatGPT, scelta in base al tipo di evento. Più avanti l'organizzatore che
carica un evento senza foto potrà sceglierne una tra quelle del suo tipo.

Regole (decise da Leo, 2026-12-21):
- realistiche e belle, devono invogliare ad andare;
- molte per tipo, così due eventi vicini non hanno la stessa immagine;
- sempre segnate come **"Immagine illustrativa"** nell'app: non sono foto dell'evento vero.

## Come generarle (una chat per tipo di evento)

1. Apri una chat nuova su ChatGPT e incolla il **messaggio iniziale** qui sotto, cambiando solo la riga `TYPE`.
2. Poi scrivi solo `Avanti` per ogni immagine nuova. ChatGPT tiene la lista di quelle già fatte e non le ripete.
3. Scarica ogni immagine e salvala in una cartella con il nome del tipo (es. `food-festival`), con i nomi
   `food-festival-01.png`, `food-festival-02.png`, …
4. Scarta senza pensarci quelle con scritte leggibili, loghi, mani o volti deformati, o che sembrano finte.

Il prompt è in inglese: i modelli di immagini lo seguono meglio. Le spiegazioni restano in italiano.

### Messaggio iniziale (da copiare)

```text
You are making a series of illustrative photos for an events app in Emilia-Romagna (Italy) and Ticino
(Switzerland). Each photo goes on an event card, marked as an illustrative image.

TYPE: food-festival

For every image I ask for:
- Pick a scene of this TYPE that is different from all the previous ones in this chat (different place,
  moment, framing, season or time of day). Before generating, write one line with the scene and keep a numbered
  list of the scenes already made.
- Style: a real photograph, as by a professional event photographer. Natural light, true colours, shallow depth
  of field, inviting and warm atmosphere: people should want to be there. No HDR, no illustration, no 3D look,
  no oversaturated colours, no lens flare effects.
- Setting: believable for Emilia-Romagna or Ticino (historic squares, porticoes, villages, hills, lake shores,
  theatres, courtyards, beaches of the Riviera). Never a famous landmark that can be recognised.
- People: real-looking, of different ages; seen from behind, from the side, out of focus or small in the frame.
  Nobody looks into the camera and no face is the subject.
- Nothing written or branded: no readable signs, banners, posters, menus, logos, brand names, number plates or
  flags.
- Composition: landscape 3:2, the main subject in the centre third, so the image still works cropped to a square.
- Resolution: as high as possible.

Generate the first image now.
```

### Tipi di evento (riga `TYPE`) e idee di scene

Sono gli stessi tipi dell'app (`EVENT_CATEGORIES` nel contratto). Le idee servono solo come spunto; ChatGPT ne
inventa altre.

| TYPE | Che cos'è | Spunti |
|---|---|---|
| `music` | concerti, DJ set, bande | palco in piazza di sera, jazz in un cortile, coro in chiesa, DJ set sulla spiaggia, banda in paese |
| `theatre` | teatro, danza, opera | platea di un teatro storico, sipario rosso, danza all'aperto, teatro di burattini |
| `film` | cinema, rassegne | cinema all'aperto in piazza, schermo sul lago, sala d'essai con le luci basse |
| `art` | mostre, musei, visite | sala di una mostra, chiostro con sculture, visita guidata in un palazzo, galleria luminosa |
| `fair` | fiere e mercati | bancarelle sotto i portici, mercatino di Natale, mercato dell'antiquariato, fiera del bestiame in campagna |
| `food-festival` | sagre e feste del cibo | tavolate sotto le luci, piadina sulla piastra, cappelletti fatti a mano, castagne arrosto, vendemmia |
| `celebration` | feste, ricorrenze, carnevale | fuochi d'artificio sul mare, presepe vivente, carnevale in paese, processione con le candele |
| `sport` | gare e manifestazioni sportive | corsa tra le colline, ciclisti sui tornanti, regata sul lago, partita di beach volley |
| `family` | eventi per bambini | laboratorio creativo, giostre, spettacolo di bolle di sapone, caccia al tesoro nel parco |
| `other` | tutto il resto | conferenza in una sala storica, passeggiata guidata, mercato dei fiori, osservazione delle stelle |

Quante: almeno 30 per tipo (300 in tutto) prima del 17 gennaio 2027, quando finisce ChatGPT Pro. Prima `fair`,
`food-festival` e `celebration` (i più numerosi in Emilia-Romagna, quasi tutti senza foto), poi `art`, `theatre`, `other`,
`music` e `film`: gli eventi del Ticino, tutti senza foto. Per ultimi `family` e `sport`.

## Dove sono

Nel bucket R2 privato `whats-around-me-sources` (Europa occidentale), caricate il 2026-12-21:

| Cartella | Contenuto |
|---|---|
| `event-images/<tipo>/<nome>.webp` | le immagini per l'app: 1536×1024, WebP qualità 80 (da circa 770 MB di originali a 48 MB), cache di un anno |
| `event-images/scenes.md`, `scene-catalogue.md`, `manifest.json` | la descrizione di ogni scena, in inglese (utile come testo alternativo) |
| `event-images-originals/<tipo>/<nome>.png` o `.jpg` | gli originali di ChatGPT, solo archivio: da qui si rifanno i WebP se serve un'altra misura |

Sono 354, controllate da Claude prima di caricarle (nessuna scritta leggibile, logo, targa o difetto evidente):

| Tipo | Serie | Totale |
|---|---|---|
| `music`, `theatre`, `film`, `art`, `sport`, `family` | `<tipo>-01` … `-30` | 30 ciascuno |
| `fair` | `fair-01…30`, `fiere-01…05` | 35 |
| `food-festival` | `food-festival-01…29`, `sagre-01…05` | 34 |
| `celebration` | `celebration-01…30`, `luoghi-di-festa-01…05` | 35 |
| `other` | `other-01…30`, `borghi-01…05`, `eventi-turistici-01…05` | 40 |

Le serie di temi (`fiere`, `sagre`, `luoghi-di-festa`, `borghi`, `eventi-turistici`) sono nel tipo che ChatGPT ha
suggerito per primo; `luoghi-di-festa` va in `celebration` perché "party" non è un tipo dell'app. La serie `party-01…30`
è caricata ma non usata: servirà per il tipo "Serata", deciso da Leo ma non ancora fatto.

## Come l'app le usa

- **Quale immagine** (opzione B, scelta da Leo il 2026-12-21): dopo ogni import, e quando un evento di una persona
  viene approvato, ogni evento senza immagine ne riceve una del suo tipo: quella usata meno dagli eventi dello stesso
  tipo nel raggio di 15 km che non sono ancora finiti. A parità decide l'id dell'evento, così la scelta non cade sempre
  sulla prima. La scelta resta nella colonna `illustration` della tabella `event`: lo stesso evento ha sempre la stessa
  immagine. Se cambia tipo ne riceve una nuova. Codice: `app/services/illustrations/`.
- **Cosa si vede**: le card, l'evento aperto, la mappa e Salvati mostrano l'immagine illustrativa con una "i": toccandola dice
  che dà un'idea del tipo di evento e non è una foto di quell'evento. Le foto delle fonti restano nel database ma non si mostrano più. Un evento pubblicato da una
  persona mostra la sua foto, se l'ha caricata.
- **Da dove arriva**: `/illustrations/<tipo>/<nome>.webp`, letta dal bucket con il binding R2 `EVENT_IMAGES` del Worker
  `whats-around-me`. Si leggono solo i nomi dell'elenco in `app/models/illustration.ts`; il browser la tiene un anno e
  la cache di Cloudflare risponde ai visitatori successivi senza rileggere R2.

## Aggiungerne altre

1. Stessi nomi, numerati dopo l'ultima (`fair-31.png`, …); controllarle come sopra.
2. Convertirle in WebP (1536×1024, qualità 80) e caricarle in `event-images/<tipo>/`, gli originali in
   `event-images-originals/<tipo>/`.
3. Alzare il numero della serie in `app/models/illustration.ts` (mai rinumerare o togliere un'immagine: gli eventi
   tengono quella ricevuta). Le nuove vengono scelte subito, perché sono le meno usate.
