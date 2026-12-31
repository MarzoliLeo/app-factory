# Testi legali e accettazione

Prima bozza scritta il 2026-12-29, **da far rivedere a un avvocato**. Testi in italiano e inglese: `app/i18n/legal/privacy.ts` e
`app/i18n/legal/terms.ts`; pagine `/privacy` e `/terms`.

- **Descrivono ciò che l'app fa davvero.** Se cambia un dato raccolto, un servizio esterno, un limite o un prezzo, si cambia il
  testo e si aggiorna `LEGAL_VERSION` in `app/models/legal.ts`. Numeri e prezzi arrivano da `app/models/plan.ts`.
- **Accettazione prima di pagare**: nessuna casella (Leo, 2026-12-31). La frase sotto il pulsante di Pro dice che premendolo si
  accettano le condizioni e si chiede che Pro parta subito. La richiesta di partire subito serve per il recesso di 14 giorni (direttiva
  2011/83/UE, art. 8, par. 8: "richiesta espressa", senza una forma precisa): da confermare con l'avvocato che basti la frase.
- **Prova**: a ogni pressione del pulsante una riga in D1, tabella `legal_acceptance`: account, versione, lingua, momento
  (`LegalAcceptances`). Resta anche se l'account viene cancellato. Le parole di ogni versione sono in git, alla data della versione.
- Chi crea un account trova la stessa informazione sotto il modulo, senza casella.

## Da dove vengono i fatti della privacy

| Fatto | Dove si controlla |
|---|---|
| dati salvati | `app/services/database/schema.ts` |
| quanto restano | `app/services/database/database-cleanup.ts`, `EventSubmissions.KEEP_DAYS`, sessione in `app/services/auth/auth.ts` |
| cookie | `better-auth.*`, lingua, tema, `places`, `guide` |
| servizi esterni | geocoder, mappa, Gmail, Google, Microsoft, Stripe, Cloudflare; alcune foto si caricano dal sito della fonte |
