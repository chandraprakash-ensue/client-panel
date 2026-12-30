import { forwardRef, type ReactNode } from "react";

type FormErrorSummaryProps = {
  id?: string;
  title?: string;
  children: ReactNode;
};

export const FormErrorSummary = forwardRef<HTMLDivElement, FormErrorSummaryProps>(function FormErrorSummary(
  { id = "form-error-summary", title = "There is a problem", children },
  ref,
) {
  return (
    <div
      ref={ref}
      id={id}
      role="alert"
      tabIndex={-1}
      className="auth-alert outline-none"
      aria-labelledby={`${id}-title`}
    >
      <p id={`${id}-title`} className="font-semibold">
        {title}
      </p>
      <div className="mt-1.5 text-sm font-normal">{children}</div>
    </div>
  );
});

export function FieldError({ id, message }: { id: string; message: string }) {
  return (
    <p id={id} className="mt-1 text-sm text-[#8d2935]" role="alert">
      {message}
    </p>
  );
}

export function fieldDescribedBy(errorId: string | undefined, hintId?: string) {
  return [hintId, errorId].filter(Boolean).join(" ") || undefined;
}