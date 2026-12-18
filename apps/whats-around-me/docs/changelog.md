# Changelog

Una riga per cambiamento visibile o decisione. I dettagli stanno nel codice, nei commit e negli altri documenti.

- 2026-11-25 — Primo prodotto della Fabbrica: What's around me?. Monorepo pnpm, React Router 7 su Cloudflare. Fonte Emilia-Romagna Turismo (API open data).
- 2026-11-28 — Direzione visiva "Segnaletica". Ricerca e card, IT/EN, limite di 10 eventi senza account, animazioni, codice in classi piccole.
- 2026-11-29 — Prima pubblicazione con Cloudflare Workers Builds (push su `main` = online).
- 2026-11-30 — Strategia per regioni (prima Emilia-Romagna, poi Ticino). Account: D1 + Better Auth, email con verifica, Google, Microsoft (ADR 0007).
- 2026-12-03 — API della Regione spostata su `stage.emiliaromagnaturismo.it` (la vecchia rispondeva 404).
- 2026-12-09 — Account online. Ricerca per date, stato di caricamento, unit test.
- 2026-12-11 — Eventi per giorno (calendario nel titolo), "Già in corso in questi giorni", log degli errori, date della fonte normalizzate, attesa fino a 20 s per il feed della Regione.
- 2026-12-11 — Salvati e promemoria via email (tabelle `saved_event`, `reminder`); Salvati e Mappa solo con account.
- 2026-12-12 — Foto degli eventi, testi in inglese dalla fonte, ricerca tenuta cambiando scheda, cuore sulla card chiusa, "Ricordamelo", tooltip "i", una sola porta per `pnpm dev`.
- 2026-12-12 — Online su **https://whatsaroundme.app-factory.ch**; il vecchio `*.workers.dev` rimanda lì.
- 2026-12-12 — Importatori: tutto su Cloudflare con Workers Paid, repository separato (ADR 0008, [event-import.md](event-import.md)).
- 2026-12-13 — Workers Paid. Ricerca dal database D1 con cache di 1 ora; importatori nel repository `whats-around-me-data` (Cron + Queue, Regione; si scrivono solo eventi nuovi o cambiati), contratto in `packages/event-contract`.
- 2026-12-13 — Online: importatori, ricerca da D1, allarmi su GitHub. La cache delle ricerche ora segue la versione dei dati.
- 2026-12-13 — Ricerca più veloce: Nominatim prima di Photon (Photon rifiuta i server Cloudflare), sessione tenuta nel cookie per 5 minuti. Allarmi (9.4) chiusi: issue + email.
- 2026-12-14 — Recupero password dall'accesso (link di un'ora, chiude tutte le sessioni). Mappa con MapLibre e OpenFreeMap: ogni evento un punto, la tua posizione, pannello con la card.
- 2026-12-14 — Mappa: ogni evento ha un segnaposto con la sua foto; il pannello mostra la card intera senza scorrere, con le Indicazioni.
- 2026-12-14 — Fuso orario: "oggi" e i promemoria (alle 7:00) seguono il fuso del visitatore, ricavato da Cloudflare dall'IP; se manca, errore. Cron ogni ora.
- 2026-12-14 — Mappa: filtro "Entro 5 / 10 / 20 / 40 km", la mappa inquadra la zona scelta.
- 2026-12-14 — Mappa: i segnaposto non si sovrappongono più: gli eventi vicini diventano un gruppo con il numero, che si apre avvicinando; quelli nello stesso posto si aprono come elenco.
- 2026-12-14 — Mappa: la distanza scelta si toglie toccandola di nuovo; crediti della mappa chiusi all'apertura; nel pannello il cuore sta accanto a Indicazioni.
- 2026-12-14 — Mappa: il pannello dell'evento mostra tutte le informazioni (descrizione intera, orari, con chi, pagina dell'evento), come la card aperta.
- 2026-12-14 — Grafica rifatta con HeroUI v3 (pulsanti, campi, card, calendario a intervallo, pannelli, interruttori), stessi colori e animazioni. La grafica di prima è nel tag `whats-around-me/ui-segnaletica-v1`.
- 2026-12-15 — Direzione visiva "Vetrina" (proposta C di [queste tre](https://claude.ai/artifact/WTPKUaJ2h6GsqbuCmSRfX6)): foto grandi, evento a tutto schermo con Indietro, date a un tocco, mappa a schermo intero, lingua nel menu account, schede in alto e griglia sul computer.
- 2026-12-15 — Da computer: pagina iniziale e invito a registrarsi (Mappa, Salvati) più grandi e al centro della finestra.
- 2026-12-15 — Corretto "Calendario dell'iPhone": chiedeva di nuovo l'accesso invece di aprire il calendario. Ora il file ha un link firmato che non dipende dalla sessione.
- 2026-12-15 — Corretto: con una connessione lenta, il testo scritto prima che la pagina fosse pronta (ricerca, accesso, registrazione) spariva.
- 2026-12-15 — Barra di ricerca: la lente è a destra, senza sfondo, la posizione passa a sinistra (chi provava l'app le scambiava).
- 2026-12-15 — Chiudere un evento non ridisegna più la lista (né sfuma la pagina). Gli avvisi della ricerca si chiudono e non seguono la ricerca dopo. Da computer la pagina iniziale ha di nuovo le date di fianco alla barra, un po' più grandi.
- 2026-12-15 — Da computer tutta l'app è disegnata al 90% (telefono e tablet invariati). Salvati: i pulsanti delle card affiancate sono allineati anche con titoli di lunghezza diversa.
- 2026-12-15 — Tema chiaro o scuro a scelta, con un'icona nel menu account (prima seguiva solo il sistema).
- 2026-12-15 — Lista delle sorgenti per Emilia-Romagna e Ticino, con permessi e stato ([sources/README.md](sources/README.md)).
- 2026-12-18 — Backup prima dei Comuni: tag `whats-around-me/backup-2026-12-18` (dati: `backup-2026-12-18`), segnalibro D1 `000000bd-00000000-00005145-69ba2090c2398cfdb14f13e6f1c36a2d` (valido 30 giorni, `wrangler d1 time-travel restore`).
- 2026-12-18 — Eventi di 35 Comuni (siti Municipium, CC BY 4.0), con i permessi ricontrollati a ogni import. Un evento pubblicato da due fonti si vede una volta sola. Licenza citata in ogni evento.
- 2026-12-18 — Corretto: toccando Mappa prima che la pagina fosse pronta, la ricerca andava persa.
- 2026-12-18 — Corretto l'indice dei doppioni: faceva leggere alle ricerche quasi tutta la tabella. Un test controlla ora quali indici usano le query.
