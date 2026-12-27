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

## Dove sono

Nel bucket R2 privato `whats-around-me-sources` (Europa occidentale). Si tengono **solo le versioni compresse**
(decisione di Leo, 2026-12-22): niente originali su Cloudflare.

| Cartella | Contenuto |
|---|---|
| `event-images/<tipo>/<nome>.webp` | le immagini per l'app, WebP, cache di un anno: le prime 354 a 1536×1024, le altre 800 a 1200×800 |
| `event-images/scenes.md`, `scene-catalogue.md`, `manifest.json`, `manifest-v2.json` | la descrizione di ogni scena, in inglese (utile come testo alternativo) |

Sono 1154, guardate tutte da Claude prima di caricarle:

| Tipo | Serie | Totale |
|---|---|---|
| `music`, `theatre`, `film`, `art`, `sport`, `family` | `<tipo>-01` … `-80` | 80 ciascuno |
| `fair` | `fair-01…80`, più i temi | 135 |
| `food-festival` | `food-festival-01…79`, più i temi | 134 |
| `celebration` | `celebration-01…80`, più i temi | 135 |
| `other` | `other-01…80`, più i temi | 190 |
| `party` | `party-01…80` | 80, non usate |

Le serie di temi (`fiere`, `sagre`, `luoghi-di-festa`, `borghi`, `eventi-turistici`) sono nel tipo che ChatGPT ha
suggerito per primo; `luoghi-di-festa` va in `celebration` perché "party" non è un tipo dell'app. La serie `party-01…80`
è caricata ma non usata: servirà per il tipo "Serata", deciso da Leo ma non ancora fatto.

## Come l'app le usa

- **Quale immagine** (opzione B, scelta da Leo il 2026-12-21): dopo ogni import, e quando un evento di una persona
  viene approvato, ogni evento senza immagine ne riceve una del suo tipo: quella usata meno dagli eventi dello stesso
  tipo nel raggio di 15 km che non sono ancora finiti. A parità decide l'id dell'evento, così la scelta non cade sempre
  sulla prima. La scelta resta nella colonna `illustration` della tabella `event`: lo stesso evento ha sempre la stessa
  immagine. Se cambia tipo ne riceve una nuova. Codice: `app/services/illustrations/`.
