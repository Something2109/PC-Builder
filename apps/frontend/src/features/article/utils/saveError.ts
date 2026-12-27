import axios from "axios";

/** The refused fields, which the backend nests as the article is: `content.0.title: ...` */
const fieldErrors = (errors: object, path: string[] = []): string[] =>
  Object.entries(errors).flatMap(([key, value]) => {
    if (typeof value === "string") return `${[...path, key].join(".")}: ${value}`;
    return value && typeof value === "object" ? fieldErrors(value, [...path, key]) : [];
  });

/** Why an article was not saved. */
export function saveErrorMessage(err: unknown, fallback: string): string {
  if (axios.isAxiosError(err)) {
    const data: unknown = err.response?.data;
    if (data && typeof data === "object") {
      if ("message" in data && data.message) return String(data.message);
      const fields = fieldErrors(data);
      if (fields.length) return [fallback, ...fields].join("\n");
    }
  }
  return (err instanceof Error && err.message) || fallback;
}
