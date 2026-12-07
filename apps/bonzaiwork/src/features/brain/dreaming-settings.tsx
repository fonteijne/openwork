import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { useBackend } from "~/backend/context";
import { keys, useDreaming } from "~/backend/queries";
import { Button } from "~/components/ui/button";
import { Locked, Row, Section, Skeleton } from "~/components/ui/misc";
import { Switch } from "~/components/ui/switch";
import { copy } from "~/copy";
import { errorText } from "~/lib/errors";
import { formatWhen } from "~/lib/format";
import { href, navigate } from "~/lib/router";

/**
 * "Dromen" in Instellingen → Agent (docs/bonzaiwork/README.md, S4): the switch for the nightly
 * dream, with what it does. Off until the person turns it on; turned off for the installation
 * (BONZAIWORK_DREAMING=0) or on a server without it, the switch stays visible with a lock (P4).
 * Its time and model are those of the routine "Agent: dromen" on the Routines page.
 */
export function DreamingSection() {
  const backend = useBackend();
  const client = useQueryClient();
  const dreaming = useDreaming();
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const t = copy.brain.dreaming;
  const current = dreaming.data;
  const available = backend.capabilities.brains && backend.capabilities.routines && current?.available !== false;

  const flip = async (enabled: boolean) => {
    setBusy(true);
    setFailure(null);
    try {
      client.setQueryData(keys.dreaming, await backend.brains.setDreaming(enabled));
      await client.invalidateQueries({ queryKey: keys.allRoutines });
    } catch (error) {
      setFailure(errorText(error));
    } finally {
      setBusy(false);
    }
  };

  const on = Boolean(current?.enabled) && !current?.killed;
  const routine = current?.routine ?? null;

  return (
    <Section title={t.group}>
      <Row
        label={t.enable}
        hint={failure ? <span role="alert" className="text-destructive-foreground">{failure}</span> : <span className="block max-w-prose">{t.about}</span>}
        action={
          !available ? (
            <Locked>{t.unavailable}</Locked>
          ) : current?.killed ? (
            <Locked>{t.killed}</Locked>
          ) : !current ? (
            <Skeleton className="h-5 w-8" />
          ) : (
            <Switch checked={current.enabled} onCheckedChange={(enabled) => void flip(enabled)} label={t.enable} disabled={busy} />
          )
        }
      />
      {on && current ? (
        current.personal === false ? (
          <Row label={t.read} value={<a className="underline underline-offset-2" href={href({ name: "brain" })}>{t.needsAgent}</a>} />
        ) : (
          <>
            <Row label={t.read} value={current.coveredUntil ? t.readUntil(formatWhen(current.coveredUntil)) : t.notYet} />
            <Row
              label={t.schedule}
              value={routine ? (routine.paused || routine.nextRunAt === null ? t.paused : t.next(formatWhen(routine.nextRunAt), routine.model)) : undefined}
              action={
                <Button variant="secondary" size="sm" onClick={() => navigate({ name: "routines", routineId: routine?.id ?? null })} data-testid="dreaming-routine">
                  {t.change}
                </Button>
              }
            />
          </>
        )
      ) : null}
    </Section>
  );
}
