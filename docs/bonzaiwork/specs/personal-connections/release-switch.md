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

## The suggested connections

*Add connection* suggests the connections the build gives it, each with a fixed address: one tap adds it, and the person signs in with the button on its row. The list is a setting of the build, not of the repository, because the addresses are the team's own and this repository is public. It does not depend on the switch above: it is also the list in a project's own *Add connection*.

Set it when the app is built, in the build settings file next to the LiteLLM address. The file is `~/.config/bonzaiwork/build.env`, outside the repository, and [`build.env.example`](../../../../apps/bonzaiwork/build.env.example) shows all of it; the list may span several lines:

```sh
BONZAIWORK_SUGGESTED_CONNECTIONS='[
  { "name": "tickets", "label": "Tickets", "url": "https://mcp.example.test/tickets/mcp" }
]'
```

The same variable in the environment of one build works too and wins over the file.

- A JSON list of `{ "name", "label", "url" }`, shown in this order, at most 24. The name is lowercase letters, digits and hyphens: it is the connection's key. The label is what people see. The address is `https://` (plain `http://` only on this computer) and has no user name or password.
- The build stops on an entry it cannot use and names its place in the list, never its content. Unset means the screen asks for a name and an address.
- The packaged app keeps the list in its `build-config.json` and hands it to the server; in development, set the variable in the environment before starting the server.
- The server logs only how many entries it ignored.
