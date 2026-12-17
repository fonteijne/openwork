# @bonzaiwork/server-hooks

De ene module die de OpenWork-server laadt als `OPENWORK_SERVER_HOOKS`: de hooks van LiteLLM, de breinen (met de
nachtelijke droom), de routines, Vandaag en "Feedback sturen" naast elkaar (`createCombinedHooks`, in
`src/server-hooks.ts`). De server kent alleen deze ene module; het aanhaakpunt is `apps/server/src/downstream-hooks.ts`.

Wat de gecombineerde hooks doen:

- **Routes**: de routes van alle pakketten bij elkaar. Staat een route twee keer geregistreerd, dan mislukt het
  opstarten met een fout.
- **Providers**: alleen wat `@bonzaiwork/litellm` toelaat (`allowedProviderIds`).
- **Regels voor de engine**: `enginePolicies` en `enginePermissions` van de breinen (onder meer schrijven in `_gedeeld`
  dicht) en de vragen die Vandaag zelf beantwoordt.
- **Start**: elk pakket start apart; een brein dat niet opstart, haalt de modellen niet weg.
- **Verbindingen tussen de pakketten**: de routines krijgen van de breinen het beantwoorden van leesvragen, de breinen
  krijgen de routines (voor de droom), Vandaag krijgt de breinen en de routines. De pakketten importeren elkaar niet;
  de typen zijn structureel gelijk en de typecheck van dit pakket houdt ze bij elkaar. Zo ook de acties zonder kaart:
  Vandaag vinkt een taak van het team af via `brains.todayAccess.share`.
- **De eigen chatgeschiedenis van de engine** (`src/engine-history.ts`): `engineHistoryDatabase` geeft engine v2 een eigen
  database in de map van de app (`<state>/opencode/opencode.db`), zodat BonzaiWork geen chats van een losse OpenCode toont.

`pnpm --filter @bonzaiwork/server-hooks build` maakt `dist/server-hooks.js` (het bundel dat de server laadt);
`test` en `typecheck` zoals elk pakket.
