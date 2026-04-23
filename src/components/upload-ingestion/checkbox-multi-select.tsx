"use client";

import { cn } from "@/lib/utils";

type CheckboxMultiSelectProps = {
  id: string;
  label: string;
  options: readonly string[];
  selected: Set<string>;
  onChange: (next: Set<string>) => void;
};

export function CheckboxMultiSelect({ id, label, options, selected, onChange }: CheckboxMultiSelectProps) {
  function toggle(value: string) {
    const next = new Set(selected);
    if (next.has(value)) next.delete(value);
    else next.add(value);
    onChange(next);
  }

  return (
    <div className="space-y-2">
      <p id={`${id}-label`} className="text-xs font-medium text-muted-foreground">
        {label}
      </p>
      <div
        role="group"
        aria-labelledby={`${id}-label`}
        className="max-h-36 space-y-2 overflow-y-auto rounded-md border border-input bg-background p-3 shadow-sm"
      >
        {options.map((opt) => {
          const checked = selected.has(opt);
          return (
            <label
              key={opt}
              className={cn(
                "flex cursor-pointer items-start gap-2 rounded-sm px-1 py-0.5 text-sm leading-snug transition-colors",
                "hover:bg-muted/50"
              )}
            >
              <input
                type="checkbox"
                className="mt-0.5 size-4 shrink-0 rounded border-input text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                checked={checked}
                onChange={() => toggle(opt)}
              />
              <span className="text-foreground">{opt}</span>
            </label>
          );
        })}
      </div>
      <p className="text-[11px] text-muted-foreground">
        {selected.size === 0 ? "None selected" : `${selected.size} selected`}
      </p>
    </div>
  );
}
