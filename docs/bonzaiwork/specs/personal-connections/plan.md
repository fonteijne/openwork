# Personal connections: plan

How personal connections are built, proven, rolled out and rolled back. What they do and why is in [spec.md](spec.md); the `AC`, `M`, `BG` and `OV` numbers refer there.

| | |
|---|---|
| **Status** | **Built, behind a flag that is off by default.** Built on `t3/central-personal-connections-toggle` (from `nightly` at `0ad96f9fb`), in `nightly` since 19 December 2026 (PR #73, commit `64d46936`); the suggested connections and the build settings file since 21 December 2026 (PR #77, commit `a1f59f9a`). |
| **As of** | 25 December 2026, code read at `986ab2457`. First version: 18 December 2026, commit `c68afec5` (a proposal). §9 is the record of the runs on 18 and 19 December 2026; what was added or corrected on 25 December 2026 is said there. |
| **Architecture** | [persoonlijke-connecties](../../kennisbank/knowledge/architectuur/persoonlijke-connecties.md) in the knowledge base (its status line is older than this document). |
| **Borders on** | [connecties](../connecties/spec.md) (project connections and the shared dialogs), [upstream-fork](../upstream-fork/spec.md) (the hook seam as a whole), [project-chat-root](../project-chat-root/spec.md) (chats in the root of My agent), [releaseschakelaars](../releaseschakelaars/spec.md) (the flags), [desktop-en-verpakking](../desktop-en-verpakking/spec.md) (the build settings file), [frontend-contract-en-demo](../frontend-contract-en-demo/spec.md) (the backend interface). |
| **Flag** | `bonzaiworkPersonalConnections` (self-hosted only, off). Operator lock: `DEN_FEATURE_BONZAIWORK_PERSONAL_CONNECTIONS`. See [release-switch.md](release-switch.md). |
| **Paths** | `conn/` = `packages/bonzaiwork-connections/`, `app/` = `apps/bonzaiwork/src/`, `server/` = `apps/server/src/`. |

## 1. Summary

A personal connection is a definition (name, address or command) in a small store owned by a new package, `@bonzaiwork/connections`, plus a list of projects that turned it off. The server's per-folder connection upkeep asks that package, through one new downstream hook, which extra connections a project's folder gets, and registers them under the reserved engine name `my_<name>`. Off is not a UI state: the hook stops returning the connection for that project, the upkeep removes it from the engine, and the engine then neither offers nor runs it (M-2). The app adds a section in My agent and a switch per project, both behind the flag.

No definition, sign-in or per-project choice is written to a project's own configuration, to the shared engine configuration, to My agent's Git, or to a note.

## 2. Design

### 2.1 Where things live

| What | Where | Why |
|---|---|---|
| Definitions and per-project off lists | `<state>/personal-connections.json` (`BONZAIWORK_STATE_DIR`, else `~/.bonzaiwork`), mode `0600`, written atomically through one serialized writer | Not in the shared engine configuration: an older build reads that for every project and would register every definition everywhere, including where a project turned it off (AC-14). Not in My agent's Git (AC-18). |
| Sign-in credentials | The engine's own credential store, untouched | M-4: shared across folders by name and address; kept across removal. This feature never reads, copies or writes them. |
| What may be stored | `kind`, `url` or `command`, `addedAt`. Nothing else is accepted, so no header, environment variable or key can enter (non-goal, OV-5). | AC-18 |

If the file cannot be read or parsed it is left as it is, nothing is registered, and the list and every change answer `503 connections_store_unreadable` (fail closed).

The file (`conn/src/store.ts`):

```json
{
  "version": 1,
  "connections": {
    "local-tool": { "kind": "local", "command": ["npx", "-y", "local-tool"], "addedAt": 1766000000000 },
    "tickets": { "kind": "remote", "url": "https://mcp.example.test/tickets/mcp", "addedAt": 1766000000000 }
  },
  "off": { "<workspace id>": ["tickets"] }
}
```

- `addedAt` is in milliseconds and stays the same on an edit. `off` holds only projects that turned something off. Names and ids are sorted; two spaces of indentation and a newline at the end.
- A workspace id matches `^[A-Za-z0-9_-]{1,128}$` (`WORKSPACE_ID`). The server derives it from the folder's path (`workspaceIdForPath`), which is why a choice follows the path (BG-11).
- A missing file is an empty store. The **whole** file is unreadable when it is not JSON, `version` is not 1, `connections` or `off` is not an object, or one entry has an invalid name, target or workspace id, an unknown field, or no numeric `addedAt`, or when a project's `off` value is not a list of names. The one exception: an off name that is no longer a connection is dropped. So a field added inside a connection in a later version makes this version refuse the file; a new field at the top level is ignored and lost at the next write.
- It is read once, when the hooks are created, and only with the flag on. A change from outside, or a repair, counts after a restart.
- A change is made on a copy, written to `personal-connections.json.tmp-<12 hex>` with `0600` and renamed; the folder is made with `0700`. Memory changes only after the rename, so a failed write keeps the old state. Changes take turns.
- In the desktop app `BONZAIWORK_STATE_DIR` is `<userData>/bonzaiwork` unless it is set already (`desktop-main/main.ts`).

### 2.2 Names

A personal connection `notion` is `my_notion` in the engine. The prefix is reserved: the app's own name rule for a project connection (`a-z`, `0-9`, `-`) cannot produce an underscore, and the new routes refuse a name that starts with it. M-5 is the reason: the engine keys a sign-in by name and address, so reusing the plain name would silently share an account with a project's own connection of the same name and address (AC-8). The prefix also marks ownership: the package only ever touches names it made. Tool names the model sees become `my_notion_<tool>`; the app never shows them (tool steps are told in words, C3).

The rules for what may be stored (spec AC-20). The app's form checks only the name pattern (`NAME_PATTERN` in `features/settings/shared.tsx`), so the server is the one that refuses the two route words (BG-14).

| Rule | Value | Where |
|---|---|---|
| Name | `^[a-z0-9][a-z0-9-]{0,62}$`, never `capabilities` or `projects` | `PERSONAL_CONNECTION_NAME_PATTERN`, `ROUTE_WORDS`, `isPersonalConnectionName` in `packages/bonzaiwork-policy/src/personal-connections.ts` |
| Prefix | `my_` | `PERSONAL_CONNECTION_PREFIX`, same file |
| Address | `http://` or `https://`, at most 2048 characters, no spaces or control characters, no user name or password | `ADDRESS_MAX`, `readAddress` in `conn/src/validate.ts` |
| Command | 1 to 32 parts, each not blank, at most 1024 characters, no control characters | `COMMAND_PARTS_MAX`, `COMMAND_PART_MAX`, `readCommand` |
| Fields | only `name`, `kind`, `url`, `command`; a remote one with a command, or a local one with an address, is refused | `ALLOWED_FIELDS`, `readTarget` |
| Request body | at most 16 × 1024 characters | `BODY_LIMIT` in `conn/src/hooks.ts` |

Splitting a typed command into parts is done by the app: `commandParts` in `backend/live/index.ts`.

### 2.3 How a connection reaches a project (the one server seam)

`server/downstream-hooks.ts` is the repo's existing hook seam (PATCHES.md). It gets:

- hook `engineMcp({ workspaceId, directory })`: extra connection entries for a project's folder, read on every upkeep run, never written to any configuration. It returns `{ "my_<name>": { type: "remote", url, enabled: true } }` or `{ type: "local", command, enabled: true }`. A hook that throws counts as returning nothing, so its registrations go (fail closed, `downstreamEngineMcp`);
- host method `syncEngineMcp({ workspaceId?, servers, reconnect? })`: runs the upkeep now for every folder the engine has open for that project (or all projects), awaited. It resolves at once when no engine is running. It rejects when a named connection could not be **removed** (a status other than 204 or 404, or no answer), when the request to restart one got no answer, or when the upkeep run itself could not be done. A registration that fails, or a restart the engine answers with a refusal, is **not** a rejection: it is a warning in the log, and the connection's own status shows it.

`server/engine-v2-preview.ts` (already patched for the history database) merges the hook's entries into the entries the upkeep registers: `{ ...hookEntries, ...projectEntries }`, so a project's own entry always wins and a personal one never replaces it. They then pass through the same checks as any entry: the organization's agent permissions can still block local servers, and an entry whose configuration the engine does not support is not registered. The upkeep already removes what it registered and is no longer wanted, and re-registers after an engine rebuild; the 60-second health run covers the rest. A new method `syncKnownMcp` loops the folders the upkeep knows (the same loop the configuration-write listener has) so the host method can await it.

How a run works (`reconcileWorkspaceMcp`), as far as this feature leans on it:

- **Known folders** are the ones opened since the engine started: `warmWorkspace` registers a project's folder in the background the first time a request for it passes the engine proxy. A folder that was never opened has nothing to remove; its first opening reads the stored choice. The server keeps one workspace id per folder (`mcpLocations`).
- Runs for one folder take turns; triggers that arrive during a run share one following run.
- A changed address or command: remove, then register, so a failed replacement does not leave the old one behind.
- A connected or starting connection is left alone. `failed` and `disabled` are restarted by the upkeep; `needs_auth` only on request (`reconnect`), because `/connect` on a healthy one would close it.

| Time | Value | Where |
|---|---|---|
| Health run over all known folders | 60 s | `ENGINE_V2_UPKEEP_WAITS.mcpHealthMs` |
| Next try after a failed registration or restart | 60 s; at once when the configuration changes or on `reconnect` | `mcpRetryMs` |
| Engine: remove / register / restart / read statuses | 15 s / 30 s / 30 s / 5 s | `reconcileWorkspaceMcp`, `readLiveMcpStatus` |
| The app waits for a route | 30 s; capabilities 5 s | `backend/live/http.ts`, `createLiveBackend` |

### 2.4 Turning it off, and applying it

`PUT /bonzaiwork/connections/projects/:workspaceId/:name { enabled }` (host token):

1. Check the project is one this server knows by that id, and the connection exists. Authority is this path parameter checked against the server's own project list (AC-16); nothing is read from a prompt, and the folder never decides **whose** choice is stored. A request for the state that already holds answers 200 and neither writes nor syncs.
2. Save the change.
3. `syncEngineMcp({ workspaceId, servers: ["my_<name>"] })`, awaited. When another project has the same folder (compared by real path, so also through a link: `sharing`), it is called without `workspaceId`, so every known folder is brought up to date. `servers` limits what it reports to this connection, so another project's broken connection cannot fail the change.
4. If turning it **off** fails, restore the previous state and answer `502 connection_not_turned_off` (AC-15). The restore only writes the store back; a folder that already lost the connection gets it again at the next upkeep run. A turn **on** that the engine could not finish is kept: the connection is simply not there yet and the next upkeep run brings it. If the engine is not running there is nothing to remove and it succeeds.

Which folders: every folder the upkeep knows for that project (or for all projects, when the folder is shared), so a chat whose folder moved is covered. Not covered: a project chat in the root of My agent, whose folder is registered under another project (§7, BG-9). M-2 shows the open chat loses the tool by its next turn.

The hook returns a connection for a folder only when **no project that uses that folder** has it off (BG-1, AC-17). "Uses that folder" means that the project's own folder is that folder. The other direction, *on*, never overrides an *off*.

### 2.5 Add, sign in, reconnect, edit, remove

| Action | Route (host token unless noted) | Effect |
|---|---|---|
| List | `GET /bonzaiwork/connections` (client) | definitions plus every project's off list |
| Add | `POST /bonzaiwork/connections` | validate name and target, save, `syncEngineMcp` for all projects (saved even if some folder is not ready, like a project connection) |
| Edit | `PUT /bonzaiwork/connections/:name` | replace the target (the type may change, the name may not); the upkeep re-registers (remove, then register). If the engine fails here the answer is still 200, with a warning in the log; a folder that could not remove the old one keeps it until an upkeep run succeeds |
| Remove | `DELETE /bonzaiwork/connections/:name` | delete the definition and every project's off entry for it, then sync all: gone from every folder (AC-10). `502 connection_removal_incomplete` if a folder did not confirm; the definition is gone by then |
| Reconnect | `POST /bonzaiwork/connections/:name/reconnect` | an upkeep run for that connection in every known folder, without waiting for the 60 seconds. A `failed`, `disabled` or `needs_auth` one is started again, a missing one registered, a connected one left alone. `502 connection_not_applied` only when the sync rejects (§2.3), not when the connection still does not connect: then the answer is 200 and the status tells |
| Project switch | `PUT …/projects/:workspaceId/:name` | §2.4 |
| Capabilities | `GET /bonzaiwork/connections/capabilities` (client) | `{ personalConnections, suggestions: [{ name, label, url }] }`, always answers, with the flag on or off (§2.8). The app asks once at start; any failure (an older server has no such route) counts as off and no suggestions |

With the flag off every route but capabilities answers `404 feature_disabled`.

**The contract.** Every answer is JSON with `cache-control: no-store`. The list and every successful change answer the same:

```json
{ "items": [{ "name": "tickets", "kind": "remote", "url": "https://mcp.example.test/tickets/mcp", "addedAt": 1766000000000 }], "off": { "<workspace id>": ["tickets"] } }
```

`items` is sorted by name; a local one has `command` (a list) in place of `url`. Bodies: add `{ name, kind: "remote", url }` or `{ name, kind: "local", command: [...] }`; edit the same without the name; the switch `{ enabled: boolean }`. An error is `{ code, message }`; the app shows its own sentence per code (`app/copy/server.ts`, quoted in spec §6).

| Status and code | When |
|---|---|
| 400 `invalid_body` | not a JSON object, too large, or `enabled` is not a boolean |
| 400 `invalid_connection` | name, address, command or kind not valid (§2.2) |
| 400 `unsupported_field` | any field besides `name`, `kind`, `url`, `command` |
| 403 `read_only` | the server runs read-only |
| 404 `feature_disabled` | flag off |
| 404 `not_found` | no such connection |
| 404 `workspace_not_found` | the switch names a project this server does not know |
| 409 `connection_exists` | add with a name that is taken |
| 500 `internal_error` | the change could not be saved |
| 502 `connection_not_turned_off`, `connection_removal_incomplete`, `connection_not_applied` | the engine did not confirm: the switch, remove, reconnect |
| 503 `connections_store_unreadable` | the file cannot be used: the list and every change |

A change checks in this order: flag, read-only, readable store, then the input.

**Sign-in** is the existing engine flow (`signInMcp`), run from the personal project's folder with the engine name. The app never turns a connection off for My agent's project (the switch is locked there, OV-1), so that folder has it; the server does not enforce this, and a direct call to the project route would turn it off there too (OV-8). M-4 makes the sign-in count for every project. The app shows *Sign-in required* in projects but offers the sign-in only in My agent.

The steps (`backend/live/engine.ts` › `signInMcp`): in `GET /api/integration` find the entry with `name` `my_<name>` and `metadata.source` `"mcp"`, take its method of type `oauth`, start with `POST /api/integration/<id>/connect/oauth`, open the link in the system browser, and read the attempt every 500 ms until it is `complete`, `expired` or `failed`. No such entry or method is *not offered*. Leaving or cancelling sends a `DELETE` for the attempt and waits at most 3 seconds for it. One sign-in runs at a time (`useConnectionSignIn`).

### 2.6 The flag

Declared in `packages/features/src/registry.ts` before any code uses it: self-hosted, `default: false`, docs `release-switch.md`; Helm files from `pnpm features:sync`. Resolved by `@bonzaiwork/server-hooks` (`resolveReleaseFeatures`) and passed into `createConnectionsHooks`. The app reads `GET /bonzaiwork/connections/capabilities` once at start, like the team-knowledge capability, so the capability changes after a restart, not mid-session. The desktop start does not set the variable, so it is off unless an operator sets it; it does not force it off either, so the variable in the app's environment works.

Only `true` turns it on (spaces around it are allowed). Unset, `false` or any other value leaves it off, without a message for a typing error. The other BonzaiWork flags neither turn it on nor block it. With the flag off the store file is not read and `engineMcp` returns `{}`. How the flags work in general: [releaseschakelaars](../releaseschakelaars/spec.md).

### 2.7 The app

- `backend/types.ts`: `Capabilities.personalConnections` and `Capabilities.suggestedConnections` (§2.8); `Backend.personalConnections` with `list(projectId)`, `add`, `update`, `remove`, `reconnect`, `setEnabled(projectId, name, on)`, `signIn(projectId, name, …)`; `Connection.scope` gains `"personal"`.
- `backend/live/index.ts`: the new namespace over the routes above; status comes from the project's engine statuses for `my_<name>`, mapped by the same function that maps a project connection's status (`connectionStatus`): turned off is `disabled`; `connected`, `needs_auth` and `failed` stay as they are; `needs_client_registration` is `needs_auth`; anything else, also a connection the engine does not know, is `pending`.
- `backend/demo/personal-connections.ts`: the same namespace over `localStorage`, so the headless proof runs without a server. Key `bonzaiwork.demo.personal-connections.v1.vol` (`.leeg` in the empty demo), apart from the main demo state so that its version does not change. On by default (`CAPABILITIES`); with `?personalConnections=0` the capability is off and every method refuses with `unsupported`. Eight made-up suggestions; the sign-in is played (0.6 seconds, no browser). Another address asks for a new sign-in.
- `features/settings/connections.tsx`: the add dialog (`ConnectionDialog`), the technical-details dialog (`ConnectionDetails`), the sign-in (`useConnectionSignIn`, `SignInDialog`), `ServiceMark`, `connectionLabel` and the status-to-chip mapping (`CHIP_STATUS`) are shared between the project and personal lists; each list draws its own rows. A project connection behaves exactly as before.
- The screens and their texts are in spec §10; the code is `features/settings/personal-connections.tsx` (`PersonalConnectionsSection`, `PersonalConnectionsInProject`).
- Data: query key `["config", projectId, "personal-connections"]`. Read again every second while a status is `pending`. After add, edit, remove, retry or sign-in in My agent every `["config"]` query is read again; after a project's switch only that project's list. A change that fails skips this.
- `features/settings/overview.tsx` counts both kinds in one summary (OV-6).
- `lib/tools.ts`: a step names the connection by the person's name. In `my_<name>_<tool>` the first underscore is not the end of the name, so the search for the separator starts after `my_`.
- My agent page: a *Connections* section (after Skills). The reach sentence and the migration line are in its empty state and in the add screen, not above a filled list.
- Project settings → Access: below the project's own connections, a *From My agent* group with the switch; locked on in My agent's own project with the reason (DESIGN P4).
- The add screen lists `Capabilities.suggestedConnections` and nothing else; `lib/service-labels.ts` hands the build's labels to `connectionLabel` and to the chat's tool steps, which name a personal connection by its own name and never `my_…` (§2.8).
- Texts live in `copy.ts` next to the existing connection texts. DESIGN rules it follows: P1 (state, not UI explanation), P3 (MCP only in technical details), P4 (locked switch with a reason), P9 (the add screen names the action and its reach), P10 (screenshots).

### 2.8 The suggested connections

They also apply to a project's own *Add connection* and do not depend on this flag. The contract for the add screen as a whole is in [connecties](../connecties/spec.md), the build settings file in [desktop-en-verpakking](../desktop-en-verpakking/spec.md). What follows is how they came about with this feature.

The add screen used to suggest five services from a list in the app's source. They are not supported, so they are gone; the screen now suggests what the build gives it (AC-19).

- **A build setting, not source.** The addresses are the team's own services, and this repository is public. They follow the pattern of the LiteLLM address (decision O3): `BONZAIWORK_SUGGESTED_CONNECTIONS` when the app is built, a JSON list of `{ name, label, url }`. Nobody types it on a command line: the build takes it, with the LiteLLM address and the other baked settings, from the build settings file outside the repository (`~/.config/bonzaiwork/build.env`, read by `scripts/build-env.mjs`; `apps/bonzaiwork/build.env.example` shows it with made-up addresses), or from the environment of one build, which wins. `scripts/build-electron-entry.mjs` reads it with `readSuggestions` (`conn/src/suggestions.ts`), stops the build on an unusable entry, and writes the list to `build-config.json`. The desktop entry (`desktop-main/main.ts`) hands it to the server as the same variable. The repository holds no real address: the tests and the demo use made-up `example.test` addresses.
- **One reader on both sides.** `readSuggestions` never throws. The server reads the variable once, serves the usable entries with `GET /bonzaiwork/connections/capabilities` (also with the flag off: it is the list of any *Add connection*, in a project too), and logs only how many entries it ignored, never an address.
- **The rules for an entry** (`readEntry`). Only `name`, `label` and `url`. The name follows §2.2 and is not used earlier in the list. The label is 1 to 40 characters after trimming (`LABEL_MAX`), without control characters. The address follows §2.2 and is `https`, or `http` on `localhost`, `127.0.0.1` or `[::1]` (`LOOPBACK_HOSTS`). At most 24 entries (`SUGGESTIONS_MAX`); a 25th is a problem too, so it stops the build. Unset or blank is no list and no problem.
- **The messages:** `Suggestion <n> ` followed by `is not an object.`, `has a field other than name, label and url.`, `has no valid name.`, `repeats an earlier name.`, `has no label of 1 to 40 characters.`, `has no valid address.` or `must use https.`; and `Only the first 24 suggestions are used.`, `BONZAIWORK_SUGGESTED_CONNECTIONS is not valid JSON.`, `BONZAIWORK_SUGGESTED_CONNECTIONS must be a JSON list.`
- **The app.** Both backends put the list in `Capabilities.suggestedConnections` and hand the labels to `lib/service-labels.ts`. The add dialog shows the entries that are not in the list yet; a tap calls the ordinary add with the fixed address, so every rule of AC-18 applies unchanged. With none to show it opens the form.
- **Names that were suggested before** (`notion`, `linear`, `github`, `atlassian`, `hubspot`) stay in the known labels of the settings (`KNOWN_LABELS`), so a connection already added under them keeps its name there. The chat's tool steps have their own list, without `atlassian` (BG-15).

## 3. Alternatives not taken

| Option | Why not |
|---|---|
| Store definitions in the engine-global runtime row (`updateEngineMcp`) | Every project would get them from an older build too; no way to express a per-project *off* except a disabled copy in each project, which is a project copy of a personal definition (AC-10, AC-14). |
| A disabled same-name entry in each project's own row as the off switch | Indistinguishable from a project's own connection of that name; merges by name (AC-8); leaves copies after removal. |
| Plain name as engine name | Silent shared sign-in with a project connection of the same name and address (M-5). |
| Per-chat deny rules as the only mechanism | Sub-tasks may not inherit them (OV-4), needs a change to every admission path, and a chat created before the rule would need patching. Used later as a second layer (§7). |
| A switch per chat, off by default, or lifting existing project connections | See spec §2, *Not chosen*. |
| The suggested addresses in the app's source | The repository is public and the addresses are the team's own; a build setting is how this build already carries its other installation-specific values (O3). |
| The list on the command line of every build | A long JSON value pasted into each build command is easy to get wrong and ends up in shell history; one file holds the build's settings once. |
| That file inside the repository, ignored by git | Every worktree would need its own copy, `git clean -x` removes it, and `git add -f` or a renamed copy can still publish it; outside the repository there is nothing to publish. |
| A gateway that proxies the service and checks the project per call | Re-implements sign-in and the transport. Much larger than the guarantee needs. |
| Blocking every prompt on a fresh upkeep run | Slows every turn and every unrelated connection; the switch itself already waits for the one removal that matters. |

## 4. Files

**New, Bonzai-owned:** `conn/` (`src/` store, validation, suggestions, hooks and routes; `test/`; `e2e/`, with `e2e/hooks-entry.ts`, the hooks module of the end-to-end test: LiteLLM and connections only, and an `ask` rule on `my_svc_send`), `app/lib/service-labels.ts`, `packages/bonzaiwork-policy/src/personal-connections.ts` and its test, `app/backend/demo/personal-connections.ts`, `app/features/settings/personal-connections.tsx` and its tests, `app/backend/live/personal-connections.test.ts`, `apps/bonzaiwork/scripts/build-env.mjs` and its test, `apps/bonzaiwork/build.env.example`, `scripts/bonzaiwork/spikes/connections/` (synthetic service, engine probe, screen capture), this folder.
**Changed in our own area:** `packages/bonzaiwork-policy/src/index.ts`, `packages/bonzaiwork-server-hooks` (`src/server-hooks.ts` combines, `src/release-features.ts` reads the flag, and its test), `app/` (types, queries, live and demo backends, copy, the connections settings, My agent page and its test, project access and overview; `lib/tools.ts` and its test; `copy/server.ts` and `backend/errors.ts` with the sentences per error code; `backend/live/read.ts` › `suggestedConnections`, which leaves out an entry without name, label or address), `apps/bonzaiwork/README.md`, `apps/bonzaiwork/scripts/build-electron-entry.mjs`, `apps/bonzaiwork/scripts/package.mjs` and `apps/bonzaiwork/desktop-main/main.ts` (the suggested connections are baked in and handed to the server; both scripts read the build settings file), `apps/bonzaiwork/.gitignore`, `.github/workflows/bonzaiwork.yml` (typecheck, test and e2e steps, and `node --test` for the build scripts), `docs/bonzaiwork/README.md`.
**In upstream folders, all listed in PATCHES.md:** `server/downstream-hooks.ts` and its test (our own files in an upstream folder), `server/engine-v2-preview.ts` (one import, one merged line, one method), `packages/features/src/registry.ts`, the generated `packaging/helm/openwork-ee/values.yaml` and `values.schema.json`, and one new test file, `apps/server/test/downstream-engine-mcp.test.ts`, kept apart so that no further upstream test file is patched. `pnpm-lock.yaml` gains the new package's importer. The patch check passes with the patched-file count unchanged (12; the warning above ten existed before).

## 5. Proof: where each case is shown

**Placement.** The OpenWork headless world serves `apps/app`; Bonzai has no testkit world (`evals/` has none), and `AGENTS.md` sends Bonzai UI checks to the Vite app in Playwright's own Chromium. So: the UI is shown in that headless browser on the demo backend (the server's behaviour is stood in); the server and engine behaviour is shown where Bonzai already proves it, its own engine end-to-end lane (`pnpm --filter @bonzaiwork/litellm e2e` is the model), against the real server, the real hooks bundle and the real pinned engine. A UI screenshot is never offered as proof of enforcement, and a unit test is never offered as proof of the engine.

