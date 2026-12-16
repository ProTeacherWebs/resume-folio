"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  FileArrowUp,
  FilePlus,
  MagnifyingGlass,
  Sparkle,
  WarningCircle,
} from "@phosphor-icons/react";
import type { ResumeProject } from "@/types/resume";
import {
  createDefaultPortfolioConfig,
  createNewProject,
} from "@/lib/resume/defaults";
import {
  createSnapshot,
  createVacancyVariant,
  deleteProject,
  deleteVacancyVariant,
  duplicateProject,
  ensureInitialProjects,
  renameProject,
  restoreSnapshot,
  saveProject,
  setActiveVariant,
} from "@/lib/storage/client-db";
import { TopNav } from "@/components/layout/TopNav";
import { ImportModal } from "./ImportModal";
import { ProjectCard } from "./ProjectCard";
import { VersionHistoryDrawer } from "./VersionHistoryDrawer";

type SortMode = "updated_desc" | "title_asc" | "updated_asc";

export function DashboardClient() {
  const router = useRouter();
  const [projects, setProjects] = useState<ResumeProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [sortMode, setSortMode] = useState<SortMode>("updated_desc");
  const [deleteTarget, setDeleteTarget] = useState<ResumeProject | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [drawerState, setDrawerState] = useState<{
    projectId: string;
    tab: "variants" | "snapshots";
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const list = await ensureInitialProjects();
        if (!cancelled) {
          setProjects(list);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredProjects = useMemo(() => {
    const query = search.trim().toLowerCase();
    const matched = query
      ? projects.filter((project) => {
          const active =
            project.variants.find((v) => v.id === project.activeVariantId) ??
            project.variants[0];
          const haystacks = [
            project.title,
            active?.data.personal.fullName ?? "",
            active?.data.personal.targetRole ?? "",
            ...project.variants.map((v) => v.name),
          ];
          return haystacks.some((item) => item.toLowerCase().includes(query));
        })
      : projects;

    return [...matched].sort((a, b) => {
      if (sortMode === "title_asc") {
        return a.title.localeCompare(b.title, "ru");
      }
      if (sortMode === "updated_asc") {
        return (
          new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime()
        );
      }
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
  }, [projects, search, sortMode]);

  const drawerProject = useMemo(() => {
    if (!drawerState) return null;
    return projects.find((p) => p.id === drawerState.projectId) ?? null;
  }, [projects, drawerState]);

  const totalVariants = useMemo(
    () => projects.reduce((sum, p) => sum + p.variants.length, 0),
    [projects]
  );

  const totalSnapshots = useMemo(
    () => projects.reduce((sum, p) => sum + p.snapshots.length, 0),
    [projects]
  );

  function replaceProjectInState(updated: ResumeProject | null) {
    if (!updated) return;
    setProjects((prev) => {
      const exists = prev.some((p) => p.id === updated.id);
      if (!exists) return [updated, ...prev];
      return prev.map((p) => (p.id === updated.id ? updated : p));
    });
  }

  async function handleCreateProject(withDemo: boolean) {
    const created = createNewProject({ withDemo });
    await saveProject(created);
    setProjects((prev) => [created, ...prev]);
    router.push(`/editor/${created.id}`);
  }

  async function handleRename(id: string, title: string) {
    const updated = await renameProject(id, title);
    replaceProjectInState(updated);
  }

  async function handleDuplicate(id: string) {
    const duplicated = await duplicateProject(id);
    if (duplicated) {
      setProjects((prev) => [duplicated, ...prev]);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    const id = deleteTarget.id;
    await deleteProject(id);
    setProjects((prev) => prev.filter((p) => p.id !== id));
    if (drawerState?.projectId === id) {
      setDrawerState(null);
    }
    setDeleteTarget(null);
  }

  async function handleSelectVariant(projectId: string, variantId: string) {
    const updated = await setActiveVariant(projectId, variantId);
    replaceProjectInState(updated);
  }

  async function handleCreateVariant(
    projectId: string,
    name: string,
    sourceVariantId?: string
  ) {
    const updated = await createVacancyVariant(projectId, name, sourceVariantId);
    replaceProjectInState(updated);
  }

  async function handleDeleteVariant(projectId: string, variantId: string) {
    const updated = await deleteVacancyVariant(projectId, variantId);
    replaceProjectInState(updated);
  }

  async function handleCreateSnapshot(projectId: string, label: string) {
    const updated = await createSnapshot(projectId, label);
    replaceProjectInState(updated);
  }

  async function handleRestoreSnapshot(projectId: string, snapshotId: string) {
    const updated = await restoreSnapshot(projectId, snapshotId);
    replaceProjectInState(updated);
  }

  return (
    <div className="min-h-screen bg-[var(--rf-desk)]">
      <TopNav
        rightSlot={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setImportOpen(true)}
              data-testid="btn-dashboard-import"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--rf-border-strong)] bg-[var(--rf-surface)] px-3 py-1.5 text-xs font-medium text-[var(--rf-ink)] transition-colors hover:bg-[var(--rf-subtle)]"
            >
              <FileArrowUp size={15} />
              <span className="hidden sm:inline">Импорт PDF / DOCX</span>
            </button>
            <button
              type="button"
              onClick={() => void handleCreateProject(true)}
              className="hidden items-center gap-1.5 rounded-lg border border-[var(--rf-border-strong)] bg-[var(--rf-surface)] px-3 py-1.5 text-xs font-medium text-[var(--rf-ink)] transition-colors hover:bg-[var(--rf-subtle)] md:inline-flex"
            >
              <Sparkle size={15} />
              Из демо-примера
            </button>
            <button
              type="button"
              onClick={() => void handleCreateProject(false)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--rf-accent)] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[var(--rf-accent-hover)]"
            >
              <FilePlus size={15} weight="bold" />
              Новое резюме
            </button>
          </div>
        }
      />

      <main className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6">
        <section className="flex flex-col justify-between gap-4 border-b border-[var(--rf-border)] pb-6 md:flex-row md:items-end">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-[var(--rf-ink)]">
              Проекты резюме и портфолио
            </h1>
            <p className="mt-1 text-sm text-[var(--rf-muted)]">
              Создавайте резюме формата A4, ведите версии под конкретные
              вакансии и собирайте мини-сайт портфолио без регистрации.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--rf-muted)]">
            <div className="rounded-lg border border-[var(--rf-border)] bg-[var(--rf-surface)] px-3 py-2">
              <span className="font-semibold text-[var(--rf-ink)]">
                {projects.length}
              </span>{" "}
              проектов
            </div>
            <div className="rounded-lg border border-[var(--rf-border)] bg-[var(--rf-surface)] px-3 py-2">
              <span className="font-semibold text-[var(--rf-ink)]">
                {totalVariants}
              </span>{" "}
              версий под вакансии
            </div>
            <div className="rounded-lg border border-[var(--rf-border)] bg-[var(--rf-surface)] px-3 py-2">
              <span className="font-semibold text-[var(--rf-ink)]">
                {totalSnapshots}
              </span>{" "}
              снимков истории
            </div>
          </div>
        </section>

        <section className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-md">
            <MagnifyingGlass
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--rf-faint)]"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Поиск по названию, ФИО, должности или вакансии…"
              aria-label="Поиск проектов"
              className="w-full rounded-lg border border-[var(--rf-border-strong)] bg-[var(--rf-surface)] py-2 pl-9 pr-3 text-sm text-[var(--rf-ink)] outline-none focus:border-[var(--rf-accent)]"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as SortMode)}
              aria-label="Сортировка проектов"
              className="rounded-lg border border-[var(--rf-border-strong)] bg-[var(--rf-surface)] px-3 py-2 text-xs font-medium text-[var(--rf-ink)] outline-none focus:border-[var(--rf-accent)]"
            >
              <option value="updated_desc">Сначала недавно изменённые</option>
              <option value="title_asc">По названию (А–Я)</option>
              <option value="updated_asc">Сначала старые</option>
            </select>
          </div>
        </section>

        {loading ? (
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-[420px] animate-pulse rounded-xl border border-[var(--rf-border)] bg-[var(--rf-surface)]"
              />
            ))}
          </div>
        ) : filteredProjects.length === 0 ? (
          <div className="mt-10 rounded-xl border border-dashed border-[var(--rf-border-strong)] bg-[var(--rf-surface)] p-10 text-center">
            <h2 className="text-base font-semibold text-[var(--rf-ink)]">
              {projects.length === 0
                ? "У вас пока нет сохранённых резюме"
                : "По вашему запросу ничего не найдено"}
            </h2>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-[var(--rf-muted)]">
              {projects.length === 0
                ? "Начните с чистого листа A4 или откройте готовый демонстрационный профиль с примерами достижений и проектов."
                : "Попробуйте изменить поисковый запрос или сбросить фильтр."}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              {projects.length === 0 ? (
                <>
                  <button
                    type="button"
                    onClick={() => void handleCreateProject(false)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--rf-accent)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--rf-accent-hover)]"
                  >
                    <FilePlus size={16} weight="bold" />
                    Создать с нуля
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCreateProject(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--rf-border-strong)] bg-[var(--rf-surface)] px-4 py-2 text-sm font-medium text-[var(--rf-ink)] hover:bg-[var(--rf-subtle)]"
                  >
                    <Sparkle size={16} />
                    Загрузить демо-резюме
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="rounded-lg border border-[var(--rf-border-strong)] px-4 py-2 text-sm font-medium text-[var(--rf-ink)] hover:bg-[var(--rf-subtle)]"
                >
                  Сбросить поиск
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredProjects.map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
                onRename={handleRename}
                onDuplicate={handleDuplicate}
                onRequestDelete={setDeleteTarget}
                onSelectVariant={handleSelectVariant}
                onOpenDrawer={(target, tab) =>
                  setDrawerState({ projectId: target.id, tab })
                }
              />
            ))}
          </div>
        )}
      </main>

      {drawerProject ? (
        <VersionHistoryDrawer
          key={`${drawerProject.id}-${drawerState?.tab ?? "variants"}`}
          project={drawerProject}
          initialTab={drawerState?.tab ?? "variants"}
          onClose={() => setDrawerState(null)}
          onSelectVariant={handleSelectVariant}
          onCreateVariant={handleCreateVariant}
          onDeleteVariant={handleDeleteVariant}
          onCreateSnapshot={handleCreateSnapshot}
          onRestoreSnapshot={handleRestoreSnapshot}
        />
      ) : null}

      {importOpen ? (
        <ImportModal
          confirmLabel="Создать проект из файла"
          onClose={() => setImportOpen(false)}
          onConfirm={async (importedData, fileName) => {
            const title =
              importedData.personal.fullName.trim() ||
              fileName.replace(/\.(pdf|docx)$/i, "");
            const created = createNewProject({
              title: `Резюме — ${title}`,
              withDemo: false,
            });
            created.variants[0].data = importedData;
            created.snapshots[0].data = importedData;
            created.portfolio = createDefaultPortfolioConfig(importedData);
            await saveProject(created);
            setProjects((prev) => [created, ...prev]);
            setImportOpen(false);
            router.push(`/editor/${created.id}`);
          }}
        />
      ) : null}

      {deleteTarget ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/40 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label="Подтверждение удаления проекта"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            className="w-full max-w-sm rounded-xl border border-[var(--rf-border)] bg-[var(--rf-surface)] p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="rounded-lg bg-[var(--rf-danger-soft)] p-2 text-[var(--rf-danger)]">
                <WarningCircle size={20} weight="fill" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-[var(--rf-ink)]">
                  Удалить проект?
                </h2>
                <p className="mt-1 text-sm text-[var(--rf-muted)]">
                  «{deleteTarget.title}» и все его версии под вакансии будут
                  удалены из локального хранилища без возможности восстановления.
                </p>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-lg border border-[var(--rf-border-strong)] px-3.5 py-1.5 text-sm font-medium text-[var(--rf-ink)] hover:bg-[var(--rf-subtle)]"
              >
                Отмена
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmDelete()}
                className="rounded-lg bg-[var(--rf-danger)] px-3.5 py-1.5 text-sm font-medium text-white hover:bg-red-700"
              >
                Удалить
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
