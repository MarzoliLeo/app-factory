# Cose da fare

Il punto da cui ripartire: solo cose **ancora da fare** e le configurazioni fuori dal codice. Quando una voce è fatta
si cancella da qui e si scrive nel [changelog](changelog.md). Le fasi sono nella [roadmap](roadmap.md).

## Prossima sessione

- [ ] **Leo: email degli allarmi**: GitHub → Settings → Notifications → spuntare *Include your own updates* (le issue
  le apre il tuo token, e GitHub non manda email per le azioni tue). Poi rifare la prova con la coda `event-import-failed`.

## Prove di Leo (quando vuole)

- [ ] Dal telefono: Salvati, "Ricordamelo" (calendario dell'iPhone, Outlook, email la mattina prima alle 7) ed eventi
  per giorno (con 3–5 giorni scelti, toccare le date nel titolo).
- [ ] Accesso online con **Google** e **Microsoft**. Se Google blocca, aggiungere i tester tra i *Test users*.

## Da tenere d'occhio

- [ ] **"Oggi" segue il fuso del server**: online il Worker usa l'ora UTC, quindi in Italia tra mezzanotte e l'1
  (le 2 d'estate) "oggi" è ancora il giorno prima. Si è visto il 2026-12-12 in un test (corretto il test). Da sistemare
  calcolando il giorno nel fuso dell'Europa centrale.
- [ ] Rigenerare `BETTER_AUTH_SECRET` online (comparso in chiaro in chat il 2026-11-30). Rimandato da Leo: non urgente finché non ci sono utenti veri.
- [ ] Segreto Microsoft in scadenza l'**8 dicembre 2028**: rinnovarlo qualche settimana prima.
- [ ] **API Emilia-Romagna in migrazione**: usiamo l'indirizzo di transizione (unico punto: `ErtClient` nel repository
  dati). Con l'API definitiva di visitemiliaromagna.it (attesa inizio 2027) aggiornarlo. Avvisi su https://github.com/APT-Servizi/openapi-ert
- [ ] File scaricato da Google in `apps/whats-around-me/certificates/`: ignorato da git; cancellarlo o spostarlo nel password manager.

## Configurazioni sulle piattaforme

Tutto ciò che è impostato **fuori dal codice**. Se manca qui, online qualcosa si rompe: ogni nuova configurazione va aggiunta.

| Dove | Cosa | Valore / stato |
|---|---|---|
| GitHub | Repository | `MarzoliLeo/app-factory`, privato, accesso SSH |
| GitHub | Branch | `main` = online, `dev` = lavoro |
| GitHub | Actions | controlli su `dev` e `main` (`.github/workflows/whats-around-me.yml`), nessun segreto |
| Cloudflare | Worker | `whats-around-me` (nome uguale a `name` in `wrangler.json`), su `https://whatsaroundme.app-factory.ch` (dominio personalizzato, `routes` in `wrangler.json`); il vecchio `https://whats-around-me.marzolileo.workers.dev` resta acceso e rimanda al nuovo (`server/canonical-address.ts`) |
| Cloudflare | Workers Builds | collegato al Worker `whats-around-me` (il vecchio Worker `app-factory` è stato eliminato il 2026-12-09); repo `app-factory`, branch di produzione `main`, root `apps/whats-around-me`, build `pnpm run build`, deploy `pnpm exec wrangler deploy`, build degli altri branch disattivate |
| Cloudflare | Database D1 | `whats-around-me`, id `cbe7b3d8-5c9e-4450-af64-60eeeeef2e78`, regione EEUR, migrazioni applicate: `0000_create_accounts` (2026-11-30), `0001_saved_events` (2026-12-11), `0002_events_and_imports` (2026-12-13) |
| Cloudflare | Segreti del Worker | `BETTER_AUTH_SECRET`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `MICROSOFT_CLIENT_ID`, `MICROSOFT_CLIENT_SECRET` (tutti caricati il 2026-12-09) |
| Cloudflare | Cron Trigger | `0 6 * * *` (06:00 UTC) pulizia del database e promemoria via email; in `wrangler.json`, online dal 2026-12-11 |
| Cloudflare | Workers Logs | attivi (`observability` in `wrangler.json`): dashboard → Workers → whats-around-me → Observability, 3 giorni. Il login di Wrangler **non** può leggerli da terminale (manca il permesso "observability"): da terminale si usa `pnpm logs:live` (solo in tempo reale) |
| Cloudflare | Variabile `SITE_URL` | `https://whatsaroundme.app-factory.ch`, in `wrangler.json` (`vars`): indirizzo del sito nei link delle email e destinazione del rimando dal vecchio indirizzo |
| Swizzonic | Dominio `app-factory.ch` | registrato da Leo il 2026-12-12 (cliente LM2194-CH), offerta gratis 1 anno, **scade il 12/12/2027** con rinnovo automatico a prezzo pieno: prima della scadenza decidere se rinnovare o trasferire (codice di trasferimento). Nameserver da puntare su Cloudflare. Hosting, caselle email e WordPress dell'offerta: non usati |
| Cloudflare | Zona DNS `app-factory.ch` | piano gratuito, **attiva dal 2026-12-12**; nameserver `igor.ns.cloudflare.com` e `jen.ns.cloudflare.com` (impostati su Swizzonic). **DNSSEC attivo** (configurato da Leo, confermato il 2026-12-13). Record di `whatsaroundme` creato dalla pubblicazione (dominio personalizzato del Worker): non aggiungere record a mano. SSL/TLS → **Always Use HTTPS** attivo |
| Google | Account Gmail dell'app | `whatsaroundme.app@gmail.com`, verifica in due passaggi attiva, password per le app `whats-around-me` (usata per l'SMTP) |
| Google Cloud | Client OAuth | tipo "applicazione web"; indirizzi di ritorno `http://localhost:5173/api/auth/callback/google` e `https://whats-around-me.marzolileo.workers.dev/api/auth/callback/google`; `https://whatsaroundme.app-factory.ch/api/auth/callback/google` (aggiunto il 2026-12-12) |
| Microsoft | Account dell'app | account Microsoft dedicato a What's around me?, verifica in due passaggi attiva |
| Microsoft Azure / Entra | Tenant e app | Azure gratuito (nessun pagamento a consumo); app `whats-around-me`, account supportati: qualsiasi tenant Entra ID + account Microsoft personali; indirizzi di ritorno `localhost:5173` e `whats-around-me.marzolileo.workers.dev` (`/api/auth/callback/microsoft`) e `whatsaroundme.app-factory.ch` (aggiunto il 2026-12-12); **segreto client in scadenza l'8 dicembre 2028** (rinnovo: Certificati e segreti → nuovo segreto → aggiornare `MICROSOFT_CLIENT_SECRET` in `.dev.vars` e su Cloudflare) |
| Cloudflare | Piano | **Workers Paid** ($5/mese) attivo dal 2026-12-13 |
| GitHub | Repository dati | `MarzoliLeo/whats-around-me-data` (cartella `C:/Users/Admin/dev/whats-around-me-data`); Actions: typecheck e test a ogni push |
| npm | Pacchetto del contratto | `whats-around-me-event-contract`, pubblico, account npm `app-factory` (email dell'app, verifica in due passaggi); 1.0.0 pubblicata il 2026-12-13 |
| Cloudflare | Worker degli importatori | `whats-around-me-importers`, senza indirizzo web, pubblicato a mano con `pnpm run deploy` dal repository dati; Cron `0 3 * * *` (import) e `0 5 * * *` (controllo fonti ferme); service binding `APP` → `whats-around-me` entrypoint `EventImport` |
| GitHub | Token degli allarmi | `whats-around-me-alerts`, fine-grained, solo `whats-around-me-data`, *Issues: Read and write*, **senza scadenza** (scelta di Leo, 2026-12-13): se trapela, revocarlo da Settings → Developer settings. Caricato come segreto `GITHUB_TOKEN` del Worker `whats-around-me-importers` |
| Cloudflare | Queues | `event-import` (lavoro: 3 tentativi a 5 minuti) e `event-import-failed` (dead letter), create il 2026-12-13 |
| PC di sviluppo | Wrangler | login fatto con `pnpm exec wrangler login` |
| PC di sviluppo | `.dev.vars` | `BETTER_AUTH_SECRET` locale (diverso da quello online), `SMTP_USERNAME`, `SMTP_PASSWORD`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `MICROSOFT_CLIENT_ID`, `MICROSOFT_CLIENT_SECRET` |
