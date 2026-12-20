# whats-around-me-event-contract

Il **contratto** tra gli importatori di What's around me? (repository `whats-around-me-data`) e l'app: com'è fatto un
evento importato e che cosa si dicono i due Worker. Contiene solo forme di dati, nessuna logica e nessun segreto: per
questo può stare su npm pubblico.

| Cosa | A cosa serve |
|---|---|
| `importedEventSchema`, `importBatchSchema` | schemi [zod](https://zod.dev): l'importatore costruisce i dati, l'app li controlla prima di scriverli |
| `ImportedEvent`, `ImportBatch`, `ImportResult`, … | i tipi TypeScript ricavati dagli schemi |
| `EventImportApi` | i metodi che l'app offre agli importatori con il service binding (`save`, `reportFailure`, `latestRuns`) |
| `CONTRACT_VERSION` | versione del formato dei dati, viaggia dentro ogni import |
| `EVENT_CATEGORIES`, `SUGGESTED_COMPANIES`, `TRANSLATION_LANGUAGES`, `ADMISSION_KINDS` | i valori ammessi |

```ts
import { CONTRACT_VERSION, type ImportedEvent } from "whats-around-me-event-contract";
```

`zod` è una *peer dependency*: la installa chi usa il pacchetto, così app, importatori e contratto usano la stessa copia.

## Due numeri di versione

- **`CONTRACT_VERSION`** (oggi 1) è il formato dei dati che passano tra i Worker. I due Worker si pubblicano in momenti
  diversi: l'app rifiuta un import con una versione che non conosce, invece di scrivere dati sbagliati.
- **La versione del pacchetto** (oggi `1.1.0`: ingresso gratuito o a pagamento, descrizioni fino a 4000 caratteri; [semver](https://semver.org/lang/it/)) cambia a ogni pubblicazione:
  - *patch* (1.0.1): commenti, correzioni che non cambiano i dati accettati;
  - *minor* (1.1.0): aggiunte compatibili (una categoria nuova, un campo facoltativo). Prima si pubblica l'app, poi
    gli importatori che le usano;
  - *major* (2.0.0): un cambiamento che rompe gli importatori esistenti. Si alza anche `CONTRACT_VERSION`.

## Comandi (da questa cartella)

| Comando | Cosa fa |
|---|---|
| `pnpm build` | compila `src/` in `dist/` (JavaScript + tipi): è ciò che va su npm. Parte da solo con `pnpm install` |
| `pnpm test` | test degli schemi |
| `pnpm typecheck` | controllo del TypeScript |

**Pubblicare** (serve un account npm con la verifica in due passaggi; `npm login` una volta sola):

```bash
npm version minor
```

```bash
npm publish --access public
```

`npm version` aggiorna `package.json` e crea un commit con un tag; `npm publish` ricompila e carica solo `dist/`,
README, LICENSE e `package.json` (campo `files`). Per vedere prima che cosa verrebbe caricato: `npm pack --dry-run`.
