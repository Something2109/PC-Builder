"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";

import { useAuth } from "@/features/auth/hooks/useAuth";
import { useNotice } from "@/hooks/useNotice";
import { Button, PrimaryButton, PrimaryLink } from "@/ui/Button";
import { NoticeBanner } from "@/ui/Feedback/NoticeBanner";
import { Input } from "@/ui/Input";
import { Surface } from "@/ui/Surface";
import { loginHref, signUpHref } from "@/utils/redirect";

import { useBuildContext } from "../hooks/BuildContext";
import { getActionError, isNotFound, useSaveBuild } from "../hooks/useSavedBuilds";

/** Keep the parts of the planner in the account. */
export default function SaveBuildPanel() {
  const user = useAuth();

  return (
    <Surface className="space-y-4">
      <h2 className="text-xl font-bold tracking-tight text-text">Save this build</h2>
      {user ? (
        <SaveForm />
      ) : (
        <>
          <p className="text-sm text-text/70">
            Sign in to keep this build in your account and share it with a link. Your parts stay
            here in the meantime.
          </p>
          <PrimaryLink href={loginHref("/build")} className="w-full text-center">
            Sign in to save
          </PrimaryLink>
          <p className="text-sm text-text/70 text-center">
            No account yet?{" "}
            <Link
              href={signUpHref("/build")}
              className="font-semibold text-accent-link hover:underline"
            >
              Create one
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

  const submit = async (id?: string) => {
    try {
      const build = await save({ id, name, parts: list });
      setSaved({ id: build.id, name: build.name });
      notify("success", "Build saved.");
    } catch (error) {
      if (id && isNotFound(error)) {
        // Deleted on another device, or the build of another account.
        notify("error", "This build is not in your account any more. Save it as a new one.");
        setSaved(null);
      } else notify("error", getActionError(error, "Could not save the build. Please try again."));
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    void submit(saved?.id);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <label className="block text-sm font-semibold text-text/75">
        Name
        <Input
          name="name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="My gaming PC"
          maxLength={100}
          required
          className="mt-1.5 w-full"
        />
      </label>
      <PrimaryButton type="submit" disabled={isPending || !name.trim()} className="w-full">
        {isPending ? "Saving..." : saved ? "Save changes" : "Save build"}
      </PrimaryButton>
      {saved && (
        <Button
          type="button"
          disabled={isPending || !name.trim()}
          onClick={() => void submit()}
          className="w-full"
        >
          Save as a new build
        </Button>
      )}
      <NoticeBanner notice={notice} />
    </form>
  );
}
