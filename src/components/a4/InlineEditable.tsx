"use client";

import { useState } from "react";
import type { ResumeHighlight } from "@/types/ai";

interface InlineEditableProps {
  value: string;
  onCommit?: (next: string) => void;
  multiline?: boolean;
  placeholder?: string;
  className?: string;
  style?: React.CSSProperties;
  highlights?: ResumeHighlight[];
  targetPath?: string;
  showHighlights?: boolean;
  testId?: string;
}

function renderHighlightedSegments(
  text: string,
  matchedItems: ResumeHighlight[]
): React.ReactNode {
  if (!text || matchedItems.length === 0) return text;

  const lower = text.toLowerCase();
  const ranges: Array<{
    start: number;
    end: number;
    label: string;
    strength: "exact" | "partial";
  }> = [];

  for (const item of matchedItems) {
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

  if (ranges.length === 0) return text;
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

  return nodes;
}

export function InlineEditable({
  value,
  onCommit,
  multiline = false,
  placeholder = "Нажмите для редактирования",
  className = "",
  style,
  highlights,
  targetPath,
  showHighlights = false,
  testId,
}: InlineEditableProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);

  const relevantHighlights =
    showHighlights && highlights && targetPath
      ? highlights.filter((h) => h.targetPath === targetPath)
      : [];

  function startEditing() {
    if (!onCommit) return;
    setDraft(value);
    setEditing(true);
  }

  function finishEditing() {
    setEditing(false);
    if (!onCommit) return;
    if (draft !== value) {
      onCommit(draft);
    }
  }

  if (editing) {
    const commonClass =
      "w-full rounded border border-blue-500 bg-white/95 px-1 py-0.5 text-inherit outline-none ring-2 ring-blue-500/20";
    if (multiline) {
      return (
        <textarea
          autoFocus
          rows={Math.max(2, Math.min(7, draft.split("\n").length + 1))}
          value={draft}
          data-testid={testId ? `${testId}-input` : undefined}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={finishEditing}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              setDraft(value);
              setEditing(false);
            }
          }}
          style={style}
          className={`${commonClass} resize-none ${className}`}
        />
      );
    }
    return (
      <input
        type="text"
        autoFocus
        value={draft}
        data-testid={testId ? `${testId}-input` : undefined}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={finishEditing}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            finishEditing();
          }
          if (e.key === "Escape") {
            setDraft(value);
            setEditing(false);
          }
        }}
        style={style}
        className={`${commonClass} ${className}`}
      />
    );
  }

  const editableHover = onCommit
    ? "cursor-text rounded-[2px] transition-colors hover:bg-blue-500/10"
    : "";

  return (
    <span
      role={onCommit ? "button" : undefined}
      tabIndex={onCommit ? 0 : undefined}
      data-testid={testId}
      onClick={startEditing}
      onKeyDown={(e) => {
        if (onCommit && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          startEditing();
        }
      }}
      style={style}
      className={`rf-text-safe inline-block min-w-[20px] ${editableHover} ${className}`}
    >
      {value
        ? renderHighlightedSegments(value, relevantHighlights)
        : onCommit
          ? placeholder
          : ""}
    </span>
  );
}
