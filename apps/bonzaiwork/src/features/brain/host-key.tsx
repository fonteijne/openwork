import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ShieldQuestion } from "lucide-react";

import { useBackend } from "~/backend/context";
import { keys } from "~/backend/queries";
import type { BrainList, BrainStatus, HostKeys } from "~/backend/types";
import type { ChipStatus } from "~/components/ui/chip";
import { Button } from "~/components/ui/button";
import { Dialog } from "~/components/ui/overlay";
import { toast } from "~/components/ui/toast";
import { copy } from "~/copy";
import { problemCopy } from "~/copy/problems";
import { errorText } from "~/lib/errors";

import { brainChip } from "./model";

/** How long the app waits for the server's check of the keys before it says the sentence without codes (G96). */
export const HOST_CHECK_WAIT_MS = 60_000;

/**
 * What the card says: `confirm` (codes to compare), `nothing` (the server offered none), `checking` (the server still
 * checks the keys, a few seconds) or `unknown` (it could not): the last three are no failure, nothing to do here (C5).
 */
export type HostChangeMode = "confirm" | "nothing" | "checking" | "unknown";

/**
 * A server that presents itself with another key (G96, `host_changed`), for the team knowledge of a project and for
 * Mijn agent: the sentence for the card, and the keys to compare when there is something to confirm. While the server
 * still checks the keys (`errorData` null), the brains list's own poll brings them; after a minute without, the card
 * says the sentence without codes (the administrator). Null for any other status.
 */
export function useHostChange(status: BrainStatus | null): { sentence: string; keys: HostKeys | null; mode: HostChangeMode } | null {
  const changed = status?.errorCode === "host_changed";
  const hostKeys = changed ? (status?.errorData?.hostKeys ?? null) : null;
  const waiting = changed && hostKeys === null;
  const [gaveUp, setGaveUp] = useState(false);
  useEffect(() => {
    // A new wait starts over (K2): once the keys came, or the server no longer reports a change.
    if (!waiting) {
      setGaveUp(false);
      return;
    }
    const stop = setTimeout(() => setGaveUp(true), HOST_CHECK_WAIT_MS);
    return () => clearTimeout(stop);
  }, [waiting]);
  if (!changed) return null;
  const text = copy.brain.hostChanged;
  if (hostKeys) {
    return hostKeys.offered.length
      ? { sentence: text.state(hostKeys.host), keys: hostKeys, mode: "confirm" }
      : { sentence: text.nothingOffered(hostKeys.host), keys: null, mode: "nothing" };
  }
  return gaveUp ? { sentence: problemCopy.status.sentences.host_changed, keys: null, mode: "unknown" } : { sentence: text.checking, keys: null, mode: "checking" };
}

/**
 * The state as a chip, following the card (G96): a changed key that nobody here can confirm is a lock with who solves
 * it, and one that is being checked is no failure either; everything else as `brainChip` says.
 */
export function useBrainChip(status: BrainStatus): { status: ChipStatus; label: string };
export function useBrainChip(status: BrainStatus | null): { status: ChipStatus; label: string } | null;
export function useBrainChip(status: BrainStatus | null): { status: ChipStatus; label: string } | null {
  const host = useHostChange(status);
  if (!status) return null;
  if (host?.mode === "nothing" || host?.mode === "unknown") return { status: "locked", label: copy.brain.states.waitsForAdmin };
  if (host?.mode === "checking") return { status: "idle", label: copy.brain.states.checking };
  return brainChip(status);
}

/**
 * The part of a fingerprint a person compares (a line of `ssh-keygen -l`: bits, `SHA256:…`, name, kind): the code from
 * `SHA256:` on, as an administrator passes it on. The length, the kind of key and the server's name again say nothing
 * to compare. A line without such a code shows whole.
 */
export function comparableCode(line: string): string {
  return line.split(/\s+/).find((part) => /^(SHA256|MD5):/.test(part)) ?? line;
}

/** The codes of a server (its fingerprints) under a label: here, and for an unknown server when adding (link-field). */
export function CodeList(props: { label: string; codes: readonly string[]; testId?: string; labelClassName?: string }) {
  return (
    <div className="flex flex-col gap-1">
      <p className={props.labelClassName ?? "text-sm text-muted-foreground"}>{props.label}</p>
      <ul className="flex flex-col gap-0.5" data-testid={props.testId}>
        {props.codes.map((code) => (
          <li key={code}>
            {/* Breaks only where a part is too long, never inside the server's name. */}
            <code className="break-all font-mono text-xs text-foreground">{comparableCode(code)}</code>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * "Server vertrouwen" for a server whose key changed (G96): a choice about trust, so it asks first (P8) and the
 * confirmation shows the code the server gives now beside the one BonzaiWork knew (P9). The card's button is never
 * the filled primary and has no chord: nothing is trusted before the codes were on screen. When the server offers
 * something else by now, nothing changes and the new code is shown to compare again.
 */
export function HostKeyConfirm(props: { projectId: string; hostKeys: HostKeys }) {
  const backend = useBackend();
  const client = useQueryClient();
  const [open, setOpen] = useState(false);
  // What the confirmation shows and sends; a mismatch replaces it with what the server offers now.
  const [offered, setOffered] = useState<readonly string[]>(props.hostKeys.offered);
  const [mismatch, setMismatch] = useState(false);
  const [busy, setBusy] = useState(false);
  const text = copy.brain.hostChanged;

  const show = () => {
    setOffered(props.hostKeys.offered);
    setMismatch(false);
    setOpen(true);
  };
  const reread = () => Promise.all([client.invalidateQueries({ queryKey: keys.brains }), client.invalidateQueries({ queryKey: keys.attention })]);
  const confirm = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const answer = await backend.brains.confirmHostKey(props.projectId, [...offered]);
      if (answer.kind === "mismatch") {
        // Nothing changed: compare again with what the server offers now; with nothing offered, the card says why.
        if (!answer.offered.length) {
          setOpen(false);
          await reread();
          return;
        }
        setOffered(answer.offered);
        setMismatch(true);
        return;
      }
      setOpen(false);
      if (answer.kind === "confirmed") {
        // The status from the answer at once; the poll agrees after.
        client.setQueryData<BrainList>(keys.brains, (list) => (list ? { ...list, brains: list.brains.map((brain) => (brain.projectId === props.projectId ? { ...brain, status: answer.status } : brain)) } : list));
        toast(text.trusted);
      }
      await reread();
    } catch (failure) {
      toast(errorText(failure), { tone: "error" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Button variant="secondary" onClick={show} data-testid="host-key-open">
        <ShieldQuestion />
        {copy.brain.hostConfirm}
      </Button>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (!next && !busy) setOpen(false);
        }}
        title={text.title(props.hostKeys.host)}
        footer={
          <>
            <Button variant="outline" size="lg" onClick={() => setOpen(false)} disabled={busy}>
              {copy.common.cancel}
            </Button>
            <Button variant="primary" size="lg" onClick={() => void confirm()} disabled={busy} data-testid="host-key-confirm">
              {copy.brain.hostConfirm}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4" data-testid="host-key-dialog">
          {mismatch ? (
            <p role="alert" className="text-sm font-medium text-warning-foreground" data-testid="host-key-mismatch">
              {text.mismatch}
            </p>
          ) : null}
          <p className="text-sm text-foreground">{text.body}</p>
          <CodeList label={text.offered} codes={offered} testId="host-key-offered" />
          {props.hostKeys.known.length ? <CodeList label={text.known} codes={props.hostKeys.known} testId="host-key-known" /> : null}
        </div>
      </Dialog>
    </>
  );
}
