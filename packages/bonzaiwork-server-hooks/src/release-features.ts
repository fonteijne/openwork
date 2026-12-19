import { featureLockEnvName, parseFeatureEnvironment, resolveFeature } from "@openwork/features/resolve";

const teamKnowledgeKey = "bonzaiworkTeamKnowledge";
const remotePersonalStorageKey = "bonzaiworkPersonalRemote";
const personalConnectionsKey = "bonzaiworkPersonalConnections";
const projectRootChatsKey = "bonzaiworkRootChats";
const teamKnowledgeLock = featureLockEnvName(teamKnowledgeKey);
const remotePersonalStorageLock = featureLockEnvName(remotePersonalStorageKey);
const personalConnectionsLock = featureLockEnvName(personalConnectionsKey);
const projectRootChatsLock = featureLockEnvName(projectRootChatsKey);

/** BonzaiWork is self-hosted and has no Den. Only its own operator locks apply. */
export function resolveReleaseFeatures(environment: NodeJS.ProcessEnv = process.env) {
  const { deployment, locks } = parseFeatureEnvironment({
    [teamKnowledgeLock]: environment[teamKnowledgeLock],
    [remotePersonalStorageLock]: environment[remotePersonalStorageLock],
    [personalConnectionsLock]: environment[personalConnectionsLock],
    [projectRootChatsLock]: environment[projectRootChatsLock],
  });
  const context = { deployment, locks, rollouts: {}, overrides: {} };
  return {
    teamKnowledge: resolveFeature(teamKnowledgeKey, context).enabled,
    remotePersonalStorage: resolveFeature(remotePersonalStorageKey, context).enabled,
    personalConnections: resolveFeature(personalConnectionsKey, context).enabled,
    projectRootChats: resolveFeature(projectRootChatsKey, context).enabled,
  };
}
