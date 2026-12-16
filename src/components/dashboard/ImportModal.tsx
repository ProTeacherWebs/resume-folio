"use client";

import { useEffect, useRef, useState } from "react";
import {
  Check,
  FileArrowUp,
  Sparkle,
  WarningCircle,
  X,
} from "@phosphor-icons/react";
import type { AiProviderChoice, ProviderTelemetry } from "@/types/ai";
import type { ResumeData } from "@/types/resume";

interface ImportModalProps {
  provider?: AiProviderChoice;
  confirmLabel?: string;
  onClose: () => void;
  onConfirm: (data: ResumeData, fileName: string) => Promise<void> | void;
}

export function ImportModal({
  provider = "auto",
  confirmLabel = "Применить в резюме",
  onClose,
  onConfirm,
}: ImportModalProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<{
    resumeData: ResumeData;
    fileName: string;
    rawTextPreview: string;
    telemetry: ProviderTelemetry;
  } | null>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  async function handleFileSelect(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setBusy(true);
    setErrorMsg(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("provider", provider);
      const res = await fetch("/api/import/resume", {
        method: "POST",
        body: fd,
      });
      const json = (await res.json()) as {
        resumeData?: ResumeData;
        fileName?: string;
        rawTextPreview?: string;
        telemetry?: ProviderTelemetry;
        error?: string;
      };
      if (!res.ok || !json.resumeData) {
        throw new Error(json.error || "Ошибка импорта резюме");
      }
      setResult({
        resumeData: json.resumeData,
        fileName: json.fileName ?? file.name,
        rawTextPreview: json.rawTextPreview ?? "",
        telemetry: json.telemetry!,
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Не удалось разобрать файл"
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Импорт резюме из PDF или DOCX"
      data-testid="import-resume-modal"
      onClick={onClose}
    >
      <div
        className="flex max-h-[85vh] w-full max-w-xl flex-col overflow-hidden rounded-xl border border-[var(--rf-border)] bg-[var(--rf-surface)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--rf-border)] px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-[var(--rf-ink)]">
              Импорт резюме из PDF или DOCX
            </h2>
            <p className="mt-0.5 text-xs text-[var(--rf-muted)]">
              AI извлечёт контакты, опыт, образование, проекты и навыки без
              выдумывания данных.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть окно импорта"
            className="rounded-md p-1.5 text-[var(--rf-muted)] hover:bg-[var(--rf-subtle)]"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          <input
            ref={fileRef}
            type="file"
            accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            onChange={(e) => void handleFileSelect(e)}
            data-testid="import-resume-file-input"
            className="hidden"
          />

          <button
            type="button"
            disabled={busy}
            onClick={() => fileRef.current?.click()}
            className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[var(--rf-border-strong)] bg-[var(--rf-desk)]/50 p-6 text-center transition-colors hover:border-[var(--rf-accent)] hover:bg-[var(--rf-accent-soft)]/30 disabled:opacity-60"
          >
            <FileArrowUp size={28} className="text-[var(--rf-accent)]" />
            <span className="text-sm font-medium text-[var(--rf-ink)]">
              {busy
                ? "Извлекаю текст и структурирую резюме…"
                : "Выберите файл .PDF или .DOCX (до 10 МБ)"}
            </span>
          </button>

          {errorMsg ? (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-[var(--rf-danger-soft)] p-3 text-xs text-[var(--rf-danger)]">
              <WarningCircle
                size={16}
                className="mt-0.5 shrink-0"
                weight="fill"
              />
              <span>{errorMsg}</span>
            </div>
          ) : null}

          {result ? (
            <div
              data-testid="import-preview-card"
              className="space-y-3 rounded-xl border border-[var(--rf-border)] bg-[var(--rf-desk)]/40 p-4 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--rf-ink)]">
                  <Sparkle size={14} className="text-[var(--rf-accent)]" />
                  Распознано из «{result.fileName}»
                </span>
                <span className="rounded bg-[var(--rf-surface)] px-2 py-0.5 text-[11px] text-[var(--rf-muted)] ring-1 ring-[var(--rf-border)]">
                  {result.telemetry.usedProvider === "gemini"
                    ? "Gemini Hydrogen"
                    : "Groq 120B"}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 rounded-lg bg-[var(--rf-surface)] p-3">
                <div>
                  <span className="text-[10px] uppercase text-[var(--rf-faint)]">
                    Имя
                  </span>
                  <p className="font-semibold text-[var(--rf-ink)]">
                    {result.resumeData.personal.fullName || "—"}
                  </p>
                </div>
                <div>
                  <span className="text-[10px] uppercase text-[var(--rf-faint)]">
                    Должность
                  </span>
                  <p className="font-semibold text-[var(--rf-ink)]">
                    {result.resumeData.personal.targetRole || "—"}
                  </p>
                </div>
                <div>
                  <span className="text-[10px] uppercase text-[var(--rf-faint)]">
                    Опыт и проекты
                  </span>
                  <p className="text-[var(--rf-ink)]">
                    {result.resumeData.experience.length} мест работы ·{" "}
                    {result.resumeData.projects.length} проектов
                  </p>
                </div>
                <div>
                  <span className="text-[10px] uppercase text-[var(--rf-faint)]">
                    Навыки и образование
                  </span>
                  <p className="text-[var(--rf-ink)]">
                    {result.resumeData.skillGroups.reduce(
                      (acc, g) => acc + g.items.length,
                      0
                    )}{" "}
                    навыков · {result.resumeData.education.length} ВУЗ(ов)
                  </p>
                </div>
              </div>
            </div>
          ) : null}
        </div>

        <div className="flex justify-end gap-2 border-t border-[var(--rf-border)] px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[var(--rf-border-strong)] px-3.5 py-1.5 text-xs font-medium text-[var(--rf-ink)] hover:bg-[var(--rf-subtle)]"
          >
            Отмена
          </button>
          <button
            type="button"
            disabled={!result || busy}
            onClick={() => {
              if (result) {
                void onConfirm(result.resumeData, result.fileName);
              }
            }}
            data-testid="btn-confirm-import"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--rf-accent)] px-4 py-1.5 text-xs font-medium text-white hover:bg-[var(--rf-accent-hover)] disabled:opacity-45"
          >
            <Check size={14} weight="bold" />
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
