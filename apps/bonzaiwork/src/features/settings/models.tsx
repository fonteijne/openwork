import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";

import { useBackend } from "~/backend/context";
import { choiceName, keys, projectHasKey, projectModels, startModel, useStatus } from "~/backend/queries";
import type { AppStatus, ModelChoice, Project } from "~/backend/types";
import { Button } from "~/components/ui/button";
import { Row, Section } from "~/components/ui/misc";
import { copy } from "~/copy";
import { ModelPicker } from "~/features/chat/model-picker";
import { cn } from "~/lib/cn";

import { attempt } from "./shared";

/**
 * The default model by name with its level, or why there is none to choose: no Bonzai Key yet, or one without models.
 * Without a key the stored default still shows.
 */
export function defaultModelText(status: AppStatus | undefined, project: Project): string {
  const name = choiceName(status, startModel(status, project) ?? project.defaultModel);
  if (name) return name;
  return projectHasKey(status, project) ? copy.settings.models.empty : copy.settings.key.missing;
}

/**
 * The project's default model (ui-v3 V3-8): the picker of a session, Auto's slider or a model with its effort dial,
 * opening downward. New sessions start on it, and so do routines on "Default model". Without one stored it shows
 * what a session would start on (Auto · Executor).
 */
export function ModelsSection(props: { project: Project }) {
  const backend = useBackend();
  const client = useQueryClient();
  const status = useStatus();
  // The slider moves at once; the stored default follows.
  const [pending, setPending] = useState<ModelChoice | null>(null);
  const models = projectModels(status.data, props.project);
  const save = (choice: ModelChoice) => {
    setPending(choice);
    void attempt(async () => {
      await backend.projects.setDefaultModel(props.project.id, choice);
      await client.invalidateQueries({ queryKey: keys.projects });
    }).finally(() => setPending((current) => (current === choice ? null : current)));
  };
  return (
    <Section title={copy.settings.models.title}>
      <Row
        label={copy.settings.models.defaultModel}
        value={models.length ? undefined : defaultModelText(status.data, props.project)}
        action={
          models.length ? (
            <ModelPicker models={models} value={pending ?? startModel(status.data, props.project)} onChange={save} side="bottom" testId="settings-default-model" disabled={status.data?.readOnly} />
          ) : undefined
        }
      />
    </Section>
  );
}

/**
 * Settings → Access: how many models the Bonzai Key offers, and "Check again" to ask LiteLLM anew (after the
 * administrator changed the key's models). `models` is that key's list.
 */
export function KeyModelsRow(props: { models: readonly string[] }) {
  const backend = useBackend();
  const client = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);
  return (
    <Row
      label={copy.settings.models.onKey}
      value={<span data-testid="settings-key-models">{props.models.length ? copy.settings.models.count(props.models.length) : copy.settings.models.empty}</span>}
      action={
        <Button
          variant="quiet"
          size="sm"
          disabled={refreshing}
          onClick={() => {
            setRefreshing(true);
            void attempt(async () => {
              client.setQueryData(keys.status, await backend.keys.refreshModels());
              await client.invalidateQueries({ queryKey: keys.projects });
            }, copy.settings.models.rechecked).finally(() => setRefreshing(false));
          }}
        >
          <RefreshCw className={cn(refreshing && "animate-spin motion-reduce:animate-none")} />
          {copy.settings.models.recheck}
        </Button>
      }
    />
  );
}
