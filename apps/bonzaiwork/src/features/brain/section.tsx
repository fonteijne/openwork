import { createContext, useContext, type ReactNode } from "react";

import { Section } from "~/components/ui/misc";
import { cn } from "~/lib/cn";

/**
 * Where a brain section renders. In the settings (a project's Brein group, the app settings) it is
 * a settings group like its neighbours (`Section`, 14px heading). On the agent's own page (`#/brein`)
 * it is a page section like those on Voor jou, Taken and Sessies: a 20px heading over the rows.
 */
export const BrainPageSections = createContext(false);

export function BrainSection(props: { title: ReactNode; children: ReactNode; action?: ReactNode; id?: string; className?: string }) {
  const page = useContext(BrainPageSections);
  if (!page) return <Section {...props} />;
  return (
    <section id={props.id} className={cn("scroll-mt-6", props.className)}>
      <div className="mb-1 flex min-h-8 items-center justify-between gap-3">
        <h2 className="text-xl font-semibold text-foreground">{props.title}</h2>
        {props.action}
      </div>
      <div className="border-t border-border">{props.children}</div>
    </section>
  );
}
