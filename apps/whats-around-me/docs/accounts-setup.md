# Account: configurazione e dati

## Perché servono delle chiavi (una volta sola, le crea lo sviluppatore)

Chi usa l'app non configura niente: preme "Continua con Google", sceglie il suo account e torna dentro.
Perché questo funzioni, però, **la nostra app** deve essere registrata una volta presso ciascun servizio:

| Chiave | Chi la crea | A cosa serve |
|---|---|---|
| `GOOGLE_CLIENT_ID` / `SECRET` | noi, una volta, su Google Cloud | è la "carta d'identità" dell'app: Google mostra all'utente "What's around me? vuole accedere alla tua email" e rimanda indietro solo verso gli indirizzi che abbiamo dichiarato. Senza, Google rifiuta (errore `invalid_client`) |
| `MICROSOFT_CLIENT_ID` / `SECRET` | noi, una volta, su Microsoft Entra | la stessa cosa per gli account Microsoft |
| `SMTP_USERNAME` / `PASSWORD` | noi, una volta | la casella **da cui** l'app spedisce le email di conferma. Un'app non può mandare email "dal nulla": serve un mittente |
| `BETTER_AUTH_SECRET` | generata a caso | firma i cookie di sessione e i link delle email, così nessuno può falsificarli |

Ogni riga è **facoltativa** e indipendente: senza le chiavi Google il pulsante Google semplicemente non compare,
senza SMTP le email restano nella casella di prova locale. Puoi attivarne solo alcune.

**Perché in `.dev.vars`**: sono segreti. `.dev.vars` è il file dei segreti *locali*, ignorato da git, quindi non
finiscono mai su GitHub. Online gli stessi valori vanno nei segreti di Cloudflare (sezione "Online" in fondo).

## Dove finiscono gli account

In un database **Cloudflare D1** (SQLite). Tabelle in [`app/services/database/schema.ts`](../app/services/database/schema.ts):

| Tabella | Cosa contiene |
|---|---|
| `user` | email, email confermata sì/no, date. Nessun nome: il profilo è anonimo |
| `account` | come si accede: per email e password solo l'**hash** della password; per Google/Microsoft il collegamento all'account |
| `session` | i dispositivi collegati (scadenza un anno) |
| `verification` | codici temporanei (es. conferma email) |
| `rate_limit` | contatori dei tentativi per indirizzo IP |

**In locale** il database è un file dentro `apps/whats-around-me/.wrangler/state/` (ignorato da git). Per vedere gli utenti:

```bash
pnpm exec wrangler d1 execute DB --local --command "SELECT email, email_verified, created_at FROM user"
```

Per ripartire da zero cancella la cartella `.wrangler/state` e rilancia `pnpm db:migrate:local`.

**Pulizia automatica**: ogni notte alle 03:00 UTC il server cancella sessioni scadute, codici scaduti, contatori dei
tentativi più vecchi di un giorno e registrazioni mai confermate dopo 7 giorni
([database-cleanup.ts](../app/services/database/database-cleanup.ts)). Così nel database restano solo dati vivi.

**Profili anonimi**: anche con Google o Microsoft salviamo solo l'email, non nome e foto.

**Online** il database D1 non esiste ancora (vedi sotto).

## Email vere, gratis (fase di test): Gmail

Senza configurazione, in locale le email finiscono in `/dev/mailbox`. Per riceverle davvero nella casella:

1. Crea un account Gmail dedicato all'app (es. `whatsaroundme.app@gmail.com`), così non usi il tuo personale.
2. Attiva la **verifica in due passaggi** su quell'account: https://myaccount.google.com/security
3. Crea una **password per le app**: https://myaccount.google.com/apppasswords (nome: `whats-around-me`). Google mostra 16 lettere: copiale.
4. Aggiungi queste righe a `apps/whats-around-me/.dev.vars`:

```
SMTP_USERNAME=whatsaroundme.app@gmail.com
SMTP_PASSWORD=le16letteresenzaspazi
```

5. Riavvia `pnpm dev`. Da qui ogni registrazione manda l'email vera, con mittente "What's around me?".

Limite di Gmail: circa 500 email al giorno. Va bene per le prove; con un dominio nostro passeremo a Resend.

## "Continua con Google"

1. Vai su https://console.cloud.google.com, crea un progetto `whats-around-me`.
2. *APIs & Services → OAuth consent screen*: tipo **External**, nome dell'app, email di supporto, poi aggiungi te stesso come *test user*.
3. *APIs & Services → Credentials → Create credentials → OAuth client ID*, tipo **Web application**.
4. *Authorized redirect URIs*, aggiungi:
   - `http://localhost:5173/api/auth/callback/google`
   - `https://whats-around-me.marzolileo.workers.dev/api/auth/callback/google`
5. Copia *Client ID* e *Client secret* in `.dev.vars`:

```
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
```

## "Continua con Microsoft"

1. Vai su https://entra.microsoft.com → *App registrations → New registration*.
2. Nome `whats-around-me`; *Supported account types*: **Accounts in any organizational directory and personal Microsoft accounts**.
3. *Redirect URI*: piattaforma **Web**, `http://localhost:5173/api/auth/callback/microsoft`
   (dopo, in *Authentication*, aggiungi anche `https://whats-around-me.marzolileo.workers.dev/api/auth/callback/microsoft`).
4. Copia l'*Application (client) ID*; poi *Certificates & secrets → New client secret* e copia il **Value**.
5. In `.dev.vars`:

```
MICROSOFT_CLIENT_ID=...
MICROSOFT_CLIENT_SECRET=...
```

I pulsanti compaiono da soli quando le chiavi ci sono. Chi accede con Google o Microsoft è protetto dalla verifica
in due passaggi del proprio account; non serve confermare l'email perché la confermano loro.

## Online: perché non c'è ancora e cosa serve

Il sito online è la versione di `main`. Gli account sono su `dev`.
Stato dei passi (dettagli e date in [todo.md](todo.md)):
1. ✅ database D1 online creato (`whats-around-me`) e id scritto in `wrangler.json`;
2. ✅ migrazioni applicate al database online (`pnpm db:migrate:remote`);
3. ⏳ segreti: `BETTER_AUTH_SECRET` caricato (da rigenerare); quelli degli account esterni quando esisteranno;
4. ⏳ portare `dev` su `main` con il tuo ok: Cloudflare pubblica da solo.

**Locale e online restano separati**: `pnpm dev` usa sempre il database locale in `.wrangler/state`, quello online lo
usa solo il sito pubblicato. I comandi che toccano l'online hanno sempre `--remote` scritto esplicitamente.

Se `dev` andasse su `main` prima di questi passi, il sito online si romperebbe (manca il database). Lo facciamo insieme quando decidi.

Gli stessi valori vanno caricati come segreti del Worker, senza mai metterli nel repository:

```bash
pnpm exec wrangler secret put BETTER_AUTH_SECRET
```

(uno per riga: `SMTP_USERNAME`, `SMTP_PASSWORD`, `GOOGLE_CLIENT_ID`, …). Il valore di `BETTER_AUTH_SECRET` online
deve essere **diverso** da quello locale.
