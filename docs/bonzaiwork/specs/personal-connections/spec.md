# Personal connections: specification

What personal connections do and why. How they are built and proven is in [plan.md](plan.md); how to switch them on is in [release-switch.md](release-switch.md).

| | |
|---|---|
| **Status** | **Proposed. Not shipped.** Local branch only: not pushed, no PR, no release. The feature is behind `bonzaiworkPersonalConnections`, off by default. |
| **Date** | 18 December 2026. Engine facts below were measured on OpenCode 2.2.6 (the pinned `opencodeV2Version`), macOS arm64, with synthetic servers only. |
| **Decided by** | The owner of BonzaiWork (alpha feedback, 18 December 2026). The default-on and per-project-off behaviour in §2 is decided and not open. |
| **Precedent** | [`specs/teamkennis/`](../teamkennis/spec.md). This spec is in English, not Dutch: the folder name and the brief are English, and the app itself is English (V3). |

## How to read this

- Numbers: `AC` acceptance case, `M` measured engine fact, `BG` known limit, `OV` open question. [plan.md §5](plan.md#5-proof-where-each-case-is-shown) says where each `AC` is shown and what the proof does and does not prove.
- App texts are quoted in English as the app shows them. In the app a connection is a **Connection**. "MCP" appears only under *Technical details*.
- **My agent** is the app's name for *Mijn agent*: the person's own agent and its page.

## 1. Problem

A connection (Notion, Linear, a mail service, a program on the computer) belongs to one project today. Someone who works in five projects adds and signs in to the same service five times, and a new project starts with none of them. The person thinks of these connections as *theirs*, not as a project's.

## 2. Desired behaviour

1. **Manage once, in My agent.** *My agent → Connections* is where a person adds, signs in to, reconnects, edits and removes a personal connection. They sign in once.
2. **On everywhere by default.** A personal connection is available in every project the person has now and every project they make later. Nobody has to switch it on per project.
3. **The reach is told before it is made.** Before the person picks or types a service, the add screen says that the connection will be available in all their projects and that they can turn it off in any project's settings.
4. **Off per project.** *Project settings → Access → Connections* lists the personal connections with a switch. Off means: in that project's chats the connection's tools are gone and a call to it is refused. It applies by the next turn, also in a chat that is already open. It does not sign the person out, does not remove the connection and does not change any other project. Turning it on again brings it back without another sign-in.
5. **No per-chat switch.** There is no control in a chat or composer. The unit is the project.
6. **Availability is not permission.** A personal connection adds no approval and no allow rule. An action that asks today (sending, publishing) still asks.
7. **Existing connections stay where they are.** A connection a person already set up in one project stays in that project and works only there, until the owner explicitly makes it wider. It is never merged with a personal connection because the names match, and never gets another project's sign-in.
8. **Not mine to touch:** product-owned connections (such as the one Bonzai itself hosts) and organization-managed ones are neither listed, changed nor disabled by any of this. Team knowledge stays off.
9. **Switched off as a whole means off.** With the feature flag off the app looks and behaves as before, and no personal connection is available in any project.
10. **The build suggests the connections it supports.** The add screen first lists the connections the build suggests, each with a fixed address. Choosing one adds it at once, with no form; it then asks to be signed in to, and the person signs in with the button on its row. The list is a setting of the build, like the LiteLLM address: its addresses are the team's own and are never kept in the repository ([plan.md §2.8](plan.md#28-the-suggested-connections)). The five services the add screen suggested before are gone: they are not supported.

## 3. Non-goals

- Turning one connection off for one chat (no per-chat control).
- Moving, copying or "promoting" an existing project connection to a personal one. The limit is reported in the app (AC-9) and in the plan; making it wider is a later, explicit owner action.
- Headers, environment variables or API keys on a personal connection. A personal connection is an address (online service) or a command (program on this computer). Anything with its own secrets stays a project connection.
- Sharing personal connections with a team, or setting them from an organization.
- Per-tool permissions for a connection, or a different approval policy for personal ones.
- Removing a person's stored sign-in when a connection is removed (OV-2).
- Anything about the *My agent root execution* prototype. This work neither depends on it nor changes it; §8 and [plan.md §7](plan.md#7-two-projects-in-one-folder) say what it needs.

## 4. Terms

| Term | Meaning |
|---|---|
| Personal connection | A connection managed in My agent and available in all projects, unless a project turned it off. Also "central connection" in the plan. |
| Project connection | A connection of one project, as today. Unchanged. |
| Off in a project | The project has opted out of one personal connection. Stored by the server against the project, never in a chat. |
| Engine name | The name the engine knows a personal connection by: `my_` + the name. Reserved; never created by the app for a project connection. |
| Suggested connection | A connection the build offers in *Add connection*, with a name, a label and a fixed address. It is not a personal connection until it is added. |

## 5. Acceptance cases

Each case is observable. "Passed" in [plan.md §9](plan.md#9-results) records what actually ran.

| # | Given / When / Then |
|---|---|
| **AC-1** Connect once | *Given* two projects A and B. *When* the person adds a personal connection in My agent and signs in once. *Then* A and B both list it as connected with its switch on, and a chat in each can use it. A project made afterwards has it on too. |
| **AC-2** Reach disclosed first | *When* the person opens *Add connection* in My agent, *then* before any service is chosen the screen says it will be available in all their projects and can be turned off in a project's settings. The text is in the copy modules. The project-level *Add connection* shows no such text, because it stays project-only. |
| **AC-3** Off is enforced in one project | *Given* AC-1 and an open chat in B that has already used the connection. *When* the person turns it off in B. *Then* by B's next turn a call to the connection is refused by the engine and never reaches the service, and a new chat in B is not told about it. A chat in A still uses it. |
| **AC-4** Off is only off | After AC-3 the connection is still in My agent, still connected there and in A, and the person is still signed in. |
| **AC-5** Back on, no new sign-in | *When* the person turns it on again in B. *Then* by the next turn B's chat uses it again and the service was not asked to sign in a second time. |
| **AC-6** Approvals preserved | A personal connection's tool with an `ask` rule still stops at a permission request before the service is called. The feature adds no `allow` rule, and the project's turn does not skip approvals. |
| **AC-7** Others untouched | Project connections, the product's own hosted connection and organization-managed connections are not listed in the personal list, not changed by any personal operation, and keep working. |
| **AC-8** Project connection stays scoped | *Given* a project connection in A named `notion` with its own sign-in. *When* a personal `notion` is added. *Then* both exist side by side (two engine names), A's is still only in A, B has only the personal one, and signing in to one does not sign in the other. |
| **AC-9** Migration limit shown | In My agent, in the add screen and in the empty list, one line says that connections already set up in a project stay in that project. Nothing is moved automatically. |
| **AC-10** Remove centrally | *When* the person removes a personal connection. *Then* by every project's next turn its tools are gone, its per-project off settings are dropped, and no project's own configuration holds a copy. |
| **AC-11** Edit centrally | Changing a personal connection's address applies once, to all projects, by their next turn. The person may have to sign in again if the address changed. |
| **AC-12** No chat switch | No chat view, composer or tool step offers a switch for a connection. The only per-connection switch is in project settings. |
| **AC-13** Flag off | With the flag off: no personal-connection UI anywhere, the routes answer *feature disabled*, no personal connection is registered in any project, and project connections work as before. |
| **AC-14** No fail-open on rollback | Turning the flag off, or running an older build, never makes a connection available in a project that had it off. Definitions are not stored where an older build would load them for every project. Turning the flag on again restores connections and each project's choice, without signing in again. |
| **AC-15** A failed off is not shown as off | If the engine cannot confirm the removal, the switch stays on, the choice is not kept (`502 connection_not_turned_off`) and the person sees an error. The app never shows *off* while the connection can still be called. |
| **AC-16** Authority is the owning project | The decision uses the project the server knows the request belongs to (the authenticated project route), never a name in the prompt, and not the folder a chat happens to run in. |
| **AC-17** Two projects in one folder | If two projects run in the same folder, *off* in either removes the connection from both until per-conversation enforcement exists (BG-1). It is never *on* for a project that turned it off. A project's identity comes from its folder, so this arises when a chat runs in another project's folder (the *My agent root execution* prototype) or when one folder is reachable under two paths. |
| **AC-18** No secrets in the wrong places | The store holds names, kind and address (or command) only. Sign-in credentials stay in the engine's own credential store. Nothing from a connection's address or command is logged, written to a My agent note or Git, or put in a fixture. |
| **AC-19** The build's suggestions | *Given* a build that carries a list of suggested connections. *When* the person opens *Add connection*, in My agent or in a project, *then* the screen lists exactly those connections, in the build's order, and then *Another service*; no other service is suggested. Choosing one adds it at once with its fixed address, and it asks to be signed in to. One that is already in the list is not offered again. When nothing is left to suggest, or the build has no list, the screen asks for a name and an address. A connection that was added from an older list keeps its name and label. The list is read from the build setting `BONZAIWORK_SUGGESTED_CONNECTIONS`; an unusable entry is dropped and only its count is logged, and a build with an unusable entry does not build. |

## 6. Failure and rollback

| Situation | What happens |
|---|---|
| Engine not running | A change is saved; nothing is registered until the engine starts, then the saved state decides. No call can be made anyway. |
| Engine does not confirm the removal when a connection is turned off | The change is rolled back, the switch stays on, the person sees *This connection could not be turned off in this project, so it stays on. Try again.* (AC-15) |
| Engine cannot start a connection (offline service, wrong address) | The connection is saved and shows *Failed* or *Sign-in required*, as a project connection does. It is not an error of the switch. |
| Removal confirmed for some folders only | The person sees an error; the next upkeep run (at most a minute) removes it from the rest. The definition is already gone, so it cannot come back. |
| Store file unreadable | No personal connection is registered anywhere (fail closed), changes are refused with `503 connections_store_unreadable` (*Your connections cannot be read right now. Close Bonzai and open it again.*), and the file is left untouched for repair. |
| Flag turned off | The hook returns no personal connections; the next registration run removes them from every folder. Definitions, per-project choices and sign-ins stay on disk for when it is turned on. |
| Older build on the same data | It does not know the store, so it registers nothing from it. Sign-ins remain in the engine's credential store, unused. |
| Read-only device (no host token) | The list and project states are readable; every change is refused. |

## 7. Measured on the pinned engine

All on OpenCode 2.2.6, 18 December 2026, one engine process, a stand-in model that calls a scripted tool, and local synthetic MCP servers (plain and OAuth-protected). Reproduced by [`scripts/bonzaiwork/spikes/connections/engine-probe.mjs`](../../../../scripts/bonzaiwork/spikes/connections/engine-probe.mjs) (23 checks).

How the model reaches a connection matters for what "gone" looks like. A connection registered the way OpenWork registers them is used through one script tool (*Code Mode*): the model writes `tools.<name>.<tool>(…)` and the engine runs it. The other form offers every tool one by one. Both were measured; the first is the default and is what the end-to-end proof in plan §5 exercises.

| # | Fact |
|---|---|
| **M-1** | A registration is per folder. The same name registered in folders A and B is two registrations; removing it in A leaves B's. |
| **M-2** | Removing a registration reaches a chat that is already open by its next turn: a call to the connection's tool is refused (*Unknown tool '<name>.<tool>'* from the script tool, *No tool named … is currently available* when tools are offered one by one) and the service receives zero requests. A new chat in that folder is not told about the connection. The instruction text of a chat that was already open may still name it (BG-8). |
| **M-3** | Registering again restores the tool in the same open chat. |
| **M-4** | A sign-in is shared by every folder that registers the same name and address, and survives removal and re-registration. No second authorization. |
| **M-5** | A sign-in is keyed by name **and** address. Same name with another address, or another name with the same address, needs its own sign-in. A project's own connection with the same name and address as a personal one would therefore silently share one account. That is why a personal connection has a reserved engine name (`my_…`). |
| **M-6** | A per-conversation deny works: `PATCH /api/session/{id}` with `permissions: [{ action: "<tool>", resource: "*", effect: "deny" }]` (also with a wildcard such as `my_svc_*`) refuses a call to the tool from that chat's next turn, leaves other chats in the same folder alone, and can be lifted again. The chat's instructions still list the service. This is the path for two projects in one folder (BG-1). |
| **M-7** | An `ask` rule on a connection's tool (action name `my_<name>_<tool>`) still stops the call for approval when the model reaches it through the script tool, before the service is called. |

Engine mutations of connections through the app's engine proxy are refused (`engine_mcp_managed`); all connection changes go through OpenWork-owned code. That is why the enforcement point below is the server's registration, not a client.

## 8. Known limits

| # | Limit |
|---|---|
| **BG-1** | Registration is per folder (M-1). Two projects that run in the same folder cannot have different sets. This branch fails closed: *off* in either project removes the connection from both. Per-conversation enforcement (M-6, plan §7) is the integration work the *My agent root execution* prototype needs. It is not built here. |
| **BG-2** | A turn that is already running when a connection is turned off may finish with the tools it had. The next turn is protected. |
| **BG-3** | Approval rules written for a project connection's tool names (`notion_…`) do not match the same service added as a personal connection (`my_notion_…`). Rules for all connections, and the organization's rules, apply to both. |
| **BG-4** | A personal connection that runs a program on this computer starts one process per open project folder, as a project connection does. |
| **BG-5** | Engine v1 does not serve personal connections. Bonzai uses v2. |
| **BG-6** | Removing a personal connection removes its registration everywhere but leaves the stored sign-in in the engine's credential store (OV-2). |
| **BG-7** | A personal connection's address may itself carry a secret in its query string. It is stored and shown like a project connection's address, and never logged. |
| **BG-8** | A chat that was already open when a connection was turned off keeps the instruction text it started with, which can still name that connection (M-2). The model may try it and is refused; no chat started afterwards is told about it. |

## 9. Open questions

| # | Question | Default taken |
|---|---|---|
| **OV-1** | Should My agent's own project be able to turn a personal connection off? | No. It is where sign-in happens, so the switch there is locked on with the reason. |
| **OV-2** | Should removing a personal connection also forget the stored sign-in? | No. The sign-in is unusable without a registration and is reused if the same connection is added again. |
| **OV-3** | When should an existing project connection be offered as "make this a personal connection"? | Not offered. The owner decides when; needs its own spec because it touches sign-in. |
| **OV-4** | Should the per-conversation rule (M-6) become the primary enforcement once the root execution prototype lands? | Registration stays primary; the rule is added as a second layer. Needs a measurement on sub-tasks (do they inherit a chat's rules?). |
| **OV-5** | Headers, environment variables and API keys for personal connections. | Not supported in this alpha (non-goal). |
| **OV-6** | Should the Overview row in project settings count personal connections? | Yes, as "from My agent", so a project with only those is not shown as having none. |
