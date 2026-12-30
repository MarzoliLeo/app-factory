# Piani e pagamenti

Che cosa offre ogni piano: `app/models/plan.ts` (gli unici numeri da cambiare; testi in `app/i18n/plan-messages.ts`).
I pagamenti li gestisce **Stripe**: la carta si scrive solo sulla sua pagina, l'app non la vede mai.

## Chi vende: Stripe per conto nostro

Leo ha scelto "Lascia fare a noi" (**Managed Payments**, 2026-12-29): per il cliente chi vende è Link, una società di Stripe.
Costa il 3,5% in più delle normali commissioni. [Paesi e prodotti ammessi](https://docs.stripe.com/payments/managed-payments/eligibility).

- **Fa Stripe**: IVA calcolata, dichiarata e versata in oltre 80 paesi (Svizzera e UE comprese), fatture, frodi, contestazioni, assistenza sui pagamenti.
- **Resta a Leo**: imposte sul guadagno, assistenza sull'app, risposte a Stripe entro 48 ore, altrimenti può rimborsare da sola.
- **Rimborsi**: Stripe può concederli entro 60 giorni; approvazione automatica in Dashboard → Settings → Managed Payments.
- **Valuta**: dall'estero il cliente può vedere il prezzo nella sua.
- **Tornare indietro**: vale per ogni nuovo abbonamento. In `StripeGateway.checkout` si toglie `managed_payments` e si rimettono
  `automatic_tax` e i dati di fatturazione; da lì IVA e registrazioni nei vari paesi tornano a carico nostro. Un abbonamento
  già venduto in proprio non può passare a Managed Payments; il passaggio inverso va chiesto a Stripe.

## Preparare Stripe in prova (una volta sola, Leo)

La **Sandbox** è una copia di Stripe con soldi finti.

1. Su https://dashboard.stripe.com apri la tua Sandbox (nome dell'account in alto → Sandboxes) → Developers → **API keys** e
   copia la "Secret key" (inizia con `sk_test_`). Non va mandata in chat né messa nel codice.
2. Nella Sandbox attiva **Managed Payments**: https://dashboard.stripe.com/settings/managed-payments
3. Dalla cartella `apps/whats-around-me` lancia `pnpm try-out` e incollala quando la chiede: finisce in `.dev.vars`, solo se Stripe la accetta.

Il resto lo fa `scripts/stripe-setup.mjs`, che si può rilanciare senza creare doppioni (`pnpm stripe:setup`): prodotto, prezzo,
pagina di gestione, e controlla che Managed Payments sia attivo. Carta di prova: `4242 4242 4242 4242`, scadenza futura, codice qualsiasi.

Quando va bene in locale, `pnpm stripe:setup --online` collega anche il sito pubblicato: crea in Stripe l'indirizzo dei
messaggi (`/stripe/webhook`) e carica nel Worker i segreti `STRIPE_SECRET_KEY` e `STRIPE_WEBHOOK_SECRET`. Se l'indirizzo c'è già
aggiorna solo l'elenco dei messaggi; per rifare anche i segreti si cancella prima l'indirizzo in Stripe. Lo script rifiuta
le chiavi vere. Senza chiavi la pagina dei piani dice che gli abbonamenti non sono ancora attivi, e il resto funziona.

**Dove finisce un pagamento lo decide la chiave**, non il sito né la pagina aperta in Stripe. Oggi `pnpm try-out` (`.dev.vars`) e il
sito pubblicato (segreto del Worker) usano entrambi la chiave della stessa Sandbox: soldi finti, carte vere rifiutate. Chiunque conosca
la carta di prova può avere Pro senza spendere. Finché la chiave è di prova, il riquadro Pro lo dice; con la
chiave vera l'avviso sparisce da solo.

## Codice promozionale

Un mese di Pro gratis, senza carta, da Account → "Riscatta un codice promozionale". Ce n'è **uno solo**.

- **Il codice non è scritto da nessuna parte**: online c'è solo la sua impronta SHA-256, nel segreto `PROMO_CODE_HASH` del Worker, che non permette di risalire al codice. Lo conosce Leo.
- **Limiti** (`app/models/promotion.ts`, `PromoCodes`): una volta per persona, 50 persone in tutto, 5 tentativi ogni 15 minuti.
- Chi l'ha usato: D1, tabella `promo_redemption`. Alla scadenza torna Free da solo, e può ancora fare la prova gratuita.
- **Cambiarlo o spegnerlo**: `pnpm exec wrangler secret put PROMO_CODE_HASH` con l'impronta del codice nuovo (maiuscole e cifre, senza trattini), oppure `secret delete`. I mesi già dati restano.
- In prova e nei test il codice è `TEST-CODE`, che online non vale.

## Casi previsti

| Caso | Che cosa succede |
|---|---|
| Prova di 7 giorni | una volta per persona; la carta si dà subito, il primo addebito è alla fine |
| 3 giorni prima della fine | email con data e prezzo, se non ha già disdetto (`TrialNoticeSender`) |
| Disdetta | da Account → Gestisci l'abbonamento; Pro resta fino alla fine del periodo pagato |
| Pagamento rifiutato | Pro resta mentre Stripe riprova; Account chiede di aggiornare la carta |
| Pagamento mai riuscito, o abbonamento in pausa | torna Free; "Abbonati" apre la pagina di Stripe per mettersi in regola, senza un secondo abbonamento |
| Chi si riabbona | paga subito: la prova è già usata |
| IVA | inclusa nei 20 CHF: Stripe trattiene quella del paese del cliente (Svizzera 8,1%, Italia 22%), quindi a noi resta meno dove è più alta |
| Fatture, carta, indirizzo | sulla pagina di gestione di Stripe |
| Messaggio di Stripe perso | si ricontrolla al ritorno dal pagamento, e ogni ora per i periodi finiti da più di 6 ore |

## Come funziona

`Billing` (`app/services/billing/`) non si fida del contenuto dei messaggi: a ogni messaggio firmato, e al ritorno dal
pagamento, **rilegge l'abbonamento da Stripe** e copia lo stato nella tabella `subscription`. Così l'ordine dei messaggi non
conta. Il resto dell'app chiede solo il piano della persona a `PlanRepository`, che unisce abbonamento e codice promozionale, senza contattare Stripe. `StripeGateway` è l'unica classe che
conosce Stripe; i test nel browser usano `SimulatedGateway`, che non spende e non contatta nessuno.

## Registro dei pagamenti

Per controlli e contestazioni teniamo una copia nostra di ciò che succede: D1, tabella `payment_record`, una riga per ogni prova
iniziata, addebito, pagamento fallito, rimborso, contestazione, disdetta (anche ritirata) e fine dell'abbonamento.

- **Che cosa c'è**: momento, tipo, account, cliente Stripe, numero della ricevuta (o codice Stripe), importo in centesimi, valuta, e
  `live`: 0 = soldi finti della Sandbox, 1 = soldi veri. Mai nomi, email o carte: si trovano in Stripe con il numero.
- **Si aggiunge soltanto**: nessuna riga viene cambiata o cancellata, nemmeno con l'account. Lo stesso messaggio ripetuto non crea doppioni.
- **Da dove arriva**: dai messaggi firmati di Stripe (`stripe-messages.ts`, `PaymentLog`), quindi **solo sul sito pubblicato**: in locale
  Stripe non può chiamarci. Se il salvataggio fallisce, Stripe rimanda il messaggio per giorni.
- **Quanto si tiene**: di regola 10 anni; il fiduciario conferma durata e contenuto.
- **Leggerlo**: `pnpm exec wrangler d1 execute DB --remote --command "SELECT datetime(happened_at/1000,'unixepoch') AS utc, kind, reference, amount/100.0 AS amount, currency, live FROM payment_record ORDER BY happened_at DESC LIMIT 50"`

## Prima dei soldi veri

- [ ] dati dell'attività di Leo in Stripe (nome, indirizzo, IBAN) e imposte sul guadagno: da chiarire con un fiduciario;
- [ ] testi legali ([legal.md](legal.md)) rivisti da un avvocato, con nome e indirizzo di chi gestisce l'app;
- [ ] svuotare la tabella `subscription`: i clienti della Sandbox non esistono nello Stripe vero;
- [ ] Managed Payments attivo e accettato da Stripe anche sull'account vero;
- [ ] Stripe → Impostazioni → Checkout: un solo abbonamento per cliente;
- [ ] email di Stripe attive: ricevute, pagamento non riuscito, carta in scadenza;
- [ ] stessa persona con più account per rifare la prova: decidere se controllare la carta;
- [ ] conferma scritta di Eventfrog per i loro eventi in un'app a pagamento;
- [ ] lo script per la chiave vera, con prezzo e indirizzo dei messaggi nuovi.
