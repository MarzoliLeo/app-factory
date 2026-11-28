# scripts

## setup-services.sh

Procedura guidata da usare **una volta sola, quando pubblicheremo** (fase 9). Non serve per sviluppare in locale.

Crea e collega gli account esterni: GitHub (repo privato), dominio, Cloudflare, Polar (pagamenti),
Sentry (errori), Resend (mail), bot Telegram (avvisi), token di Claude per le correzioni automatiche.
Per ogni passo apre la pagina giusta, dice cosa cliccare e salva le chiavi che incolli.

Il file è lungo perché è diviso in due parti:

1. **Righe 1-200 circa, la "libreria"**: funzioni generiche per l'interfaccia del terminale
   (titoli delle tappe, domande, input nascosto per i segreti, salvataggio delle chiavi). Viene da un modello standard.
2. **Dalla funzione `run_wizard` in giù, le tappe**: una sezione `stage "..."` per ogni servizio. È la parte da leggere.

Prima di usarlo va aggiornato per scrivere i segreti per ambiente (development / production), come richiede l'ADR 0006.

Come si lancia, in Git Bash:

```bash
bash scripts/setup-services.sh
```
