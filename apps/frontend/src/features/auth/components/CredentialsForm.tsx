"use client";

import { SignUpOptions } from "@pc-builder/shared/user";
import { useForm } from "@tanstack/react-form";
import Link from "next/link";
import { ChangeEvent, InputHTMLAttributes, useState, startTransition } from "react";
import { z } from "zod";

import { AuthMode, useLoginAction } from "@/features/auth/hooks/useLoginAction";
import { Button } from "@/ui/Button";
import { NotificationBar } from "@/ui/Feedback/NotificationBar";
import { Input } from "@/ui/Input";
import { mergeClass } from "@/ui/mergeClass";
import { loginHref, signUpHref } from "@/utils/redirect";

const Schemas = {
  login: z.object({
    username: z.string().min(8, "Username must be at least 8 characters long."),
    password: z.string().min(8, "Password must be at least 8 characters long."),
  }),
  signup: SignUpOptions,
};

const Texts = {
  login: {
    title: "Welcome Back",
    description: "Log in to customize your PC builds and view compatibility.",
    action: "Log in",
    pending: "Logging in...",
  },
  signup: {
    title: "Create an Account",
    description: "Keep your PC builds and share them with a link.",
    action: "Create account",
    pending: "Creating the account...",
  },
};

/** The form to sign in, or to create an account. */
export function CredentialsForm({
  mode,
  pathname = "/",
}: Readonly<{ mode: AuthMode; pathname?: string }>) {
  const [state, formAction, pending, error, setError] = useLoginAction(pathname, mode);
  const [showPassword, setShowPassword] = useState(false);
  const text = Texts[mode];
  const { shape } = Schemas[mode];

  const form = useForm({
    defaultValues: {
      username: state.username || "",
      password: state.password || "",
      confirm: "",
    },
    onSubmit: async ({ value }) => {
      const formData = new FormData();
      formData.append("username", value.username);
      formData.append("password", value.password);
      startTransition(() => {
        setError({});
        formAction(formData);
      });
    },
  });

  const passwordField = {
    type: showPassword ? "text" : "password",
    togglePassword: true,
    showPasswordState: showPassword,
    onTogglePassword: () => setShowPassword(!showPassword),
    icon: <LockIcon />,
  };

  return (
    <div className="flex flex-col justify-center items-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="surface w-full max-w-md p-8">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold font-heading tracking-tight text-text">{text.title}</h1>
          <p className="text-sm text-text/70 mt-2">{text.description}</p>
        </div>

        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            e.stopPropagation();
            form.handleSubmit();
          }}
        >
          {error.message && (
            <NotificationBar message={error.message} remove={() => setError({})} alert />
          )}

          {(["username", "password"] as const).map((name) => (
            <form.Field
              key={name}
              name={name}
              validators={{
                onChange: ({ value }) => {
                  const res = shape[name].safeParse(value);
                  return res.success ? undefined : res.error.issues[0]?.message;
                },
              }}
            >
              {(field) => {
                const fieldError = field.state.meta.errors.join(", ") || error[name];
                return (
                  <div className="flex flex-col">
                    <LoginField
                      label={name === "username" ? "Username" : "Password"}
                      name={field.name}
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(e) => {
                        field.handleChange(e.target.value);
                        if (error[name]) setError((prev) => ({ ...prev, [name]: undefined }));
                      }}
                      required
                      placeholder={`Enter your ${name}`}
                      error={!!fieldError}
                      {...(name === "username"
                        ? { type: "text", autoComplete: "username", icon: <UserIcon /> }
                        : {
                            ...passwordField,
                            autoComplete: mode === "signup" ? "new-password" : "current-password",
                          })}
                    />
                    {fieldError && <FieldError message={fieldError} />}
                  </div>
                );
              }}
            </form.Field>
          ))}

          {mode === "signup" && (
            <form.Field
              name="confirm"
              validators={{
                onChangeListenTo: ["password"],
                onChange: ({ value, fieldApi }) =>
                  value === fieldApi.form.getFieldValue("password")
                    ? undefined
                    : "The passwords are not the same.",
              }}
            >
              {(field) => {
                // Not before anything is typed: the field is required anyway.
                const fieldError = field.state.value && field.state.meta.errors.join(", ");
                return (
                  <div className="flex flex-col">
                    <LoginField
                      label="Confirm password"
                      name={field.name}
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(e) => field.handleChange(e.target.value)}
                      required
                      placeholder="Enter your password again"
                      autoComplete="new-password"
                      error={!!fieldError}
                      {...passwordField}
                      togglePassword={false}
                    />
                    {fieldError && <FieldError message={fieldError} />}
                  </div>
                );
              }}
            </form.Field>
          )}

          <Button type="submit" disabled={pending} className="btn-primary w-full mt-6">
            {pending ? (
              <>
                <svg
                  className="animate-spin -ml-1 mr-3 h-5 w-5 text-text"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  />
                </svg>
                {text.pending}
              </>
            ) : (
              text.action
            )}
          </Button>
        </form>

        <p className="text-sm text-text/70 text-center mt-6">
          {mode === "login" ? "No account yet? " : "Already have an account? "}
          <Link
            href={mode === "login" ? signUpHref(pathname) : loginHref(pathname)}
            className="font-semibold text-accent-link hover:underline"
          >
            {mode === "login" ? "Create one" : "Log in"}
          </Link>
        </p>
      </div>
    </div>
  );
}

