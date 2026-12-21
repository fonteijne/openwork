import { createBrainsServerHooks, type BrainsHooksOptions, type BrainsHost, type EnginePermission, type EnginePolicy } from "@bonzaiwork/brains";
import { createConnectionsHooks, type ConnectionsHost, type ConnectionsOptions } from "@bonzaiwork/connections";
import { createFeedbackRoutes, type FeedbackRoutesOptions } from "@bonzaiwork/feedback";
import { createServerHooks, type ServerHooksOptions, type ServerHost, type ServerRoute } from "@bonzaiwork/litellm";
import { createRoutinesHooks, type RoutinesHost, type RoutinesOptions } from "@bonzaiwork/routines";
import { createTodayHooks, type TodayHost, type TodayOptions } from "@bonzaiwork/today";

import { prepareEngineHistoryDatabase } from "./engine-history.ts";
import { resolveReleaseFeatures } from "./release-features.ts";

/**
 * The one module openwork-server loads (OPENWORK_SERVER_HOOKS): the
 * LiteLLM-only policy, brains (with the nightly dream), routines, Vandaag, the feedback routes and the personal
 * connections side by side, and the engine's own chat history (engine-history.ts).
 * The host type is what they need from apps/server/src/downstream-hooks.ts,
 * structurally.
 */
export type Host = ServerHost & BrainsHost & RoutinesHost & TodayHost & ConnectionsHost;

export type CombinedHooks = {
  allowedProviderIds: readonly string[];
  routes: readonly ServerRoute[];
  enginePolicies(): readonly EnginePolicy[];
  enginePermissions(): readonly EnginePermission[];
  engineHistoryDatabase(): string;
  assertEngineWorkspace(workspace: { id: string; path: string }): Promise<void>;
  engineMcp(input: { workspaceId: string; directory: string }): Promise<Record<string, Record<string, unknown>>>;
  /** Where a new chat of a project runs (docs/bonzaiwork/specs/project-chat-root/); null: in the project's own folder. */
  sessionPlacement(workspace: { id: string; path: string }): Promise<{ directory: string } | null>;
  sessionContext(input: { workspace: { id: string; path: string }; directory: string }): Promise<string | null>;
  start(host: Host): Promise<void>;
};

export function createCombinedHooks(options: { litellm?: ServerHooksOptions; brains?: BrainsHooksOptions; routines?: RoutinesOptions; today?: TodayOptions; feedback?: FeedbackRoutesOptions; connections?: ConnectionsOptions; environment?: NodeJS.ProcessEnv } = {}): CombinedHooks {
  const litellm = createServerHooks(options.litellm);
  // A routine may read the brains it names without a click (brains plan §5.2).
  const routines = createRoutinesHooks({ answerBrainReads: (workspaceId, sessionId, allowed) => brains.answerBrainReads(workspaceId, sessionId, allowed), ...options.routines });
  // The nightly dream is a routine in the personal brain's project (brains dream.ts).
  const features = resolveReleaseFeatures(options.environment ?? options.brains?.environment);
  const brains = createBrainsServerHooks({
    routines,
    ...options.brains,
    teamKnowledge: options.brains?.teamKnowledge ?? features.teamKnowledge,
    remotePersonalStorage: options.brains?.remotePersonalStorage ?? features.remotePersonalStorage,
    projectRootChats: options.brains?.projectRootChats ?? features.projectRootChats,
  });
  // The personal agent on Vandaag (docs/bonzaiwork/persoonlijke-agent-plan.md): to-dos in the brains, its rounds as routines.
  const today = createTodayHooks({ brains: brains.todayAccess, routines, ...options.today });
  // "Feedback sturen" (docs/bonzaiwork/feedback.md).
  const feedback = createFeedbackRoutes(options.feedback);
  // Connections managed once in My agent, on in every project unless it turned one off (docs/bonzaiwork/specs/personal-connections).
  const connections = createConnectionsHooks({ environment: options.environment, ...options.connections, enabled: options.connections?.enabled ?? features.personalConnections });
  const paths = new Set<string>();
  const routes = [...litellm.routes, ...brains.routes, ...routines.routes, ...today.routes, ...feedback, ...connections.routes];
  for (const route of routes) {
    const key = `${route.method} ${route.path}`;
    if (paths.has(key)) throw new Error(`Route ${key} is registered twice.`);
    paths.add(key);
  }
  return {
    allowedProviderIds: litellm.allowedProviderIds,
    routes,
    enginePolicies: () => brains.enginePolicies(),
    enginePermissions: () => [...brains.enginePermissions(), ...today.enginePermissions()],
    // Read when engine v2 first selects its history, after the Electron entry set BONZAIWORK_STATE_DIR.
    engineHistoryDatabase: () => prepareEngineHistoryDatabase(options.environment),
    assertEngineWorkspace: (workspace) => brains.assertWorkspaceContext(workspace),
    engineMcp: (input) => connections.engineMcp(input),
    sessionPlacement: (workspace) => brains.sessionPlacement(workspace),
    sessionContext: (input) => brains.sessionContext(input),
    async start(host) {
      // Each starts on its own: a failing brain store never takes the models away.
      await Promise.all([
        litellm.start(host).catch((error: unknown) => host.log("error", "LiteLLM hooks failed to start", { error: String(error) })),
        brains.start(host),
        routines.start(host).catch((error: unknown) => host.log("error", "Routines failed to start", { error: String(error) })),
        today.start(host).catch((error: unknown) => host.log("error", "Vandaag failed to start", { error: String(error) })),
        connections.start(host).catch((error: unknown) => host.log("error", "Personal connections failed to start", { error: String(error) })),
      ]);
    },
  };
}

export default function serverHooks(): CombinedHooks {
  return createCombinedHooks();
}
