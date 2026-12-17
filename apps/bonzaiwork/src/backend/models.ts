import type { AppStatus, Model, Project } from "./types";

type ModelChoice = Pick<Project, "allowedModels" | "defaultModel">;

/** The models this project may use: the key's models, narrowed by the project's allow-list. */
export function projectModels(status: AppStatus | undefined, project: Pick<Project, "allowedModels"> | null) {
  const models = status?.models ?? [];
  if (!project?.allowedModels) return models;
  const allowed = new Set(project.allowedModels);
  return models.filter((model) => allowed.has(model.id));
}

/** The four Bonzai models in LiteLLM, from faster to smarter: the steps of Auto (ui-v3 V3-8). */
export const BONZAI_STEPS = ["bonzai-executor", "bonzai-analyst", "bonzai-explorer", "bonzai-architect"] as const;
/** The step Auto starts on: Explorer. */
export const AUTO_START_STEP = 2;

/** Is this the model with that LiteLLM name? An id may carry a prefix ("litellm/bonzai-explorer"). */
const named = (model: Model, name: string) => model.id === name || model.id.endsWith(`/${name}`);

/** The key's models for the four Bonzai steps, in order; null unless all four are there, and then there is no Auto. */
export function bonzaiModels(models: readonly Model[]): Model[] | null {
  const found = BONZAI_STEPS.flatMap((name) => {
    const model = models.find((candidate) => named(candidate, name));
    return model ? [model] : [];
  });
  return found.length === BONZAI_STEPS.length ? found : null;
}

/**
 * The model a new chat in this project starts with: the project's own default, else Auto on its first step
 * (Explorer) when the key offers the four Bonzai models, else the build's default, else the first model.
 */
export function startModel(status: AppStatus | undefined, project: ModelChoice | null): string | null {
  const models = projectModels(status, project);
  if (project?.defaultModel && models.some((model) => model.id === project.defaultModel)) return project.defaultModel;
  const auto = bonzaiModels(models)?.[AUTO_START_STEP];
  if (auto) return auto.id;
  if (status?.defaultModel && models.some((model) => model.id === status.defaultModel)) return status.defaultModel;
  return models[0]?.id ?? null;
}

/** The preferred models this key offers, in the configured order. */
export function preferredIn(status: AppStatus | undefined): string[] {
  const offered = new Set(status?.models.map((model) => model.id));
  return (status?.preferredModels ?? []).filter((id) => offered.has(id));
}

/** The allow-list a new project starts with: the preferred models, or every model when none are configured. */
export function newProjectModels(status: AppStatus | undefined): string[] | null {
  return status?.preferredModels.length ? [...status.preferredModels] : null;
}

/** The key offers models, but the project's choice leaves none of them: chatting is blocked until one is picked. */
export function hasNoModels(status: AppStatus | undefined, project: Pick<Project, "allowedModels"> | null): boolean {
  return Boolean(status?.models.length) && projectModels(status, project).length === 0;
}
