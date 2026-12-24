"use client";

import Build from "@pc-builder/shared/build";
import Part, { Product } from "@pc-builder/shared/part";
import { useRouter } from "next/navigation";
import { useState } from "react";

import axiosInstance from "@/lib/axios";

import { BuildProducts, isMultiple, useBuildContext } from "../hooks/BuildContext";

/** Add a part to the build from its own page, then open the planner. */
export default function AddToBuildButton({ part }: { part: Pick<Part.Model, "id" | "part"> }) {
  const { details, add, remove } = useBuildContext();
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  const product = part.part;
  if (!product || !BuildProducts.includes(product)) return null;

  const multiple = isMultiple(product);
  const chosen = details[product];
  // A single product already chosen is replaced.
  const current = multiple ? undefined : (chosen as Part.Summary | undefined);
  const added = current?.id === part.id;

  const handleClick = async () => {
    setPending(true);
    setFailed(false);
    try {
      // The planner shows the summary of a part, which its page does not have.
      const { data } = await axiosInstance.post<Build.Details<Part.Summary>>("/build", {
        [product]: multiple ? [part.id] : part.id,
      });
      const summary = [data[product]].flat()[0] as Part.Summary | undefined;
      if (!summary) throw new Error("The part is not found.");

      if (current) remove(current);
      add(summary);
      router.push("/build");
    } catch (err) {
      console.error(err);
      setFailed(true);
    } finally {
      setPending(false);
    }
  };

  let label = "Add to Build";
  if (added) label = "In Your Build";
  else if (current) label = `Replace ${Product.Label[product]} in Build`;
  else if (multiple && chosen) label = `Add Another ${Product.Label[product]} to Build`;

  return (
    <>
      <button
        type="button"
        disabled={pending || added}
        onClick={handleClick}
        className="w-full py-2.5 px-4 bg-accent-indigo hover:bg-accent-indigo/90 text-white font-bold text-xs rounded-xl shadow-xs hover:shadow-md transition-all duration-200 cursor-pointer disabled:opacity-60 disabled:cursor-default"
      >
        {pending ? "Adding..." : label}
      </button>
      {failed && (
        <p role="alert" className="text-xs text-red-500 text-center">
          Could not add this part. Please try again.
        </p>
      )}
    </>
  );
}
