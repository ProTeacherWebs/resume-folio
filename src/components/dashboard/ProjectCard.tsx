"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Check,
  ClockCounterClockwise,
  Copy,
  FilePdf,
  FileText,
  GitBranch,
  Globe,
  PencilSimple,
  Plus,
  Trash,
  X,
} from "@phosphor-icons/react";
import type { ResumeProject } from "@/types/resume";
import { downloadResumeFile } from "@/lib/export/client-download";
import { MiniA4Preview } from "./MiniA4Preview";

interface ProjectCardProps {
  project: ResumeProject;
  onRename: (id: string, title: string) => Promise<void>;
  onDuplicate: (id: string) => Promise<void>;
  onRequestDelete: (project: ResumeProject) => void;
  onSelectVariant: (projectId: string, variantId: string) => Promise<void>;
  onOpenDrawer: (
    project: ResumeProject,
    tab: "variants" | "snapshots"
  ) => void;
}

function formatUpdatedDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("ru-RU", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function ProjectCard({
  project,
  onRename,
  onDuplicate,
  onRequestDelete,
  onSelectVariant,
  onOpenDrawer,
}: ProjectCardProps) {
  const [editingTitle, setEditingTitle] = useState(false);
  const [draftTitle, setDraftTitle] = useState(project.title);

  const activeVariant =
    project.variants.find((v) => v.id === project.activeVariantId) ??
    project.variants[0];

  async function commitRename() {
    const trimmed = draftTitle.trim();
    setEditingTitle(false);
    if (!trimmed || trimmed === project.title) {
      setDraftTitle(project.title);
      return;
    }
    await onRename(project.id, trimmed);
  }

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-[var(--rf-border)] bg-[var(--rf-surface)] transition-shadow hover:shadow-md">
      <div className="bg-[var(--rf-desk)]/85 p-4 pb-3">
        <Link
          href={`/editor/${project.id}`}
          aria-label={`Открыть в редакторе: ${project.title}`}
          className="mx-auto block max-w-[210px]"
        >
          <MiniA4Preview variant={activeVariant} />
        </Link>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-2">
          {editingTitle ? (
            <div className="flex flex-1 items-center gap-1.5">
              <input
                type="text"
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") void commitRename();
                  if (e.key === "Escape") {
                    setDraftTitle(project.title);
                    setEditingTitle(false);
                  }
                }}
                autoFocus
                aria-label="Новое название проекта"
                className="min-w-0 flex-1 rounded-md border border-[var(--rf-accent)] bg-[var(--rf-surface)] px-2 py-1 text-sm font-semibold text-[var(--rf-ink)] outline-none"
              />
              <button
                type="button"
                onClick={() => void commitRename()}
                aria-label="Сохранить название"
                className="rounded p-1 text-[var(--rf-success)] hover:bg-[var(--rf-success-soft)]"
              >
                <Check size={15} weight="bold" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setDraftTitle(project.title);
                  setEditingTitle(false);
                }}
                aria-label="Отменить переименование"
                className="rounded p-1 text-[var(--rf-muted)] hover:bg-[var(--rf-subtle)]"
              >
                <X size={15} />
              </button>
            </div>
          ) : (
            <div className="flex min-w-0 flex-1 items-center gap-1.5">
              <Link
                href={`/editor/${project.id}`}
                className="truncate text-sm font-semibold text-[var(--rf-ink)] hover:text-[var(--rf-accent)]"
              >
                {project.title}
              </Link>
              <button
                type="button"
                onClick={() => {
                  setDraftTitle(project.title);
                  setEditingTitle(true);
                }}
                aria-label={`Переименовать ${project.title}`}
                className="shrink-0 rounded p-1 text-[var(--rf-faint)] transition-colors hover:bg-[var(--rf-subtle)] hover:text-[var(--rf-ink)]"
              >
                <PencilSimple size={14} />
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--rf-muted)]">
          <span>Обновлено {formatUpdatedDate(project.updatedAt)}</span>
          {project.publishedSlug ? (
            <Link
              href={`/p/${project.publishedSlug}`}
              className="inline-flex items-center gap-1 font-medium text-[var(--rf-accent)] hover:underline"
            >
              <Globe size={13} />
              /p/{project.publishedSlug}
            </Link>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-medium text-[var(--rf-muted)]">
            <span className="inline-flex items-center gap-1">
              <GitBranch size={13} />
              Версии ({project.variants.length})
            </span>
            <button
              type="button"
              onClick={() => onOpenDrawer(project, "variants")}
              className="inline-flex items-center gap-0.5 text-[var(--rf-accent)] hover:underline"
            >
              <Plus size={12} weight="bold" />
              Под вакансию
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {project.variants.slice(0, 3).map((variant) => {
              const isActive = variant.id === activeVariant.id;
              return (
                <button
                  key={variant.id}
                  type="button"
                  onClick={() => void onSelectVariant(project.id, variant.id)}
                  className={`max-w-[160px] truncate rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors ${
                    isActive
                      ? "border-[var(--rf-accent)] bg-[var(--rf-accent-soft)] text-[var(--rf-accent)]"
                      : "border-[var(--rf-border)] bg-[var(--rf-desk)]/60 text-[var(--rf-muted)] hover:text-[var(--rf-ink)]"
                  }`}
                >
                  {variant.name}
                </button>
              );
            })}
            {project.variants.length > 3 ? (
              <button
                type="button"
                onClick={() => onOpenDrawer(project, "variants")}
                className="rounded-md border border-[var(--rf-border)] px-2 py-0.5 text-[11px] text-[var(--rf-muted)] hover:bg-[var(--rf-subtle)]"
              >
                +{project.variants.length - 3}
              </button>
            ) : null}
          </div>
        </div>

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-[var(--rf-border)] pt-3">
          <div className="flex items-center gap-1.5">
            <Link
              href={`/editor/${project.id}`}
              className="inline-flex items-center gap-1.5 rounded-md bg-[var(--rf-ink)] px-2.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-zinc-800"
            >
              <FileText size={14} />
              Редактор A4
            </Link>
            <Link
              href={`/portfolio/${project.id}`}
              className="inline-flex items-center gap-1.5 rounded-md border border-[var(--rf-border-strong)] bg-[var(--rf-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--rf-ink)] transition-colors hover:bg-[var(--rf-subtle)]"
            >
              <Globe size={14} />
              Портфолио
            </Link>
          </div>

          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={() =>
                void downloadResumeFile(
                  "pdf",
                  activeVariant.data,
                  activeVariant.design,
                  project.title
                )
              }
              title="Скачать векторный PDF"
              aria-label={`Скачать PDF ${project.title}`}
              className="rounded-md p-1.5 text-[var(--rf-muted)] transition-colors hover:bg-[var(--rf-subtle)] hover:text-red-600"
            >
              <FilePdf size={15} />
            </button>
            <button
              type="button"
              onClick={() => onOpenDrawer(project, "snapshots")}
              title="История версий и снимки"
              aria-label={`История версий ${project.title}`}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1.5 text-xs text-[var(--rf-muted)] transition-colors hover:bg-[var(--rf-subtle)] hover:text-[var(--rf-ink)]"
            >
              <ClockCounterClockwise size={15} />
              <span>{project.snapshots.length}</span>
            </button>
            <button
              type="button"
              onClick={() => void onDuplicate(project.id)}
              title="Дублировать проект"
              aria-label={`Дублировать ${project.title}`}
              className="rounded-md p-1.5 text-[var(--rf-muted)] transition-colors hover:bg-[var(--rf-subtle)] hover:text-[var(--rf-ink)]"
            >
              <Copy size={15} />
            </button>
            <button
              type="button"
              onClick={() => onRequestDelete(project)}
              title="Удалить проект"
              aria-label={`Удалить ${project.title}`}
              className="rounded-md p-1.5 text-[var(--rf-muted)] transition-colors hover:bg-[var(--rf-danger-soft)] hover:text-[var(--rf-danger)]"
            >
              <Trash size={15} />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
