# app-factory

Monorepo con tutti i prodotti di Bottega. Un **monorepo** è un solo repository che contiene più applicazioni
(`apps/`) e pezzi di codice condivisi (`packages/`), gestiti insieme da **pnpm**. Gli importatori di eventi stanno in
un repository a parte, `whats-around-me-data` (ADR 0008).

## Struttura

```
app-factory/
├── apps/
│   └── whats-around-me/     primo prodotto, online su https://whatsaroundme.app-factory.ch
│                            (ha il suo README con i comandi e la mappa dei suoi documenti)
├── packages/
│   └── event-contract/      forma di un evento importato, condivisa con gli importatori (pubblicata su npm)
├── docs/                    documenti di progetto, per persone e per Claude
│   ├── plan.md              piano della fabbrica e stack tecnologico
│   ├── glossary.md          vocabolario condiviso
│   └── adr/                 decisioni architetturali, una per file (es. 0008: importatori su Cloudflare)
├── scripts/                 script di supporto (vedi scripts/README.md)
├── package.json             script comuni del monorepo
└── pnpm-workspace.yaml      dice a pnpm dove sono le app (apps/*) e i pacchetti (packages/*)
```

## Prerequisiti (una volta sola)

1. **Node.js 22 LTS**: https://nodejs.org (controlla con `node -v`).
2. **pnpm 10**, il gestore di pacchetti del monorepo:

```bash
npm install -g pnpm@10.20.0
```

3. Scarica le dipendenze di tutto il monorepo, dalla cartella `app-factory`:

```bash
cd C:/Users/Admin/dev/app-factory
```

```bash
pnpm install
```

## Avviare un'app

Ogni app ha il suo README con i comandi esatti. Per What's around me?: [apps/whats-around-me/README.md](apps/whats-around-me/README.md).

Scorciatoia dalla radice del monorepo:

```bash
pnpm dev:wam
```
