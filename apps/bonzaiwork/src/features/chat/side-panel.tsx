import { useEffect, useRef, useState } from "react";
import { FileText, Globe, X } from "lucide-react";
import { create } from "zustand";

import { copy } from "~/copy";
import { cn } from "~/lib/cn";
import { readLocalJson, writeLocalJson } from "~/lib/storage";

const text = copy.ui2.session.document;

type PanelTabsState = {
  /** The documents open in the panel, per session (or per project page), in the order they were opened. */
  byKey: Record<string, readonly string[]>;
  ensure(key: string, path: string): void;
  remove(key: string, path: string): void;
};

const usePanelStore = create<PanelTabsState>((set) => ({
  byKey: {},
  ensure: (key, path) =>
    set((state) => {
      const tabs = state.byKey[key] ?? [];
      return tabs.includes(path) ? state : { byKey: { ...state.byKey, [key]: [...tabs, path] } };
    }),
  remove: (key, path) => set((state) => ({ byKey: { ...state.byKey, [key]: (state.byKey[key] ?? []).filter((tab) => tab !== path) } })),
}));

const NONE: readonly string[] = [];

/**
 * The panel's tabs for this session (design-system/components/PanelTab): every document opened here stays a tab
 * until it is closed. The open one comes from the address (`?bestand=`), so a link still opens it.
 */
export function usePanelTabs(key: string, open: string): { tabs: readonly string[]; close: (path: string) => string | null } {
  const stored = usePanelStore((state) => state.byKey[key] ?? NONE);
  useEffect(() => usePanelStore.getState().ensure(key, open), [key, open]);
  const tabs = stored.includes(open) ? stored : [...stored, open];
  /** Closes a tab; returns the tab to show next when it was the open one, or null when none is left. */
  const close = (path: string) => {
    const index = tabs.indexOf(path);
    usePanelStore.getState().remove(key, path);
    if (path !== open) return open;
    return tabs[index + 1] ?? tabs[index - 1] ?? null;
  };
  return { tabs, close };
}

/** A 30px tab in the panel's tab bar: the document's title, and × on the open tab, on hover and on focus. */
export function PanelTab(props: { title: string; selected: boolean; onSelect: () => void; onClose: () => void; /** A Browser tab (a web page) instead of a document. */ browser?: boolean }) {
  const Icon = props.browser ? Globe : FileText;
  return (
    <div
      className={cn(
        "group/ptab flex h-[30px] min-w-24 max-w-[220px] shrink-0 items-center rounded-row border pe-0.5 transition-[background-color,color,border-color,box-shadow] duration-150",
        props.selected ? "border-line bg-active-nav text-ink shadow-active-nav" : "border-transparent text-ink-muted hover:bg-canvas/55 hover:text-ink",
      )}
    >
      <button
        type="button"
        role="tab"
        aria-selected={props.selected}
        onClick={props.onSelect}
        title={props.title}
        className="flex h-full min-w-0 flex-1 items-center gap-1.5 rounded-row ps-[9px] pe-[3px] text-label focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Icon aria-hidden="true" className={cn("size-3.5 shrink-0", props.selected && "text-accent")} />
        <span className="min-w-0 truncate">{props.title}</span>
      </button>
      <button
        type="button"
        onClick={props.onClose}
        aria-label={text.closeTab(props.title)}
        className={cn(
          "flex size-6 shrink-0 items-center justify-center rounded-[5px] text-ink-muted opacity-0 transition-opacity duration-100 hover:bg-ink/8 hover:text-ink focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring group-hover/ptab:opacity-100 pointer-coarse:opacity-100",
          props.selected && "opacity-100",
        )}
      >
        <X className="size-3" />
      </button>
    </div>
  );
}

const WIDTH_KEY = "bonzaiwork.panel-width.v1";
/** The narrowest the panel gets, and the narrowest the chat beside it keeps. */
export const PANEL_MIN_PX = 380;
export const CHAT_MIN_PX = 448;

/** The panel's width on this computer: dragged by the resizer, a default from the window's width (prototype tiers). */
export function usePanelWidth(): [number, (width: number) => void, () => void] {
  const fallback = () => Math.round(Math.min(560, Math.max(PANEL_MIN_PX, window.innerWidth * 0.36)));
  const [width, setWidth] = useState(() => {
    const stored = readLocalJson(WIDTH_KEY);
    return typeof stored === "number" && stored >= PANEL_MIN_PX ? stored : fallback();
  });
  const save = (next: number) => {
    setWidth(next);
    writeLocalJson(WIDTH_KEY, next);
  };
  const reset = () => {
    setWidth(fallback());
    writeLocalJson(WIDTH_KEY, null);
  };
  return [width, save, reset];
}

/**
 * The handle between the chat and the panel (prototype `.sp-resizer`): drag to resize, double-click for the
 * default width, ← and → in steps of 16px. A thin line shows on hover and while dragging.
 */
export function PanelResizer(props: { width: number; max: number; onWidth: (width: number) => void; onReset: () => void }) {
  const [dragging, setDragging] = useState(false);
  const start = useRef<{ x: number; width: number } | null>(null);
  const clamp = (value: number) => Math.round(Math.min(props.max, Math.max(PANEL_MIN_PX, value)));
  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={text.resize}
      aria-valuenow={props.width}
      aria-valuemin={PANEL_MIN_PX}
      aria-valuemax={props.max}
      tabIndex={0}
      title={text.resizeHint}
      data-dragging={dragging ? "" : undefined}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        start.current = { x: event.clientX, width: props.width };
        setDragging(true);
      }}
      onPointerMove={(event) => {
        if (!start.current) return;
        // The panel is on the right: dragging left makes it wider.
        props.onWidth(clamp(start.current.width + start.current.x - event.clientX));
      }}
      onPointerUp={() => {
        start.current = null;
        setDragging(false);
      }}
      onDoubleClick={props.onReset}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") props.onWidth(clamp(props.width + 16));
        else if (event.key === "ArrowRight") props.onWidth(clamp(props.width - 16));
        else return;
        event.preventDefault();
      }}
      className="group/rs relative z-20 -mx-[5px] my-3 flex w-2.5 shrink-0 cursor-col-resize touch-none items-center justify-center outline-none select-none"
    >
      <span className="h-9 w-[3px] rounded-full bg-transparent transition-[background-color,height] duration-150 group-hover/rs:h-[52px] group-hover/rs:bg-ink/22 group-focus-visible/rs:h-[52px] group-focus-visible/rs:bg-accent group-data-[dragging]/rs:h-[76px] group-data-[dragging]/rs:bg-accent" />
    </div>
  );
}
