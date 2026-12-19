/**
 * The hooks module the end-to-end test gives the real openwork-server: the LiteLLM policy (the chats need a model)
 * and the personal connections, with the flag read the way the product reads it (`resolveReleaseFeatures`). Not
 * the whole product module: brains, routines and Vandaag start a Git-backed agent that has nothing to do with
 * connections. The combined module's own wiring is covered in packages/bonzaiwork-server-hooks/test.
 *
 * `my_svc_send` stands for an action that asks first today (sending, publishing): a rule of the kind the product
 * already has (`enginePermissions`), which a personal connection must not loosen.
 */
import { createServerHooks } from "../../bonzaiwork-litellm/src/server-hooks.ts";
import { resolveReleaseFeatures } from "../../bonzaiwork-server-hooks/src/release-features.ts";
import { createConnectionsHooks } from "../src/index.ts";

type Host = Parameters<ReturnType<typeof createServerHooks>["start"]>[0] & Parameters<ReturnType<typeof createConnectionsHooks>["start"]>[0];

export default function hooks() {
  const litellm = createServerHooks();
  const connections = createConnectionsHooks({ enabled: resolveReleaseFeatures().personalConnections });
  return {
    allowedProviderIds: litellm.allowedProviderIds,
    routes: [...litellm.routes, ...connections.routes],
    enginePermissions: () => [{ action: "my_svc_send", resource: "*", effect: "ask" as const }],
    engineMcp: (input: { workspaceId: string; directory: string }) => connections.engineMcp(input),
    async start(host: Host) {
      await Promise.all([litellm.start(host), connections.start(host)]);
    },
  };
}
