"use client";

import { useState } from "react";
import type { ResumeHighlight } from "@/types/ai";
import { HighlightText } from "./HighlightText";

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
      {value ? (
        <HighlightText text={value} highlights={relevantHighlights} />
      ) : onCommit ? (
        placeholder
      ) : (
        ""
      )}
    </span>
  );
}