function FieldError({ message }: { message: string }) {
  return (
    <p className="text-danger text-sm font-medium px-1 mt-1.5 flex items-center">
      <svg className="w-3.5 h-3.5 mr-1 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
        <path
          fillRule="evenodd"
          d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
          clipRule="evenodd"
        />
      </svg>
      {message}
    </p>
  );
}

function UserIcon() {
  return (
    <svg
      className="w-5 h-5"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.75"
        d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
      />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg
      className="w-5 h-5"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.75"
        d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
      />
    </svg>
  );
}

interface LoginFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "onChange"> {
  label: string;
  icon: React.ReactNode;
  onChange: (e: ChangeEvent<HTMLInputElement>) => void;
  error?: boolean;
  togglePassword?: boolean;
  onTogglePassword?: () => void;
  showPasswordState?: boolean;
}

function LoginField({
  label,
  icon,
  name,
  value,
  onChange,
  onBlur,
  error,
  type,
  togglePassword,
  onTogglePassword,
  showPasswordState,
  ...rest
}: LoginFieldProps) {
  return (
    <div className="flex flex-col gap-1.5 w-full mt-4">
      <label htmlFor={name} className="text-sm font-semibold text-text/70 px-0.5">
        {label}
      </label>
      <div
        className={mergeClass(
          "relative flex items-center w-full border rounded-xl bg-well transition-all duration-200 px-3.5 py-2.5",
          error
            ? "border-danger/50 focus-within:border-danger focus-within:ring-2 focus-within:ring-danger/10"
            : "border-border/80 focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/10"
        )}
      >
        <div className="absolute left-3.5 text-text/65 flex items-center justify-center pointer-events-none">
          {icon}
        </div>
        <Input
          name={name}
          value={value}
          onChange={onChange}
          onBlur={onBlur}
          id={name}
          type={type}
          className="w-full bg-transparent border-0 p-0 pl-7 pr-8 text-sm focus:ring-0 focus:outline-none placeholder:text-text/30"
          {...rest}
        />
        {togglePassword && onTogglePassword && (
          <button
            type="button"
            onClick={onTogglePassword}
            className="absolute right-3 text-text/65 hover:text-text/70 transition-colors focus:outline-none focus:text-text/80 p-1 rounded-lg cursor-pointer"
            aria-label={showPasswordState ? "Hide password" : "Show password"}
          >
            {showPasswordState ? (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="1.75"
                  d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18"
                />
              </svg>
            ) : (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="1.75"
                  d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="1.75"
                  d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                />
              </svg>
            )}
          </button>
        )}
      </div>
    </div>
  );
}
