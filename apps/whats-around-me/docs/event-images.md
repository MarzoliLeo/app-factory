# Immagini degli eventi

Regola di Leo (2026-12-28): un'immagine non deve mai ingannare. Si vede la **foto vera dell'evento** oppure
un'**immagine astratta**, che si capisce subito non essere dell'evento. Niente scene realistiche generate.

## Che cosa si vede, in ordine

1. **La foto di chi pubblica l'evento** da noi.
2. **La foto della fonte**, se la sua licenza lo permette. Nell'evento aperto riempie il riquadro, uguale per tutti; un tocco la apre intera, e la "i" sopra dice di chi è (le licenze chiedono il nome).
3. **Un'immagine astratta** del tipo di evento, con scritto "Immagine illustrativa".
4. Se manca anche quella, o non si carica, **l'icona segnaposto**.

La regola è in `app/models/event-cover.ts` e vale per card, evento aperto, mappa e Salvati.

## Foto delle fonti

| Fonte | Foto utilizzabili (2026-12-28) |
|---|---|
| Eventfrog | **sì**: 6.017 eventi su 6.270 hanno la loro foto, 5.283 con l'autore. Le [istruzioni dell'API](https://docs.api.eventfrog.net/) chiedono di scaricarle e conservarle da noi; vietano solo di caricarle dai loro server. Condizioni al § 18 delle [AGB](https://eventfrog.ch/de/agb.html): solo per annunciare l'evento, senza modificarle, da togliere quando l'evento sparisce |
| Comuni OpenCity | una parte, non ancora usata: la licenza è scritta foto per foto. Su 280 lette, 82 CC BY 4.0 o CC0 |
| Turismo Emilia-Romagna | circa 20, non ancora usate: le altre vietano l'uso commerciale |
| Agenda del Canton Ticino | da chiedere: foto e locandine sono degli organizzatori |
| Alto Adige, fiere, altri Comuni | nessuna foto nei dati, o permesso non scritto |

**Come arrivano**: l'importazione della notte scarica le foto nuove, una al secondo e al massimo 150 per fonte, prima quelle degli
eventi più vicini. Le salva nel bucket e dà all'evento l'indirizzo della nostra copia (`/source-pictures/<fonte>/<nome>`). Alla fine
cancella quelle che nessun evento usa più. Codice: `src/pictures/` del repository `whats-around-me-data`; l'app le serve con
`app/pages/source-picture.ts`.

**Immagini di categoria**: se l'organizzatore non mette una foto, Eventfrog ne manda una sua generica (a un torneo di calcio dava
una giostra). Non è dell'evento, quindi si scarta: la regola è in `generic-pictures.ts`, stesso repository.

**Foto contestata**: `pnpm block:picture` nel repository dei dati la cancella e ne impedisce il ritorno. Sparisce dal sito
entro un'ora. Serve perché un organizzatore può sbagliare a dichiarare i diritti.

## Immagini astratte

Stile **carta** (Leo, 2026-12-27), generate da Leo con i prompt di [image-prompts.md](image-prompts.md). Online dal 2026-12-30:
**349 immagini**; quante per tipo è scritto in `PAPER_IMAGES` (`app/models/illustration.ts`).

- **Quale immagine**: dopo ogni import, e quando un evento di una persona viene approvato, l'evento riceve quella del suo tipo usata
  meno entro 15 km. Resta nella colonna `illustration` della tabella `event`, quindi è sempre la stessa. Codice:
  `app/services/illustrations/`.
- **Da dove arriva**: `/illustrations/<tipo>/<nome>.webp`, dal bucket con il binding `EVENT_IMAGES`. Si leggono solo i nomi
  dell'elenco in `app/models/illustration.ts`.

**Aggiungerne altre**, quando arriva uno ZIP:

1. Guardarle tutte: fuori quelle in cui si riconosce un oggetto, un luogo, una persona o una scritta.
2. Se un file è una griglia di quattro, tagliarlo. Convertirle in WebP (750×500, qualità 72: circa 30 KB) e caricarle, con il numero dopo l'ultimo, come `event-images/<tipo>/paper-NN.webp`. Gli originali non si caricano.
3. Scrivere quante sono in `PAPER_IMAGES` (`app/models/illustration.ts`).
4. Mettere online l'app **prima** di assegnarle agli eventi: accetta solo i nomi del suo elenco. Mai rinumerarle o toglierne una.

**Diritti**: per le [condizioni europee di OpenAI](https://openai.com/policies/eu-terms-of-use/) (versione del 16 gennaio 2026) le
immagini sono di chi le genera, anche per uso commerciale. Non si può dire che le ha fatte una persona, né scaricarle con un programma.

## Immagini messe da parte

Le 1.154 scene realistiche usate dal 2026-12-21 sono state riguardate: nessuna è astratta, quindi nessuna si usa più. Dal 2026-12-28
sono nella cartella `event-images-set-aside/`, con i loro elenchi.
