"use client";

import { useEffect, useState } from "react";
import {
  ClockCounterClockwise,
  GitBranch,
  Plus,
  Trash,
  X,
} from "@phosphor-icons/react";
import type { ResumeProject } from "@/types/resume";

interface VersionHistoryDrawerProps {
  project: ResumeProject | null;
  initialTab?: "variants" | "snapshots";
  onClose: () => void;
  onSelectVariant: (projectId: string, variantId: string) => Promise<void>;
  onCreateVariant: (
    projectId: string,
    name: string,
    sourceVariantId?: string
  ) => Promise<void>;
  onDeleteVariant: (projectId: string, variantId: string) => Promise<void>;
  onCreateSnapshot: (projectId: string, label: string) => Promise<void>;
  onRestoreSnapshot: (projectId: string, snapshotId: string) => Promise<void>;
}

function formatDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat("ru-RU", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function VersionHistoryDrawer({
  project,
  initialTab = "variants",
  onClose,
  onSelectVariant,
  onCreateVariant,
  onDeleteVariant,
  onCreateSnapshot,
  onRestoreSnapshot,
}: VersionHistoryDrawerProps) {
  const [tab, setTab] = useState<"variants" | "snapshots">(initialTab);
  const [variantName, setVariantName] = useState("");
  const [sourceVariantId, setSourceVariantId] = useState(
    project?.activeVariantId ?? ""
  );
  const [snapshotLabel, setSnapshotLabel] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!project) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [project, onClose]);

  if (!project) return null;

  const variantNameById = new Map(
    project.variants.map((variant) => [variant.id, variant.name])
  );

  async function handleAddVariant(event: React.FormEvent) {
    event.preventDefault();
    if (!project || !variantName.trim() || busy) return;
    setBusy(true);
    try {
      await onCreateVariant(
        project.id,
        variantName.trim(),
        sourceVariantId || project.activeVariantId
      );
      setVariantName("");
    } finally {
      setBusy(false);
    }
  }

  async function handleAddSnapshot(event: React.FormEvent) {
    event.preventDefault();
    if (!project || busy) return;
    setBusy(true);
    try {
      await onCreateSnapshot(
        project.id,
        snapshotLabel.trim() || "Контрольная точка"
      );
      setSnapshotLabel("");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-zinc-950/35 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Версии и история снимков"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-md flex-col border-l border-[var(--rf-border)] bg-[var(--rf-surface)] shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--rf-border)] px-5 py-4">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[var(--rf-muted)]">
              Управление версиями
            </p>
            <h2 className="truncate text-base font-semibold text-[var(--rf-ink)]">
              {project.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть панель версий"
            className="rounded-md p-1.5 text-[var(--rf-muted)] transition-colors hover:bg-[var(--rf-subtle)] hover:text-[var(--rf-ink)]"
          >
            <X size={18} />
          </button>
        </div>

        <div className="grid grid-cols-2 border-b border-[var(--rf-border)] bg-[var(--rf-desk)]/60 p-1">
          <button
            type="button"
            onClick={() => setTab("variants")}
            className={`flex items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-medium transition-colors ${
              tab === "variants"
                ? "bg-[var(--rf-surface)] text-[var(--rf-ink)] shadow-xs"
                : "text-[var(--rf-muted)] hover:text-[var(--rf-ink)]"
            }`}
          >
            <GitBranch size={15} />
            Под вакансии ({project.variants.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("snapshots")}
            className={`flex items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-medium transition-colors ${
              tab === "snapshots"
                ? "bg-[var(--rf-surface)] text-[var(--rf-ink)] shadow-xs"
                : "text-[var(--rf-muted)] hover:text-[var(--rf-ink)]"
            }`}
          >
            <ClockCounterClockwise size={15} />
            Снимки ({project.snapshots.length})
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {tab === "variants" ? (
            <div className="space-y-5">
              <form
                onSubmit={handleAddVariant}
                className="space-y-2.5 rounded-lg border border-[var(--rf-border)] bg-[var(--rf-desk)]/50 p-3.5"
              >
                <p className="text-xs font-semibold text-[var(--rf-ink)]">
                  Создать версию под вакансию
                </p>
                <input
                  type="text"
                  value={variantName}
                  onChange={(e) => setVariantName(e.target.value)}
                  placeholder="Например: Яндекс — Senior Frontend"
                  className="w-full rounded-md border border-[var(--rf-border-strong)] bg-[var(--rf-surface)] px-3 py-1.5 text-sm text-[var(--rf-ink)] outline-none focus:border-[var(--rf-accent)]"
                />
                <div className="flex items-center gap-2">
                  <select
                    value={sourceVariantId}
                    onChange={(e) => setSourceVariantId(e.target.value)}
                    aria-label="Базовая версия для клонирования"
                    className="min-w-0 flex-1 rounded-md border border-[var(--rf-border-strong)] bg-[var(--rf-surface)] px-2.5 py-1.5 text-xs text-[var(--rf-ink)] outline-none focus:border-[var(--rf-accent)]"
                  >
                    {project.variants.map((v) => (
                      <option key={v.id} value={v.id}>
                        Копировать из: {v.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    disabled={!variantName.trim() || busy}
                    className="inline-flex shrink-0 items-center gap-1 rounded-md bg-[var(--rf-accent)] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[var(--rf-accent-hover)] disabled:opacity-50"
                  >
                    <Plus size={14} weight="bold" />
                    Создать
                  </button>
                </div>
              </form>

              <div className="space-y-2">
                {project.variants.map((variant) => {
                  const isActive = variant.id === project.activeVariantId;
                  const matchScore =
                    variant.vacancyContext?.matchResult?.matchPercentage;

                  return (
                    <div
                      key={variant.id}
                      className={`flex items-center justify-between gap-3 rounded-lg border p-3 transition-colors ${
                        isActive
                          ? "border-[var(--rf-accent)] bg-[var(--rf-accent-soft)]/50"
                          : "border-[var(--rf-border)] bg-[var(--rf-surface)]"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onSelectVariant(project.id, variant.id)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-medium text-[var(--rf-ink)]">
                            {variant.name}
                          </span>
                          {variant.isMaster ? (
                            <span className="rounded bg-[var(--rf-subtle)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--rf-muted)]">
                              Базовая
                            </span>
                          ) : null}
                          {typeof matchScore === "number" ? (
                            <span className="rounded bg-[var(--rf-success-soft)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--rf-success)]">
                              {matchScore}%
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-0.5 text-xs text-[var(--rf-muted)]">
                          Обновлена {formatDateTime(variant.updatedAt)}
                        </p>
                      </button>

                      {!variant.isMaster ? (
                        <button
                          type="button"
                          onClick={() =>
                            onDeleteVariant(project.id, variant.id)
                          }
                          aria-label={`Удалить ветку ${variant.name}`}
                          className="rounded-md p-1.5 text-[var(--rf-muted)] transition-colors hover:bg-[var(--rf-danger-soft)] hover:text-[var(--rf-danger)]"
                        >
                          <Trash size={15} />
                        </button>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <form
                onSubmit={handleAddSnapshot}
                className="flex items-center gap-2 rounded-lg border border-[var(--rf-border)] bg-[var(--rf-desk)]/50 p-3"
              >
                <input
                  type="text"
                  value={snapshotLabel}
                  onChange={(e) => setSnapshotLabel(e.target.value)}
                  placeholder="Подпись снимка (напр. Перед отправкой в HR)"
                  className="min-w-0 flex-1 rounded-md border border-[var(--rf-border-strong)] bg-[var(--rf-surface)] px-3 py-1.5 text-xs text-[var(--rf-ink)] outline-none focus:border-[var(--rf-accent)]"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="shrink-0 rounded-md bg-[var(--rf-accent)] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[var(--rf-accent-hover)] disabled:opacity-50"
                >
                  Сохранить
                </button>
              </form>

              {project.snapshots.length === 0 ? (
                <p className="py-6 text-center text-sm text-[var(--rf-muted)]">
                  Сохранённых снимков пока нет.
                </p>
              ) : (
                <div className="space-y-2">
                  {project.snapshots.map((snapshot) => (
                    <div
                      key={snapshot.id}
                      className="flex items-center justify-between gap-3 rounded-lg border border-[var(--rf-border)] bg-[var(--rf-surface)] p-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-[var(--rf-ink)]">
                          {snapshot.label}
                        </p>
                        <p className="mt-0.5 text-xs text-[var(--rf-muted)]">
                          {variantNameById.get(snapshot.variantId) ??
                            "Версия"}{" "}
                          · {formatDateTime(snapshot.createdAt)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onRestoreSnapshot(project.id, snapshot.id)
                        }
                        className="shrink-0 rounded-md border border-[var(--rf-border-strong)] bg-[var(--rf-surface)] px-2.5 py-1 text-xs font-medium text-[var(--rf-ink)] transition-colors hover:bg-[var(--rf-subtle)]"
                      >
                        Откатить
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
