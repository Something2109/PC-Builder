"use client";

import { SignUpOptions } from "@pc-builder/shared/user";
import { useForm } from "@tanstack/react-form";
import Link from "next/link";
import { useState, startTransition } from "react";
import { z } from "zod";

import { AuthMode, useLoginAction } from "@/features/auth/hooks/useLoginAction";
import { useAnswers, useT } from "@/i18n/client";
import { Button } from "@/ui/Button";
import { NotificationBar } from "@/ui/Feedback/NotificationBar";
import { loginHref, signUpHref } from "@/utils/redirect";

import { AuthField, FieldError, LockIcon } from "./AuthField";

const Schemas = {
  login: z.object({
    username: z.string().min(8, "Username must be at least 8 characters long."),
    password: z.string().min(8, "Password must be at least 8 characters long."),
  }),
  signup: SignUpOptions,
};

const Texts = {
  login: {
    title: "logInTitle",
    description: "logInText",
    action: "logIn",
    pending: "loggingIn",
  },
  signup: {
    title: "signUpTitle",
    description: "signUpText",
    action: "signUp",
    pending: "signingUp",
  },
} as const;

/** The form to sign in, or to create an account. */
export function CredentialsForm({
  mode,
  pathname = "/",
}: Readonly<{ mode: AuthMode; pathname?: string }>) {
  const t = useT("auth");
  const answer = useAnswers();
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
          <h1 className="text-3xl font-bold font-heading tracking-tight text-text">
            {t(text.title)}
          </h1>
          <p className="text-sm text-text/70 mt-2">{t(text.description)}</p>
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
            <NotificationBar message={answer(error.message)} remove={() => setError({})} alert />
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
                    <AuthField
                      label={t(name)}
                      name={field.name}
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(e) => {
                        field.handleChange(e.target.value);
                        if (error[name]) setError((prev) => ({ ...prev, [name]: undefined }));
                      }}
                      required
                      placeholder={t(name === "username" ? "enterUsername" : "enterPassword")}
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
                    <AuthField
                      label={t("confirmPassword")}
                      name={field.name}
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(e) => field.handleChange(e.target.value)}
                      required
                      placeholder={t("enterPasswordAgain")}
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
                {t(text.pending)}
              </>
            ) : (
              t(text.action)
            )}
          </Button>
        </form>

        <p className="text-sm text-text/70 text-center mt-6">
          {mode === "login" ? t("noAccount") : t("hasAccount")}{" "}
          <Link
            href={mode === "login" ? signUpHref(pathname) : loginHref(pathname)}
            className="font-semibold text-accent-link hover:underline"
          >
            {mode === "login" ? t("createOne") : t("logIn")}
          </Link>
        </p>
      </div>
    </div>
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
