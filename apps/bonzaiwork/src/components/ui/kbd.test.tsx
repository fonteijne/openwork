// @vitest-environment happy-dom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { Kbd, KbdRow } from "./misc";

Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true);

let host: HTMLElement;
let root: Root;

beforeEach(() => {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

function classesOf(selector: string): string[] {
  return host.querySelector<HTMLElement>(selector)?.className.split(" ") ?? [];
}

describe("keyboard hints on touch screens", () => {
  it("drops a keycap on a coarse pointer, since phones have no esc or number keys", () => {
    act(() => root.render(<Kbd>esc</Kbd>));
    expect(classesOf("kbd")).toEqual(expect.arrayContaining(["inline-flex", "pointer-coarse:hidden"]));
  });

  it("keeps the touch rule when a caller only restyles the keycap", () => {
    act(() => root.render(<Kbd className="text-muted-foreground">1</Kbd>));
    expect(classesOf("kbd")).toEqual(expect.arrayContaining(["text-muted-foreground", "pointer-coarse:hidden"]));
  });

  it("lets a reference table opt back in on touch screens", () => {
    act(() => root.render(<Kbd className="pointer-coarse:inline-flex">⌘K</Kbd>));
    const classes = classesOf("kbd");
    expect(classes).toContain("pointer-coarse:inline-flex");
    expect(classes).not.toContain("pointer-coarse:hidden");
  });

  it("hides a whole hint row on touch, so no label is left without its key", () => {
    act(() => root.render(<KbdRow hints={[{ keys: "⏎", label: "bijsturen" }]} />));
    expect(classesOf("span")).toContain("pointer-coarse:hidden");
  });
});
