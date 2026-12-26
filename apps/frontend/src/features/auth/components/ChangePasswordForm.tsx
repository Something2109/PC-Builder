"use client";

import { ChangePasswordOptions } from "@pc-builder/shared/user";
import { useForm } from "@tanstack/react-form";
import { AxiosError, AxiosResponse } from "axios";
import { useState } from "react";

import { useAuth } from "@/features/auth/hooks/useAuth";
import { useAnswers, useT } from "@/i18n/client";
import { ClientTexts } from "@/i18n/messages";
import axiosInstance from "@/lib/axios";
import { PrimaryButton } from "@/ui/Button";
import { NotificationBar } from "@/ui/Feedback/NotificationBar";

import { AuthField, FieldError, LockIcon } from "./AuthField";

type Values = ChangePasswordOptions & { confirm: string };
type PasswordError = Partial<ChangePasswordOptions> & { message?: string };

const Empty: Values = { currentPassword: "", newPassword: "", confirm: "" };

/** The fields, with the other field which can make each of them wrong. */
const Fields = [
  {
    name: "currentPassword",
    label: "currentPassword",
    autoComplete: "current-password",
    listenTo: [],
  },
  {
    name: "newPassword",
    label: "newPassword",
    autoComplete: "new-password",
    listenTo: ["currentPassword"],
  },
  {
    name: "confirm",
    label: "confirmNewPassword",
    autoComplete: "new-password",
    listenTo: ["newPassword"],
  },
] satisfies {
  name: keyof Values;
  label: keyof ClientTexts["auth"];
  autoComplete: string;
  listenTo: (keyof Values)[];
}[];

/** What is wrong with a field, before asking the backend. */
function check(name: keyof Values, value: string, values: Values): string | undefined {
  if (name === "confirm")
    return value === values.newPassword ? undefined : "The passwords are not the same.";

  const result = ChangePasswordOptions.shape[name].safeParse(value);
  if (!result.success) return result.error.issues[0]?.message;

  if (name === "newPassword" && value === values.currentPassword)
    return "The new password must be different from the current one.";
}

/** The backend explains a refused password, but nginx answers with a page of its own. */
function getPasswordError(response?: Pick<AxiosResponse, "status" | "data">): PasswordError {
  if (!response) return { message: "Cannot connect to server." };
  if (response.status === 429)
    return { message: "Too many attempts. Please wait a minute and try again." };

  const { currentPassword, newPassword } = (response.data ?? {}) as PasswordError;
  if (response.status === 400 && (currentPassword || newPassword))
    return { currentPassword, newPassword };

  return { message: "Could not change the password. Please try again." };
}

/** The form to change the password of the signed in user. */
export function ChangePasswordForm() {
  const t = useT("auth");
  const answer = useAnswers();
  const user = useAuth();
  const [error, setError] = useState<PasswordError>({});
  const [changed, setChanged] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const form = useForm({
    defaultValues: Empty,
    onSubmit: async ({ value: { currentPassword, newPassword } }) => {
      setError({});
      setChanged(false);

      try {
        await axiosInstance.post("/account/password", { currentPassword, newPassword });
      } catch (err) {
        // Not logged: the error holds the request, with the passwords.
        setError(getPasswordError((err as AxiosError).response));
        return;
      }

      form.reset();
      setShowPassword(false);
      setChanged(true);
    },
  });

  return (
    <form
      className="surface w-full max-w-md p-8 flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
        form.handleSubmit();
      }}
    >
      <h2 className="text-xl font-bold font-heading text-text">{t("changePassword")}</h2>
      <p className="text-sm text-text/70">{t("changePasswordText")}</p>

      <div role="status">
        {changed && (
          <NotificationBar
            message={t("passwordChanged")}
            remove={() => setChanged(false)}
            alert={false}
          />
        )}
      </div>
      <div role="alert">
        {error.message && (
          <NotificationBar message={answer(error.message)} remove={() => setError({})} alert />
        )}
      </div>

      {/* Tells the password managers which account to update. */}
      <input
        type="text"
        name="username"
        autoComplete="username"
        value={user?.username ?? ""}
        readOnly
        hidden
      />

      {Fields.map(({ name, label, autoComplete, listenTo }) => (
        <form.Field
          key={name}
          name={name}
          validators={{
            onChangeListenTo: listenTo,
            onChange: ({ value, fieldApi }) => check(name, value, fieldApi.form.state.values),
          }}
        >
          {(field) => {
            const refused = name === "confirm" ? undefined : error[name];
            // Not before anything is typed: the field is required anyway.
            const fieldError = (field.state.value && field.state.meta.errors.join(", ")) || refused;
            return (
              <div className="flex flex-col">
                <AuthField
                  label={t(label)}
                  name={field.name}
                  type={showPassword ? "text" : "password"}
                  autoComplete={autoComplete}
                  icon={<LockIcon />}
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(e) => {
                    field.handleChange(e.target.value);
                    if (refused) setError((prev) => ({ ...prev, [name]: undefined }));
                  }}
                  required
                  error={!!fieldError}
                  togglePassword={name !== "confirm"}
                  showPasswordState={showPassword}
                  onTogglePassword={() => setShowPassword(!showPassword)}
                />
                {fieldError && <FieldError message={fieldError} />}
              </div>
            );
          }}
        </form.Field>
      ))}

      <form.Subscribe selector={(state) => state.isSubmitting}>
        {(pending) => (
          <PrimaryButton type="submit" disabled={pending} className="w-full mt-6">
            {pending ? t("changingPassword") : t("changePassword")}
          </PrimaryButton>
        )}
      </form.Subscribe>
    </form>
  );
}
