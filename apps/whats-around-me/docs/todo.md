# Cose da fare

Il punto da cui ripartire. Si aggiorna a ogni sessione: quando una voce è fatta si sposta in "Fatto" con la data.
Fasi complete in [roadmap.md](roadmap.md), cronologia in [changelog.md](changelog.md).

## Adesso: prove online che richiedono i tuoi account

- [ ] Prova online con la lista "Online, dopo una pubblicazione" del [README](../README.md#online-dopo-una-pubblicazione):
  ricerca con date, registrazione con email (l'email arriva davvero), conferma, accesso, uscita, Google, Microsoft
- [ ] Con `pnpm exec wrangler tail` aperto durante la registrazione con password: se compare l'errore 1102 (CPU),
  valutare il piano Workers Paid oppure, per le prove, usare Google e Microsoft
- [ ] Google: se la schermata di consenso è in modalità *Testing*, aggiungere i tester tra i *Test users* (o pubblicarla)

## Da tenere d'occhio

- [ ] Rigenerare `BETTER_AUTH_SECRET` online (comparso in chiaro in chat il 2026-11-30). Rimandato da Leo: non urgente finché non ci sono utenti veri.
- [ ] Segreto Microsoft in scadenza l'**8 dicembre 2028**: rinnovarlo qualche settimana prima.
- [ ] **API Emilia-Romagna in migrazione**: dal 2026-12-03 usiamo l'indirizzo di transizione
  `https://stage.emiliaromagnaturismo.it/opendata/v1` (unico punto nel codice: `ErtClient`). Quando visitemiliaromagna.it
  pubblica l'API definitiva (attesa inizio 2027), aggiornare l'indirizzo. Avvisi su https://github.com/APT-Servizi/openapi-ert
- [ ] File scaricato da Google in `apps/whats-around-me/certificates/`: ignorato da git; cancellarlo o spostarlo nel password manager.

## Prossime fasi (dettagli nella roadmap)

- [ ] 5b: recupero password e verifica in due passaggi (TOTP) per chi usa email e password
- [ ] 6: iscrizione agli eventi e profilo
- [ ] 8: immagini degli eventi
- [ ] 9: Emilia-Romagna coperta bene (fonti, database eventi, importatori, Facebook Eventi)
- [ ] 10: promemoria (email, poi notifiche)
- [ ] Ordinare la lista: le mostre lunghe già in corso finiscono in cima

## Configurazioni sulle piattaforme

Tutto ciò che è impostato **fuori dal codice**. Se manca qui, online qualcosa si rompe: ogni nuova configurazione va aggiunta.

| Dove | Cosa | Valore / stato |
|---|---|---|
| GitHub | Repository | `MarzoliLeo/app-factory`, privato, accesso SSH |
| GitHub | Branch | `main` = online, `dev` = lavoro |
| GitHub | Actions | controlli su `dev` e `main` (`.github/workflows/whats-around-me.yml`), nessun segreto |
| Cloudflare | Worker | `whats-around-me`, su `https://whats-around-me.marzolileo.workers.dev` (nome uguale a `name` in `wrangler.json`) |
| Cloudflare | Workers Builds | collegato al Worker `whats-around-me` (il vecchio Worker `app-factory` è stato eliminato il 2026-12-09); repo `app-factory`, branch di produzione `main`, root `apps/whats-around-me`, build `pnpm run build`, deploy `pnpm exec wrangler deploy`, build degli altri branch disattivate |
| Cloudflare | Database D1 | `whats-around-me`, id `cbe7b3d8-5c9e-4450-af64-60eeeeef2e78`, regione EEUR, migrazione `0000_create_accounts` applicata il 2026-11-30 |
| Cloudflare | Segreti del Worker | `BETTER_AUTH_SECRET`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `MICROSOFT_CLIENT_ID`, `MICROSOFT_CLIENT_SECRET` (tutti caricati il 2026-12-09) |
| Cloudflare | Cron Trigger | `0 3 * * *` pulizia del database (in `wrangler.json`, attivo online dal rilascio del 2026-12-09) |
| Google | Account Gmail dell'app | `whatsaroundme.app@gmail.com`, verifica in due passaggi attiva, password per le app `whats-around-me` (usata per l'SMTP) |
| Google Cloud | Client OAuth | tipo "applicazione web"; indirizzi di ritorno `http://localhost:5173/api/auth/callback/google` e `https://whats-around-me.marzolileo.workers.dev/api/auth/callback/google` |
| Microsoft | Account dell'app | account Microsoft dedicato a What's around me?, verifica in due passaggi attiva |
| Microsoft Azure / Entra | Tenant e app | Azure gratuito (nessun pagamento a consumo); app `whats-around-me`, account supportati: qualsiasi tenant Entra ID + account Microsoft personali; indirizzi di ritorno `localhost:5173` e `whats-around-me.marzolileo.workers.dev` (`/api/auth/callback/microsoft`); **segreto client in scadenza l'8 dicembre 2028** (rinnovo: Certificati e segreti → nuovo segreto → aggiornare `MICROSOFT_CLIENT_SECRET` in `.dev.vars` e su Cloudflare) |
| PC di sviluppo | Wrangler | login fatto con `pnpm exec wrangler login` |
| PC di sviluppo | `.dev.vars` | `BETTER_AUTH_SECRET` locale (diverso da quello online), `SMTP_USERNAME`, `SMTP_PASSWORD`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `MICROSOFT_CLIENT_ID`, `MICROSOFT_CLIENT_SECRET` |

## Fatto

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
