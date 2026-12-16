import { useEffect, useRef, useState } from "react";
import { Check, LoaderCircle, ShieldQuestion } from "lucide-react";

import { useBackend } from "~/backend/context";
import { BackendError, type RemoteCheck } from "~/backend/types";
import { Button } from "~/components/ui/button";
import { Disclosure } from "~/components/ui/disclosure";
import { Field, Input } from "~/components/ui/field";
import { Locked } from "~/components/ui/misc";
import { copy } from "~/copy";
import { problemCopy } from "~/copy/problems";
import { pick } from "~/lib/pick";
import { errorText } from "~/lib/errors";

/** Where the link stands, for the button that waits on it (A7): it says why it is off. */
export type LinkState = "empty" | "untested" | "testing" | "failed" | "host" | "ok";

/** The sentence for a failed test, per code (B1.3), and whether it is a lock rather than a failure (C5). */
export function linkProblem(check: Extract<RemoteCheck, { ok: false }>): { sentence: string; blocked: boolean } {
  const table = problemCopy.link;
  return { sentence: pick(table.sentences, check.problem) ?? table.general, blocked: table.blocked.includes(check.problem) };
}

/** Why a button that needs a working link is off (A7); null when the link works. */
export function linkWaitReason(state: LinkState): string | null {
  return state === "ok" ? null : copy.brain.linkWaits[state];
}

/**
 * The link to the team knowledge (brains plan §4.1). Adding it is one step (brief §8): the check runs by
 * itself when the link is pasted or the field loses focus, so access problems show here in the user's
 * words before anything is fetched (DESIGN.md C6). A lock (no access, a locked key) is neutral ink with a
 * lock and who solves it, not red (C5, A11). An unknown server is one line with the risk and "Server
 * vertrouwen"; its code is behind "Technische details" (A12, P3). `stale`: a fetch with this link failed
 * since the test, so "Verbinding werkt" no longer holds and goes (A2). The same field serves Mijn agent's
 * own place online (assessment I-8).
 */
