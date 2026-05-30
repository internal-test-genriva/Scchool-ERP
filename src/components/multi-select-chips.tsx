"use client";

import { useState } from "react";
import { CheckIcon, ChevronDownIcon, XIcon } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export type MultiSelectOption = { value: string; label: string };

export function MultiSelectChips({
  name,
  value,
  onChange,
  options,
  placeholder = "Select…",
}: {
  name: string;
  value: string[];
  onChange: (next: string[]) => void;
  options: MultiSelectOption[];
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const selected = new Set(value);
  const selectedOptions = options.filter((o) => selected.has(o.value));

  function toggle(v: string) {
    const next = selected.has(v)
      ? value.filter((x) => x !== v)
      : [...value, v];
    onChange(next);
  }

  return (
    <div className="space-y-2">
      {value.map((v) => (
        <input key={v} type="hidden" name={name} value={v} />
      ))}

      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            role="combobox"
            className="w-full justify-between font-normal"
          >
            <span className="truncate text-left">
              {selectedOptions.length === 0
                ? placeholder
                : `${selectedOptions.length} selected`}
            </span>
            <ChevronDownIcon className="size-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-(--radix-popover-trigger-width) p-0">
          <ul className="max-h-60 overflow-y-auto p-1">
            {options.length === 0 ? (
              <li className="px-3 py-2 text-sm text-muted-foreground">
                No options available.
              </li>
            ) : (
              options.map((o) => {
                const active = selected.has(o.value);
                return (
                  <li key={o.value}>
                    <button
                      type="button"
                      onClick={() => toggle(o.value)}
                      className={cn(
                        "flex w-full items-center justify-between rounded-sm px-2 py-1.5 text-sm hover:bg-accent",
                        active && "bg-accent/60",
                      )}
                    >
                      <span>{o.label}</span>
                      {active ? <CheckIcon className="size-4" /> : null}
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </PopoverContent>
      </Popover>

      {selectedOptions.length > 0 ? (
        <div className="flex flex-wrap gap-1">
          {selectedOptions.map((o) => (
            <Badge key={o.value} variant="secondary" className="gap-1">
              {o.label}
              <button
                type="button"
                onClick={() => toggle(o.value)}
                className="ml-1 rounded-sm hover:bg-muted-foreground/20"
                aria-label={`Remove ${o.label}`}
              >
                <XIcon className="size-3" />
              </button>
            </Badge>
          ))}
        </div>
      ) : null}
    </div>
  );
}
