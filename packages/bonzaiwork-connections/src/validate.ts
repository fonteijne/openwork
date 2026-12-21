import { isPersonalConnectionName } from "@bonzaiwork/policy";

/**
 * What a personal connection may be: an address (an online service) or a command (a program on this computer),
 * and nothing else. Headers, environment variables, sign-in settings and keys are refused, so no secret of the
 * connection's own can end up in the store (spec AC-18, non-goals).
 */
export type ConnectionTarget = { kind: "remote"; url: string } | { kind: "local"; command: string[] };

export type Invalid = { ok: false; code: "invalid_connection" | "unsupported_field"; message: string };
export type Valid<T> = { ok: true; value: T };

const ADDRESS_MAX = 2048;
const COMMAND_PARTS_MAX = 32;
const COMMAND_PART_MAX = 1024;
const CONTROL = /[\u0000-\u001F\u007F]/u;
const ALLOWED_FIELDS: ReadonlySet<string> = new Set(["name", "kind", "url", "command"]);

const invalid = (message: string): Invalid => ({ ok: false, code: "invalid_connection", message });

export function readName(value: unknown): Valid<string> | Invalid {
  return typeof value === "string" && isPersonalConnectionName(value) ? { ok: true, value } : invalid("Use lowercase letters, digits and hyphens for the name.");
}

export function readAddress(value: unknown): Valid<string> | Invalid {
  if (typeof value !== "string" || value !== value.trim() || !value || value.length > ADDRESS_MAX || CONTROL.test(value) || /\s/u.test(value)) return invalid("The address must be a single web address.");
  if (!/^https?:\/\//iu.test(value)) return invalid("The address must start with http:// or https://.");
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    return invalid("The address is not valid.");
  }
  if (parsed.username || parsed.password) return invalid("The address must not contain a user name or password.");
  return { ok: true, value };
}

function readCommand(value: unknown): Valid<string[]> | Invalid {
  if (!Array.isArray(value) || value.length === 0 || value.length > COMMAND_PARTS_MAX) return invalid("The command must have one to 32 parts.");
  const parts: string[] = [];
  for (const part of value) {
    if (typeof part !== "string" || !part.trim() || part.length > COMMAND_PART_MAX || CONTROL.test(part)) return invalid("Each part of the command must be text without control characters.");
    parts.push(part);
  }
  return { ok: true, value: parts };
}

/** The target of a request body; any field beyond name, kind, url and command is refused. */
export function readTarget(body: Record<string, unknown>): Valid<ConnectionTarget> | Invalid {
  const extra = Object.keys(body).find((key) => !ALLOWED_FIELDS.has(key));
  if (extra !== undefined) return { ok: false, code: "unsupported_field", message: "A personal connection is an address or a command. Headers, variables and keys are not supported." };
  if (body.kind === "remote") {
    if (body.command !== undefined) return invalid("An online service has an address, not a command.");
    const address = readAddress(body.url);
    return address.ok ? { ok: true, value: { kind: "remote", url: address.value } } : address;
  }
  if (body.kind === "local") {
    if (body.url !== undefined) return invalid("A program has a command, not an address.");
    const command = readCommand(body.command);
    return command.ok ? { ok: true, value: { kind: "local", command: command.value } } : command;
  }
  return invalid("The kind must be remote or local.");
}
