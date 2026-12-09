# Tre ambienti separati: local, development, production

Ogni Prodotto gira in tre ambienti isolati, ognuno con i propri database, segreti e domini: **local** (il PC di chi sviluppa, dati finti), **development** (online, per provare prima del rilascio) e **production** (gli utenti veri). Un token di un ambiente non funziona mai in un altro, così un errore o una fuga in local o development non tocca gli utenti.

## Aggiornamento 2026-11-29

Per non raddoppiare i costi, Leo ha scelto di partire con **due** ambienti: **local** (il PC, branch `dev`) e
**production** (online, branch `main`). Lo stage online *development* si aggiunge quando servirà far provare
qualcosa prima del rilascio. Le regole sui segreti restano: mai nel repository, diversi tra locale e produzione.

## Consequences (quando ci saranno tre ambienti)

- `wrangler.json` dichiara `env.development` ed `env.production` con D1 e variabili propri; i segreti si caricano con `wrangler secret put <NOME> --env <ambiente>`, mai nel repository.
- In locale i segreti stanno in `.dev.vars` (ignorato da git); quali servono è scritto nella documentazione di ogni Prodotto.
- Su GitHub i segreti stanno in *Environments* (`development`, `production`), con `production` protetto da approvazione.
- La guida `scripts/setup-services.sh` va aggiornata per chiedere le chiavi per ambiente (oggi scrive un unico `.env`).
