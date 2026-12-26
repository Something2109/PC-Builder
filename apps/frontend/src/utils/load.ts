import { getBackendUrl } from "./api";

/**
 * Read an answer of the backend, or null when it does not exist. It is never kept: Next would give
 * the first visitor after a quiet night the prices of the day before.
 */
export async function loadFresh<T>(path: string): Promise<T | null> {
  const response = await fetch(getBackendUrl(path), { cache: "no-store" });
  if (response.ok) return response.json();
  if (response.status >= 500) throw new Error(`Cannot load ${path}: ${response.status}`);
  return null;
}
