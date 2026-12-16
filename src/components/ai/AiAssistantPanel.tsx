"use client";

import { useState } from "react";
import {
  Check,
  Copy,
  DownloadSimple,
  EnvelopeSimple,
  MagicWand,
  ShieldCheck,
  Sparkle,
  Translate,
  WarningCircle,
} from "@phosphor-icons/react";
import type {
  AiAssistAction,
  AiDiffChange,
  AiProviderChoice,
  AiTone,
  ProviderTelemetry,
} from "@/types/ai";
import type { ResumeData } from "@/types/resume";

interface AiAssistantPanelProps {
  resumeData: ResumeData;
  provider: AiProviderChoice;
  savedCoverLetter?: string;
  onTelemetry: (telemetry: ProviderTelemetry) => void;
  onOpenDiff: (payload: {
    title: string;
    summaryNote: string;
    diffs: AiDiffChange[];
    telemetry: ProviderTelemetry;
  }) => void;
  onSaveCoverLetter: (text: string) => void;
}

export function AiAssistantPanel({
  resumeData,
  provider,
  savedCoverLetter,
  onTelemetry,
  onOpenDiff,
  onSaveCoverLetter,
}: AiAssistantPanelProps) {
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [customInstruction, setCustomInstruction] = useState("");
  const [tone, setTone] = useState<AiTone>("corporate");
  const [targetLanguage, setTargetLanguage] = useState("English");
  const [vacancyForLetter, setVacancyForLetter] = useState("");
  const [copiedLetter, setCopiedLetter] = useState(false);

  async function runAssist(opts: {
    action: AiAssistAction;
    modalTitle: string;
    tone?: AiTone;
    targetLanguage?: string;
    jobDescription?: string;
    customInstruction?: string;
  }) {
    setBusyAction(opts.action);
    setErrorMsg(null);
    try {
      const response = await fetch("/api/ai/assist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: opts.action,
          resumeData,
          tone: opts.tone,
          targetLanguage: opts.targetLanguage,
          jobDescription: opts.jobDescription,
          customInstruction: opts.customInstruction,
          provider,
        }),
      });

      const payload = (await response.json()) as {
        diffs?: AiDiffChange[];
        coverLetter?: string;
        summaryNote?: string;
        telemetry?: ProviderTelemetry;
        error?: string;
      };

      if (!response.ok) {
        throw new Error(payload.error || "Ошибка запроса к AI-сервису");
      }

      if (payload.telemetry) {
        onTelemetry(payload.telemetry);
      }

      if (opts.action === "cover-letter" && payload.coverLetter) {
        onSaveCoverLetter(payload.coverLetter);
        return;
      }

      onOpenDiff({
        title: opts.modalTitle,
        summaryNote: payload.summaryNote ?? "",
        diffs: payload.diffs ?? [],
        telemetry: payload.telemetry!,
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Не удалось выполнить запрос к AI"
      );
    } finally {
      setBusyAction(null);
    }
  }

  async function handleCopyLetter() {
    if (!savedCoverLetter) return;
    try {
      await navigator.clipboard.writeText(savedCoverLetter);
      setCopiedLetter(true);
      setTimeout(() => setCopiedLetter(false), 1800);
    } catch {
      // Буфер обмена может быть недоступен
    }
  }

  function handleDownloadLetter() {
    if (!savedCoverLetter) return;
    const blob = new Blob([savedCoverLetter], {
      type: "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "cover-letter.txt";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="flex-1 space-y-5 overflow-y-auto p-4">
      <div className="flex items-start gap-2.5 rounded-lg border border-[var(--rf-border)] bg-[var(--rf-desk)]/60 p-3 text-xs text-[var(--rf-muted)]">
        <ShieldCheck
          size={18}
          className="mt-0.5 shrink-0 text-[var(--rf-accent)]"
        />
        <p className="leading-relaxed">
          AI улучшает только ваши реальные формулировки без выдумывания опыта
          и всегда открывает окно сравнения <strong>«До / После»</strong> перед
          внесением правок.
        </p>
      </div>

      {errorMsg ? (
        <div
          data-testid="ai-error-banner"
          className="flex items-start gap-2 rounded-lg border border-red-200 bg-[var(--rf-danger-soft)] p-3 text-xs text-[var(--rf-danger)]"
        >
          <WarningCircle size={16} className="mt-0.5 shrink-0" weight="fill" />
          <span>{errorMsg}</span>
        </div>
      ) : null}

      <section className="space-y-2.5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--rf-muted)]">
          Быстрая редактура резюме
        </h3>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button
            type="button"
            disabled={busyAction !== null}
            data-testid="btn-ai-improve"
            onClick={() =>
              void runAssist({
                action: "improve",
                modalTitle: "Улучшение формулировок (STAR / XYZ)",
              })
            }
            className="flex items-center justify-center gap-1.5 rounded-lg border border-[var(--rf-border-strong)] bg-[var(--rf-surface)] px-3 py-2 text-xs font-medium text-[var(--rf-ink)] transition-colors hover:bg-[var(--rf-subtle)] disabled:opacity-50"
          >
            <MagicWand size={15} className="text-[var(--rf-accent)]" />
            {busyAction === "improve"
              ? "Анализирую…"
              : "Улучшить формулировки"}
          </button>

          <button
            type="button"
            disabled={busyAction !== null}
            data-testid="btn-ai-proofread"
            onClick={() =>
              void runAssist({
                action: "proofread",
                modalTitle: "Исправление ошибок и стиля",
              })
            }
            className="flex items-center justify-center gap-1.5 rounded-lg border border-[var(--rf-border-strong)] bg-[var(--rf-surface)] px-3 py-2 text-xs font-medium text-[var(--rf-ink)] transition-colors hover:bg-[var(--rf-subtle)] disabled:opacity-50"
          >
            <Sparkle size={15} className="text-[var(--rf-accent)]" />
            {busyAction === "proofread" ? "Проверяю…" : "Исправить ошибки"}
          </button>
        </div>

        <div className="space-y-2 rounded-lg border border-[var(--rf-border)] bg-[var(--rf-surface)] p-3">
          <label className="block text-[11px] font-medium text-[var(--rf-muted)]">
            Своя инструкция для AI
          </label>
          <textarea
            rows={2}
            value={customInstruction}
            onChange={(e) => setCustomInstruction(e.target.value)}
            placeholder="Например: сократи описания опыта на 25% и выдели опыт с Next.js"
            className="w-full rounded-md border border-[var(--rf-border-strong)] px-2.5 py-1.5 text-xs outline-none focus:border-[var(--rf-accent)]"
          />
          <button
            type="button"
            disabled={busyAction !== null || !customInstruction.trim()}
            onClick={() =>
              void runAssist({
                action: "improve",
                modalTitle: "Правка по вашей инструкции",
                customInstruction,
              })
            }
            className="rounded-md bg-[var(--rf-ink)] px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800 disabled:opacity-45"
          >
            {busyAction === "improve" ? "Выполняю…" : "Предложить правки"}
          </button>
        </div>
      </section>

      <section className="space-y-2.5 border-t border-[var(--rf-border)] pt-4">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--rf-muted)]">
          Тональность и перевод
        </h3>

        <div className="flex items-center gap-2">
          <select
            value={tone}
            onChange={(e) => setTone(e.target.value as AiTone)}
            aria-label="Тональность резюме"
            className="min-w-0 flex-1 rounded-md border border-[var(--rf-border-strong)] bg-[var(--rf-surface)] px-2.5 py-1.5 text-xs"
          >
            <option value="corporate">Деловой (Enterprise)</option>
            <option value="concise">Лаконичный</option>
            <option value="executive">Лидерский / Руководитель</option>
            <option value="friendly">Продуктовый / Стартап</option>
          </select>
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() =>
              void runAssist({
                action: "tone",
                modalTitle: "Смена тональности резюме",
                tone,
              })
            }
            className="shrink-0 rounded-md border border-[var(--rf-border-strong)] bg-[var(--rf-surface)] px-3 py-1.5 text-xs font-medium text-[var(--rf-ink)] hover:bg-[var(--rf-subtle)] disabled:opacity-50"
          >
            {busyAction === "tone" ? "Меняю…" : "Сменить тон"}
          </button>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={targetLanguage}
            onChange={(e) => setTargetLanguage(e.target.value)}
            aria-label="Язык перевода резюме"
            className="min-w-0 flex-1 rounded-md border border-[var(--rf-border-strong)] bg-[var(--rf-surface)] px-2.5 py-1.5 text-xs"
          >
            <option value="English">Английский (English)</option>
            <option value="Русский">Русский</option>
            <option value="Deutsch">Немецкий (Deutsch)</option>
            <option value="Español">Испанский (Español)</option>
            <option value="Français">Французский (Français)</option>
          </select>
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() =>
              void runAssist({
                action: "translate",
                modalTitle: `Перевод резюме (${targetLanguage})`,
                targetLanguage,
              })
            }
            className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[var(--rf-border-strong)] bg-[var(--rf-surface)] px-3 py-1.5 text-xs font-medium text-[var(--rf-ink)] hover:bg-[var(--rf-subtle)] disabled:opacity-50"
          >
            <Translate size={14} />
            {busyAction === "translate" ? "Перевожу…" : "Перевести"}
          </button>
        </div>
      </section>

      <section className="space-y-2.5 border-t border-[var(--rf-border)] pt-4">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--rf-muted)]">
          Сопроводительное письмо (Cover Letter)
        </h3>
        <textarea
          rows={3}
          value={vacancyForLetter}
          onChange={(e) => setVacancyForLetter(e.target.value)}
          placeholder="Опционально вставьте текст или ключевые требования вакансии…"
          className="w-full rounded-md border border-[var(--rf-border-strong)] bg-[var(--rf-surface)] px-2.5 py-1.5 text-xs outline-none focus:border-[var(--rf-accent)]"
        />
        <button
          type="button"
          disabled={busyAction !== null}
          data-testid="btn-ai-cover-letter"
          onClick={() =>
            void runAssist({
              action: "cover-letter",
              modalTitle: "Сопроводительное письмо",
              jobDescription: vacancyForLetter,
            })
          }
          className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--rf-accent)] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[var(--rf-accent-hover)] disabled:opacity-50"
        >
          <EnvelopeSimple size={15} />
          {busyAction === "cover-letter"
            ? "Генерирую письмо…"
            : "Сгенерировать письмо"}
        </button>

        {savedCoverLetter ? (
          <div className="space-y-2 rounded-lg border border-[var(--rf-border)] bg-[var(--rf-surface)] p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--rf-ink)]">
                Готовое письмо
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void handleCopyLetter()}
                  className="inline-flex items-center gap-1 rounded border border-[var(--rf-border)] px-2 py-1 text-[11px] text-[var(--rf-ink)] hover:bg-[var(--rf-subtle)]"
                >
                  {copiedLetter ? <Check size={12} /> : <Copy size={12} />}
                  {copiedLetter ? "Скопировано" : "Копировать"}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadLetter}
                  className="inline-flex items-center gap-1 rounded border border-[var(--rf-border)] px-2 py-1 text-[11px] text-[var(--rf-ink)] hover:bg-[var(--rf-subtle)]"
                >
                  <DownloadSimple size={12} />
                  .TXT
                </button>
              </div>
            </div>
            <textarea
              rows={7}
              value={savedCoverLetter}
              onChange={(e) => onSaveCoverLetter(e.target.value)}
              data-testid="cover-letter-textarea"
              className="w-full rounded-md border border-[var(--rf-border)] bg-[var(--rf-desk)]/40 p-2.5 text-xs leading-relaxed text-[var(--rf-ink)] outline-none focus:border-[var(--rf-accent)]"
            />
          </div>
        ) : null}
      </section>
    </div>
  );
}
