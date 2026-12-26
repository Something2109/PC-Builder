import { getBackendUrl } from "./api";

/** How long a page keeps an answer about the catalog and the prices, in seconds. */
const KEEP = 300;

/** Read an answer of the backend, or null when it does not exist. */
export async function loadKept<T>(path: string): Promise<T | null> {
  const response = await fetch(getBackendUrl(path), { next: { revalidate: KEEP } });
  if (response.ok) return response.json();
  if (response.status >= 500) throw new Error(`Cannot load ${path}: ${response.status}`);
  return null;
}
