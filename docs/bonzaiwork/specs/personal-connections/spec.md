# Personal connections: specification

What personal connections do and why. How they are built and proven is in [plan.md](plan.md); how to switch them on is in [release-switch.md](release-switch.md).

| | |
|---|---|
| **Status** | **Built, behind a flag that is off by default.** In `nightly` since 19 December 2026 (PR #73); the build settings file and the build's suggested connections since 21 December 2026 (PR #77). No release that carries it was found in the repository. Flag: `bonzaiworkPersonalConnections`. With it off (the state of the first release) there are no personal connections; the build's suggestions in *Add connection* do not depend on it. The demo has it on. |
| **As of** | 25 December 2026, code read at commit `986ab2457`. First version: 18 December 2026, commit `c68afec5` (a proposal); extended on 19 December 2026, commit `a1f59f9a`. |
| **Measured** | 18 December 2026. The engine facts in §7 were measured on OpenCode 2.2.6 (still the pinned `opencodeV2Version` on 25 December), macOS arm64, with synthetic servers only. They were not measured again for this update. |
| **Decided by** | The owner of BonzaiWork (alpha feedback, 18 December 2026). The default-on and per-project-off behaviour in §2 is decided and not open. |
| **Decisions** | In the knowledge base: [on in every project](../../kennisbank/knowledge/besluiten/functies/persoonlijke-connecties-staan-overal-aan.md) (taken); provisional: [suggestions from the build](../../kennisbank/knowledge/besluiten/functies/voorgestelde-connecties-komen-uit-de-build.md), [own store and name](../../kennisbank/knowledge/besluiten/platform/persoonlijke-connecties-eigen-opslag-en-naam.md), [off removes it from the engine](../../kennisbank/knowledge/besluiten/platform/uitzetten-haalt-de-connectie-uit-de-engine.md), [build settings in one file](../../kennisbank/knowledge/besluiten/platform/bouwinstellingen-in-een-bestand.md). |
| **Borders on** | [connecties](../connecties/spec.md) (connections of one project, the shared add and sign-in dialogs, the suggested connections as a contract, the chips in the composer), [project-chat-root](../project-chat-root/spec.md) (project chats that run in the root of My agent), [releaseschakelaars](../releaseschakelaars/spec.md) (how the flags work), [my-agent](../my-agent/spec.md) (the page the section is on), [instellingen](../instellingen/spec.md) (the Access group and the Overview), [desktop-en-verpakking](../desktop-en-verpakking/spec.md) (the build settings file and the desktop start), [upstream-fork](../upstream-fork/spec.md) (the hook seam in the server), [engine-en-toegang](../engine-en-toegang/spec.md) (what the AI may do, and the tokens), [frontend-contract-en-demo](../frontend-contract-en-demo/spec.md) (the backend interface as a whole). |
| **Precedent** | [`specs/teamkennis/`](../teamkennis/spec.md). This spec is in English, not Dutch: the folder name and the brief are English, and the app itself is English (V3). |

## How to read this

- Numbers: `AC` acceptance case, `M` measured engine fact, `BG` known limit, `OV` open question. [plan.md §5](plan.md#5-proof-where-each-case-is-shown) says where each `AC` is shown and what the proof does and does not prove.
- Without a remark, a sentence describes what the code does with the flag on. What the flag off means is in §2 point 9 and AC-13.
- App texts are quoted in English as the app shows them. In the app a connection is a **Connection**. "MCP" appears only under *Technical details*.
- **My agent** is the app's name for *Mijn agent*: the person's own agent and its page.

## 1. Problem

A connection (Notion, Linear, a mail service, a program on the computer) belongs to one project today. Someone who works in five projects adds and signs in to the same service five times, and a new project starts with none of them. The person thinks of these connections as *theirs*, not as a project's.

## 2. Desired behaviour

1. **Manage once, in My agent.** *My agent → Connections* is where a person adds, signs in to, reconnects, edits and removes a personal connection. They sign in once.
2. **On everywhere by default.** A personal connection is available in every project the person has now and every project they make later. Nobody has to switch it on per project.
3. **The reach is told before it is made.** Before the person picks or types a service, the add screen says that the connection will be available in all their projects and that they can turn it off in any project's settings.
4. **Off per project.** *Project settings → Access* lists the personal connections, with a switch each, in the group *From My agent* below the project's own *Connections*. Off means: in that project's chats the connection's tools are gone and a call to it is refused. It applies by the next turn, also in a chat that is already open. It does not sign the person out, does not remove the connection and does not change any other project. Turning it on again brings it back without another sign-in. This holds for chats that run in the project's own folder; a project chat in the root of My agent is not covered (BG-9).
5. **No per-chat switch.** There is no control in a chat or composer. The unit is the project.
6. **Availability is not permission.** A personal connection adds no approval and no allow rule. An action that asks today (sending, publishing) still asks.
7. **Existing connections stay where they are.** A connection a person already set up in one project stays in that project and works only there, until the owner explicitly makes it wider. It is never merged with a personal connection because the names match, and never gets another project's sign-in.
8. **Not mine to touch:** product-owned connections (such as the one Bonzai itself hosts) and organization-managed ones are neither listed, changed nor disabled by any of this. Team knowledge stays off.
9. **Switched off as a whole means off.** With the feature flag off there is no personal-connection UI and no personal connection is available in any project; connections of a project work as before. The one change that is not behind the flag is point 10: the add screen shows the build's suggestions instead of the five old services.
10. **The build suggests the connections it supports.** The add screen first lists the connections the build suggests, each with a fixed address. Choosing one adds it at once, with no form; it then asks to be signed in to, and the person signs in with the button on its row. The list is a setting of the build, like the LiteLLM address: its addresses are the team's own and are never kept in the repository ([plan.md §2.8](plan.md#28-the-suggested-connections)). The five services the add screen suggested before are gone: they are not supported.

**Not chosen**, with the reasons recorded in the decision [on in every project](../../kennisbank/knowledge/besluiten/functies/persoonlijke-connecties-staan-overal-aan.md): a switch per chat (one more place to forget, and the project is the unit a person oversees); off by default and switched on per project (that is the problem this solves: every new project would start without them again); lifting existing project connections automatically (it would silently change sign-in and reach).

## 3. Non-goals

- Turning one connection off for one chat (no per-chat control).
- Moving, copying or "promoting" an existing project connection to a personal one. The limit is reported in the app (AC-9) and in the plan; making it wider is a later, explicit owner action.
- Headers, environment variables or API keys on a personal connection. A personal connection is an address (online service) or a command (program on this computer). Anything with its own secrets stays a project connection.
- Sharing personal connections with a team, or setting them from an organization.
- Per-tool permissions for a connection, or a different approval policy for personal ones.
- Removing a person's stored sign-in when a connection is removed (OV-2).
- Enforcing *off* in project chats that run in the root of My agent. When this was written that was the *My agent root execution* prototype; it has since been built as [project-chat-root](../project-chat-root/spec.md), behind its own flag `bonzaiworkRootChats` (off). This work neither depends on it nor changes it. How the two combine is not solved: BG-9 and [plan.md §7](plan.md#7-two-projects-in-one-folder).

## 4. Terms

| Term | Meaning |
|---|---|
| Personal connection | A connection managed in My agent and available in all projects, unless a project turned it off. Also "central connection" in the plan. |
| Project connection | A connection of one project, as today. Unchanged. |
| Off in a project | The project has opted out of one personal connection. Stored by the server against the project, never in a chat. |
| Engine name | The name the engine knows a personal connection by: `my_` + the name. Reserved; never created by the app for a project connection. |
| Suggested connection | A connection the build offers in *Add connection*, with a name, a label and a fixed address. It is not a personal connection until it is added. |
| Chat | What the app calls a *session*; `Chat` in the app's code, `session` in the engine. |

## 5. Acceptance cases

Each case is observable. "Passed" in [plan.md §9](plan.md#9-results) records what actually ran.

| # | Given / When / Then |
|---|---|
| **AC-1** Connect once | *Given* two projects A and B. *When* the person adds a personal connection in My agent and signs in once. *Then* A and B both list it as connected with its switch on, and a chat in each can use it. A project made afterwards has it on too. |
| **AC-2** Reach disclosed first | *When* the person opens *Add connection* in My agent, *then* before any service is chosen the screen says it will be available in all their projects and can be turned off in a project's settings. The text is in §10. The project-level *Add connection* shows no such text, because it stays project-only. |
| **AC-3** Off is enforced in one project | *Given* AC-1 and an open chat in B that has already used the connection. *When* the person turns it off in B. *Then* by B's next turn a call to the connection is refused by the engine and never reaches the service, and a new chat in B is not told about it. A chat in A still uses it. |
| **AC-4** Off is only off | After AC-3 the connection is still in My agent, still connected there and in A, and the person is still signed in. |
| **AC-5** Back on, no new sign-in | *When* the person turns it on again in B. *Then* by the next turn B's chat uses it again and the service was not asked to sign in a second time. |
| **AC-6** Approvals preserved | A personal connection's tool with an `ask` rule still stops at a permission request before the service is called. The feature adds no `allow` rule, and the project's turn does not skip approvals. |
| **AC-7** Others untouched | Project connections, the product's own hosted connection and organization-managed connections are not listed in the personal list, not changed by any personal operation, and keep working. |
| **AC-8** Project connection stays scoped | *Given* a project connection in A named `notion` with its own sign-in. *When* a personal `notion` is added. *Then* both exist side by side (two engine names), A's is still only in A, B has only the personal one, and signing in to one does not sign in the other. |
| **AC-9** Migration limit shown | In My agent's add screen, and in My agent's list while it is empty, one line says that connections already set up in a project stay in that project. Nothing is moved automatically. |
| **AC-10** Remove centrally | *When* the person removes a personal connection. *Then* by every project's next turn its tools are gone, its per-project off settings are dropped, and no project's own configuration holds a copy. |
| **AC-11** Edit centrally | Changing a personal connection's address applies once, to all projects, by their next turn. The person may have to sign in again if the address changed. |
| **AC-12** No chat switch | No chat view, composer or tool step offers a switch for a connection. The only per-connection switch is in project settings. |
| **AC-13** Flag off | With the flag off: no personal-connection UI anywhere, the routes answer `404 feature_disabled` (except capabilities, which answers `personalConnections: false` with the build's suggestions), no personal connection is registered in any project, and project connections work as before. |
| **AC-14** No fail-open on rollback | Turning the flag off, or running an older build, never makes a connection available in a project that had it off. Definitions are not stored where an older build would load them for every project. Turning the flag on again restores connections and each project's choice, without signing in again. |
| **AC-15** A failed off is not shown as off | If the engine cannot confirm the removal, the switch stays on, the choice is not kept (`502 connection_not_turned_off`) and the person sees an error. The app never shows *off* while the connection can still be called. (Limit: BG-9.) |
| **AC-16** Authority is the owning project | The decision uses the project the server knows the request belongs to (the authenticated project route), never a name in the prompt, and not the folder a chat happens to run in. (Whose choice is stored follows this rule. What a chat can call follows the registration of the folder it runs in, so a project chat in the root of My agent does not meet it: BG-9.) |
| **AC-17** Two projects in one folder | If two projects have the same folder, *off* in either removes the connection from both until per-conversation enforcement exists (BG-1). It is never *on* for a project that turned it off. A project's identity comes from its folder, so this arises when one folder is reachable under two paths. A chat that runs in another project's folder (a project chat in the root of My agent) was meant to be covered too, but is not: BG-9. |
| **AC-18** No secrets in the wrong places | The store (`personal-connections.json`, readable by its owner only) holds per connection its name, kind, address or command and the time it was added, and per project the names it turned off. Nothing else. Sign-in credentials stay in the engine's own credential store. Nothing from a connection's address or command is logged, written to a My agent note or Git, or put in a fixture. |
| **AC-19** The build's suggestions | *Given* a build that carries a list of suggested connections. *When* the person opens *Add connection*, in My agent or in a project, *then* the screen lists exactly those connections, in the build's order, and then *Another service*; no other service is suggested. Choosing one adds it at once with its fixed address, and it asks to be signed in to. One that is already in the list is not offered again. When nothing is left to suggest, or the build has no list, the screen asks for a name and an address. A connection that was added from an older list keeps its name, and its label in the settings (a step in a chat can word it differently: BG-15). The list is read from the build setting `BONZAIWORK_SUGGESTED_CONNECTIONS`; an unusable entry is dropped and only its count is logged, and a build with an unusable entry does not build. The rules for an entry are in [release-switch.md](release-switch.md#the-suggested-connections). |
| **AC-20** What may be typed | *Name:* 1 to 63 characters, lowercase letters, digits and hyphens, starting with a letter or digit (`^[a-z0-9][a-z0-9-]{0,62}$`); not `capabilities` or `projects`, because those are parts of a route; unique among the personal connections. The name cannot change later; the type, address and command can. *Address:* `http://` or `https://`, at most 2048 characters, no spaces or control characters, no user name or password. Plain `http://` is accepted for any host here; only a suggestion of the build must be `https` (AC-19). *Command:* 1 to 32 parts of at most 1024 characters each, none blank, no control characters. The person types one line; the app splits it on spaces; a part that starts with a double quote runs to the next double quote and may contain spaces (there is no escape character, and a quote in the middle of a part does not group: `--x="a b"` becomes two parts). Any other field (header, variable, key) is refused, and so is a request of more than 16 × 1024 characters. The reasons for these numbers, and for the difference between a typed and a suggested address, are not recorded. |

## 6. Failure and rollback

| Situation | What happens |
|---|---|
| Engine not running | A change is saved; nothing is registered until the engine starts, then the saved state decides. No call can be made anyway. |
| Engine does not confirm the removal when a connection is turned off | The change is rolled back, the switch stays on, the person sees *This connection could not be turned off in this project, so it stays on. Try again.* (AC-15) |
| Engine cannot start a connection (offline service, wrong address) | The connection is saved and shows *Failed* or *Sign-in required*, as a project connection does. It is not an error of the switch. *Retry* on a failed one says *Started again* once the engine was asked, also when the connection fails again; the row then shows *Failed* again. |
| The retry itself could not be carried out | `502 connection_not_applied`: *The connection did not start again. Try again shortly.* |
| Removal confirmed for some folders only | `502 connection_removal_incomplete`: *The connection was removed, but some projects still had it. They lose it within a minute.* The next upkeep run (every 60 seconds) removes it from the rest. The definition is already gone, so it cannot come back. The list in My agent is not read again after this error: the row stays until the list is next read (for example when the window gets focus), and deleting it again answers *This no longer exists. Refresh the list.* |
| The name is already a personal connection | `409 connection_exists`, nothing changes: *You already have a connection with this name. Choose another name.* |
| The name, address or command is not valid | `400 invalid_connection`, nothing is saved: *This connection is not valid. Check the address or command.* |
| A header, variable or key is sent along | `400 unsupported_field`: *A personal connection is an address or a command. Headers and keys are not supported here.* |
| The sign-in fails, expires or is not offered | The row keeps *Sign-in required* and says *Sign-in didn’t finish. Choose Sign in again to retry.*, *Sign-in expired. Choose Sign in again to retry.* or *This connection doesn’t offer browser sign-in. Check how it’s set up.* One sign-in runs at a time; cancelling it, or leaving My agent, stops it without a message. |
| Store file unreadable | No personal connection is registered anywhere (fail closed), changes are refused with `503 connections_store_unreadable` (*Your connections cannot be read right now. Close Bonzai and open it again.*), and the file is left untouched for repair. The file is read once, at the start of the server, so a repaired file needs a restart. Known gap: the lists cannot show this and look empty (BG-12). |
| Flag turned off | The hook returns no personal connections; the next registration run removes them from every folder. Definitions, per-project choices and sign-ins stay on disk for when it is turned on. |
| Older build on the same data | It does not know the store, so it registers nothing from it. Sign-ins remain in the engine's credential store, unused. |
| Read-only device (no host token) | The list and project states are readable; the buttons and switches are disabled, and the app refuses a change itself without sending it. |
| Read-only server | The list and project states are readable; every change is refused with `403 read_only` (*This computer is read-only.*). The app does not learn this beforehand, so its buttons stay enabled. |
| This flag and `bonzaiworkRootChats` both on | *Off* in a project is not reliable for that project's chats in the root of My agent (BG-9). Do not turn both on. Chats that were started in the root stay there after `bonzaiworkRootChats` is turned off, so the same holds for them. |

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
| **BG-1** | Registration is per folder (M-1). Two projects that run in the same folder cannot have different sets. When two projects have the same folder path (also through a link) the server fails closed: *off* in either project removes the connection from both. Per-conversation enforcement (M-6, plan §7) would let them differ. It is not built. A project chat in the root of My agent is a different case: BG-9. |
| **BG-2** | A turn that is already running when a connection is turned off may finish with the tools it had. The next turn is protected. |
| **BG-3** | Approval rules written for a project connection's tool names (`notion_…`) do not match the same service added as a personal connection (`my_notion_…`). Rules for all connections, and the organization's rules, apply to both. |
| **BG-4** | A personal connection that runs a program on this computer starts one process per open project folder, as a project connection does. |
| **BG-5** | Engine v1 does not serve personal connections. Bonzai uses v2. |
| **BG-6** | Removing a personal connection removes its registration everywhere but leaves the stored sign-in in the engine's credential store (OV-2). |
| **BG-7** | A personal connection's address may itself carry a secret in its query string. It is stored and shown like a project connection's address, and never logged. |
| **BG-8** | A chat that was already open when a connection was turned off keeps the instruction text it started with, which can still name that connection (M-2). The model may try it and is refused; no chat started afterwards is told about it. |
| **BG-9** | **Not to be on together with `bonzaiworkRootChats`** ([project-chat-root](../project-chat-root/spec.md), BG-8 there). With that flag on (it does nothing with team knowledge on, or on Windows) a new chat of a project whose folder is directly in `10 Projects/` of My agent runs in the root of My agent; other projects' chats stay in their own folder. Such a chat uses the connections registered for that folder, not for its project's folder, and the rule of BG-1 does not see it, because the project's own folder is another one. Normally the root is registered for My agent: a connection the project turned off can still be called in that chat, while the switch shows *off*. If a project's chat was the first to open the root, that project's choices apply to everyone in the root until My agent's own connections are registered again. AC-3, AC-15, AC-16 and AC-17 are therefore not met for such chats. Turning `bonzaiworkRootChats` off does not end this: chats that were started in the root while it was on keep running there (project-chat-root FR-9), so a project's *off* is still not enforced in those chats. New chats are covered again. Nothing in the code prevents the combination; keeping the flags apart is an agreement. Read from the code, not measured on the engine. |
| **BG-10** | The chips in the composer that recognise a connection's name in a prompt know project connections only ([connecties](../connecties/spec.md), FR-057). A personal connection works in the chat, but naming it gives no chip. |
| **BG-11** | A project's choice hangs on the identity the server derives from the project's folder. If the folder is moved outside the app and becomes a new project, that project has everything on again. Choices of a project that is gone are not cleaned up; a project made later at the same path gets them back. Derived from the code, not tested. |
| **BG-12** | An unreadable store looks like an empty one: the lists have no error state and say *No connections yet* and *No connections in My agent yet*. The message appears only when a change is tried. |
| **BG-13** | The status is the project's own. My agent shows the status in its own folder, so a connection that fails in one other project only is not visible there, and a project offers neither *Retry* nor a sign-in. A connection that is never registered (blocked by an organization's rules, or the engine is not running) stays on *Connecting…*. |
| **BG-14** | The form does not know the two refused names of AC-20. Someone who types `projects` is told *This connection is not valid. Check the address or command.*, although the name is the problem. |
| **BG-15** | The settings and the chat keep separate lists of known labels. A connection `atlassian` that the build does not suggest is *Jira and Confluence* in the settings and *Atlassian* in a step of a chat. |
| **BG-16** | The app stops waiting for an answer after 30 seconds, while a registration alone may take the engine that long. Adding, editing or turning on a slow service can therefore give *The local server is not reachable. Check that Bonzai is still running.* although the change is saved. Derived from the code, not measured. |

## 9. Open questions

| # | Question | Default taken |
|---|---|---|
| **OV-1** | Should My agent's own project be able to turn a personal connection off? | No. It is where sign-in happens, so the switch there is locked on with the reason (*Always on in My agent*). The lock is in the app only: the server's route would accept an *off* for that project. The sign-in would then no longer find the connection there, and the row would still say it is always on. |
| **OV-2** | Should removing a personal connection also forget the stored sign-in? | No. The sign-in is unusable without a registration and is reused if the same connection is added again. |
| **OV-3** | When should an existing project connection be offered as "make this a personal connection"? | Not offered. The owner decides when; needs its own spec because it touches sign-in. |
| **OV-4** | Project chats in the root of My agent are now built (behind `bonzaiworkRootChats`). Should the per-conversation rule (M-6) be built before the two flags may be on together, and should it become the primary enforcement? | Not built; the flags stay apart (BG-9). The idea so far: registration stays primary and the rule is added as a second layer. Needs a measurement on sub-tasks (do they inherit a chat's rules?). |
| **OV-5** | Headers, environment variables and API keys for personal connections. | Not supported in this alpha (non-goal). |
| **OV-6** | Should the Overview row in project settings count personal connections? | Yes, together with the project's own in one summary (*2 connected · 1 needs attention*; *Off* when none is connected or needs attention; *None* without any), so a project with only those is not shown as having none. The row does not say which come from My agent. |
| **OV-7** | Should the server refuse, or ignore, one of the two flags of BG-9 when both are on? | Nothing in the code; only the agreement in project-chat-root BG-8. |
| **OV-8** | Should the server itself refuse an *off* for My agent's own project (OV-1)? | Not refused. No reason is recorded. |

## 10. Screens and texts

All texts are in the app's copy modules. *Italic* is what the app shows. The add form, the technical details and the sign-in dialog are the ones a project connection uses ([connecties](../connecties/spec.md)).

**My agent → Connections** (after *Skills*, before the history). The section is there only with the flag on.

- Button *Add connection*. Empty list: *No connections yet*, then the two lines of the add screen below.
- Each row: a tile with the initials of the name, the name people know, and a status: *Connected*, *Sign-in required*, *Failed* (followed by `·` and the engine's error, if it gives one) or *Connecting…*. While a row says *Connecting…* the list is read again every second.
- One button at most: *Sign in again* at *Sign-in required* (also the first time), *Retry* at *Failed* (then *Started again*). There is no on/off switch here.
- Menu of a row: *Edit*, *Technical details*, *Delete*. Technical details show the name, the type and the address or command.
- Delete asks *<name> delete?* with *Your agent can no longer use this service in any project.*, then says *Connection deleted*.
- Signing in opens the system browser and shows *Finish signing in to <name> in your browser* with *Cancel*.

**Add connection** (from My agent). First, before any service: *Available in all your projects, including new ones. You can turn it off in any project’s settings.* and *Connections you already set up in a project stay in that project.* Then the build's suggestions that are not in the list yet, then *Another service*, which opens the form: *Name* (*Lowercase letters and hyphens, for example my-crm*), *Type* (*Online service* or *Program on this computer*) and *Address* or *Instruction*. After adding: *Connection added*.

**Edit** starts with *This changes the connection in all your projects.* The name is fixed (*The name stays the same. To use another name, add a new connection.*). After saving: *Connection updated*.

**Project settings → Access → From My agent** (directly below the project's own *Connections*, only with the flag on).

- Link *Manage in My agent*. Empty: *No connections in My agent yet*.
- Each row: the name, the status in this project (*Off* when it is turned off) and a switch labelled *<name> in this project: on* or *off*. A row that is on and needs a sign-in says *Sign in from My agent*.
- In My agent's own project, *Always on in My agent* takes the place of the switch (OV-1).

**In a chat** a step names a personal connection by its own name, never `my_…`. There is no switch (AC-12) and no chip (BG-10).

**The demo** has the feature on; `?personalConnections=0` in the address shows the app without it. It keeps the connections in the browser, plays the sign-in and offers eight made-up suggestions with `example.test` addresses. An online service asks to be signed in to; a program counts as connected at once. The demo never shows *Failed* or *Connecting…*, and enforces nothing in an engine.
