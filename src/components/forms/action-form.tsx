"use client";

import { createContext, startTransition, use, useActionState, useEffect, useRef, type ComponentProps, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import type { ActionResult } from "@/server/actions/kit";
import { Alert, Button } from "@/components/ui";
import { cn } from "@/lib/utils";

type FormAction = (prev: ActionResult<unknown> | null, formData: FormData) => Promise<ActionResult<unknown>>;

type FormState = { state: ActionResult<unknown> | null; pending: boolean };
const FormContext = createContext<FormState>({ state: null, pending: false });

/**
 * Wraps a server action created with `createFormAction`. Submits via onSubmit
 * (not the form `action` prop) so React doesn't reset the inputs when there are
 * validation errors. Exposes state to <FormMessage>, <FieldError> and <SubmitButton>.
 *
 * Feedback: success messages and non-field errors appear as toasts; validation
 * errors stay inline next to the fields (and in <FormMessage>).
 */
export function ActionForm<T = unknown>({
  action,
  children,
  className,
  resetOnSuccess = false,
  hideMessage = false,
  silent = false,
  onSuccess,
  ...rest
}: Omit<ComponentProps<"form">, "action" | "onSubmit"> & {
  action: (prev: never, formData: FormData) => Promise<ActionResult<T>>;
  resetOnSuccess?: boolean;
  /** Set when rendering <FormMessage /> manually somewhere else in the form. */
  hideMessage?: boolean;
  /** Suppress the success toast (the caller gives its own feedback in onSuccess). Errors still toast. */
  silent?: boolean;
  onSuccess?: (data: T) => void;
}) {
  const [state, dispatch, pending] = useActionState(action as unknown as FormAction, null);
  const formRef = useRef<HTMLFormElement>(null);
  const handled = useRef<ActionResult<unknown> | null>(null);
  const onSuccessRef = useRef(onSuccess);
  useEffect(() => {
    onSuccessRef.current = onSuccess;
  });

  useEffect(() => {
    // Each submission produces a new state object; react to it exactly once.
    if (!state || handled.current === state) return;
    handled.current = state;
    if (state.ok) {
      if (resetOnSuccess) formRef.current?.reset();
      if (!silent && state.message) toast.success(state.message);
      onSuccessRef.current?.(state.data as T);
    } else if (!hasFieldErrors(state)) {
      toast.error(state.error);
    }
  }, [state, resetOnSuccess, silent]);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLElement | null;
    const fd = new FormData(e.currentTarget, submitter);
    startTransition(() => dispatch(fd));
  }

  return (
    <FormContext value={{ state, pending }}>
      <form ref={formRef} onSubmit={onSubmit} className={className} noValidate {...rest}>
        {!hideMessage && <FormMessage />}
        {children}
      </form>
    </FormContext>
  );
}

export function useFormState() {
  return use(FormContext);
}

function hasFieldErrors(state: ActionResult<unknown>): boolean {
  return !state.ok && Boolean(state.fieldErrors && Object.keys(state.fieldErrors).length);
}

/** Inline summary for validation errors (other feedback is shown as toasts). */
export function FormMessage({ className }: { className?: string }) {
  const { state } = useFormState();
  if (!state || state.ok || !hasFieldErrors(state)) return null;
  return (
    <Alert tone="danger" className={cn("mb-4", className)}>
      {state.error}
    </Alert>
  );
}

export function FieldError({ name, id }: { name: string; id?: string }) {
  const { state } = useFormState();
  const errors = state && !state.ok ? state.fieldErrors?.[name] : undefined;
  if (!errors?.length) return null;
  return (
    <p id={`${id ?? name}-error`} className="mt-1 text-xs text-danger" role="alert">
      {errors[0]}
    </p>
  );
}

/**
 * Field wrapper: label + control + hint + error. `id` must match the control's
 * id (defaults to `name`); pass it when the same field name appears twice on a page.
 */
export function Field({
  label,
  name,
  id,
  hint,
  children,
  className,
}: {
  label: ReactNode;
  name: string;
  id?: string;
  hint?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const controlId = id ?? name;
  return (
    <div className={className}>
      <label htmlFor={controlId} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      {children}
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
      <FieldError name={name} id={controlId} />
    </div>
  );
}

export function SubmitButton({
  children,
  pendingText,
  disabled,
  ...props
}: ComponentProps<typeof Button> & { pendingText?: string }) {
  const { pending } = useFormState();
  return (
    <Button type="submit" {...props} disabled={pending || disabled} aria-busy={pending}>
      {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
      {pending && pendingText ? pendingText : children}
    </Button>
  );
}
