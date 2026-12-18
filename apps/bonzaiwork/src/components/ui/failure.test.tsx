// @vitest-environment happy-dom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

import { copy } from "~/copy";

import { clearFailure, FailureNotice, reportFailure } from "./failure";

Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true);

function render() {
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  act(() => root.render(<FailureNotice />));
  return { host, unmount: () => act(() => root.unmount()) };
}

const notice = (host: HTMLElement) => host.querySelector<HTMLElement>('[data-testid="failure-notice"]');
const button = (host: HTMLElement, label: string) => [...host.querySelectorAll<HTMLButtonElement>("button")].find((entry) => (entry.textContent ?? entry.getAttribute("aria-label")) === label || entry.getAttribute("aria-label") === label);

afterEach(() => {
  act(() => clearFailure());
  vi.useRealTimers();
  document.body.innerHTML = "";
});

describe("a failure without a place of its own (T2; a toast only confirms)", () => {
  it("stands as an alert with its fix, which runs and clears it", () => {
    const { host, unmount } = render();
    const retry = vi.fn();
    act(() => reportFailure("Kon niet opslaan.", { action: { label: "Opnieuw", onClick: retry } }));
    expect(notice(host)?.getAttribute("role")).toBe("alert");
    expect(notice(host)?.textContent).toContain("Kon niet opslaan.");
    act(() => button(host, "Opnieuw")?.click());
    expect(retry).toHaveBeenCalledOnce();
    expect(notice(host)).toBeNull();
    unmount();
  });

  it("closes, and a newer one takes the place of the older", () => {
    const { host, unmount } = render();
    act(() => reportFailure("Eerste."));
    act(() => reportFailure("Tweede."));
    expect(host.querySelectorAll('[data-testid="failure-notice"]')).toHaveLength(1);
    expect(notice(host)?.textContent).toContain("Tweede.");
    act(() => button(host, copy.common.close)?.click());
    expect(notice(host)).toBeNull();
    unmount();
  });

  it("says something that cannot be done here as a status, not an alert (C5)", () => {
    const { host, unmount } = render();
    act(() => reportFailure("Vul eerst je naam in.", { blocked: true }));
    expect(notice(host)?.getAttribute("role")).toBe("status");
    unmount();
  });

  it("stays when the page changes right after it was said, and goes when it is older", () => {
    vi.useFakeTimers();
    const { host, unmount } = render();
    act(() => reportFailure("Onderweg gezegd."));
    act(() => clearFailure(2_000));
    expect(notice(host)).not.toBeNull();
    act(() => vi.advanceTimersByTime(2_500));
    act(() => clearFailure(2_000));
    expect(notice(host)).toBeNull();
    unmount();
  });
});