export function BrainLinkField(props: {
  check: RemoteCheck | null;
  onCheck: (check: RemoteCheck | null) => void;
  /** Told whenever the link's state changes (A7). */
  onStateChange?: (state: LinkState) => void;
  disabled?: boolean;
  label?: string;
  autoFocus?: boolean;
  /** What to say about an empty place; where BonzaiWork sets it up it says so. */
  emptyText?: string;
  stale?: boolean;
  /** The link the field holds when it appears again in the same window: what was tested stays (P11). */
  initialUrl?: string;
  /** Told whenever the link in the field changes. */
  onUrlChange?: (url: string) => void;
  /** The example in the empty field; the team's link by default. */
  placeholder?: string;
}) {
  const backend = useBackend();
  const [url, setUrlState] = useState(props.initialUrl ?? "");
  const setUrl = (next: string) => {
    setUrlState(next);
    props.onUrlChange?.(next);
  };
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  // The link the last check was for: a blur without a change does not test again.
  const tested = useRef<string | null>(props.initialUrl?.trim() || null);

  const test = async (link: string) => {
    const trimmed = link.trim();
    if (!trimmed || busy) return;
    tested.current = trimmed;
    setBusy(true);
    setFailure(null);
    try {
      props.onCheck(await backend.brains.checkRemote(trimmed));
    } catch (error) {
      setFailure(errorText(error));
      props.onCheck(null);
    } finally {
      setBusy(false);
    }
  };

  const testIfNew = (link: string) => {
    if (link.trim() && link.trim() !== tested.current) void test(link);
  };

  const confirmHost = async (fingerprints: string[]) => {
    setBusy(true);
    try {
      await backend.brains.trustHost(url.trim(), fingerprints);
    } catch (error) {
      // Trusted meanwhile (a second click, another window, another project on the same server): test again and go
      // on when the link works. A key that changed since then says so after the test; adding has no way to confirm it (G96).
      if (!(error instanceof BackendError && error.code === "host_known")) {
        setFailure(errorText(error));
        setBusy(false);
        return;
      }
    }
    setBusy(false);
    tested.current = null;
    await test(url);
  };

  const check = props.check;
  const problem = check && !check.ok && check.problem !== "host_unknown" ? linkProblem(check) : null;
  const message = failure ?? (problem && !problem.blocked ? problem.sentence : null);
  const blocked = failure === null && problem?.blocked ? problem.sentence : null;
  const host = check && !check.ok && check.problem === "host_unknown" ? check.host : null;

  const state: LinkState = busy
    ? "testing"
    : check?.ok
      ? "ok"
      : host
        ? "host"
        : message || blocked
          ? "failed"
          : url.trim()
            ? "untested"
            : "empty";
  const onStateChange = props.onStateChange;
  useEffect(() => {
    onStateChange?.(state);
  }, [state, onStateChange]);

  return (
    <div className="flex flex-col gap-2">
      <Field label={props.label ?? copy.brain.link} error={message}>
        {(id, describedBy) => (
          <div className="flex items-center gap-2">
            <Input
              id={id}
              aria-describedby={describedBy ?? (blocked ? `${id}-blocked` : undefined)}
              aria-invalid={message ? true : undefined}
              value={url}
              disabled={props.disabled}
              autoFocus={props.autoFocus}
              onChange={(event) => {
                setUrl(event.target.value);
                setFailure(null);
                tested.current = null;
                props.onCheck(null);
              }}
              onBlur={() => testIfNew(url)}
              onPaste={(event) => {
                // The pasted link is checked at once; the input's own value lands after this event.
                const pasted = event.clipboardData.getData("text");
                if (pasted.trim()) {
                  event.preventDefault();
                  const next = url.slice(0, event.currentTarget.selectionStart ?? url.length) + pasted + url.slice(event.currentTarget.selectionEnd ?? url.length);
                  setUrl(next);
                  setFailure(null);
                  props.onCheck(null);
                  void test(next);
                }
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  tested.current = null;
                  void test(url);
                }
              }}
              placeholder={props.placeholder ?? copy.brain.linkPlaceholder}
              className="font-mono"
              autoComplete="off"
              spellCheck={false}
              data-testid="brain-link-input"
            />
            {busy ? (
              <span className="inline-flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground [&_svg]:size-4" role="status">
                <LoaderCircle className="animate-spin motion-reduce:animate-none" />
                {copy.brain.testing}
              </span>
            ) : message || blocked || props.stale ? (
              // After a failed fetch the same link can be tested again, without typing it anew (K6).
              <Button variant="quiet" size="sm" disabled={props.disabled || !url.trim()} onClick={() => { tested.current = null; void test(url); }}>
                {copy.brain.retest}
              </Button>
            ) : null}
          </div>
        )}
      </Field>
      {blocked ? (
        <p data-testid="brain-link-blocked">
          <Locked className="text-sm">{blocked}</Locked>
        </p>
      ) : null}
      {check?.ok && !props.stale ? (
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground [&_svg]:size-4" role="status" data-testid="brain-link-ok">
          <Check className="text-jade-11" />
          {check.empty ? (props.emptyText ?? copy.brain.connectionEmpty) : copy.brain.connectionOk}
        </p>
      ) : null}
      {host ? (
        <div className="flex flex-col items-start gap-2 rounded-2xl bg-muted/70 p-4" data-testid="brain-host">
          <p className="flex items-start gap-2 text-sm text-foreground [&_svg]:mt-0.5 [&_svg]:size-4 [&_svg]:shrink-0">
            <ShieldQuestion aria-hidden="true" />
            {copy.brain.host(host.name)}
          </p>
          <Button variant="secondary" size="sm" disabled={busy} onClick={() => void confirmHost(host.fingerprints)}>
            {copy.brain.hostConfirm}
          </Button>
          <Disclosure label={copy.brain.technical.title} size="sm" panelClassName="ps-1" testId="brain-host-details">
            <p className="text-xs text-muted-foreground">{copy.brain.hostCode}</p>
            <ul className="mt-1 flex flex-col gap-0.5">
              {host.fingerprints.map((fingerprint) => (
                <li key={fingerprint}>
                  <code className="break-all font-mono text-xs">{fingerprint}</code>
                </li>
              ))}
            </ul>
          </Disclosure>
        </div>
      ) : null}
    </div>
  );
}
