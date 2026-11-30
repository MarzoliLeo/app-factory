# Cose da fare

Il punto da cui ripartire. Si aggiorna a ogni sessione: quando una voce è fatta si sposta in "Fatto" con la data.
Per il quadro completo delle fasi vedi [roadmap.md](roadmap.md).

## In pausa

- [ ] **Account esterni per gli accessi** (in attesa di un account dedicato, non quello personale di Leo)
  - [ ] Gmail dedicato all'app + password per le app → `SMTP_USERNAME`, `SMTP_PASSWORD`
  - [ ] Progetto Google Cloud + client OAuth → `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`
  - [ ] App su Microsoft Entra → `MICROSOFT_CLIENT_ID`, `MICROSOFT_CLIENT_SECRET`
  - Guida passo passo: [accounts-setup.md](accounts-setup.md)

## Prima di portare gli account online (merge di `dev` su `main`)

- [ ] **Rigenerare `BETTER_AUTH_SECRET` online**: il valore attuale è comparso in chiaro nel terminale e nella chat.
  Questo comando lo genera e lo carica senza mai mostrarlo:

  ```bash
  node -e "process.stdout.write(require('crypto').randomBytes(32).toString('base64url'))" | pnpm exec wrangler secret put BETTER_AUTH_SECRET
  ```
- [ ] Caricare online i segreti degli account esterni (quando esistono): `pnpm exec wrangler secret put <NOME>` per ciascuno
- [ ] Google e Microsoft: aggiungere gli indirizzi di ritorno di produzione (`https://whats-around-me.marzolileo.workers.dev/api/auth/callback/google` e `/microsoft`)
- [ ] Merge `dev` → `main` e controllo della build su Cloudflare
- [ ] Prova online: registrazione, email ricevuta, conferma, accesso, uscita
- [ ] Controllare nei log di Cloudflare l'errore 1102 (CPU) sulla registrazione con password: se compare, valutare il piano Workers Paid

## Prossime fasi (dettagli nella roadmap)

- [ ] Recupero password e verifica in due passaggi (TOTP) per chi usa email e password
- [ ] Fase 6: iscrizione agli eventi e profilo
- [ ] Fase 7: ricerca per data (calendario)
- [ ] Fase 8: immagini degli eventi
- [ ] Fase 9: Emilia-Romagna coperta bene (fonti, database eventi, importatori, Facebook Eventi)
- [ ] Fase 10: promemoria (email, poi notifiche)
- [ ] Ordinare la lista: le mostre lunghe già in corso finiscono in cima

## Pulizie in sospeso

- [ ] Database locale: c'è un file orfano in `.wrangler/state/v3/d1/miniflare-D1DatabaseObject/9ba2…sqlite`
  (il vecchio database locale, con dentro solo l'account di prova `pacom27215@dcodesign.com`). Da cancellare con l'ok di Leo.

## Configurazioni sulle piattaforme

Tutto ciò che è impostato **fuori dal codice**. Se manca qui, online qualcosa si rompe: ogni nuova configurazione va aggiunta.

| Dove | Cosa | Valore / stato |
|---|---|---|
| GitHub | Repository | `MarzoliLeo/app-factory`, privato, accesso SSH |
| GitHub | Branch | `main` = online, `dev` = lavoro |
| GitHub | Actions | controlli su `dev` e `main` (`.github/workflows/whats-around-me.yml`), nessun segreto |
| Cloudflare | Worker | `whats-around-me`, su `https://whats-around-me.marzolileo.workers.dev` |
| Cloudflare | Workers Builds | repo `app-factory`, branch `main`, root `apps/whats-around-me`, build `pnpm run build`, deploy `pnpm exec wrangler deploy`, build degli altri branch disattivate |
| Cloudflare | Database D1 | `whats-around-me`, id `cbe7b3d8-5c9e-4450-af64-60eeeeef2e78`, regione EEUR, migrazione `0000_create_accounts` applicata il 2026-11-30 |
| Cloudflare | Segreti del Worker | `BETTER_AUTH_SECRET` (da rigenerare, vedi sopra) |
| Cloudflare | Cron Trigger | `0 3 * * *` pulizia del database (attivo online dopo il merge su `main`) |
| PC di sviluppo | Wrangler | login fatto con `pnpm exec wrangler login` |
| PC di sviluppo | `.dev.vars` | `BETTER_AUTH_SECRET` locale (diverso da quello online) |

## Fatto

- 2026-12-01 — Database D1 online creato e migrato; segreto `BETTER_AUTH_SECRET` caricato; sviluppo locale su database separato.
- 2026-11-30 — Account in locale: registrazione, verifica email, accesso, Google/Microsoft predisposti, pulizia notturna, test.
- 2026-11-29 — Prima pubblicazione su Cloudflare Workers.
