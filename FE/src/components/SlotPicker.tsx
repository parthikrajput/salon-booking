"use client";

import { useEffect, useRef, useState } from "react";
import { dayPart, formatDate, formatTime } from "@/lib/format";
import type { Lang } from "@/lib/i18n";
import type { SlotResult } from "@/lib/types";

type Labels = { morning: string; afternoon: string; evening: string; loading: string; noSlots: string; nextFree: string; noDates: string; failed: string };

export const adminSlotLabels: Labels = {
  morning: "Morning",
  afternoon: "Afternoon",
  evening: "Evening",
  loading: "Looking for free times...",
  noSlots: "No free time on this date.",
  nextFree: "Next free date:",
  noDates: "No free time in the coming days.",
  failed: "Could not load free times.",
};

// queryKey changes whenever the times must be fetched again.
export function SlotPicker({ lang, labels, queryKey, load, value, onChange, onDate }: {
  lang: Lang;
  labels: Labels;
  queryKey: string;
  load: () => Promise<SlotResult>;
  value: string;
  onChange: (time: string) => void;
  onDate: (date: string) => void;
}) {
  const [state, setState] = useState<{ key: string; result: SlotResult | null }>({ key: "", result: null });
  const loader = useRef(load);
  useEffect(() => {
    loader.current = load;
  });

  useEffect(() => {
    let current = true;
    loader.current()
      .then((result) => current && setState({ key: queryKey, result }))
      .catch(() => current && setState({ key: queryKey, result: null }));
    return () => {
      current = false;
    };
  }, [queryKey]);

  if (state.key !== queryKey) return <p role="status" className="text-sm text-ink-soft">{labels.loading}</p>;
  const { result } = state;
  if (!result) return <p role="alert" className="text-sm text-danger">{labels.failed}</p>;

  if (result.slots.length === 0) {
    return (
      <div role="status" className="text-sm">
        <p>{result.nextDate ? labels.noSlots : labels.noDates}</p>
        {result.nextDate && (
          <button type="button" className="btn-secondary mt-2" onClick={() => onDate(result.nextDate!)}>
            {labels.nextFree} {formatDate(lang, result.nextDate)}
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {(["morning", "afternoon", "evening"] as const).map((part) => {
        const times = result.slots.filter((time) => dayPart(time) === part);
        if (times.length === 0) return null;
        return (
          <div key={part} role="group" aria-label={labels[part]}>
            <p className="mb-1 text-sm text-ink-soft">{labels[part]}</p>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {times.map((time) => (
                <button
                  key={time}
                  type="button"
                  aria-pressed={value === time}
                  onClick={() => onChange(time)}
                  className="min-h-11 rounded-control border border-line-strong bg-surface text-sm aria-pressed:border-charcoal aria-pressed:bg-charcoal aria-pressed:text-ivory"
                >
                  {formatTime(lang, time)}
                </button>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
