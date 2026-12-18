import { featureLockEnvName, parseFeatureEnvironment, resolveFeature } from "@openwork/features/resolve";

const teamKnowledgeKey = "bonzaiworkTeamKnowledge";
const remotePersonalStorageKey = "bonzaiworkPersonalRemote";
const teamKnowledgeLock = featureLockEnvName(teamKnowledgeKey);
const remotePersonalStorageLock = featureLockEnvName(remotePersonalStorageKey);

/** BonzaiWork is self-hosted and has no Den. Only its own operator locks apply. */
export function resolveReleaseFeatures(environment: NodeJS.ProcessEnv = process.env) {
  const { deployment, locks } = parseFeatureEnvironment({
    [teamKnowledgeLock]: environment[teamKnowledgeLock],
    [remotePersonalStorageLock]: environment[remotePersonalStorageLock],
  });
  const context = { deployment, locks, rollouts: {}, overrides: {} };
  return {
    teamKnowledge: resolveFeature(teamKnowledgeKey, context).enabled,
    remotePersonalStorage: resolveFeature(remotePersonalStorageKey, context).enabled,
  };
}
