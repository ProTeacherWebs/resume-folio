"use client";

import type { ResumeHighlight } from "@/types/ai";

interface HighlightTextProps {
  text: string;
  highlights: ResumeHighlight[];
}

export function HighlightText({ text, highlights }: HighlightTextProps) {
  if (!text || highlights.length === 0) {
    return <>{text}</>;
  }

  const lower = text.toLowerCase();
  const ranges: Array<{
    start: number;
    end: number;
    label: string;
    strength: "exact" | "partial";
  }> = [];

  for (const item of highlights) {
    const phrase = item.matchedPhrase.trim();
    if (!phrase) continue;
    const idx = lower.indexOf(phrase.toLowerCase());
    if (idx >= 0) {
      ranges.push({
        start: idx,
        end: idx + phrase.length,
        label: item.requirementLabel,
        strength: item.strength,
      });
    }
  }

  if (ranges.length === 0) {
    return <>{text}</>;
  }

  ranges.sort((a, b) => a.start - b.start);

  const nodes: React.ReactNode[] = [];
  let cursor = 0;

  ranges.forEach((range, index) => {
    if (range.start < cursor) return;
    if (range.start > cursor) {
      nodes.push(text.slice(cursor, range.start));
    }
    nodes.push(
      <mark
        key={`hl-${index}-${range.start}`}
        title={`Совпадение с вакансией: ${range.label}`}
        data-highlight-strength={range.strength}
        className={`rf-vacancy-mark rounded-[2px] px-0.5 ${
          range.strength === "exact"
            ? "border-b-2 border-emerald-600 bg-emerald-100/80 text-zinc-900"
            : "border-b-2 border-amber-500 bg-amber-100/75 text-zinc-900"
        }`}
      >
        {text.slice(range.start, range.end)}
      </mark>
    );
    cursor = range.end;
  });

  if (cursor < text.length) {
    nodes.push(text.slice(cursor));
  }

  return <>{nodes}</>;
}
