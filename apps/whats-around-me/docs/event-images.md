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
(Switzerland). Each photo goes on an event card, labelled "Illustrative image".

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

## Dopo

Le immagini vanno consegnate a Claude, che le controlla, le converte in WebP e le collega all'app. Come salvarle e come
sceglierle per ogni evento è ancora da decidere con Leo (vedi `todo.md`).
