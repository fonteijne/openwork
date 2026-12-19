// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { canGoBack, canGoForward, goBack, navigate, resetRouteHistoryForTests, watchRouteHistory } from "./router";

/** Sets the hash as a click on a link would, then lets the route stack hear it. */
const push = (hash: string) => {
  window.history.pushState(null, "", hash);
  window.dispatchEvent(new HashChangeEvent("hashchange"));
};

describe("route stack (⌘[ / ⌘])", () => {
  let stop: () => void = () => undefined;
  beforeEach(() => {
    resetRouteHistoryForTests();
    window.history.replaceState(null, "", "#/a");
    stop = watchRouteHistory();
  });
  afterEach(() => stop());

  it("lets a replace take the place of the current page instead of adding one", () => {
    push("#/b");
    navigate({ name: "projects" }, { replace: true });
    expect(window.location.hash).toBe("#/projecten");
    expect(canGoForward()).toBe(false);
    expect(canGoBack()).toBe(true);
    goBack();
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    expect(window.location.hash).toBe("#/a");
    expect(canGoBack()).toBe(false);
  });

  it("never brings back a page that was replaced (a deleted session)", () => {
    push("#/p/x/c/c-gone");
    navigate({ name: "project", projectId: "x", chatId: null }, { replace: true });
    expect(canGoBack()).toBe(true);
    expect(canGoForward()).toBe(false);
    goBack();
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    expect(window.location.hash).toBe("#/a");
    expect(canGoBack()).toBe(false);
    expect(canGoForward()).toBe(true);
  });

  it("still adds a step for an ordinary navigation", () => {
    push("#/b");
    push("#/c");
    expect(canGoBack()).toBe(true);
    expect(canGoForward()).toBe(false);
  });
});
