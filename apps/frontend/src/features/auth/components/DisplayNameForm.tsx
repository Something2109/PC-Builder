"use client";

import { Detail, DisplayName } from "@pc-builder/shared/user";
import { useForm } from "@tanstack/react-form";
import { AxiosError } from "axios";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { useAnswers, useT } from "@/i18n/client";
import axiosInstance from "@/lib/axios";
import { PrimaryButton } from "@/ui/Button";
import { NotificationBar } from "@/ui/Feedback/NotificationBar";

import { AuthField, FieldError, UserIcon } from "./AuthField";

interface DisplayNameFormProps {
  username: string;
  /** The name which is saved, if there is one. */
  name: string | null;
}

/** The form to change the name which the others see, on the articles for example. */
export function DisplayNameForm({ username, name }: Readonly<DisplayNameFormProps>) {
  const t = useT("auth");
  const answer = useAnswers();
  const router = useRouter();
  const [error, setError] = useState<string>();
  const [saved, setSaved] = useState(false);

  const form = useForm({
    defaultValues: { name: name ?? "" },
    onSubmit: async ({ value, formApi }) => {
      setError(undefined);
      setSaved(false);

      try {
        const path = `/user/${encodeURIComponent(username)}`;
        const { data } = await axiosInstance.post<Detail>(path, value);
        formApi.setFieldValue("name", data.name ?? "");
      } catch (err) {
        setError(
          (err as AxiosError).response
            ? "Could not save the name. Please try again."
            : "Cannot connect to server."
        );
        return;
      }

      setSaved(true);
      // The page read the name from the backend: it must not come back with the old one.
      router.refresh();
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
      <h2 className="text-xl font-bold font-heading text-text">{t("displayName")}</h2>
      <p className="text-sm text-text/70">{t("displayNameText")}</p>

      <div role="status">
        {saved && (
          <NotificationBar
            message={t("displayNameSaved")}
            remove={() => setSaved(false)}
            alert={false}
          />
        )}
      </div>
      <div role="alert">
        {error && (
          <NotificationBar message={answer(error)} remove={() => setError(undefined)} alert />
        )}
      </div>

      <form.Field
        name="name"
        validators={{
          onChange: ({ value }) => DisplayName.safeParse(value).error?.issues[0]?.message,
        }}
      >
        {(field) => {
          const fieldError = field.state.meta.errors.join(", ");
          return (
            <div className="flex flex-col">
              <AuthField
                label={t("displayName")}
                name={field.name}
                type="text"
                autoComplete="nickname"
                placeholder={username}
                icon={<UserIcon />}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(e) => field.handleChange(e.target.value)}
                error={!!fieldError}
              />
              {fieldError && <FieldError message={fieldError} />}
            </div>
          );
        }}
      </form.Field>

      <form.Subscribe selector={(state) => state.isSubmitting}>
        {(pending) => (
          <PrimaryButton type="submit" disabled={pending} className="w-full mt-6">
            {pending ? t("savingName") : t("saveName")}
          </PrimaryButton>
        )}
      </form.Subscribe>
    </form>
  );
}
