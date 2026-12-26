import axios from "axios";

/** Shown in place of the controls when the crawler does not answer. */
export default function CrawlerUnavailable({
  error,
  onRetry,
}: Readonly<{ error: unknown; onRetry: () => void }>) {
  const message = axios.isAxiosError(error) ? error.response?.data?.message : undefined;

  return (
    <div role="alert" className="bg-well rounded-2xl px-6 py-16 text-center">
      <h2 className="text-xl font-bold text-text">The crawler cannot be reached</h2>
      <p className="mt-2 text-muted">Check that the crawler service is running, then try again.</p>
      {typeof message === "string" && (
        <p className="mt-2 font-mono text-sm text-danger">{message}</p>
      )}
      <button
        type="button"
        onClick={onRetry}
        className="mt-6 rounded-xl bg-accent px-4 py-2 text-sm font-bold text-on-accent transition-colors hover:bg-accent-hover"
      >
        Try again
      </button>
    </div>
  );
}
