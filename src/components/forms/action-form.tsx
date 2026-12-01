"use client";

import { createContext, startTransition, use, useActionState, useEffect, useRef, type ComponentProps, type FormEvent, type ReactNode } from "react";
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
 */
export function ActionForm({
  action,
  children,
  className,
  resetOnSuccess = false,
  hideMessage = false,
  ...rest
}: Omit<ComponentProps<"form">, "action" | "onSubmit"> & {
  action: (prev: never, formData: FormData) => Promise<ActionResult<unknown>>;
  resetOnSuccess?: boolean;
  /** Set when rendering <FormMessage /> manually somewhere else in the form. */
  hideMessage?: boolean;
}) {
  const [state, dispatch, pending] = useActionState(action as unknown as FormAction, null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.ok && resetOnSuccess) formRef.current?.reset();
  }, [state, resetOnSuccess]);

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

export function FormMessage({ className }: { className?: string }) {
  const { state } = useFormState();
  if (!state) return null;
  if (!state.ok) {
    return (
      <Alert tone="danger" className={cn("mb-4", className)}>
        {state.error}
      </Alert>
    );
  }
  if (state.message) {
    return (
      <Alert tone="success" className={cn("mb-4", className)}>
        {state.message}
      </Alert>
    );
  }
  return null;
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
      {pending && pendingText ? pendingText : children}
    </Button>
  );
}
