import { FormEvent, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AuthLayout } from "../components/auth/AuthLayout";
import { fieldDescribedBy, FieldError, FormErrorSummary } from "../components/auth/AuthFormErrors";
import { AuthPasswordField } from "../components/auth/AuthPasswordField";
import { useAuth } from "../context/AuthContext";
import { e164Error } from "../lib/validation";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type FieldKey = "tenantName" | "name" | "email" | "phone" | "useCase" | "password" | "confirm";

const FIELD_LABEL: Record<FieldKey, string> = {
  tenantName: "Business name",
  name: "Your name",
  email: "Email",
  phone: "Phone",
  useCase: "Use case",
  password: "Password",
  confirm: "Confirm password",
};

export function SignupPage() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const summaryRef = useRef<HTMLDivElement>(null);

  const [tenantName, setTenantName] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [useCase, setUseCase] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<FieldKey, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function validate(): Partial<Record<FieldKey, string>> {
    const errors: Partial<Record<FieldKey, string>> = {};
    if (tenantName.trim().length < 2) errors.tenantName = "Enter your business name.";
    if (name.trim().length < 2) errors.name = "Enter your full name.";
    if (!EMAIL.test(email.trim())) errors.email = "Enter a valid email address.";
    const phoneErr = e164Error(phone);
    if (phoneErr) errors.phone = phoneErr;
    if (useCase.trim().length < 12) errors.useCase = "Describe the calling use case in a short sentence.";
    if (password.length < 8) errors.password = "Password must be at least 8 characters.";
    if (password !== confirm) errors.confirm = "Passwords do not match.";
    return errors;
  }

  function focusSummary() {
    window.requestAnimationFrame(() => summaryRef.current?.focus());
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      focusSummary();
      return;
    }

    setSubmitting(true);
    try {
      const registeredEmail = email.trim();
      await signup({ tenantName, name, email: registeredEmail, phone, password, useCase });
      navigate("/login", {
        replace: true,
        state: { registered: true, email: registeredEmail },
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to create the account.";
      setFormError(message);
      setFieldErrors({});
      focusSummary();
    } finally {
      setSubmitting(false);
    }
  }

  const hasFieldErrors = Object.keys(fieldErrors).length > 0;

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Set up your business and start building AI calling agents."
      footer={
        <p>
          Already have an account?{" "}
          <Link to="/login" className="auth-link">
            Sign in
          </Link>
        </p>
      }
    >
      <form className="space-y-3.5" onSubmit={onSubmit} noValidate>
        {hasFieldErrors ? (
          <FormErrorSummary ref={summaryRef}>
            <ul className="list-inside list-disc space-y-0.5">
              {(Object.keys(fieldErrors) as FieldKey[]).map((key) => (
                <li key={key}>
                  <a href={`#signup-${key}`} className="underline-offset-2 hover:underline">
                    {FIELD_LABEL[key]}: {fieldErrors[key]}
                  </a>
                </li>
              ))}
            </ul>
          </FormErrorSummary>
        ) : null}

        {formError ? (
          <FormErrorSummary ref={summaryRef} title="Sign up failed">
            <p>{formError}</p>
          </FormErrorSummary>
        ) : null}

        <label className="block">
          <span className="mb-1 block text-sm font-medium text-[#1f2933]">Business name</span>
          <input
            id="signup-tenantName"
            required
            value={tenantName}
            onChange={(e) => setTenantName(e.target.value)}
            className="auth-input"
            placeholder="Your company name"
            aria-invalid={fieldErrors.tenantName ? true : undefined}
            aria-describedby={fieldDescribedBy(fieldErrors.tenantName ? "signup-tenantName-error" : undefined)}
          />
          {fieldErrors.tenantName ? <FieldError id="signup-tenantName-error" message={fieldErrors.tenantName} /> : null}
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-medium text-[#1f2933]">Your name</span>
          <input
            id="signup-name"
            required
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="auth-input"
            placeholder="Priya Shah"
            aria-invalid={fieldErrors.name ? true : undefined}
            aria-describedby={fieldDescribedBy(fieldErrors.name ? "signup-name-error" : undefined)}
          />
          {fieldErrors.name ? <FieldError id="signup-name-error" message={fieldErrors.name} /> : null}
        </label>
        <div className="grid gap-3.5 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-[#1f2933]">Email</span>
            <input
              id="signup-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="auth-input"
              placeholder="you@company.com"
              aria-invalid={fieldErrors.email ? true : undefined}
              aria-describedby={fieldDescribedBy(fieldErrors.email ? "signup-email-error" : undefined)}
            />
            {fieldErrors.email ? <FieldError id="signup-email-error" message={fieldErrors.email} /> : null}
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-[#1f2933]">Phone</span>
            <input
              id="signup-phone"
              required
              autoComplete="tel"
              inputMode="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="auth-input"
              placeholder="+919876543210"
              aria-invalid={fieldErrors.phone ? true : undefined}
              aria-describedby={fieldDescribedBy(fieldErrors.phone ? "signup-phone-error" : undefined)}
            />
            {fieldErrors.phone ? <FieldError id="signup-phone-error" message={fieldErrors.phone} /> : null}
          </label>
        </div>
        <label className="block">
          <span className="mb-1 block text-sm font-medium text-[#1f2933]">Use case</span>
          <textarea
            id="signup-useCase"
            required
            rows={3}
            value={useCase}
            onChange={(e) => setUseCase(e.target.value)}
            className="auth-input resize-none"
            placeholder="We confirm food orders and share delivery updates."
            aria-invalid={fieldErrors.useCase ? true : undefined}
            aria-describedby={fieldDescribedBy(fieldErrors.useCase ? "signup-useCase-error" : undefined)}
          />
          {fieldErrors.useCase ? <FieldError id="signup-useCase-error" message={fieldErrors.useCase} /> : null}
        </label>
        <div className="grid gap-3.5 sm:grid-cols-2">
          <AuthPasswordField
            id="signup-password"
            label="Password"
            required
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 8 characters"
            errorMessage={fieldErrors.password}
          />
          <AuthPasswordField
            id="signup-confirm"
            label="Confirm"
            required
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder="Repeat password"
            errorMessage={fieldErrors.confirm}
          />
        </div>

        <button type="submit" className="auth-button" disabled={submitting}>
          {submitting ? "Creating account…" : "Create account"}
        </button>
      </form>
    </AuthLayout>
  );
}