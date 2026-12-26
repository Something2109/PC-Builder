"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";

import { useAuth } from "@/features/auth/hooks/useAuth";
import { useNotice } from "@/hooks/useNotice";
import { useT } from "@/i18n/client";
import { Button, PrimaryButton, PrimaryLink } from "@/ui/Button";
import { NoticeBanner } from "@/ui/Feedback/NoticeBanner";
import { Input } from "@/ui/Input";
import { Surface } from "@/ui/Surface";
import { loginHref, signUpHref } from "@/utils/redirect";

import { useBuildContext } from "../hooks/BuildContext";
import { isNotFound, useActionError, useSaveBuild } from "../hooks/useSavedBuilds";

/** Keep the parts of the planner in the account. */
export default function SaveBuildPanel() {
  const user = useAuth();
  const t = useT("build");

  return (
    <Surface className="space-y-4">
      <h2 className="text-xl font-bold tracking-tight text-text">{t("save")}</h2>
      {user ? (
        <SaveForm />
      ) : (
        <>
          <p className="text-sm text-text/70">{t("signInText")}</p>
          <PrimaryLink href={loginHref("/build")} className="w-full text-center">
            {t("signInToSave")}
          </PrimaryLink>
          <p className="text-sm text-text/70 text-center">
            {t("noAccount")}{" "}
            <Link
              href={signUpHref("/build")}
              className="font-semibold text-accent-link hover:underline"
            >
              {t("createAccount")}
            </Link>
          </p>
        </>
      )}
    </Surface>
  );
}

/** Starts with the name of the build being edited: the planner only shows it once restored. */
function SaveForm() {
  const { list, saved, setSaved } = useBuildContext();
  const [name, setName] = useState(saved?.name ?? "");
  const { mutateAsync: save, isPending } = useSaveBuild();
  const { notice, notify } = useNotice();
  const actionError = useActionError();
  const t = useT("build");

  const submit = async (id?: string) => {
    try {
      const build = await save({ id, name, parts: list });
      setSaved({ id: build.id, name: build.name });
      notify("success", t("saved"));
    } catch (error) {
      if (id && isNotFound(error)) {
        // Deleted on another device, or the build of another account.
        notify("error", t("savedGone"));
        setSaved(null);
      } else notify("error", actionError(error, t("saveFailed")));
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    void submit(saved?.id);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <label className="block text-sm font-semibold text-text/75">
        {t("name")}
        <Input
          name="name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder={t("namePlaceholder")}
          maxLength={100}
          required
          className="mt-1.5 w-full"
        />
      </label>
      <PrimaryButton type="submit" disabled={isPending || !name.trim()} className="w-full">
        {isPending ? t("saving") : saved ? t("saveChanges") : t("saveBuild")}
      </PrimaryButton>
      {saved && (
        <Button
          type="button"
          disabled={isPending || !name.trim()}
          onClick={() => void submit()}
          className="w-full"
        >
          {t("saveAsNew")}
        </Button>
      )}
      <NoticeBanner notice={notice} />
    </form>
  );
}
