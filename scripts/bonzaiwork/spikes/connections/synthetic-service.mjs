/**
 * A synthetic remote MCP server for the personal-connections probe and end-to-end test: no real service, no
 * credentials of anyone. It has two tools, `ping` and `send` (a stand-in for an action that needs approval), and
 * records every `tools/call` with the conversation the engine says it came from. With `oauth` it needs a sign-in
 * first: discovery, dynamic client registration, PKCE authorization (answered at once, no page), token.
 */
import { createServer } from "node:http";

/**
 * @typedef {{ tool: string, session: string | null }} Call
 * @param {string} label
 * @param {{ oauth?: boolean }} [options]
 * @returns {Promise<{ state: { calls: Call[], authorizations: number, tokens: Set<string> }, url: string, close: () => void }>}
 */
export async function startService(label, { oauth = false } = {}) {
  /** `calls`: one entry per tools/call. `authorizations`: how often someone was sent through sign-in. */
  const state = { calls: /** @type {Call[]} */ ([]), authorizations: 0, tokens: /** @type {Set<string>} */ (new Set()) };
  let base = "";
  const server = createServer(async (request, response) => {
    const url = new URL(request.url, base);
    let body = "";
    for await (const chunk of request) body += chunk;
    const json = (status, value, headers = {}) => response.writeHead(status, { "content-type": "application/json", ...headers }).end(JSON.stringify(value));
    if (oauth) {
      if (url.pathname.startsWith("/.well-known/oauth-protected-resource")) return json(200, { resource: `${base}/mcp`, authorization_servers: [base] });
      if (url.pathname.startsWith("/.well-known/oauth-authorization-server")) return json(200, { issuer: base, authorization_endpoint: `${base}/authorize`, token_endpoint: `${base}/token`, registration_endpoint: `${base}/register`, response_types_supported: ["code"], grant_types_supported: ["authorization_code", "refresh_token"], code_challenge_methods_supported: ["S256"], token_endpoint_auth_methods_supported: ["none"] });
      if (url.pathname === "/register") return json(201, { client_id: `client-${label}`, redirect_uris: JSON.parse(body || "{}").redirect_uris, token_endpoint_auth_method: "none", grant_types: ["authorization_code", "refresh_token"], response_types: ["code"] });
      if (url.pathname === "/authorize") {
        state.authorizations += 1;
        const redirect = new URL(url.searchParams.get("redirect_uri"));
        redirect.searchParams.set("code", `code-${label}`);
        if (url.searchParams.get("state")) redirect.searchParams.set("state", url.searchParams.get("state"));
        return response.writeHead(302, { location: redirect.toString() }).end();
      }
      if (url.pathname === "/token") {
        const token = `token-${label}-${state.tokens.size + 1}`;
        state.tokens.add(token);
        return json(200, { access_token: token, token_type: "Bearer", expires_in: 3600, refresh_token: `refresh-${label}` });
      }
    }
    if (url.pathname !== "/mcp") return response.writeHead(404).end();
    if (oauth && !state.tokens.has((request.headers.authorization ?? "").replace(/^Bearer /, ""))) {
      return json(401, { error: "unauthorized" }, { "www-authenticate": `Bearer resource_metadata="${base}/.well-known/oauth-protected-resource"` });
    }
    let message = {};
    try { message = JSON.parse(body || "{}"); } catch { /* not JSON */ }
    if (message.id === undefined) return response.writeHead(202).end();
    const reply = (result) => json(200, { jsonrpc: "2.0", id: message.id, result });
    if (message.method === "initialize") return reply({ protocolVersion: message.params?.protocolVersion ?? "2025-06-18", capabilities: { tools: { listChanged: false } }, serverInfo: { name: label, version: "0" } });
    if (message.method === "tools/list") {
      return reply({ tools: ["ping", "send"].map((name) => ({ name, description: name, inputSchema: { type: "object", properties: {} } })) });
    }
    if (message.method === "tools/call") {
      state.calls.push({ tool: message.params?.name ?? "", session: message.params?._meta?.["ai.opencode/sessionID"] ?? null });
      return reply({ content: [{ type: "text", text: `PONG-${label}` }] });
    }
    return reply({});
  });
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  base = `http://127.0.0.1:${server.address().port}`;
  return { state, url: `${base}/mcp`, close: () => server.close() };
}
