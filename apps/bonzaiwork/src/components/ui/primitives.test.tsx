// @vitest-environment happy-dom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { cn } from "~/lib/cn";

import { initials } from "./avatar";
import { ChoicePills } from "./choice-pills";
import { MetaLine } from "./misc";
import { Switch } from "./switch";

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

describe("cn and the UI v2 tokens", () => {
  it("keeps the custom radius and the display sizes", () => {
    expect(cn("rounded-t-dialog sm:rounded-dialog", "px-6")).toBe("rounded-t-dialog sm:rounded-dialog px-6");
    expect(cn("text-sm", "text-4xl", "text-foreground")).toBe("text-4xl text-foreground");
    expect(cn("bg-background", "bg-stone-3")).toBe("bg-stone-3");
    expect(cn("bg-background px-3.5 text-sm", "bg-surface-soft px-4 text-base")).toBe("bg-surface-soft px-4 text-base");
  });
});

describe("MetaLine", () => {
  it("joins the parts that are there", () => {
    act(() => root.render(<MetaLine parts={["Concept", null, "", false, "Markdown"]} />));
    expect(host.textContent).toBe("Concept · , Markdown");
    expect(host.querySelector("[aria-hidden='true']")?.textContent).toBe(" · ");
  });

  it("renders nothing without parts", () => {
    act(() => root.render(<MetaLine parts={[null, undefined]} />));
    expect(host.innerHTML).toBe("");
  });
});

describe("initials", () => {
  it("skips Dutch particles and reads e-mail addresses", () => {
    expect(initials("Voorbeeld de Persoon")).toBe("VP");
    expect(initials("Voorbeeld van der Naam")).toBe("VN");
    expect(initials("De Persoon")).toBe("DP");
    expect(initials("collega")).toBe("C");
    expect(initials("voor.beeld@example.nl")).toBe("VB");
    expect(initials("  ")).toBe("?");
  });
});

describe("ChoicePills", () => {
  it("is a radio group with a locked option that says why", () => {
    const onValueChange = vi.fn();
    act(() =>
      root.render(
        <ChoicePills<"private" | "team">
          value="private"
          onValueChange={onValueChange}
          label="Zichtbaarheid"
          items={[
            { value: "private", label: "Alleen jij" },
            { value: "team", label: "Delen met team", lockedReason: "Delen kan nog niet in deze versie." },
          ]}
        />,
      ),
    );
    expect(host.querySelector("[role='radiogroup']")?.getAttribute("aria-label")).toBe("Zichtbaarheid");
    const radios = Array.from(host.querySelectorAll<HTMLElement>("[role='radio']"));
    expect(radios.map((radio) => radio.getAttribute("aria-checked"))).toEqual(["true", "false"]);
    const team = radios[1];
    expect(team?.hasAttribute("data-disabled")).toBe(true);
    const reason = team?.getAttribute("aria-describedby");
    expect(reason ? document.getElementById(reason)?.textContent : null).toBe("Delen kan nog niet in deze versie.");
    act(() => team?.click());
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("reports a choice", () => {
    const onValueChange = vi.fn();
    act(() =>
      root.render(
        <ChoicePills<"a" | "b">
          value="a"
          onValueChange={onValueChange}
          label="Keuze"
          items={[
            { value: "a", label: "A" },
            { value: "b", label: "B" },
          ]}
        />,
      ),
    );
    act(() => host.querySelectorAll<HTMLElement>("[role='radio']")[1]?.click());
    expect(onValueChange).toHaveBeenCalledWith("b");
  });
});

describe("Switch", () => {
  it("keeps the 32x20 track but grows its hit area to 44x44 on touch screens", () => {
    const onCheckedChange = vi.fn();
    act(() => root.render(<Switch checked={false} onCheckedChange={onCheckedChange} label="Gearchiveerd tonen" />));
    const control = host.querySelector<HTMLElement>("[role='switch']");
    expect(control?.getAttribute("aria-label")).toBe("Gearchiveerd tonen");
    const classes = control?.className.split(" ") ?? [];
    expect(classes).toEqual(expect.arrayContaining(["h-5", "w-8", "relative", "after:absolute", "pointer-coarse:after:-inset-x-1.5", "pointer-coarse:after:-inset-y-3"]));
    act(() => control?.click());
    expect(onCheckedChange).toHaveBeenCalledWith(true);
  });
});
