# Cose da fare

Il punto da cui ripartire. Si aggiorna a ogni sessione: quando una voce è fatta si sposta in "Fatto" con la data.
Fasi complete in [roadmap.md](roadmap.md), cronologia in [changelog.md](changelog.md).

## Prossima sessione

- [ ] **Dominio `app-factory.ch`** (comprato il 2026-12-12). Passi di Leo, in ordine:
  1. Swizzonic: completare la **verifica dell'identità** richiesta nel pannello (altrimenti il dominio può essere sospeso).
  2. Cloudflare → *Add a domain* → `app-factory.ch` → piano **Free**; Cloudflare mostra due nameserver.
  3. Swizzonic → *Dominio & DNS* → nameserver: sostituire quelli di Swizzonic con i due di Cloudflare (se DNSSEC è
     attivo su Swizzonic, disattivarlo prima).
  4. Aspettare che Cloudflare scriva **Active** sulla zona (minuti, a volte qualche ora).
  5. Google Cloud e Microsoft Entra: aggiungere gli indirizzi di ritorno del nuovo dominio (vedi la tabella sotto).
  Poi si pubblica il codice già pronto (`routes` in `wrangler.json`, `SITE_URL`, rimando dal vecchio indirizzo): **non
  prima**, altrimenti la pubblicazione fallisce perché il dominio non è ancora su Cloudflare.

- [ ] **Import degli eventi: in pausa** (decisioni di Leo del 2026-12-12 in [event-import.md](event-import.md):
  repository separato, Kubernetes su VPS Hetzner, Redis). Si riprende dopo il dominio.

- [ ] **Ricerca online dopo la correzione del 2026-12-11**: `pnpm logs:live` mentre Leo e un collega cercano Cesena
  da telefoni diversi: la CPU delle ricerche deve stare sotto i 10 ms e non devono comparire errori 1102.
- [ ] Provare dal telefono Salvati e promemoria (online dal 2026-12-11): salvare, cercare, calendario dell'iPhone,
  Outlook, promemoria email (arriva la mattina prima alle 7).
- [ ] **Provare dal telefono gli eventi per giorno** (fatti il 2026-12-11, vedi "Fatto"), da account registrato:
  con 3–5 giorni scelti, toccare le date nel titolo; ogni giorno deve contare gli eventi in corso quel giorno.
- [ ] Provare online l'accesso con **Google** e con **Microsoft** (la registrazione con email e la conferma via SMTP
  funzionano online: provato da Leo il 2026-12-09). Se Google blocca, aggiungere i tester tra i *Test users*.
- [ ] Con `pnpm exec wrangler tail` aperto durante una registrazione con password: controllare se compare l'errore 1102 (CPU).

## Da tenere d'occhio

