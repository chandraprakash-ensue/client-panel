import { Eye, EyeOff } from "lucide-react";
import { useId, useState, type ComponentProps } from "react";
import { cn } from "../../lib/utils";
import { FieldError, fieldDescribedBy } from "./AuthFormErrors";

type AuthPasswordFieldProps = Omit<ComponentProps<"input">, "type"> & {
  label: string;
  errorMessage?: string;
};

export function AuthPasswordField({
  label,
  className,
  id,
  errorMessage,
  "aria-describedby": describedBy,
  ...inputProps
}: AuthPasswordFieldProps) {
  const fallbackId = useId();
  const fieldId = id ?? fallbackId;
  const errorId = errorMessage ? `${fieldId}-error` : undefined;
  const [visible, setVisible] = useState(false);

  return (
    <div className="block">
      <label className="block" htmlFor={fieldId}>
        <span className="mb-1 block text-sm font-medium text-[#1f2933]">{label}</span>
        <div className="relative">
          <input
            id={fieldId}
            type={visible ? "text" : "password"}
            className={cn("auth-input auth-input--password", className)}
            aria-invalid={errorMessage ? true : undefined}
            aria-describedby={fieldDescribedBy(errorId, describedBy)}
            {...inputProps}
          />
          <button
            type="button"
            className="auth-password-toggle"
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? "Hide password" : "Show password"}
            aria-pressed={visible}
          >
            {visible ? <EyeOff size={18} aria-hidden /> : <Eye size={18} aria-hidden />}
          </button>
        </div>
      </label>
      {errorMessage && errorId ? <FieldError id={errorId} message={errorMessage} /> : null}
    </div>
  );
}