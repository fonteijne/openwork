import { useId } from "react";
import { Autocomplete } from "@base-ui/react/autocomplete";
import { Building2 } from "lucide-react";

import { useClients } from "~/backend/queries";
import { CONTROL_LG } from "~/components/ui/field";
import { copy } from "~/copy";
import { cn } from "~/lib/cn";

const t = copy.ui2.global.newProject;

/**
 * "Klant (optioneel)" (sketch 05): a large field that suggests the clients other projects already
 * name (`useClients`), filtered while typing, and takes any new name too (free text). Base UI's
 * Autocomplete: the input keeps focus, ↑/↓ move through the suggestions, ⏎ takes one (P5, S7).
 */
export function ClientField(props: { value: string; onChange: (value: string) => void; disabled?: boolean }) {
  const clients = useClients();
  const id = useId();
  const known = clients.data ?? [];
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-base font-semibold text-foreground">
        {t.client}
        <span className="ms-1.5 font-normal text-subtle-foreground">({copy.common.optional})</span>
      </label>
      <Autocomplete.Root items={known} value={props.value} onValueChange={(value) => props.onChange(value)} openOnInputClick={known.length > 0} disabled={props.disabled}>
        <Autocomplete.Input
          id={id}
          placeholder={t.clientPlaceholder}
          maxLength={80}
          autoComplete="off"
          data-testid="project-client"
          className={cn(
            CONTROL_LG,
            "h-12 w-full rounded-lg text-foreground ring-1 ring-inset ring-input placeholder:text-subtle-foreground transition-[box-shadow] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 max-sm:text-[16px]",
          )}
        />
        <Autocomplete.Portal>
          <Autocomplete.Positioner className="z-50 outline-none" sideOffset={6} collisionPadding={8}>
            <Autocomplete.Popup
              aria-label={t.clientsLabel}
              className="max-h-[min(var(--available-height),16rem)] w-[var(--anchor-width)] max-w-[var(--available-width)] overflow-y-auto rounded-2xl bg-popover p-1.5 text-popover-foreground shadow-popover outline-none transition-[opacity,transform] duration-120 data-[starting-style]:scale-[0.98] data-[starting-style]:opacity-0 data-[ending-style]:opacity-0 data-[ending-style]:duration-75 data-[empty]:hidden"
            >
              <Autocomplete.List>
                {(client: string) => (
                  <Autocomplete.Item
                    key={client}
                    value={client}
                    className="flex min-h-9 cursor-default select-none items-center gap-2.5 rounded-lg px-3 py-1.5 text-base text-foreground outline-none data-[highlighted]:bg-hover pointer-coarse:min-h-11"
                  >
                    <Building2 aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
                    <span className="truncate">{client}</span>
                  </Autocomplete.Item>
                )}
              </Autocomplete.List>
            </Autocomplete.Popup>
          </Autocomplete.Positioner>
        </Autocomplete.Portal>
      </Autocomplete.Root>
    </div>
  );
}
