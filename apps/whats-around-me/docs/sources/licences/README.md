# Prove delle licenze

Se qualcuno contesta l'uso dei dati, qui c'è la prova di **che cosa la fonte permetteva e in quale giorno**: la pagina
della licenza com'era, salvata da un programma. Una cartella per fonte, un file per ogni salvataggio.

- [register.csv](register.csv): una riga per pagina, con giorno e ora (UTC), indirizzo, la frase su cui ci basiamo e
  l'impronta SHA-256 del file (se il file cambiasse anche di una lettera, l'impronta non corrisponderebbe più).
- La data è confermata anche dal commit su GitHub. I file non si modificano e non si cancellano mai, nemmeno quando una
  fonte si toglie: servono per il periodo in cui la usavamo.
- Quali fonti usiamo e con quali regole: [../README.md](../README.md). Il controllo automatico di ogni notte è nel
  README del repository `whats-around-me-data`.

**Quando si salva**: prima di pubblicare una fonte nuova, quando una fonte cambia condizioni, e almeno una volta
all'anno. Dal repository `whats-around-me-data`: `pnpm save:licences` (pochi secondi). Lì un test fallisce se una fonte
attiva non ha la sua pagina in `scripts/licence-pages.ts`.

Le pagine sono di chi le ha scritte: restano in questo repository **privato**, mai in quello pubblico degli importatori.
Per le fiere della Regione c'è anche la pagina dell'elenco, su Cloudflare R2 (`whats-around-me-sources`).

## Cosa ci chiede ogni licenza

| Fonte | Licenza | Uso commerciale | Cosa dobbiamo fare |
|---|---|---|---|
| Emilia-Romagna Turismo | CC BY | sì | citare "Emilia Romagna Turismo" con l'indirizzo; **informarli via email di come usiamo i dati** (chiesto dalle note legali: email da inviare, vedi [../README.md](../README.md#️-email-da-inviare)). Le foto hanno una licenza loro, spesso non commerciale |
| 35 Comuni su Municipium | CC BY 4.0 | sì | citare il Comune e la licenza; niente foto né testi di terzi |
| Fiere della Regione | CC BY 4.0 | sì | citare la Regione |
| Agenda culturale del Cantone Ticino | CC BY-SA 4.0 | sì | citare la fonte; i dati che ne ricaviamo restano con la stessa licenza; niente foto né locandine |
| swisstopo (centri dei paesi) | dati aperti | sì | scrivere "©swisstopo" |
| OpenStreetMap, Nominatim | ODbL | sì | scrivere "© OpenStreetMap contributors"; al massimo una richiesta al secondo |
| MySwitzerland (letta, non usata) | CC BY-SA 4.0 | sì | — |
| Eventfrog | condizioni proprie, § 18 | l'API è offerta a "piattaforme di eventi"; non c'è un divieto, ma nemmeno un sì scritto | mostrare gli eventi senza modificarli e solo per annunciarli (mai in una pubblicità), aggiornarli ogni giorno, togliere quelli spariti, non passare i dati ad altri (nemmeno nel repository pubblico) |
