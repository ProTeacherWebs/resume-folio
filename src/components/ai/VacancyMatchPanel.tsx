"use client";

import { useRef, useState } from "react";
import {
  ArrowSquareOut,
  Check,
  CheckCircle,
  Copy,
  FileArrowUp,
  GitBranch,
  GraduationCap,
  Highlighter,
  MagicWand,
  MagnifyingGlass,
  TelegramLogo,
  WarningCircle,
} from "@phosphor-icons/react";
import type {
  AiDiffChange,
  AiProviderChoice,
  ProviderTelemetry,
  TrainerIntegrationResponse,
  VacancyMatchResult,
} from "@/types/ai";
import type { ResumeData, TrainerLinks, VacancyContext } from "@/types/resume";

interface VacancyMatchPanelProps {
  resumeData: ResumeData;
  provider: AiProviderChoice;
  vacancyContext?: VacancyContext;
  showHighlights: boolean;
  onToggleHighlights: () => void;
  onUpdateVacancyContext: (next: VacancyContext) => void;
  onSaveAsNewVariant: (variantName: string, ctx: VacancyContext) => Promise<void>;
  onTelemetry: (telemetry: ProviderTelemetry) => void;
  onOpenAdaptDiff: (payload: {
    title: string;
    summaryNote: string;
    diffs: AiDiffChange[];
    telemetry: ProviderTelemetry;
  }) => void;
}

const PRIORITY_BADGE: Record<
  "critical" | "important" | "nice-to-have",
  { label: string; cls: string }
> = {
  critical: {
    label: "Критично",
    cls: "bg-[var(--rf-danger-soft)] text-[var(--rf-danger)]",
  },
  important: {
    label: "Важно",
    cls: "bg-[var(--rf-warn-soft)] text-[var(--rf-warn)]",
  },
  "nice-to-have": {
    label: "Плюс",
    cls: "bg-[var(--rf-subtle)] text-[var(--rf-muted)]",
  },
};

