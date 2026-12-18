import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import { connect } from "node:net";

/**
 * A real sshd for the tests that need one (like scripts/bonzaiwork/spikes/brains/ssh-matrix.sh): on a free port, with a
 * host key of the test's own, so that a test can start it again with another key (a key that changed on the server).
 */
const has = (tool: string) => spawnSync("sh", ["-c", `command -v ${tool}`]).status === 0;

const SSHD = ["/usr/sbin/sshd", "/usr/bin/sshd"].find((path) => existsSync(path));

/** sshd, ssh, ssh-keygen and ssh-keyscan are there and sshd starts with a key of its own. */
export const sshdUsable = ((): boolean => {
  if (!SSHD || !["ssh", "ssh-keygen", "ssh-keyscan"].every(has)) return false;
  const probe = spawnSync("sh", ["-c", `d=$(mktemp -d) && ssh-keygen -q -t ed25519 -N '' -f "$d/k" && "${SSHD}" -t -f /dev/null -h "$d/k"; s=$?; rm -rf "$d"; exit $s`]);
  return probe.status === 0 || (process.getuid?.() === 0 && /privilege separation directory/.test(String(probe.stderr)));
})();

/**
 * From OpenSSH 9.8 on, sshd refuses an address for a while after failed logins (`PerSourcePenalties`). The tests fail
 * logins on purpose (a locked key, a key without access), all from 127.0.0.1: a later test would find the server
 * unreachable. An older sshd does not know the option and stops on it (G123).
 */
const NO_PENALTIES = SSHD && !/Bad configuration option/.test(spawnSync(SSHD, ["-t", "-f", "/dev/null", "-o", "PerSourcePenalties=no"], { encoding: "utf8" }).stderr)
  ? ["-o", "PerSourcePenalties=no"] : [];

export const sshUser = (): string => spawnSync("whoami", { encoding: "utf8" }).stdout.trim();

/** A new ed25519 key at `file` (`file.pub` next to it). */
export function keygen(file: string, passphrase = ""): void {
  spawnSync("ssh-keygen", ["-q", "-t", "ed25519", "-N", passphrase, "-f", file, "-C", "test"]);
}

/** Waits until something answers on the port (at most ~5 s). */
async function listening(port: number): Promise<void> {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const open = await new Promise<boolean>((resolve) => {
      const socket = connect(port, "127.0.0.1");
      socket.once("connect", () => { socket.destroy(); resolve(true); });
      socket.once("error", () => resolve(false));
    });
    if (open) return;
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  throw new Error(`sshd does not listen on ${port}`);
}

/** sshd on `port` with `hostKey`, letting in the keys in `authorizedKeys`; stopped with `stop()`. */
export async function startSshd(input: { port: number; hostKey: string; authorizedKeys: string; pidFile: string }): Promise<{ stop(): Promise<void> }> {
  if (process.getuid?.() === 0) await mkdir("/run/sshd", { recursive: true });
  const child: ChildProcess = spawn(SSHD ?? "sshd", ["-D", "-e", "-f", "/dev/null", "-p", String(input.port), "-h", input.hostKey,
    "-o", `AuthorizedKeysFile=${input.authorizedKeys}`, "-o", "PermitRootLogin=prohibit-password", "-o", "StrictModes=no",
    "-o", "PasswordAuthentication=no", "-o", "KbdInteractiveAuthentication=no", "-o", `PidFile=${input.pidFile}`, ...NO_PENALTIES], { stdio: "ignore" });
  await listening(input.port);
  return {
    stop: () => new Promise<void>((resolve) => {
      if (child.exitCode !== null || child.signalCode !== null) return resolve();
      child.once("exit", () => resolve());
      child.kill();
    }),
  };
}
