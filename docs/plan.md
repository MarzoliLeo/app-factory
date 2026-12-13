# Piano della Fabbrica

Decisioni prese il 2026-11-21 nella sessione di design con Leo. Vocabolario in `docs/glossary.md`, decisioni difficili da invertire in `docs/adr/`.

> **Stato reale (2026-12-09).** Questo è il piano di partenza della fabbrica: non tutto esiste ancora.
> Esistono il monorepo pnpm, il primo Prodotto (`apps/whats-around-me`, online su Cloudflare Workers con D1 e Better Auth),
> i controlli GitHub Actions e le ADR. **Non esistono ancora**: i `packages/` condivisi (nasceranno estraendo il codice
> dal primo Prodotto quando ne arriverà un secondo), Turborepo, pagamenti, Sentry, Autocorrezione, avvisi Telegram,
> analytics, dominio dello Studio. Lo stato del Prodotto è nella sua [roadmap](../apps/whats-around-me/docs/roadmap.md)
> e nel suo [todo](../apps/whats-around-me/docs/todo.md).

## Obiettivo

Una **Fabbrica** da cui Leo fa nascere e pubblica Prodotti in serie (web app prima, app e desktop quando servono), che guadagnano con abbonamenti, vendite una tantum o pubblicità. Leo lavora 8:30-18 tutti i giorni: la Fabbrica si monitora e si corregge da sola, lui approva dal telefono.

## Regole che non si discutono

1. **Niente aspetto da AI** (ADR 0004). Ogni Prodotto ha la sua Direzione visiva, approvata da Leo prima del codice. Vietati i default di shadcn, i gradienti viola, le emoji come icone, i testi da marketing AI, i numeri e le recensioni inventati.
2. **Qualità misurata, non promessa.** Ogni modifica passa: test Playwright (percorsi utente), screenshot desktop/mobile in tema chiaro e scuro rivisti da Claude, Lighthouse ≥ 90, controllo dei testi contro le frasi tipiche dell'AI.
3. **Costi fissi 0-20 CHF/mese** finché un Prodotto non incassa. Solo piani che permettono l'uso commerciale.
4. **Nessun segreto nel codice.** Segreti per Prodotto su GitHub/Cloudflare, database separato per Prodotto, `main` protetto dai test.
5. **IT + EN** dal primo giorno.

## Stack

| Pezzo | Scelta | Perché |
|---|---|---|
| Repo | Monorepo pnpm (Turborepo quando ci saranno più Prodotti), GitHub privato (ADR 0001) | Una correzione arriva a tutti i Prodotti |
| Web | React Router v7 su Cloudflare Workers | Modello ufficiale Cloudflare, React riusabile con Expo |
| Dati | Cloudflare D1 (uno per Prodotto), R2 per i file (ADR 0002) | Gratis anche con tanti Prodotti |
| Login | Better Auth | Dati nel D1 del Prodotto, nessun servizio a pagamento |
| UI | shadcn/ui + Tailwind in `packages/ui`, personalizzato per Prodotto | Base solida, aspetto proprio |
| Pagamenti | Polar o Lemon Squeezy (ADR 0003) | Gestisce l'IVA UE e le fatture |
| Mail | SMTP con un Gmail dedicato per Prodotto; Resend con il dominio di Bottega quando ci sarà | Gratis |
| Analytics | Cloudflare Web Analytics; PostHog quando serve | Senza cookie, niente banner |
| Errori | Sentry (piano gratuito) | Alimenta l'Autocorrezione |
| Autocorrezione | Claude Code GitHub Action con token dell'abbonamento | Costo aggiuntivo zero |
| Avvisi | Telegram (urgenze) + mail (Riepilogo serale) | |
| Mobile / desktop | Expo / Tauri, solo quando un Prodotto lo richiede | |
| Domini | Sottodomini del dominio dello Studio; dominio proprio quando il Prodotto incassa | |

## Struttura

```
app-factory/
├── apps/<prodotto>/        un Prodotto = una app pubblicabile da sola
├── packages/
│   ├── ui/                 componenti + token di design
│   ├── auth/               Better Auth configurato
│   ├── billing/            Merchant of Record
│   ├── email/              template mail
│   ├── i18n/               IT/EN
│   ├── legal/              privacy e termini (nLPD + GDPR)
│   └── observability/      Sentry, log, Riepilogo serale
├── scripts/                setup e automazioni (es. setup-services.sh)
├── docs/adr/
├── docs/glossary.md
└── README.md
```

## Ciclo dell'Autocorrezione

Errore in produzione (Sentry) → issue GitHub → Claude analizza e apre una PR → test + screenshot + anteprima → avviso a Leo → approvazione dal telefono → rilascio. Si alza l'autonomia (merge automatico dei fix piccoli) solo dopo che i test si sono dimostrati affidabili.

## Fasi

- **Fase 0 (Leo):** account. Fatti: GitHub, Cloudflare, Gmail, Google Cloud, Microsoft Entra (per What's around me?). Da fare quando serviranno: Polar, Sentry, bot Telegram, dominio dello Studio, token `claude setup-token`. Guida per quelli mancanti: `scripts/setup-services.sh`.
- **Fase 1 (Claude):** scheletro condiviso (package, Autocorrezione, Riepilogo serale). Rimandata: i package si estraggono dal primo Prodotto.
- **Fase 2 (insieme):** primo Prodotto = **What's around me?** (eventi intorno a te, `apps/whats-around-me`, vedi `apps/whats-around-me/docs/roadmap.md`; deciso il 2026-11-25). La web app di configurazione AI passa al secondo posto. Prima 2-3 Direzioni visive da scegliere, poi codice; ciò che si rivela riutilizzabile va nei package.

## Rimandato al primo incasso

Annuncio alla cassa di compensazione AVS come indipendente, conto svizzero collegato al Merchant of Record, contabilità minima. Sotto 100.000 CHF di fatturato niente iscrizione IVA, ma il reddito va dichiarato.

## Riferimenti di qualità

Linear, Raycast, Cal.com, Arc.

## Classifica delle idee

1. Web app che configura l'AI per i non esperti
2. Kit/servizio di montaggio reel per creator (dalla pipeline Remotion di Leo)
3. Pacchetti di skill/plugin Claude in italiano per professioni
4. Framework "AI in sicurezza" (sandbox e permessi)
5. Gestionale per liberi professionisti
6. Elenco di strumenti AI in italiano con affiliazioni
7. Eventi di zona → diventata il primo Prodotto, What's around me?
8. Gioco con pubblicità
9. Marketplace a commissione

## Ambienti e infrastruttura

- Tre ambienti separati: local, development, production (ADR 0006).
- Importatori e scraper su Cloudflare (ADR 0008, aggiorna la 0005): Worker in un repository separato, Cron Trigger + Queue, piano Workers Paid.
