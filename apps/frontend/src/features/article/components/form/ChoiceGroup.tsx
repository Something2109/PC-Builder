import { mergeClass } from "@/ui/mergeClass";

interface ChoiceGroupProps {
  label: string;
  options: readonly { value: string; label: string }[];
  value: string[];
  onChange: (value: string[]) => void;
}

/** Buttons which choose any number of the options. */
export function ChoiceGroup({ label, options, value, onChange }: Readonly<ChoiceGroupProps>) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((option) => {
        const selected = value.includes(option.value);
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            onClick={() =>
              onChange(
                selected
                  ? value.filter((other) => other !== option.value)
                  : [...value, option.value]
              )
            }
            className={mergeClass(
              "rounded-xl px-3 py-1 pointer-coarse:min-h-10 font-semibold capitalize transition-colors",
              selected
                ? "bg-accent text-on-accent hover:bg-accent-hover"
                : "bg-card text-text hover:bg-border"
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
