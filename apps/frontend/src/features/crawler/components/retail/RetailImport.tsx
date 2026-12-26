"use client";

import { ImportFile, readImportFile } from "@pc-builder/shared/retailer/import";
import { useRef, useState } from "react";

import { useNotice } from "@/hooks/useNotice";
import { NoticeBanner } from "@/ui/Feedback/NoticeBanner";

import { useRetailImport } from "../../hooks/useRetail";

const PREVIEW = 5;
const MAX_ERRORS = 20;

/** Throws when the file is not in UTF-8, rather than saving broken names. */
const readText = async (file: File) =>
  new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer());

/** Adds a list of prices. Nothing is saved before the content is shown. */
export default function RetailImport() {
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<ImportFile | null>(null);

  const { notice, notify } = useNotice();
  const { mutate, isPending, data: result, reset } = useRetailImport(notify);

  const close = () => {
    setFile(null);
    // Choosing the same file again has to be a change.
    if (input.current) input.current.value = "";
  };

  const open = async (chosen?: File) => {
    reset();
    setFile(null);
    if (!chosen) return;

    try {
      setFile(readImportFile(await readText(chosen)));
    } catch {
      close();
      notify("error", 'This file cannot be read. In Excel, save it as "CSV UTF-8".');
    }
  };

  return (
    <section className="bg-card rounded-xl shadow-soft p-4 space-y-3">
      <NoticeBanner notice={notice} />

      <div>
        <h2 className="font-semibold">Import prices</h2>
        <p className="text-sm text-muted">
          A CSV file with the columns product, name, price and link, and available (yes or no) if
          you know it. The price is in dong.
        </p>
      </div>

      <input
        ref={input}
        type="file"
        accept=".csv,text/csv"
        aria-label="CSV file"
        disabled={isPending}
        onChange={(event) => open(event.target.files?.[0])}
        className="text-sm"
      />

      {result && (
        <p role="status" className="text-sm text-success">
          Saved. {result.matched + result.approved} linked, {result.review} to review,{" "}
          {result.unmatched + result.rejected} without a part.
        </p>
      )}

      {file && (
        <>
          {file.errors.length > 0 && (
            <div className="text-sm text-danger">
              <p>Rows that cannot be imported: {file.errors.length}</p>
              <ul className="list-disc pl-5">
                {file.errors.slice(0, MAX_ERRORS).map(({ line, message }) => (
                  <li key={line}>
                    Line {line}: {message}
                  </li>
                ))}
              </ul>
              {file.errors.length > MAX_ERRORS && (
                <p>And {file.errors.length - MAX_ERRORS} more.</p>
              )}
            </div>
          )}

          {file.items.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-muted">
                  <tr>
                    <th className="pr-4">Product</th>
                    <th className="pr-4">Name</th>
                    <th className="pr-4">Price</th>
                    <th>Available</th>
                  </tr>
                </thead>
                <tbody>
                  {file.items.slice(0, PREVIEW).map((item) => (
                    <tr key={item.link}>
                      <td className="pr-4">{item.product}</td>
                      <td className="pr-4">{item.name}</td>
                      <td className="pr-4 whitespace-nowrap">{item.price.toLocaleString()} ₫</td>
                      <td>{item.availability ? "Yes" : "No"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {file.items.length > PREVIEW && (
                <p className="text-sm text-muted">And {file.items.length - PREVIEW} more.</p>
              )}
            </div>
          )}

          <div className="flex gap-2">
            {file.items.length > 0 && (
              <button
                type="button"
                disabled={isPending}
                onClick={() => mutate(file.items, { onSuccess: close })}
                className="px-3 py-1.5 rounded-lg bg-accent text-on-accent text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {isPending
                  ? "Importing..."
                  : `Import ${file.items.length} ${file.items.length === 1 ? "product" : "products"}`}
              </button>
            )}
            <button
              type="button"
              disabled={isPending}
              onClick={close}
              className="px-3 py-1.5 rounded-lg border border-border text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
          </div>
        </>
      )}
    </section>
  );
}
