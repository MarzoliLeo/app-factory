# Licenze delle fonti

Che cosa ci permette ogni fonte, e la prova di quando ce lo permetteva, stanno **su Cloudflare**: è il punto unico da
cui leggono Leo, un controllo automatico o un agente. Qui c'è solo come sono fatte e come si guardano.

## Dove sono

| Cosa | Dove | Che cosa contiene |
|---|---|---|
| Le licenze | D1 `whats-around-me`, tabella `source_licence` | una riga per licenza (i Comuni della stessa piattaforma ne hanno una sola): licenza, uso commerciale (`yes` scritto nella licenza, `unclear` non vietato ma nemmeno scritto), che cosa dobbiamo fare in cambio, se la usiamo (`active`) o no (`not_used`), giorno dell'ultimo controllo |
| Le prove | D1, tabella `licence_proof` | una riga per pagina salvata: licenza, pagina, giorno e ora, indirizzo, la frase su cui ci basiamo, l'impronta SHA-256 del file |
| Le pagine salvate | R2 `whats-around-me-sources`, cartella `licences/<pagina>/<giorno>.html` | la pagina della licenza com'era quel giorno, salvata da un programma |
| Il promemoria annuale | D1, tabella `manual_task`, riga `licence-proofs` | quando salvare di nuovo tutte le prove |

L'impronta SHA-256 dimostra che il file non è cambiato: se cambiasse anche di una lettera non corrisponderebbe più.
Righe e file non si modificano e non si cancellano mai, nemmeno quando una fonte si toglie: servono per il periodo in cui
la usavamo. Le pagine sono di chi le ha scritte: mai nel repository pubblico degli importatori.

## Come si guardano

- **Dal browser**: dashboard di Cloudflare → Storage & databases → D1 → `whats-around-me` → Explore data → tabella
  `source_licence` o `licence_proof`. Le pagine: R2 → `whats-around-me-sources` → cartella `licences`.
- **Dal terminale**, in questa cartella: `pnpm licences` mostra ogni licenza con il giorno dell'ultima prova e quante
  sono. `pnpm manual-tasks` mostra il promemoria.

## Quando si salva

Prima di pubblicare una fonte nuova, quando una fonte cambia condizioni, e almeno una volta all'anno: dal repository
`whats-around-me-data`, `pnpm save:licences` (diversi minuti: quasi 400 siti, con una pausa tra le pagine). Salva ogni pagina su R2, la riscarica, controlla
l'impronta e solo allora scrive la riga in `licence_proof`. Lì un test fallisce se una fonte attiva non ha la sua pagina.

Una fonte nuova ha prima la sua riga in `source_licence`, scritta con una migrazione dopo il sì di Leo. Il controllo
automatico di ogni notte (licenza e robots.txt prima di importare) è nel README di `whats-around-me-data`. Quali siti
abbiamo valutato e con quale esito: [README.md](README.md).
