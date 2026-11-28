# Un'unica monorepo per tutti i Prodotti

Tutti i Prodotti vivono in una sola monorepo (`apps/<prodotto>` + `packages/` condivisi) invece di un repo per prodotto o di un repo separato di package versionati. Con un solo sviluppatore e Claude, una correzione condivisa deve arrivare a tutti i Prodotti in un colpo, senza pubblicare versioni. Un repo separato per i package non isolerebbe comunque i problemi, perché le app ci si appoggiano in pieno.

## Consequences

L'isolamento non viene dal repo ma da: nessun segreto nel codice (segreti per app su GitHub/Cloudflare), un database separato per Prodotto, repo privato con 2FA, `main` protetto dai test.
