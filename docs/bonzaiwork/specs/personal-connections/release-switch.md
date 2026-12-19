# Personal connections: the release switch

**Proposed, not shipped.** What the feature is: [spec.md](spec.md). How it is built: [plan.md](plan.md). Feature key `bonzaiworkPersonalConnections`, self-hosted only, author `fonteijne`.

| Key in the registry | Default | What off means |
|---|---|---|
| `bonzaiworkPersonalConnections` | Off | No *Connections* section in My agent, no *From My agent* group in project settings, the routes answer `feature_disabled`, and no personal connection is registered in any project. Connections of a single project work as before. |

## What stays when it is off

Definitions (`<state>/personal-connections.json`), each project's choices and the stored sign-ins are not touched or deleted. Turning the switch on again brings the connections back with each project's choice, and nobody signs in again. An older build never reads that file, so rolling the code back cannot make a connection available in a project that turned it off.

## Trying it

- Start the local server or the app with `DEN_FEATURE_BONZAIWORK_PERSONAL_CONNECTIONS=true`. `GET /bonzaiwork/connections/capabilities` with a client token then answers `{ "personalConnections": true }` and the app shows the new places. The app reads this at start, so restart after changing it. Use a test profile, not a shared one.
- Unset it, or set it to `false`, and restart to go back.
- The desktop start does not set this variable. Only an operator turns it on.

## What to watch

The server log line `Personal connections:` names the count and any store problem, never an address or command. A store that cannot be read registers nothing and answers `503 connections_store_unreadable`; the file is left for repair.
