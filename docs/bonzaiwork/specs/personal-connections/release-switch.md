# Personal connections: the release switch

**Built and in `nightly` since 19 December 2026, off by default.** What the feature is: [spec.md](spec.md). How it is built: [plan.md](plan.md). Feature key `bonzaiworkPersonalConnections`, self-hosted only. As of 25 December 2026, code read at commit `986ab2457` (first version: 18 December 2026, commit `c68afec5`). All flags together: [releaseschakelaars](../releaseschakelaars/spec.md).

| Key in the registry | Default | What off means |
|---|---|---|
| `bonzaiworkPersonalConnections` | Off | No *Connections* section in My agent, no *From My agent* group in project settings, the routes other than capabilities answer `404 feature_disabled`, and no personal connection is registered in any project. Connections of a single project work as before. The build's suggestions in *Add connection* stay: they do not depend on this switch. |

## What stays when it is off

Definitions (`<state>/personal-connections.json`), each project's choices and the stored sign-ins are not touched or deleted. Turning the switch on again brings the connections back with each project's choice, and nobody signs in again. An older build never reads that file, so rolling the code back cannot make a connection available in a project that turned it off.

## Trying it

- Start the local server or the app with `DEN_FEATURE_BONZAIWORK_PERSONAL_CONNECTIONS=true`. `GET /bonzaiwork/connections/capabilities` with a client token then answers `{ "personalConnections": true, "suggestions": [] }` (`suggestions` holds the build's list, also with the switch off) and the app shows the new places. The app reads this at start, so restart after changing it. Use a test profile, not a shared one.
- **Do not turn it on together with `DEN_FEATURE_BONZAIWORK_ROOT_CHATS`.** A project chat then runs in the root of My agent, where a connection that the project turned off can still be available while the switch shows *off* ([spec.md](spec.md), BG-9). Nothing in the app or the server prevents the combination. The same holds for chats that were started while that switch was on: they keep running in the root after it is turned off.
- Only `true` turns it on. Any other value, also a typing error, leaves it off without a message.
- Unset it, or set it to `false`, and restart to go back.
- The desktop start does not set this variable. Only an operator turns it on.
- The demo has it on; `?personalConnections=0` in the address shows the app without it.

## What to watch

The server log lines that start with `Personal connections:` name the count and any problem, never an address or command. A store that cannot be read registers nothing and answers `503 connections_store_unreadable`; the file is left for repair, and is read again only at a restart. The lists in the app then look empty (spec BG-12).

| Level | Line |
|---|---|
| info | `Personal connections: <n> stored` (at start) |
| error | `Personal connections: the file cannot be read; none are registered` (at start) |
| warn | `Personal connections: a folder did not take a new connection yet`; also `… a changed connection yet` and `… a connection that was turned on yet` |
| error | `Personal connections: a change failed`, with only the kind of error |
| warn | `Suggested connections: some entries were ignored`, with the count (at start, also with the switch off) |

## The suggested connections

*Add connection* suggests the connections the build gives it, each with a fixed address: one tap adds it, and the person signs in with the button on its row. The list is a setting of the build, not of the repository, because the addresses are the team's own and this repository is public. It does not depend on the switch above: it is also the list in a project's own *Add connection* ([connecties](../connecties/spec.md)).

Set it when the app is built, in the build settings file next to the LiteLLM address. The file is `~/.config/bonzaiwork/build.env`, outside the repository, and [`build.env.example`](../../../../apps/bonzaiwork/build.env.example) shows all of it; the list may span several lines:

```sh
BONZAIWORK_SUGGESTED_CONNECTIONS='[
  { "name": "tickets", "label": "Tickets", "url": "https://mcp.example.test/tickets/mcp" }
]'
```

The same variable in the environment of one build works too and wins over the file.

- A JSON list of `{ "name", "label", "url" }`, shown in this order, at most 24. The name is 1 to 63 lowercase letters, digits and hyphens, starts with a letter or digit, is not `capabilities` or `projects`, and does not repeat: it is the connection's key. The label is what people see, 1 to 40 characters. The address is `https://` (plain `http://` only on this computer: `localhost`, `127.0.0.1` or `[::1]`), at most 2048 characters, and has no user name or password. No other fields.
- The build stops on an entry it cannot use and names its place in the list, never its content. A 25th entry, invalid JSON or something that is not a list stops it too. Unset means the screen asks for a name and an address.
- The settings file must be private (`chmod 600`; not checked on Windows) and may only set `BONZAIWORK_*` names, else the build stops. `BONZAIWORK_BUILD_ENV=<path>` names another file, which must exist; empty means read none. `XDG_CONFIG_HOME` moves the usual place. More in [desktop-en-verpakking](../desktop-en-verpakking/spec.md).
- The packaged app keeps the list in its `build-config.json` and hands it to the server; in development, set the variable in the environment before starting the server.
- The server logs only how many entries it ignored.