- **Cosa si vede**: le card, l'evento aperto, la mappa e Salvati mostrano l'immagine illustrativa con scritto sopra "Immagine illustrativa"
  (nell'evento aperto, per intero: "Immagine illustrativa, non è una foto dell'evento"). Sui segnaposto della mappa, troppo piccoli, non c'è. Le foto delle fonti restano nel database ma non si mostrano più. Un evento pubblicato da una
  persona mostra la sua foto, se l'ha caricata.
- **Da dove arriva**: `/illustrations/<tipo>/<nome>.webp`, letta dal bucket con il binding R2 `EVENT_IMAGES` del Worker
  `whats-around-me`. Si leggono solo i nomi dell'elenco in `app/models/illustration.ts`; il browser la tiene un anno e
  la cache di Cloudflare risponde ai visitatori successivi senza rileggere R2.

## Aggiungerne altre

1. Stessi nomi, numerati dopo l'ultima (`fair-81`, …); controllarle come sopra.
2. Convertirle in WebP (1200×800, qualità 70) e caricarle in `event-images/<tipo>/`. Gli originali non si caricano.
3. Alzare il numero della serie in `app/models/illustration.ts` (mai rinumerare o togliere un'immagine: gli eventi
   tengono quella ricevuta). Le nuove vengono scelte subito, perché sono le meno usate.
4. Mettere online l'app **prima** di dare le immagini nuove agli eventi: accetta solo i nomi del suo elenco.

## Strategia nuova (seconda proposta, 2026-12-27, aspetta il sì di Leo)

**Decisioni di Leo**: tutti gli eventi hanno un'immagine; niente API di OpenAI, la raccolta si prepara prima con ChatGPT.
La prima proposta (200 eventi a campione) è stata respinta: controllo troppo leggero.

**Oggi le regole sono due sole** (`app/services/illustrations/illustration-picker.ts`): l'immagine è del tipo dell'evento, ed è
la meno usata entro 15 km. Titolo, descrizione, luogo e stagione non contano.

### Gradi di inganno

| Grado | Che cosa si vede | Quando si può usare |
|---|---|---|
| Alto | un'opera, un film, uno spettacolo, un paesaggio che ci si aspetta di trovare | mai come immagine illustrativa |
| Medio | un luogo o una cosa dello stesso genere: un borgo, una sala, un piatto | solo se titolo e tipo dell'evento lo confermano |
| Nullo | un'immagine astratta, che si capisce subito non essere dell'evento | sempre |

### Ordine di scelta

1. Foto vere dell'evento (di chi lo pubblica, o di una fonte la cui licenza vale per quella foto).
2. Immagine del **soggetto**, solo se lo dice il titolo e il tipo di evento è d'accordo. La descrizione conta solo se ripete la
   parola almeno due volte. Mare, lago, montagna, neve, stagione e Natale devono essere confermati dal testo.
3. Immagine **astratta** del tipo. Anche per chi pubblica senza foto: nessun evento resta scoperto.

Prova del 2026-12-27 su 11.799 eventi: soggetto sicuro per 4.206 (36%), astratta per gli altri. Con le immagini di oggi gli
eventi da coprire con un'astratta sono circa 8.000. Su 150 abbinamenti letti a mano gli errori erano pochi (per esempio
un'orchestra afrobeat trattata da classica). La prova usa script temporanei: niente è ancora nel codice.

### Controlli prima di pubblicare

- **Ogni immagine guardata**, non solo la sua descrizione: guardandone 174, molte avevano sullo sfondo laghi o montagne non
  dichiarati, e `sport-77`, scelta per la pallavolo, mostra una porta da pallamano. Ogni immagine ha una scheda scritta guardandola.
- **Tutti gli eventi controllati da un programma**: con un solo abbinamento vietato non si pubblica. Lo stesso a ogni importazione.
- **Tutti i titoli con un soggetto riletti**, soggetto per soggetto; gli errori diventano test.
- Leo guarda una pagina con gli abbinamenti e può bocciare un'immagine.

### Immagini da generare

Circa 600: 300 astratte (30 per tipo) e circa 300 per i soggetti che ne hanno poche o nessuna (mostra resta astratta; vino, circo
e magia non ne hanno di adatte). Prima una prova di stile da 12 immagini, poi Leo sceglie e si scrive l'elenco completo, in
gruppi da circa 200 al giorno.

```text
You are making a small style test for an events app. These images go on event cards when we have no real photo of the event, labelled "Illustrative image".

THE ONE RULE: a viewer must understand at once that this is an abstract image, NOT a photo of the event. It must suggest the kind of event and its mood, and never show something a visitor could expect to find there.

Never show: a real or believable place, a town, a landscape, sea, lake, mountains, snow, buildings, a recognisable venue, people, faces, hands, an artwork that could be on display, a film scene, a stage set, a finished dish, seasonal decorations, text, letters, numbers, logos, flags.

Make 12 separate images, one at a time, landscape 3:2, highest resolution, main subject in the central third. Same quality as a cover of a good design magazine: calm, tactile, beautiful light, rich but natural colours. No neon, no glossy 3D render look, no purple gradients.

STYLE A, "Paper": hand-cut layered paper sculpture photographed in a studio, soft side light, real paper texture, plain coloured paper background.
STYLE B, "Matter": extreme close-up photograph of a real material, so close that it becomes an abstract pattern, shallow depth of field.
STYLE C, "Light": coloured light and soft shadows of simple shapes on a plain wall, photographed, quiet and elegant.

Order:
1. A, art exhibition   2. A, music   3. A, theatre   4. A, talk or meeting
5. B, art exhibition   6. B, music   7. B, theatre   8. B, talk or meeting
9. C, art exhibition   10. C, music   11. C, theatre   12. C, talk or meeting

Before each image write one line: number, style, kind of event. Generate image 1 now. When I write "Next", generate the following one.
```

### Diritti

Condizioni europee di OpenAI (https://openai.com/policies/eu-terms-of-use/, versione del 16 gennaio 2026, lette il 2026-12-27):
le immagini generate sono di chi le genera, e un'appendice regola l'uso commerciale senza vietarlo. "Personale, non commerciale"
descrive a chi si rivolge il servizio, non limita le immagini. Restano due obblighi: non dire che le ha fatte una persona, e non scaricarle con
un programma. Non sono esclusive: altri possono averne di simili.
