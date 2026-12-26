import { mergeClass } from "@/ui/mergeClass";
import { Topics } from "@/utils/topics";

/** Choose the topics whose page lists the article. Only those topics have a page. */
export function TopicInput({
  value,
  onChange,
}: Readonly<{ value: string[]; onChange: (topics: string[]) => void }>) {
  return (
    <div role="group" aria-label="Topic" className="flex flex-wrap gap-2">
      {Topics.map((topic) => {
        const selected = value.includes(topic);
        return (
          <button
            key={topic}
            type="button"
            aria-pressed={selected}
            onClick={() =>
              onChange(selected ? value.filter((other) => other !== topic) : [...value, topic])
            }
            className={mergeClass(
              "rounded-xl px-3 py-1 font-semibold capitalize transition-colors",
              selected
                ? "bg-accent text-on-accent hover:bg-accent-hover"
                : "bg-card text-text hover:bg-border"
            )}
          >
            {topic}
          </button>
        );
      })}
    </div>
  );
}
