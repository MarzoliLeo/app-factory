# Tre ambienti separati: local, development, production

Ogni Prodotto gira in tre ambienti isolati, ognuno con i propri database, segreti e domini: **local** (il PC di chi sviluppa, dati finti), **development** (online, per provare prima del rilascio) e **production** (gli utenti veri). Un token di un ambiente non funziona mai in un altro, così un errore o una fuga in local o development non tocca gli utenti.

## Consequences

- `wrangler.json` dichiara `env.development` ed `env.production` con D1 e variabili propri; i segreti si caricano con `wrangler secret put <NOME> --env <ambiente>`, mai nel repository.
- In locale i segreti stanno in `.dev.vars` (ignorato da git); nel repo c'è solo `.dev.vars.example` senza valori.
- Su GitHub i segreti stanno in *Environments* (`development`, `production`), con `production` protetto da approvazione.
- La guida `scripts/setup-services.sh` va aggiornata per chiedere le chiavi per ambiente (oggi scrive un unico `.env`).
