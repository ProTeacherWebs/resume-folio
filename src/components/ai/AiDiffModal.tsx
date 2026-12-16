"use client";

import { useEffect, useState } from "react";
import { Check, Info, WarningCircle, X } from "@phosphor-icons/react";
import type { AiDiffChange, ProviderTelemetry } from "@/types/ai";

interface AiDiffModalProps {
  title: string;
  summaryNote?: string;
  diffs: AiDiffChange[];
  telemetry?: ProviderTelemetry | null;
  onCancel: () => void;
  onApply: (selectedDiffs: AiDiffChange[]) => void;
}

export function AiDiffModal({
  title,
  summaryNote,
  diffs,
  telemetry,
  onCancel,
  onApply,
}: AiDiffModalProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    diffs.map((d) => d.id)
  );

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onCancel();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onCancel]);

  function toggleId(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  const selectedDiffs = diffs.filter((d) => selectedIds.includes(d.id));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Сравнение До и После"
      data-testid="ai-diff-modal"
      onClick={onCancel}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-[var(--rf-border)] bg-[var(--rf-surface)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[var(--rf-border)] px-5 py-4">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-[var(--rf-ink)]">
              {title}
            </h2>
            {summaryNote ? (
              <p className="mt-1 text-xs text-[var(--rf-muted)]">
                {summaryNote}
              </p>
            ) : null}
            {telemetry ? (
              <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
                <span className="rounded bg-[var(--rf-subtle)] px-2 py-0.5 font-medium text-[var(--rf-ink)]">
                  Провайдер:{" "}
                  {telemetry.usedProvider === "gemini"
                    ? "Gemini Hydrogen"
                    : "Groq 120B"}{" "}
                  ({telemetry.model}) · {telemetry.latencyMs} мс
                </span>
                {telemetry.fallbackTriggered ? (
                  <span className="inline-flex items-center gap-1 rounded bg-[var(--rf-warn-soft)] px-2 py-0.5 font-medium text-[var(--rf-warn)]">
                    <WarningCircle size={12} weight="fill" />
                    Авто-переход на резервный провайдер
                    {telemetry.fallbackReason
                      ? `: ${telemetry.fallbackReason}`
                      : ""}
                  </span>
                ) : null}
              </div>
            ) : null}
          </div>

          <button
            type="button"
            onClick={onCancel}
            aria-label="Закрыть сравнение"
            className="rounded-md p-1.5 text-[var(--rf-muted)] hover:bg-[var(--rf-subtle)] hover:text-[var(--rf-ink)]"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex items-center justify-between border-b border-[var(--rf-border)] bg-[var(--rf-desk)]/60 px-5 py-2 text-xs">
          <span className="text-[var(--rf-muted)]">
            Выбрано изменений:{" "}
            <strong className="text-[var(--rf-ink)]">
              {selectedDiffs.length} из {diffs.length}
            </strong>
          </span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSelectedIds(diffs.map((d) => d.id))}
              className="font-medium text-[var(--rf-accent)] hover:underline"
            >
              Выбрать все
            </button>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="text-[var(--rf-muted)] hover:underline"
            >
              Снять все
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-5">
          {diffs.length === 0 ? (
            <div className="rounded-lg border border-[var(--rf-border)] bg-[var(--rf-desk)]/40 p-6 text-center text-sm text-[var(--rf-muted)]">
              AI не предложил изменений — текущие формулировки уже выглядят
              аккуратно и точно.
            </div>
          ) : (
            diffs.map((diff) => {
              const checked = selectedIds.includes(diff.id);
              return (
                <div
                  key={diff.id}
                  data-testid={`diff-item-${diff.path}`}
                  className={`rounded-lg border p-3.5 transition-colors ${
                    checked
                      ? "border-[var(--rf-accent)]/50 bg-[var(--rf-surface)]"
                      : "border-[var(--rf-border)] bg-[var(--rf-desk)]/40 opacity-65"
                  }`}
                >
                  <label className="flex cursor-pointer items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleId(diff.id)}
                        className="mt-0.5 h-4 w-4 accent-[var(--rf-accent)]"
                      />
                      <div>
                        <span className="text-xs font-semibold text-[var(--rf-ink)]">
                          {diff.sectionLabel}
                        </span>
                        <p className="mt-0.5 flex items-center gap-1 text-[11px] text-[var(--rf-muted)]">
                          <Info size={12} className="shrink-0" />
                          {diff.reason}
                        </p>
                      </div>
                    </div>
                  </label>

                  <div className="mt-3 grid grid-cols-1 gap-2.5 md:grid-cols-2">
                    <div className="rounded-md border border-red-200 bg-red-50/70 p-2.5">
                      <span className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-red-700">
                        До
                      </span>
                      <p className="whitespace-pre-wrap text-xs leading-relaxed text-zinc-800">
                        {diff.before}
                      </p>
                    </div>
                    <div className="rounded-md border border-emerald-200 bg-emerald-50/70 p-2.5">
                      <span className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-emerald-700">
                        После
                      </span>
                      <p className="whitespace-pre-wrap text-xs leading-relaxed text-zinc-900">
                        {diff.after}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-[var(--rf-border)] bg-[var(--rf-surface)] px-5 py-3">
          <span className="text-[11px] text-[var(--rf-muted)]">
            Применённые правки можно откатить одним шагом через Undo (Ctrl+Z).
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onCancel}
              data-testid="btn-cancel-diff"
              className="rounded-lg border border-[var(--rf-border-strong)] px-3.5 py-1.5 text-xs font-medium text-[var(--rf-ink)] hover:bg-[var(--rf-subtle)]"
            >
              Отменить
            </button>
            <button
              type="button"
              disabled={selectedDiffs.length === 0}
              onClick={() => onApply(selectedDiffs)}
              data-testid="btn-apply-diff"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--rf-accent)] px-4 py-1.5 text-xs font-medium text-white hover:bg-[var(--rf-accent-hover)] disabled:opacity-45"
            >
              <Check size={14} weight="bold" />
              Применить выбранные ({selectedDiffs.length})
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