| Lane | File | Command | Shows |
|---|---|---|---|
| Real engine facts | [`engine-probe.mjs`](../../../../scripts/bonzaiwork/spikes/connections/engine-probe.mjs) | `bun scripts/bonzaiwork/spikes/connections/engine-probe.mjs` | M-1 … M-7 on OpenCode 2.2.6 with a stand-in model and synthetic plain and OAuth servers, through the script tool and with tools offered one by one |
| Real stack, product path | [`conn/e2e/connections.e2e.ts`](../../../../packages/bonzaiwork-connections/e2e/connections.e2e.ts) | `pnpm --filter @bonzaiwork/connections e2e` | AC-1, 3, 4, 5, 6, 8, 10, 11, 13, 14, 16 (an unknown project or connection is refused), 18, 19 on the real server, a hooks bundle built from the real code (`e2e/hooks-entry.ts`: LiteLLM and connections; brains, routines and today are left out on purpose, and the combining is tested in `packages/bonzaiwork-server-hooks/test`) and the real pinned engine, through the project's engine route; two projects (a third made later), three server starts (switch on, off, on), a stand-in model that calls tools, a synthetic OAuth service |
| Server rules | `conn/test/*.test.ts` | `pnpm --filter @bonzaiwork/connections test` | store, validation, every route, the flag, the hook per owning project, the shared folder, rollback of a failed off, no secrets in logs or store (AC-11, 13 … 18), and what may be typed (AC-20: `validate.test.ts`) |
| Name rule | `packages/bonzaiwork-policy/test/personal-connections.test.ts` | `pnpm --filter @bonzaiwork/policy test` | `notion` becomes `my_notion` and maps back; a name that is not ours (`notion`, `openwork-cloud`, `breinen`, `my_`, `my_Not-Valid`, `my_a_b`, an empty text) maps to nothing; the name rule cannot produce the prefix; 63 characters is accepted, and 64 characters, `capabilities` and `projects` are refused (AC-8, AC-20) |
| Build setting | `conn/test/suggestions.test.ts` and [`build-electron-entry.mjs`](../../../../apps/bonzaiwork/scripts/build-electron-entry.mjs) | `pnpm --filter @bonzaiwork/connections test`; then `BONZAIWORK_LITELLM_BASE_URL=https://litellm.example.test BONZAIWORK_SUGGESTED_CONNECTIONS='<made-up list>' node apps/bonzaiwork/scripts/build-electron-entry.mjs` and remove `apps/bonzaiwork/dist-electron` | AC-19: how the list is read and checked; the build bakes a good list, stops on an unusable entry and bakes none when it is unset |
| Build settings file | [`build-env.test.mjs`](../../../../apps/bonzaiwork/scripts/build-env.test.mjs) | `node --test apps/bonzaiwork/scripts/build-env.test.mjs`; then `BONZAIWORK_BUILD_ENV=<made-up file> node apps/bonzaiwork/scripts/build-electron-entry.mjs` and remove `apps/bonzaiwork/dist-electron` | where the file is, that the environment wins, that a file others can read, a missing named file and any name that is not `BONZAIWORK_*` stop the build without showing a value, and that the committed example is read as written and holds only made-up addresses |
| Seam | `apps/server/test/downstream-hooks.test.ts`, `apps/server/test/downstream-engine-mcp.test.ts` and the existing `engine-v2-mcp-*.test.ts` | `cd apps/server && bun test --conditions=development test/downstream-hooks.test.ts test/downstream-engine-mcp.test.ts test/engine-v2-mcp-reconciliation.test.ts test/engine-v2-mcp-mapping.test.ts` (the condition came with project-chat-root; the BonzaiWork CI runs the first two of these, with that topic's own test) | the hook's entries are registered per folder, removed when the hook stops giving them or fails, never override a project's own entry, and `syncEngineMcp` reports only the named connections |
| App logic | `app/backend/live/personal-connections.test.ts` | `pnpm --filter @bonzaiwork/app test` | the routes, status mapping from the engine's own statuses, sign-in under the reserved name, everything refused with the flag off |
| App UI, component | `app/features/settings/personal-connections.test.tsx`, `app/features/brain/personal-page.test.tsx` | same | AC-1 (screens), 2, 4, 7, 9, 12, 13 and the locked switch; the whole workflow on the demo backend; a live-backend sign-in over mocked routes; a source guard that no chat, shell or session file mentions a personal connection (AC-12) |
| App UI, headless browser | [`capture-screens.mjs`](../../../../scripts/bonzaiwork/spikes/connections/capture-screens.mjs) → `screenshots/` | below | the screens of AC-1, 2, 3, 5, 9, 13 as the person sees them, light, dark, phone width and flag off; synthetic data only |

**What each proof does not show.** The e2e uses a stand-in model, so it shows that the engine refused the call and that the service never saw it, not how a real model behaves. The screenshots use the demo backend, so they show the screens, not the enforcement. The sign-in is a synthetic OAuth service, not a real one. Nothing here touches a real service, the installed app or a real profile, and no packaged-app run is part of this proof. AC-15 and AC-17 are shown by server tests with an injected failure and a shared folder, not on the engine. No test covers this flag together with `bonzaiworkRootChats` (BG-9). For the update of 25 December 2026 the code was read; no lane was run again.

Headless screenshots, from the repository root (`playwright-cli` is not installed on every machine, so the capture script drives Playwright's own Chromium through `playwright-core`, as `AGENTS.md` asks for the Today view):

```sh
pnpm --dir apps/bonzaiwork exec vite --host 127.0.0.1     # prints the URL; 5183 by default
node scripts/bonzaiwork/spikes/connections/capture-screens.mjs   # lists console errors and warnings at the end
```

## 6. Rollout and rollback

1. **Default:** off everywhere. The desktop start does not set it.
2. **Alpha:** the owner sets `DEN_FEATURE_BONZAIWORK_PERSONAL_CONNECTIONS=true` for a test profile and restarts, with `DEN_FEATURE_BONZAIWORK_ROOT_CHATS` off, on a profile without chats that were started while it was on (BG-9). The app reads the capability at start.
3. **Off again:** unset or `false`, restart. The hook returns nothing; the upkeep removes personal connections from every folder; the UI is gone; project connections are unchanged; the store and sign-ins remain.
4. **Code rollback:** an older build never reads the store (§2.1), so nothing personal is registered, and nothing a project turned off can return (AC-14).
5. **Kill:** the flag registry's kill switch applies when a Den serves the registry; BonzaiWork has none, so the operator lock is the switch.

## 7. Two projects in one folder

A project's identity is derived from its folder, so each project has its own folder and the registration is per project. M-1 says registration cannot differ per project within one folder. There are two cases, and only the first is handled:

- **Two projects with the same folder path** (one folder reachable under two paths). `sharing` in `conn/src/hooks.ts` finds both, and an *off* in either removes the connection from both (AC-17). Fails closed.
- **A project chat that runs in the root of My agent.** When this plan was written that was a prototype; it is now built behind `bonzaiworkRootChats` (off, [project-chat-root](../project-chat-root/plan.md)). The project's own folder is still another one, so `sharing` does not find it. `prepareExecution` in `server/server.ts` warms the root with the project's id, but `warmWorkspace` does nothing for a folder it already knows, and the hook is asked for the workspace that folder is registered under: normally My agent. `syncEngineMcp({ workspaceId })` for the project does not reach the root either. So the project's *off* is not enforced in that chat (BG-9). If a project's chat opened the root first, the root follows that project's choices, and gets its own project connections, until the root is registered again for My agent's project. Turning `bonzaiworkRootChats` off changes this for new chats only: `sessionPlacement` looks at the flag when a chat starts, and a chat that is already in the root keeps running there, so `prepareExecution` still warms the root for it.

Read from the code, not measured on the engine. Until the layer below exists the two flags must not be on together (project-chat-root BG-8); `resolveReleaseFeatures` does not check this.

**The second layer, not built.** To make the guarantee exact for such chats, add it at turn admission in the engine proxy (`forwardOpencodeV2Request`, which already calls the engine before each prompt):

1. Resolve the owning project from the proxy route and the stored session home, not from the folder.
2. Ask the hook for the names that project has off, and `PATCH /api/session/{id}` with `deny` rules for `my_<name>_*` (M-6), keeping the session's other rules.
3. Remove the intersection rule from the hook once that layer exists.

Open before building (OV-4): whether sub-tasks inherit a chat's rules. Until measured, registration stays primary.

## 8. Risks and tradeoffs

| Risk | Treatment |
|---|---|
| A first turn right after adding may not have the tools yet | Same as a project connection: the upkeep runs in the background; the add route awaits the known folders, the health run covers the rest. |
| A program connection starts a process per open folder (BG-4) | Accepted; same as a project connection. |
| A person who types the same service twice (project and personal) sees two toolsets in a project | Intended (AC-8); labelled by origin in the list. |
| The off failing silently | For chats in the project's own folder it cannot: AC-15 refuses to show *off* unless the removal was confirmed. For a project chat in the root of My agent it can (next row). |
| Both this flag and `bonzaiworkRootChats` on | A project's *off* is not enforced in its chats in the root of My agent (§7, BG-9). An agreement keeps the flags apart; the code does not. |
| An open chat still names a connection turned off (BG-8) | The call is refused and the service sees none (M-2); only the chat's own instruction text is stale. Not fixable from the registration; the per-conversation layer in §7 would not change the text either. Accepted for the alpha. |
| More upstream surface | One method (`syncKnownMcp`), one import and one merged line in a file already patched; no new patched file. |
| Alpha reach is wide by design | The sentence is shown before connecting (AC-2); the flag keeps it off until the owner turns it on. |

## 9. Results

*This section is the record of the runs on 18 and 19 December 2026. "The branch" in it is the branch these ran on. What changed since is said where it matters. On 25 December 2026 the row AC-20 was added to §9.2, the description of the hooks bundle in §9.3 was corrected (it holds LiteLLM and connections only), the paragraph "Since then" was added to §9.4 and §9.5 was brought up to date.*

Everything below ran on 18 December 2026, offline, with the cached pinned engine (`OPENWORK_OPENCODE2_BIN`), synthetic services and stand-in models only. Nothing real was contacted and the installed app was not started. The cases AC-1 to AC-18 were first run on the tree of the first push; AC-19 (the build's suggestions) came after, and the lanes below were run again on the tree that has it, except the engine probe, which does not touch it. The build settings file (§2.8) came last, on 19 December 2026; its rows say so.

### 9.1 Runs

| Lane | Command | Result |
|---|---|---|
| Real engine facts | `bun scripts/bonzaiwork/spikes/connections/engine-probe.mjs` | 23 checks ok, none unexpected (M-1 … M-7, OpenCode 2.2.6) |
| Real stack | `pnpm --filter @bonzaiwork/connections e2e` | **passed, 59 checks** (real server, hooks bundle and engine; three server starts) |
| Server rules | `pnpm --filter @bonzaiwork/connections test` | 54 pass |
| Policy names | `pnpm --filter @bonzaiwork/policy test` | 32 pass |
| Combined hooks | `pnpm --filter @bonzaiwork/server-hooks test` | 9 pass |
| Server seam | `cd apps/server && bun test test/downstream-hooks.test.ts test/downstream-engine-mcp.test.ts test/engine-v2-mcp-reconciliation.test.ts test/engine-v2-mcp-mapping.test.ts` | 28 pass |
| App | `pnpm --filter @bonzaiwork/app test` | 87 files, 841 tests pass |
| Types | `pnpm --filter <package> typecheck` for policy, server-hooks, litellm, brains, routines, today, feedback, connections, app, `@openwork/features`, `openwork-server` | all exit 0 |
| Flag registry | `node scripts/features-sync.mjs --check` | in sync (the Helm render check is skipped: `helm` is not installed here) |
| Patch list | `node scripts/bonzaiwork/check-patches.mjs` | passed, 12 patched upstream files as before. It reads `HEAD`, so it ran once on a temporary commit that was undone; the test added to the e2e since then is a Bonzai-owned file |
| Existing engine lane | `pnpm --filter @bonzaiwork/litellm e2e` | passed, which shows the lane runs offline on this machine |
| Headless screens | Vite + `capture-screens.mjs` | 15 screenshots, made again with the suggestions; no console errors or warnings |
| Build setting | `node apps/bonzaiwork/scripts/build-electron-entry.mjs` with a made-up list, an unusable one and none | baked into `build-config.json`; stopped with "Suggestion 1 has no valid name."; baked as an empty list. The output folder was removed afterwards |
| Build settings file (19 Dec) | `node --test apps/bonzaiwork/scripts/build-env.test.mjs` | 11 pass; each of three rules (the environment wins even when empty, only `BONZAIWORK_*` names, a private file) was broken on purpose and its test failed |
| Build from the file (19 Dec) | `node apps/bonzaiwork/scripts/build-electron-entry.mjs` with a made-up file named by `BONZAIWORK_BUILD_ENV`, found under a made-up home folder, overridden by the environment, and with no file at all | baked from the file; found at the usual place; the environment's LiteLLM address won while the file still gave the list; with neither, stopped with the existing message. A foreign name, a file others can read and a missing named file each stopped it with a message that names the path and the name, never a value. `package.mjs` stopped at once without settings. The output folder was removed afterwards |

Not run: the packaged desktop app, a real model, a real OAuth service, the `@openwork/app` suites (untouched), the brains and litellm unit tests (untouched).

### 9.2 Acceptance cases

"E2E" is the real-stack run, "server" the server-rule tests, "UI" the component tests with the demo and live backends, "shots" the screenshots (`screenshots/NN-*.png`).

| Case | Passed | Shown by | Not shown |
|---|---|---|---|
| AC-1 Connect once | yes | E2E: added once, one sign-in (`authorizations` stays 1), connected in both projects, a chat in each calls it, a project made later has it on and connected. UI. Shots 05–07 | |
| AC-2 Reach first | yes | UI (reach text before the catalog; not in the project's add screen). Shots 02, 13 | |
| AC-3 Off enforced in one project | yes | E2E: off in B; B's registration gone; the open chat's call is refused by the engine (*Unknown tool*) and the service saw no call; a new chat is not told; A still calls it. Probe M-2 | Real-model behaviour |
| AC-4 Off is only off | yes | E2E: still in My agent, still signed in, authorizations unchanged | |
| AC-5 Back on, no new sign-in | yes | E2E: connected again, same open chat calls it, authorizations unchanged. Probe M-3, M-4 | |
| AC-6 Approvals preserved | yes | E2E: an `ask` rule on `my_svc_send` stops the call before the service is called; it runs once approved. Probe M-7 | That the product ships a rule for any particular tool: this feature adds none |
| AC-7 Others untouched | partly | E2E: no project configuration holds a personal entry; the project's own connection beside it is untouched. Server: the hook returns only `my_` names and never overrides a project's own entry | The product-hosted connection and an organization-managed one were not exercised |
| AC-8 Project connection stays scoped | yes | E2E: project `svc` in B beside personal `my_svc`, A has only the personal one, each served by its own service. UI: the sign-in goes to `my_notion`, not `notion` | |
| AC-9 Migration limit shown | yes | UI. Shots 01, 02 | |
| AC-10 Remove centrally | yes | E2E: gone from every project, off entries dropped, a chat cannot call it, no project configuration ever held a copy, the store keeps only what is left | |
| AC-11 Edit centrally | yes, address change | E2E: one edit, connected again in both projects, each project's chat reaches the new address and the old one is not called. Server: route | Sign-in after an address change is shown by M-5, not by the e2e |
| AC-12 No chat switch | yes | UI: a guard fails if any chat, shell or session source mentions a personal connection. Shots show no chat control | |
| AC-13 Flag off | yes | E2E (second start): capabilities false, routes 404, nothing registered, a chat cannot call it, the project's own connection works. UI. Shots 14, 15 | |
| AC-14 No fail-open on rollback | partly | E2E (second to third start): the store is separate and untouched, the connections return without signing in, the project that had it off still has it off | An older build on the same data was not run: it is safe by construction (§2.1) |
| AC-15 A failed off is not shown as off | partly | Server: an injected failure to remove answers `502 connection_not_turned_off` and the store is rolled back | A failing real engine |
| AC-16 Authority is the owning project | yes | Server: the decision comes from the project in the route, never the folder; an unknown project or connection is refused. E2E: the same refusal | |
| AC-17 Two projects in one folder | partly | Server: off in either project removes it from the folder both use, also through a link | Not on the engine; not the per-conversation layer (BG-1, §7) |
| AC-18 No secrets in the wrong places | yes | E2E: no token, refresh token or code in the store, the log or any project folder; no address secret in the log; the store is `0600`. Server: only name, kind and address are accepted or logged | |
| AC-19 The build's suggestions | yes | E2E: the real server's capabilities carry the build's usable suggestion and drop the unusable one, with the switch on and off, and the dropped address is nowhere in the log, the store or a project folder. Server: `suggestions.test.ts` (rules, order, at most 24, https only, problems name the place and never the content) and the capabilities in `hooks.test.ts`. UI: the add screen lists the build's suggestions in order and none of the old five, adds one in a step with its fixed address, does not offer one again, opens the form when nothing is left, is the same in a project, and keeps the labels of connections added under the old names; the chat's tool steps name a personal connection by its own name. Build: `build-electron-entry.mjs` bakes a made-up list into `build-config.json`, stops on an unusable entry and bakes none when it is unset. Shots 02, 13 | The packaged app: the desktop entry's hand-over of the list to the server was read, not run in Electron. The real list, which by design is not in the repository |
| AC-20 What may be typed | not in that record | The case was written down on 25 December 2026 from the code. Server: `validate.test.ts` and `hooks.test.ts` hold the rules; the name rule itself is in `packages/bonzaiwork-policy/test/personal-connections.test.ts` (read, not run for this update) | That each exact limit is tested |

Screens (synthetic demo data, from `screenshots/`; [DESIGN.md](../../../../DESIGN.md) P10):

| Image | Shows | Case |
|---|---|---|
| `01-my-agent-empty.png` | My agent → Connections with nothing yet; the reach is said in the empty list | AC-2, 9 |
| `02-add-reach-first.png` | Add connection: where it will be available and where to turn it off, before any service is chosen, then the build's suggestions (made-up addresses in the demo) | AC-2, 9, 19 |
| `03-added-needs-sign-in.png`, `04-signing-in.png`, `05-connected.png` | Added once, signed in once, connected | AC-1 |
| `06-project-a-on.png`, `07-project-b-on-by-default.png` | Two projects, on by default, beside each project's own connections | AC-1, 8 |
| `08-project-b-off.png`, `09-project-a-still-on.png` | Off in one project only; nobody signed out | AC-3, 4 |
| `10-project-b-on-again.png` | On again, connected, no new sign-in | AC-5 |
| `11-my-agent-project-locked.png` | In My agent's own project the switch is locked on, with the reason | OV-1 |
| `12-dark-project-off.png`, `13-phone-add-reach-first.png` | Dark theme; phone width (the add screen with the suggestions) | DESIGN P10 |
| `14-flag-off-my-agent.png`, `15-flag-off-project.png` | Switch off: no Connections section, no *From My agent* group | AC-13 |

### 9.3 What the engine-level test proves

On the real server, with a bundle of the real hooks of LiteLLM and connections (§5) and the real pinned engine (2.2.6), two projects and a stand-in model that calls tools:

- Turning the connection off for one project makes the engine itself refuse the call in a chat that was already open, by its next turn, and the service never receives it. This is registration, not a hidden switch or a prompt.
- Another project's chat keeps calling it with the same sign-in, and turning it on again needs no second sign-in.
- Nothing personal is written to a project's own configuration, and nothing is registered when the flag is off.
- An `ask` rule is still honoured when the model reaches a personal connection's tool.

It does not prove how a real model words its requests, a real service's sign-in, the packaged app, or sub-tasks (OV-4).

### 9.4 Measured blocked case

Two projects that run in one folder cannot have different connection sets, because the engine registers per folder (M-1). Measured, not assumed. The branch fails closed (AC-17). The exact path, a per-conversation deny at turn admission, was measured to work (M-6) and is described in §7, but is not built here: it needs the *My agent root execution* prototype to exist. Nothing in this branch depends on that prototype.

*Since then:* the prototype was built as [project-chat-root](../project-chat-root/spec.md), behind its own flag, and is in `nightly` since 21 December 2026. The per-conversation deny is still not built. This measurement and the server test cover two projects with one folder, not a project chat in the root of My agent, for which the server does not fail closed (§7, BG-9).

### 9.5 Unresolved

BG-1 … BG-8 and OV-1 … OV-6 in the spec stood as written on 19 December 2026; BG-9 … BG-16, OV-7 and OV-8 were added on 25 December 2026. No decision on OV-2, OV-3 or BG-3 was found since. None blocks the contract for projects that have their own folder. The ones to decide first: OV-2 (a removed connection's stored sign-in stays), BG-3 (approval rules by tool name do not carry over from a project connection to a personal one), and whether the alpha wants OV-3 (an explicit "make this one personal") before the release. Added since: OV-4 and OV-7, before this flag and `bonzaiworkRootChats` may be on together.
