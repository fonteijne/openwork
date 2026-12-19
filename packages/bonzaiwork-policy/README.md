# @bonzaiwork/policy

De constanten en kleine functies die meer dan één BonzaiWork-pakket nodig heeft, zonder I/O en zonder Node. De server
(`@bonzaiwork/brains`, `@bonzaiwork/litellm`, `@bonzaiwork/today`), de app en haar demo importeren ze uit dit ene pakket,
zodat een regel op één plek staat en de demo precies zo weigert als de server.

| Wat | Waar |
|---|---|
| Alleen LiteLLM: `LITELLM_PROVIDER_ID`, `ALLOWED_PROVIDER_IDS`, `HIDDEN_PROVIDER_IDS`, `isAllowedProvider`, `LOCAL_ROUTE_PREFIX`, `liteLLMProviderEntry`, `pickDefaultModel`, `SERVER_ENVIRONMENT_DEFAULTS`, `OFFLINE_MODELS_URL`, `NO_CLAUDE_CODE_PATH` | `src/index.ts` |
| De ingebakken instellingen en de voorkeursmodellen: `readSettings`, `PREFERRED_MODEL_IDS`, `readPreferredModels` (`BONZAIWORK_PREFERRED_MODELS`), `KeyMode` | `src/index.ts` |
| Delen op verzoek: `SHARED_FOLDER` (`_gedeeld`, de link in een werkmap naar de gedeelde laag), `PROJECTS_FOLDER` (`10 Projects`), `SHARE_QUESTION_HEADER` (de koptekst van de ene vraag van `/delen`), `isAuthorEmail`, `TODO_TEXT_MAX` en `NOT_A_PLAIN_LINE` (wat een taak is die zonder `/delen` naar het team mag) | `src/index.ts` |
| De mapnaam van een project in `10 Projects/`: `projectFolderName`, `folderNameProblem`, `sameFolderName`, `PROJECT_FOLDER_NAME_MAX`; één regel voor elk platform | `src/project-folder-name.ts` |
| De zinnen over de gedeelde laag die server en demo allebei geven: `SHARED_LAYER_MESSAGES` | `src/shared-layer-messages.ts` |
| De vaste titel van een commit van een actie zonder kaart (taak afvinken, taak delen, notitie terugzetten): `TEAM_ACTION_TITLES`, nooit de tekst van de taak of de notitie | `src/team-action-titles.ts` |

Zet er alleen iets in dat server en app allebei nodig hebben. Een zin of regel die maar één kant gebruikt, blijft daar.
`pnpm --filter @bonzaiwork/policy test` en `typecheck`.