export function VacancyMatchPanel({
  resumeData,
  provider,
  vacancyContext,
  showHighlights,
  onToggleHighlights,
  onUpdateVacancyContext,
  onSaveAsNewVariant,
  onTelemetry,
  onOpenAdaptDiff,
}: VacancyMatchPanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [jobTitle, setJobTitle] = useState(
    vacancyContext?.jobTitle ?? resumeData.personal.targetRole ?? ""
  );
  const [jobDescription, setJobDescription] = useState(
    vacancyContext?.jobDescription ?? ""
  );
  const [busyMode, setBusyMode] = useState<
    "import" | "analyze" | "adapt" | "trainer" | "branch" | null
  >(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [trainerFeedback, setTrainerFeedback] =
    useState<TrainerIntegrationResponse | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const matchResult = vacancyContext?.matchResult;
  const trainerLinks = vacancyContext?.trainerLinks;

  function persistFields(nextTitle: string, nextDesc: string) {
    onUpdateVacancyContext({
      ...(vacancyContext ?? {}),
      jobTitle: nextTitle,
      jobDescription: nextDesc,
    });
  }

  async function handleFileUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setBusyMode("import");
    setErrorMsg(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/import/vacancy", {
        method: "POST",
        body: fd,
      });
      const json = (await res.json()) as {
        text?: string;
        fileName?: string;
        error?: string;
      };
      if (!res.ok || !json.text) {
        throw new Error(json.error || "Не удалось прочитать файл вакансии");
      }
      setJobDescription(json.text);
      const derivedTitle =
        jobTitle.trim() || file.name.replace(/\.(pdf|docx)$/i, "");
      setJobTitle(derivedTitle);
      persistFields(derivedTitle, json.text);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Ошибка загрузки файла вакансии"
      );
    } finally {
      setBusyMode(null);
    }
  }

  async function runVacancyAi(mode: "analyze" | "adapt") {
    if (jobDescription.trim().length < 15) {
      setErrorMsg("Вставьте описание вакансии (минимум 15 символов)");
      return;
    }

    setBusyMode(mode);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/ai/vacancy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          resumeData,
          jobTitle: jobTitle.trim() || undefined,
          jobDescription,
          provider,
        }),
      });
      const json = (await res.json()) as {
        analysis?: VacancyMatchResult;
        telemetry?: ProviderTelemetry;
        error?: string;
      };
      if (!res.ok || !json.analysis) {
        throw new Error(json.error || "Ошибка анализа вакансии");
      }

      if (json.telemetry) {
        onTelemetry(json.telemetry);
      }

      const resolvedTitle = json.analysis.jobTitle || jobTitle;
      setJobTitle(resolvedTitle);
      onUpdateVacancyContext({
        jobTitle: resolvedTitle,
        jobDescription,
        matchResult: json.analysis,
        trainerLinks: vacancyContext?.trainerLinks,
      });

      if (mode === "adapt" && json.analysis.suggestedDiffs) {
        onOpenAdaptDiff({
          title: `Адаптация под вакансию «${resolvedTitle}»`,
          summaryNote: `Совпадение до правки: ${json.analysis.matchPercentage}%. Выберите формулировки, которые хотите обновить.`,
          diffs: json.analysis.suggestedDiffs,
          telemetry: json.telemetry!,
        });
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Не удалось выполнить анализ"
      );
    } finally {
      setBusyMode(null);
    }
  }

  async function handleSendToTrainer() {
    if (!matchResult) return;
    const missingSkills =
      matchResult.missingRequirements.length > 0
        ? matchResult.missingRequirements.map((m) => m.skill)
        : [matchResult.jobTitle];

    setBusyMode("trainer");
    setErrorMsg(null);
    try {
      const res = await fetch("/api/integrations/trainer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobTitle: matchResult.jobTitle || jobTitle || "Специалист",
          matchPercentage: matchResult.matchPercentage,
          missingSkills,
          jobDescription,
        }),
      });
      const json = (await res.json()) as TrainerIntegrationResponse & {
        error?: string;
      };
      if (!res.ok) {
        throw new Error(json.error || "Ошибка обращения к тренажёру");
      }

      setTrainerFeedback(json);

      if (json.status === "connected" && json.shortCode && json.webUrl) {
        const nextLinks: TrainerLinks = {
          shortCode: json.shortCode,
          webUrl: json.webUrl,
          telegramUrl: json.telegramUrl ?? null,
          createdAt: new Date().toISOString(),
        };
        onUpdateVacancyContext({
          jobTitle: matchResult.jobTitle || jobTitle,
          jobDescription,
          matchResult,
          trainerLinks: nextLinks,
        });
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Не удалось передать пробелы"
      );
    } finally {
      setBusyMode(null);
    }
  }

  async function handleCreateBranch() {
    setBusyMode("branch");
    try {
      const name =
        jobTitle.trim() ||
        matchResult?.jobTitle ||
        "Адаптация под вакансию";
      await onSaveAsNewVariant(name, {
        jobTitle: name,
        jobDescription,
        matchResult,
        trainerLinks,
      });
    } finally {
      setBusyMode(null);
    }
  }

  async function copyLink(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 1800);
    } catch {
      // Буфер обмена может быть недоступен
    }
  }

  const needsPractice =
    matchResult &&
    (matchResult.matchPercentage < 100 ||
      matchResult.missingRequirements.length > 0);

  return (
    <div className="flex-1 space-y-4 overflow-y-auto p-4">
      {errorMsg ? (
        <div
          data-testid="vacancy-error-banner"
          className="flex items-start gap-2 rounded-lg border border-red-200 bg-[var(--rf-danger-soft)] p-3 text-xs text-[var(--rf-danger)]"
        >
          <WarningCircle size={16} className="mt-0.5 shrink-0" weight="fill" />
          <span>{errorMsg}</span>
        </div>
      ) : null}

      <section className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--rf-muted)]">
            Вакансия для анализа
          </h3>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            onChange={(e) => void handleFileUpload(e)}
            className="hidden"
          />
          <button
            type="button"
            disabled={busyMode !== null}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1 rounded-md border border-[var(--rf-border-strong)] bg-[var(--rf-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--rf-ink)] hover:bg-[var(--rf-subtle)]"
          >
            <FileArrowUp size={13} />
            {busyMode === "import" ? "Читаю файл…" : "Загрузить PDF / DOCX"}
          </button>
        </div>

        <input
          type="text"
          value={jobTitle}
          onChange={(e) => {
            setJobTitle(e.target.value);
            persistFields(e.target.value, jobDescription);
          }}
          placeholder="Должность (напр. Senior Frontend Developer)"
          data-testid="vacancy-title-input"
          className="w-full rounded-md border border-[var(--rf-border-strong)] bg-[var(--rf-surface)] px-3 py-1.5 text-xs text-[var(--rf-ink)] outline-none focus:border-[var(--rf-accent)]"
        />

        <textarea
          rows={5}
          value={jobDescription}
          onChange={(e) => {
            setJobDescription(e.target.value);
            persistFields(jobTitle, e.target.value);
          }}
          placeholder="Вставьте полный текст вакансии, требования к стеку и обязанностям…"
          data-testid="vacancy-description-input"
          className="w-full rounded-md border border-[var(--rf-border-strong)] bg-[var(--rf-surface)] p-2.5 text-xs leading-relaxed text-[var(--rf-ink)] outline-none focus:border-[var(--rf-accent)]"
        />

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button
            type="button"
            disabled={busyMode !== null}
            onClick={() => void runVacancyAi("analyze")}
            data-testid="btn-analyze-vacancy"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[var(--rf-ink)] px-3 py-2 text-xs font-medium text-white hover:bg-zinc-800 disabled:opacity-50"
          >
            <MagnifyingGlass size={14} weight="bold" />
            {busyMode === "analyze" ? "Анализирую…" : "Анализировать совпадение"}
          </button>

          <button
            type="button"
            disabled={busyMode !== null}
            onClick={() => void runVacancyAi("adapt")}
            data-testid="btn-adapt-vacancy"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[var(--rf-accent)] px-3 py-2 text-xs font-medium text-white hover:bg-[var(--rf-accent-hover)] disabled:opacity-50"
          >
            <MagicWand size={14} />
            {busyMode === "adapt" ? "Готовлю правки…" : "Адаптировать резюме"}
          </button>
        </div>

        <button
          type="button"
          disabled={busyMode !== null || !jobDescription.trim()}
          onClick={() => void handleCreateBranch()}
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[var(--rf-border-strong)] bg-[var(--rf-surface)] px-3 py-1.5 text-xs font-medium text-[var(--rf-ink)] hover:bg-[var(--rf-subtle)] disabled:opacity-45"
        >
          <GitBranch size={14} />
          Сохранить как отдельную ветку под эту вакансию
        </button>
      </section>

      {matchResult ? (
        <div className="space-y-4 border-t border-[var(--rf-border)] pt-4">
          <div className="rounded-xl border border-[var(--rf-border)] bg-[var(--rf-desk)]/50 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-medium text-[var(--rf-muted)]">
                  Совпадение с вакансией
                </p>
                <p className="text-sm font-semibold text-[var(--rf-ink)]">
                  {matchResult.jobTitle}
                </p>
              </div>
              <div
                data-testid="vacancy-match-score"
                className={`rounded-lg px-3 py-1.5 text-lg font-bold ${
                  matchResult.matchPercentage >= 75
                    ? "bg-[var(--rf-success-soft)] text-[var(--rf-success)]"
                    : matchResult.matchPercentage >= 50
                      ? "bg-[var(--rf-warn-soft)] text-[var(--rf-warn)]"
                      : "bg-[var(--rf-danger-soft)] text-[var(--rf-danger)]"
                }`}
              >
                {matchResult.matchPercentage}%
              </div>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
              {(
                [
                  ["Навыки", matchResult.breakdown.skillsScore],
                  ["Опыт", matchResult.breakdown.experienceScore],
                  ["Стек", matchResult.breakdown.toolsAndStackScore],
                  ["Подача", matchResult.breakdown.presentationScore],
                ] as const
              ).map(([label, val]) => (
                <div key={label} className="space-y-1">
                  <div className="flex justify-between text-[var(--rf-muted)]">
                    <span>{label}</span>
                    <span className="font-semibold text-[var(--rf-ink)]">
                      {val}%
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-[var(--rf-border)]">
                    <div
                      className="h-full rounded-full bg-[var(--rf-accent)]"
                      style={{ width: `${Math.min(100, Math.max(0, val))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={onToggleHighlights}
              className={`mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                showHighlights
                  ? "border-emerald-500 bg-emerald-50 text-emerald-800"
                  : "border-[var(--rf-border-strong)] bg-[var(--rf-surface)] text-[var(--rf-ink)]"
              }`}
            >
              <Highlighter size={14} weight="bold" />
              {showHighlights
                ? `Подсветка на листе A4 включена (${matchResult.highlights.length})`
                : `Включить подсветку на листе A4 (${matchResult.highlights.length})`}
            </button>
          </div>

          {needsPractice ? (
            <div className="space-y-2.5 rounded-xl border border-[var(--rf-accent)]/35 bg-[var(--rf-accent-soft)]/50 p-3.5">
              <div className="flex items-start gap-2.5">
                <GraduationCap
                  size={20}
                  className="mt-0.5 shrink-0 text-[var(--rf-accent)]"
                />
                <div>
                  <h4 className="text-xs font-semibold text-[var(--rf-ink)]">
                    Закройте пробелы в AI-тренажёре
                  </h4>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--rf-muted)]">
                    Передайте должность, описание вакансии и недостающие навыки
                    в тренажёр собеседований и получите персональную ссылку и
                    доступ в Telegram-бот.
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={busyMode !== null}
                onClick={() => void handleSendToTrainer()}
                data-testid="btn-send-to-trainer"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[var(--rf-accent)] px-3 py-2 text-xs font-medium text-white hover:bg-[var(--rf-accent-hover)] disabled:opacity-50"
              >
                <GraduationCap size={15} weight="bold" />
                {busyMode === "trainer"
                  ? "Создаю тренировку…"
                  : "Перейти к тренировке пробелов"}
              </button>

              {trainerLinks ? (
                <div
                  data-testid="trainer-links-box"
                  className="space-y-2 rounded-lg border border-[var(--rf-border)] bg-[var(--rf-surface)] p-2.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[var(--rf-success)]">
                      Персональная сессия готова (#{trainerLinks.shortCode})
                    </span>
                    <button
                      type="button"
                      onClick={() => void copyLink(trainerLinks.webUrl)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--rf-accent)] hover:underline"
                    >
                      {copiedUrl ? <Check size={12} /> : <Copy size={12} />}
                      {copiedUrl ? "Скопировано" : "Копировать"}
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <a
                      href={trainerLinks.webUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-md bg-[var(--rf-ink)] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-zinc-800"
                    >
                      <ArrowSquareOut size={13} />
                      Открыть веб-тренажёр
                    </a>
                    {trainerLinks.telegramUrl ? (
                      <a
                        href={trainerLinks.telegramUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-md border border-[var(--rf-border-strong)] bg-[var(--rf-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--rf-ink)] hover:bg-[var(--rf-subtle)]"
                      >
                        <TelegramLogo size={13} />
                        Telegram-бот
                      </a>
                    ) : null}
                  </div>
                </div>
              ) : null}

              {trainerFeedback?.status === "fallback" ? (
                <div
                  data-testid="trainer-fallback-box"
                  className="space-y-2 rounded-lg border border-amber-200 bg-[var(--rf-surface)] p-2.5 text-[11px]"
                >
                  <p className="text-[var(--rf-warn)]">
                    {trainerFeedback.message}
                  </p>
                  {trainerFeedback.telegramUrl ? (
                    <a
                      href={trainerFeedback.telegramUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-[var(--rf-accent)] hover:underline"
                    >
                      <TelegramLogo size={13} />
                      Открыть Telegram-бот
                    </a>
                  ) : null}
                  {trainerFeedback.localPrepChecklist?.map((item) => (
                    <div
                      key={item.skill}
                      className="rounded border border-[var(--rf-border)] bg-[var(--rf-desk)]/40 p-2"
                    >
                      <div className="font-semibold text-[var(--rf-ink)]">
                        {item.skill}
                      </div>
                      <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[var(--rf-muted)]">
                        {item.questions.map((q, idx) => (
                          <li key={idx}>{q}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}

          {matchResult.matchedRequirements.length > 0 ? (
            <div className="space-y-1.5">
              <h4 className="text-xs font-semibold text-[var(--rf-ink)]">
                Совпавшие требования ({matchResult.matchedRequirements.length})
              </h4>
              <div className="space-y-1.5">
                {matchResult.matchedRequirements.map((item, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg border border-emerald-200 bg-[var(--rf-success-soft)]/60 p-2.5 text-xs"
                  >
                    <div className="flex items-start gap-1.5 font-medium text-emerald-900">
                      <CheckCircle
                        size={14}
                        className="mt-0.5 shrink-0 text-[var(--rf-success)]"
                        weight="fill"
                      />
                      <span>{item.requirement}</span>
                    </div>
                    <p className="mt-0.5 pl-5 text-[11px] text-emerald-800/80">
                      {item.evidenceInResume}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {matchResult.missingRequirements.length > 0 ? (
            <div className="space-y-1.5">
              <h4 className="text-xs font-semibold text-[var(--rf-ink)]">
                Недостающие навыки и пробелы (
                {matchResult.missingRequirements.length})
              </h4>
              <div className="space-y-1.5">
                {matchResult.missingRequirements.map((item, idx) => {
                  const badge = PRIORITY_BADGE[item.priority];
                  return (
                    <div
                      key={idx}
                      className="rounded-lg border border-[var(--rf-border)] bg-[var(--rf-surface)] p-2.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[var(--rf-ink)]">
                          {item.skill}
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${badge.cls}`}
                        >
                          {badge.label}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-[var(--rf-muted)]">
                        {item.explanation}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}

          {matchResult.atsRecommendations.length > 0 ? (
            <div className="space-y-1.5">
              <h4 className="text-xs font-semibold text-[var(--rf-ink)]">
                ATS-рекомендации
              </h4>
              <ul className="list-disc space-y-1 pl-4 text-xs text-[var(--rf-muted)]">
                {matchResult.atsRecommendations.map((rec, idx) => (
                  <li key={idx}>{rec}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
