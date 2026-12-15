export { createGit, GitError, safetyConfig, type Git, type GitOptions, type GitResult, type GitRunOptions } from "./git.ts";
export { parseRemote, knownHostsName, type RemoteLink, type RemoteParse } from "./remote.ts";
export {
  BUNDLED_KNOWN_HOSTS, checkConnection, classifyGitError, ensureKnownHosts, scanHostKeys, sshArguments, sshCommand,
  systemSshPath, trustHostKeys, type ConnectionCheck, type RemoteProblem, type ScannedHost, type SshOptions,
} from "./ssh.ts";
export { remoteProblemMessage, SYNC_MESSAGES, TEAM_ACTION_TITLES } from "./messages.ts";
export { createTeamActions, type TeamAction, type TeamActionKind, type TeamActionProblem, type TeamActionResult, type TeamActionsHost } from "./team-action.ts";
export { scanForSecrets, secretInContent, secretInName, type SecretHit } from "./secrets.ts";
export { commandRunsShell } from "./trust.ts";
export {
  BrainCloneError, BrainSync, type Author, type BrainKind, type BrainRecord, type BrainState,
  type BrainHistoryEntry, type BrainStatus, type BrainSyncOptions, type HistoryEntry, type TurnResult, type Unshared,
} from "./sync.ts";
export { BrainRegistry } from "./registry.ts";
export {
  BASE_ENGINE_POLICIES, createBrainsServerHooks, type BrainsHooksOptions, type BrainsHost, type BrainsRoute, type BrainsServerHooks,
  ENGINE_PERMISSIONS, type EnginePermission, type EnginePolicy, type SessionActivity,
} from "./server-hooks.ts";
export { applyTemplate, brainTemplateLabel, projectBrainTemplateLabel, templateTargets, type TemplateKind } from "./template.ts";
export { PERSONAL_BRAIN_TEMPLATE } from "./personal-brain-template.ts";
export { PROJECT_BRAIN_TEMPLATE } from "./project-brain-template.ts";
export { composeHarness, isTextFile, materializeHarness, personalItems, withSoul, type ComposedHarness, type HarnessSource, type HarnessView } from "./harness.ts";
