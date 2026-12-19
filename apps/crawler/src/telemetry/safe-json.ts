/**
 * JSON.stringify that never throws: circular references become "[Circular]", errors keep
 * their name, message and stack, and bigints become strings. Used for logs and telemetry,
 * which may now hold real scraped data (DOM nodes, arbitrary objects) rather than cache keys.
 */
export function safeStringify(value: unknown): string {
  const seen = new WeakSet<object>();

  try {
    return (
      JSON.stringify(value, (_key, current: unknown) => {
        if (typeof current === "bigint") return current.toString();
        if (current instanceof Error) {
          return { name: current.name, message: current.message, stack: current.stack };
        }
        if (current && typeof current === "object") {
          if (seen.has(current)) return "[Circular]";
          seen.add(current);
        }
        return current;
      }) ?? String(value)
    );
  } catch (error) {
    return `[Unserializable: ${error instanceof Error ? error.message : String(error)}]`;
  }
}
