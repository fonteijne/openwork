import { describe, expect, it } from "vitest";

import { autoChoice, bonzaiModels, choiceOf, choosableModels, dialLevels, fitChoice, formerAutomaticModel, missingSteps, modelDisplayName, projectModels, starredFirst, startEffort, startModel } from "./models";
import type { AppStatus, KeyState, Model } from "./types";

const key = (models: string[]): KeyState => ({ hasKey: true, keyHint: "…abcd", models });

const big: Model = { id: "big", name: "Big", efforts: ["none", "low", "medium", "high", "max"] };
const status: AppStatus = {
  litellmBaseUrl: "https://llm.example.org",
  keyMode: "workspace",
  keyStorePersistent: true,
  user: { hasKey: false, keyHint: null, models: [] },
  models: [
    big,
    { id: "glm-5", name: "GLM 5", efforts: [] },
    { id: "gpt-6-luna", name: "GPT-6 Luna", efforts: ["low", "high"] },
  ],
  defaultModel: "big",
  preferredModels: ["gpt-6-luna", "missing", "glm-5"],
  readOnly: false,
};

const four: Model[] = [
  { id: "litellm/bonzai-architect", name: "bonzai-architect", efforts: ["low", "high"] },
  { id: "bonzai-executor", name: "bonzai-executor", efforts: [] },
  { id: "bonzai-explorer", name: "bonzai-explorer", efforts: [] },
  { id: "bonzai-analyst", name: "bonzai-analyst", efforts: [] },
];
const withFour: AppStatus = { ...status, models: [...status.models, ...four] };
const allIds = withFour.models.map((model) => model.id);

describe("a project's models are its key's", () => {
  it("each project gets what its own key offers; in user mode everyone gets the person's", () => {
    expect(projectModels(status, { key: key(["glm-5", "gone"]) }).map((model) => model.id)).toEqual(["glm-5"]);
    expect(projectModels(status, { key: key([]) })).toEqual([]);
    const userMode: AppStatus = { ...status, keyMode: "user", user: key(["big"]) };
    expect(projectModels(userMode, { key: key(["glm-5"]) }).map((model) => model.id)).toEqual(["big"]);
    // Without a project: the person's key, or every linked key's models.
    expect(projectModels(userMode, null).map((model) => model.id)).toEqual(["big"]);
    expect(projectModels(status, null)).toHaveLength(3);
  });

  it("starred models come first, each group in the list's order", () => {
    expect(starredFirst(status.models, ["gpt-6-luna", "missing"]).map((model) => model.id)).toEqual(["gpt-6-luna", "big", "glm-5"]);
  });
});

describe("Auto over the four Bonzai models (V3-8)", () => {
  it("finds the four in step order, also with a prefix, and names the steps Auto is missing", () => {
    expect(bonzaiModels(four)?.map((model) => model.id)).toEqual(["bonzai-executor", "bonzai-analyst", "bonzai-explorer", "litellm/bonzai-architect"]);
    expect(bonzaiModels(four.slice(1))).toBeNull();
    expect(missingSteps(four.slice(2))).toEqual([0, 3]);
    expect(missingSteps(four)).toEqual([]);
  });

  it("calls the four Auto · Executor and so on, everywhere", () => {
    expect(modelDisplayName("bonzai-executor", "bonzai-executor")).toBe("Auto · Executor");
    expect(modelDisplayName("litellm/bonzai-architect", "x")).toBe("Auto · Architect");
    expect(modelDisplayName("big", "Big")).toBe("Big");
  });

  it("a new session starts on the project's default, else Auto · Executor, else the build's default", () => {
    const project = (defaultModel: { id: string; effort: "high" | null } | null) => ({ key: key(allIds), defaultModel });
    expect(startModel(withFour, project(null))).toEqual({ id: "bonzai-executor", effort: null });
    expect(startModel(withFour, project({ id: "big", effort: "high" }))).toEqual({ id: "big", effort: "high" });
    // A default its key no longer offers gives way to Auto.
    expect(startModel(withFour, project({ id: "gone", effort: null }))).toEqual({ id: "bonzai-executor", effort: null });
    expect(startModel(status, { key: key(["glm-5", "big"]), defaultModel: null })).toEqual({ id: "big", effort: "medium" });
    expect(startModel(status, { key: key(["glm-5"]), defaultModel: null })).toEqual({ id: "glm-5", effort: null });
    expect(startModel(status, { key: key([]), defaultModel: null })).toBeNull();
    // A new project: Auto · Executor when the keys offer the four.
    expect(startModel(withFour, null)).toEqual(autoChoice(withFour.models));
  });

  it("offers Auto's models only together: with one missing, a default on one of them gives way too", () => {
    const partial: AppStatus = { ...status, models: [...status.models, ...four.slice(1)] };
    expect(choosableModels(partial.models).map((model) => model.id)).toEqual(["big", "glm-5", "gpt-6-luna"]);
    expect(choosableModels(withFour.models)).toHaveLength(7);
    expect(startModel(partial, { key: key(partial.models.map((model) => model.id)), defaultModel: { id: "bonzai-executor", effort: null } })).toEqual({ id: "big", effort: "medium" });
  });
});

describe("the effort dial", () => {
  it("has a stop per level, none for fewer than two, and none for Auto's four", () => {
    expect(dialLevels(big)).toEqual(["none", "low", "medium", "high", "max"]);
    expect(dialLevels({ id: "one", name: "one", efforts: ["high"] })).toEqual([]);
    expect(dialLevels({ id: "bonzai-analyst", name: "x", efforts: ["low", "high"] })).toEqual([]);
  });

  it("starts at Medium, else the middle stop, the faster of two", () => {
    expect(startEffort(big)).toBe("medium");
    expect(startEffort({ id: "a", name: "a", efforts: ["low", "high", "max"] })).toBe("high");
    expect(startEffort({ id: "b", name: "b", efforts: ["low", "high"] })).toBe("low");
    expect(startEffort({ id: "c", name: "c", efforts: [] })).toBeNull();
    expect(choiceOf(big)).toEqual({ id: "big", effort: "medium" });
  });

  it("a stored level the model no longer has falls back to the start; a model gone drops the choice", () => {
    expect(fitChoice(status.models, { id: "big", effort: "max" })).toEqual({ id: "big", effort: "max" });
    expect(fitChoice(status.models, { id: "big", effort: "xhigh" })).toEqual({ id: "big", effort: "medium" });
    expect(fitChoice(status.models, { id: "big", effort: null })).toEqual({ id: "big", effort: "medium" });
    expect(fitChoice(status.models, { id: "glm-5", effort: "high" })).toEqual({ id: "glm-5", effort: null });
    expect(fitChoice(status.models, { id: "gone", effort: null })).toBeNull();
  });
});

describe("the one move to Auto · Executor", () => {
  it("knows the default the app used to give a new project", () => {
    // The preferred models without the four: the build's default among them, else the first.
    expect(formerAutomaticModel({ ...withFour, defaultModel: "gpt-6-luna" })).toBe("gpt-6-luna");
    expect(formerAutomaticModel(withFour)).toBe("glm-5");
    // No preferred list: Auto on Explorer was the pick.
    expect(formerAutomaticModel({ ...withFour, preferredModels: [] })).toBe("bonzai-explorer");
    expect(formerAutomaticModel({ ...status, preferredModels: [] })).toBe("big");
  });
});