- [ ] **"Oggi" segue il fuso del server**: online il Worker usa l'ora UTC, quindi in Italia tra mezzanotte e l'1
  (le 2 d'estate) "oggi" è ancora il giorno prima. Si è visto il 2026-12-12 in un test (corretto il test). Da sistemare
  calcolando il giorno nel fuso dell'Europa centrale.
- [ ] Rigenerare `BETTER_AUTH_SECRET` online (comparso in chiaro in chat il 2026-11-30). Rimandato da Leo: non urgente finché non ci sono utenti veri.
- [ ] Segreto Microsoft in scadenza l'**8 dicembre 2028**: rinnovarlo qualche settimana prima.
- [ ] **API Emilia-Romagna in migrazione**: dal 2026-12-03 usiamo l'indirizzo di transizione
  `https://stage.emiliaromagnaturismo.it/opendata/v1` (unico punto nel codice: `ErtClient`). Quando visitemiliaromagna.it
  pubblica l'API definitiva (attesa inizio 2027), aggiornare l'indirizzo. Avvisi su https://github.com/APT-Servizi/openapi-ert
- [ ] File scaricato da Google in `apps/whats-around-me/certificates/`: ignorato da git; cancellarlo o spostarlo nel password manager.

## Prossime fasi (dettagli nella roadmap)

- [ ] 5b: recupero password e verifica in due passaggi (TOTP) per chi usa email e password
- [ ] 6: iscrizione agli eventi e profilo
- [ ] 9: Emilia-Romagna coperta bene: importatori e database eventi ([event-import.md](event-import.md)), altre fonti, Facebook Eventi
- [ ] 10: promemoria (email, poi notifiche)

## Configurazioni sulle piattaforme

Tutto ciò che è impostato **fuori dal codice**. Se manca qui, online qualcosa si rompe: ogni nuova configurazione va aggiunta.

| Dove | Cosa | Valore / stato |
|---|---|---|
| GitHub | Repository | `MarzoliLeo/app-factory`, privato, accesso SSH |
| GitHub | Branch | `main` = online, `dev` = lavoro |
| GitHub | Actions | controlli su `dev` e `main` (`.github/workflows/whats-around-me.yml`), nessun segreto |
| Cloudflare | Worker | `whats-around-me` (nome uguale a `name` in `wrangler.json`), su `https://whatsaroundme.app-factory.ch` (dominio personalizzato, `routes` in `wrangler.json`); il vecchio `https://whats-around-me.marzolileo.workers.dev` resta acceso e rimanda al nuovo (`server/canonical-address.ts`) |
| Cloudflare | Workers Builds | collegato al Worker `whats-around-me` (il vecchio Worker `app-factory` è stato eliminato il 2026-12-09); repo `app-factory`, branch di produzione `main`, root `apps/whats-around-me`, build `pnpm run build`, deploy `pnpm exec wrangler deploy`, build degli altri branch disattivate |
| Cloudflare | Database D1 | `whats-around-me`, id `cbe7b3d8-5c9e-4450-af64-60eeeeef2e78`, regione EEUR, migrazioni applicate: `0000_create_accounts` (2026-11-30), `0001_saved_events` (2026-12-11) |
| Cloudflare | Segreti del Worker | `BETTER_AUTH_SECRET`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `MICROSOFT_CLIENT_ID`, `MICROSOFT_CLIENT_SECRET` (tutti caricati il 2026-12-09) |
| Cloudflare | Cron Trigger | `0 6 * * *` (06:00 UTC) pulizia del database e promemoria via email; in `wrangler.json`, online dal 2026-12-11 |
| Cloudflare | Workers Logs | attivi (`observability` in `wrangler.json`): dashboard → Workers → whats-around-me → Observability, 3 giorni. Il login di Wrangler **non** può leggerli da terminale (manca il permesso "observability"): da terminale si usa `pnpm logs:live` (solo in tempo reale) |
| Cloudflare | Variabile `SITE_URL` | `https://whatsaroundme.app-factory.ch`, in `wrangler.json` (`vars`): indirizzo del sito nei link delle email e destinazione del rimando dal vecchio indirizzo |
| Swizzonic | Dominio `app-factory.ch` | registrato da Leo il 2026-12-12 (cliente LM2194-CH), offerta gratis 1 anno, **scade il 12/12/2027** con rinnovo automatico a prezzo pieno: prima della scadenza decidere se rinnovare o trasferire (codice di trasferimento). Nameserver da puntare su Cloudflare. Hosting, caselle email e WordPress dell'offerta: non usati |
| Cloudflare | Zona DNS `app-factory.ch` | piano gratuito; da aggiungere (vedi "Prossima sessione") |
| Google | Account Gmail dell'app | `whatsaroundme.app@gmail.com`, verifica in due passaggi attiva, password per le app `whats-around-me` (usata per l'SMTP) |
| Google Cloud | Client OAuth | tipo "applicazione web"; indirizzi di ritorno `http://localhost:5173/api/auth/callback/google` e `https://whats-around-me.marzolileo.workers.dev/api/auth/callback/google`; da aggiungere `https://whatsaroundme.app-factory.ch/api/auth/callback/google` |
| Microsoft | Account dell'app | account Microsoft dedicato a What's around me?, verifica in due passaggi attiva |
| Microsoft Azure / Entra | Tenant e app | Azure gratuito (nessun pagamento a consumo); app `whats-around-me`, account supportati: qualsiasi tenant Entra ID + account Microsoft personali; indirizzi di ritorno `localhost:5173` e `whats-around-me.marzolileo.workers.dev` (`/api/auth/callback/microsoft`), da aggiungere `whatsaroundme.app-factory.ch`; **segreto client in scadenza l'8 dicembre 2028** (rinnovo: Certificati e segreti → nuovo segreto → aggiornare `MICROSOFT_CLIENT_SECRET` in `.dev.vars` e su Cloudflare) |
| PC di sviluppo | Wrangler | login fatto con `pnpm exec wrangler login` |
| PC di sviluppo | `.dev.vars` | `BETTER_AUTH_SECRET` locale (diverso da quello online), `SMTP_USERNAME`, `SMTP_PASSWORD`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `MICROSOFT_CLIENT_ID`, `MICROSOFT_CLIENT_SECRET` |

## Fatto

- 2026-12-11 — Salvati (fase 6) e promemoria via email (fase 10, prima parte): Salva sulle card, pagina Salvati con ricerca e filtri, "Aggiungi al mio calendario" (iPhone, Outlook, email); Salvati e Mappa riservati agli account, con controllo sul server. Solo in locale finché non si rilascia.
- 2026-12-11 — Valutato lo schema del database: le 5 tabelle sono tutte di Better Auth e ogni colonna gli serve; nessuna tabella o colonna estranea, nessuna modifica.
- 2026-12-11 — Filtro per date: gli eventi c'erano, ma quelli di più giorni mostravano solo il primo giorno. Le date nel titolo aprono un calendario con il numero di eventi per giorno; recuperati gli eventi continui scritti dalla fonte come "inizio e fine". Dettagli nel changelog.
- 2026-12-09 — Pipeline verificata: il push su `main` (`a11a6f5`) è stato pubblicato da solo in 77 secondi. Online funzionano ricerca con date, pagine di accesso, profilo protetto, `/dev/mailbox` nascosta; Google e Microsoft rimandano alle loro pagine con l'indirizzo di ritorno di produzione.
- 2026-12-09 — Workers Builds sistemato da Leo: repository collegato al Worker `whats-around-me` con comando di build, Worker `app-factory` eliminato.
- 2026-12-09 — Segreti di Gmail, Google e Microsoft caricati online. Ricerca per date e indicatore di caricamento. Unit test. Documentazione riorganizzata. Rilascio di `dev` su `main`.
- 2026-12-09 — App Microsoft Entra creata (segreto in scadenza l'8 dicembre 2028).
- 2026-12-03 — Gmail dell'app con SMTP funzionante; client OAuth Google creato.
- 2026-12-03 — Eventi tornati: l'API dell'Emilia-Romagna ha cambiato indirizzo (rispondeva 404), aggiornato `ErtClient`.
- 2026-12-01 — Cancellato il vecchio file di database locale rimasto orfano dopo il cambio di id.
- 2026-12-01 — Database D1 online creato e migrato; segreto `BETTER_AUTH_SECRET` caricato; sviluppo locale su database separato.
- 2026-11-30 — Account in locale: registrazione, verifica email, accesso, Google/Microsoft predisposti, pulizia notturna, test.
- 2026-11-29 — Prima pubblicazione su Cloudflare Workers.
