import { useLayoutEffect, useRef, type MouseEvent } from "react";

import { useBackend } from "~/backend/context";
import { toast } from "~/components/ui/toast";
import { copy } from "~/copy";
import { cn } from "~/lib/cn";
import { errorText } from "~/lib/errors";
import { EXTERNAL_HREF_ATTR, externalLinkHref } from "~/lib/markdown";

/**
 * Sanitized Markdown HTML (from renderMarkdown) with its links handled in the
 * app. `onLink` gets the first say (project files open in the side panel and
 * it returns true); web and mail links then open in the person's browser.
 *
 * Web links (`data-external-href`, set by renderMarkdown) never reach the desktop
 * shell: it takes over every click on an `<a href="https://…">` and hands the page
 * to OpenWork's built-in browser pane, which BonzaiWork does not have, so the click
 * would do nothing. They open in the person's own browser instead.
 */
/** Lucide's copy and check icons, for the button the code blocks get after rendering (the HTML may not carry buttons). */
const COPY_ICON = '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>';
const CHECK_ICON = '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>';

/**
 * Every code block gets an icon-only copy button at its top right (design-system/components/CodeCard). The sanitized
 * HTML may not carry buttons, so they are added after it renders, and again whenever it changes.
 */
function useCodeCopyButtons(root: React.RefObject<HTMLDivElement | null>, html: string, enabled: boolean) {
  useLayoutEffect(() => {
    const element = root.current;
    if (!element || !enabled) return;
    for (const pre of element.querySelectorAll("pre")) {
      if (pre.parentElement?.classList.contains("bw-code")) continue;
      const frame = document.createElement("div");
      frame.className = "bw-code";
      pre.replaceWith(frame);
      frame.append(pre);
      const button = document.createElement("button");
      button.type = "button";
      button.className = "bw-code-copy";
      button.setAttribute("aria-label", copy.chat.turn.copy);
      button.innerHTML = COPY_ICON;
      button.addEventListener("click", () => {
        void navigator.clipboard?.writeText(pre.innerText).then(() => {
          button.innerHTML = CHECK_ICON;
          button.setAttribute("aria-label", copy.chat.turn.copied);
          window.setTimeout(() => {
            button.innerHTML = COPY_ICON;
            button.setAttribute("aria-label", copy.chat.turn.copy);
          }, 1_500);
        });
      });
      frame.append(button);
    }
  }, [root, html, enabled]);
}

export function ProseHtml(props: { html: string; className?: string; onLink?: ((href: string | null) => boolean) | null; copyCode?: boolean }) {
  const backend = useBackend();
  const root = useRef<HTMLDivElement>(null);
  useCodeCopyButtons(root, props.html, props.copyCode ?? true);

  const open = (event: MouseEvent<HTMLDivElement>) => {
    // Left and middle button only; the right button keeps its context menu.
    if (event.defaultPrevented || (event.button !== 0 && event.button !== 1)) return;
    if (!(event.target instanceof Element)) return;
    const link = event.target.closest("a[href]");
    if (!link || !event.currentTarget.contains(link)) return;
    const web = link.getAttribute(EXTERNAL_HREF_ATTR);
    if (web) {
      event.preventDefault();
      backend.desktop.openUrl(web).catch((failure: unknown) => toast(errorText(failure), { tone: "error" }));
      return;
    }
    const href = link.getAttribute("href");
    if (props.onLink?.(href)) {
      event.preventDefault();
      return;
    }
    const url = externalLinkHref(href);
    if (!url) return;
    event.preventDefault();
    backend.desktop.openUrl(url).catch((failure: unknown) => toast(errorText(failure), { tone: "error" }));
  };

  return (
    <div
      ref={root}
      className={cn("bw-prose", props.className)}
      onClick={open}
      onAuxClick={open}
      // Sanitized by renderMarkdown (DOMPurify): model and file content is untrusted.
      dangerouslySetInnerHTML={{ __html: props.html }}
    />
  );
}
