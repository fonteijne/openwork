export { createGit, GitError, safetyConfig, type Git, type GitOptions, type GitResult, type GitRunOptions } from "./git.ts";
export { parseRemote, knownHostsName, type RemoteLink, type RemoteParse } from "./remote.ts";
export {
  BUNDLED_KNOWN_HOSTS, checkConnection, classifyGitError, ensureKnownHosts, scanHostKeys, sshArguments, sshCommand,
  systemSshPath, trustHostKeys, type ConnectionCheck, type RemoteProblem, type ScannedHost, type SshOptions,
} from "./ssh.ts";
export { remoteProblemMessage, SYNC_MESSAGES } from "./messages.ts";
export { scanForSecrets, secretInContent, secretInName, type SecretHit } from "./secrets.ts";
export { commandRunsShell, findTrustItems, isPersonalHarnessPath, mcpServerNames, PERSONAL_HARNESS_FOLDERS, riskKind, type TrustItem, type TrustKind, type TrustLayout } from "./trust.ts";
export {
  BrainCloneError, BrainSync, type Author, type BrainKind, type BrainMode, type BrainRecord, type BrainState,
  type BrainStatus, type BrainSyncOptions, type HistoryEntry, type TurnResult, type Unshared,
} from "./sync.ts";
export { BrainRegistry } from "./registry.ts";
export {
  BASE_ENGINE_POLICIES, createBrainsServerHooks, type BrainsHooksOptions, type BrainsHost, type BrainsRoute, type BrainsServerHooks,
  ENGINE_PERMISSIONS, type EnginePermission, type EnginePolicy, type SessionActivity,
} from "./server-hooks.ts";
export {
  appendLog, describeConcept, mergeLogs, parseConcept, planKnowledge, renderIndex, renderIndexes, withGenerated, withVerified,
  type ConceptView, type TrustTier,
} from "./okf.ts";
export { checkContract, contentWarnings, isStageContract } from "./icm.ts";
export { applyTemplate, brainTemplateLabel, parseTemplateLabel, projectBrainTemplateLabel, templateTargets, type TemplateKind, type TemplateOptions } from "./template.ts";
export { PERSONAL_BRAIN_TEMPLATE } from "./personal-brain-template.ts";
export { PROJECT_BRAIN_TEMPLATE } from "./project-brain-template.ts";
export {
  composeHarness, currentTemplate, isTextFile, itemVersions, materializeHarness, outdatedItems, outdatedTemplateFiles, personalItems, providedBy, readTeamHarness, removeItems,
  repoItems, templateFile, templateFileVersions, templateTarget, templateVersions, unifiedDiff, updateItems, updateTemplateFiles, withSoul,
  type BrainOrigin, type ComposedHarness, type HarnessSource, type HarnessView, type OutdatedItem, type TeamHarness,
} from "./harness.ts";
export { checkNote, checkParacode, isParacodeBrain, readSchema, type ParacodeSchema, type ParacodeWarning } from "./paracode.ts";
export { isTemplateItem, type BrainTemplateTarget, type TemplateVersion, type TemplateVersions } from "./template-items.ts";
