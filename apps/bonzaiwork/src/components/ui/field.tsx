import { forwardRef, useId, useImperativeHandle, useRef, useState, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from "react";
import { Eye, EyeOff } from "lucide-react";

import { copy } from "~/copy";
import { cn } from "~/lib/cn";

const CONTROL =
  "w-full bg-background px-3.5 text-sm text-foreground ring-1 ring-inset ring-input placeholder:text-subtle-foreground transition-[box-shadow] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 aria-invalid:ring-red-9 max-sm:text-[16px]";

/**
 * `md` (default): the compact pill field. `lg` (UI v2 dialogs and forms): a tall soft field, 48px,
 * `rounded-lg` on the soft surface with an input ring, 14px text.
 */
export type ControlSize = "md" | "lg";

/** The large field's look; shared with composites (a client combobox) that render their own input. */
export const CONTROL_LG = "bg-surface-soft px-4 text-base";

export type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "size"> & { size?: ControlSize };
export type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & { size?: ControlSize };

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input({ className, size = "md", ...props }, ref) {
  return (
    <input
      ref={ref}
      className={cn(CONTROL, size === "lg" ? cn(CONTROL_LG, "h-12 rounded-lg pointer-coarse:h-12") : "h-8 rounded-full pointer-coarse:h-10", className)}
      {...props}
    />
  );
});

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea({ className, size = "md", ...props }, ref) {
  return (
    <textarea
      ref={ref}
      className={cn(CONTROL, "resize-y leading-relaxed", size === "lg" ? cn(CONTROL_LG, "min-h-24 rounded-lg py-3") : "min-h-20 rounded-2xl py-2.5", className)}
      {...props}
    />
  );
});

/** Label above, control, then an error or hint. One of hint or error, never both. */
export function Field(props: {
  label: ReactNode;
  hint?: ReactNode;
  error?: string | null;
  optional?: boolean;
  children: (id: string, describedBy: string | undefined) => ReactNode;
  className?: string;
  /** `lg` pairs with `Input size="lg"`: a 14px semibold label and a little more room. */
  size?: ControlSize;
}) {
  const id = useId();
  const messageId = `${id}-message`;
  const message = props.error ?? props.hint;
  return (
    <div className={cn("flex flex-col", props.size === "lg" ? "gap-2" : "gap-1.5", props.className)}>
      <label htmlFor={id} className={cn("text-foreground", props.size === "lg" ? "text-base font-semibold" : "text-sm font-medium")}>
        {props.label}
        {props.optional ? <span className="ms-1.5 font-normal text-subtle-foreground">({copy.common.optional})</span> : null}
      </label>
      {props.children(id, message ? messageId : undefined)}
      {message ? (
        <p id={messageId} className={cn(props.size === "lg" ? "text-sm" : "text-xs", props.error ? "text-destructive-foreground" : "text-muted-foreground")} role={props.error ? "alert" : undefined}>
          {message}
        </p>
      ) : null}
    </div>
  );
}

export type SecretInputHandle = {
  take(): string;
  /** Whether anything is typed; says nothing else about the value and leaves it in the field. */
  has(): boolean;
  focus(): void;
  clear(): void;
};

/**
 * A key field that never renders its value back into React state, so the key
 * can't leak through devtools, re-renders or error reports (OpenWork's
 * secret-input pattern). The value travels once, via take().
 */
export type SecretInputProps = {
  id: string;
  placeholder?: string;
  disabled?: boolean;
  autoFocus?: boolean;
  invalid?: boolean;
  describedBy?: string;
  testId?: string;
  /** `md` (default) the compact pill; `lg` the 48px soft field next to `Input size="lg"`. */
  size?: ControlSize;
  onPresenceChange?: (present: boolean) => void;
  /** Enter in the field; by default it submits the surrounding form. */
  onSubmit?: () => void;
};

export const SecretInput = forwardRef<SecretInputHandle, SecretInputProps>(
  function SecretInput(props, ref) {
    const lg = props.size === "lg";
    const input = useRef<HTMLInputElement>(null);
    const [visible, setVisible] = useState(false);
    useImperativeHandle(ref, () => ({
      take() {
        const value = input.current?.value ?? "";
        if (input.current) input.current.value = "";
        props.onPresenceChange?.(false);
        return value;
      },
      has() {
        return (input.current?.value.trim().length ?? 0) > 0;
      },
      focus() {
        input.current?.focus();
      },
      clear() {
        if (input.current) input.current.value = "";
        props.onPresenceChange?.(false);
      },
    }));
    return (
      <div className="relative">
        <input
          ref={input}
          id={props.id}
          type={visible ? "text" : "password"}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          placeholder={props.placeholder}
          disabled={props.disabled}
          autoFocus={props.autoFocus}
          aria-invalid={props.invalid || undefined}
          aria-describedby={props.describedBy}
          data-testid={props.testId}
          data-1p-ignore=""
          data-lpignore="true"
          className={cn(CONTROL, "font-mono", lg ? cn(CONTROL_LG, "h-12 rounded-lg pe-12") : "h-9 rounded-full pe-10 pointer-coarse:h-10")}
          onInput={(event) => props.onPresenceChange?.(event.currentTarget.value.trim().length > 0)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              // Without its own handler, Enter sends the form the field sits in (a disabled button is no obstacle).
              if (props.onSubmit) props.onSubmit();
              else event.currentTarget.form?.requestSubmit();
            }
          }}
        />
        <button
          type="button"
          className={cn(
            "absolute inset-y-0 end-0 flex items-center justify-center text-muted-foreground outline-none hover:text-foreground focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
            lg ? "w-12 rounded-e-lg" : "w-10 rounded-e-full",
          )}
          onClick={() => setVisible((value) => !value)}
          aria-label={visible ? copy.keys.hide : copy.keys.show}
          aria-pressed={visible}
        >
          {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>
    );
  },
);
