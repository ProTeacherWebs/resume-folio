"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Briefcase,
  Eye,
  Palette,
  PencilSimpleLine,
  Sparkle,
} from "@phosphor-icons/react";
import type {
  AiDiffChange,
  AiProviderChoice,
  ProviderTelemetry,
} from "@/types/ai";
import type {
  ResumeData,
  ResumeDesign,
  ResumeProject,
  VacancyContext,
} from "@/types/resume";
import { applyAiDiffChanges } from "@/lib/ai/diff-applier";
import {
  canRedo,
  canUndo,
  createHistory,
  pushHistory,
  redoHistory,
  undoHistory,
  type HistoryStack,
} from "@/lib/editor/history";
import {
  createSnapshot,
  createVacancyVariant,
  deleteVacancyVariant,
  getPreferredProvider,
  getProject,
  restoreSnapshot,
  saveProject,
  setActiveVariant,
  setPreferredProvider,
} from "@/lib/storage/client-db";
import { TopNav } from "@/components/layout/TopNav";
import { ImportModal } from "@/components/dashboard/ImportModal";
import { VersionHistoryDrawer } from "@/components/dashboard/VersionHistoryDrawer";
import { A4SheetStack } from "@/components/a4/A4SheetStack";
import { AiAssistantPanel } from "@/components/ai/AiAssistantPanel";
import { AiDiffModal } from "@/components/ai/AiDiffModal";
import { VacancyMatchPanel } from "@/components/ai/VacancyMatchPanel";
import { downloadResumeFile } from "@/lib/export/client-download";
import { StepWizardForm } from "./StepWizardForm";
import { DesignPanel } from "./DesignPanel";
import { EditorToolbar } from "./EditorToolbar";

interface EditorWorkspaceProps {
  projectId: string;
}

export function EditorWorkspace({ projectId }: EditorWorkspaceProps) {
  const [project, setProject] = useState<ResumeProject | null>(null);
  const [history, setHistory] = useState<HistoryStack | null>(null);
  const [loading, setLoading] = useState(true);
  const [saveStatus, setSaveStatus] = useState<"saved" | "saving">("saved");
  const [leftTab, setLeftTab] = useState<
    "data" | "design" | "ai" | "vacancy"
  >("data");
  const [mobileView, setMobileView] = useState<"editor" | "preview">("editor");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [exportBusy, setExportBusy] = useState<"pdf" | "docx" | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const [provider, setProvider] = useState<AiProviderChoice>("auto");
  const [lastTelemetry, setLastTelemetry] = useState<ProviderTelemetry | null>(
    null
  );
  const [showHighlights, setShowHighlights] = useState(true);
  const [pendingDiffModal, setPendingDiffModal] = useState<{
    title: string;
    summaryNote: string;
    diffs: AiDiffChange[];
    telemetry: ProviderTelemetry;
  } | null>(null);

  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const projectRef = useRef<ResumeProject | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [found, savedProvider] = await Promise.all([
          getProject(projectId),
          getPreferredProvider(),
        ]);
        if (cancelled) return;
        setProvider(savedProvider);
        if (found) {
          const active =
            found.variants.find((v) => v.id === found.activeVariantId) ??
            found.variants[0];
          projectRef.current = found;
          setProject(found);
          setHistory(
            createHistory({
              data: active.data,
              design: active.design,
            })
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }
    };
  }, [projectId]);

  const persistProjectDebounced = useCallback(
    (updatedProject: ResumeProject) => {
      setSaveStatus("saving");
      projectRef.current = updatedProject;
      setProject(updatedProject);

      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }
      saveTimerRef.current = setTimeout(() => {
        void saveProject(updatedProject).then(() => {
          setSaveStatus("saved");
        });
      }, 500);
    },
    []
  );

  const scheduleAutosave = useCallback(
    (nextData: ResumeData, nextDesign: ResumeDesign) => {
      const currentProj = projectRef.current;
      if (!currentProj) return;
      const now = new Date().toISOString();
      const updatedProject: ResumeProject = {
        ...currentProj,
        variants: currentProj.variants.map((v) =>
          v.id === currentProj.activeVariantId
            ? { ...v, data: nextData, design: nextDesign, updatedAt: now }
            : v
        ),
        updatedAt: now,
      };
      persistProjectDebounced(updatedProject);
    },
    [persistProjectDebounced]
  );

  const applyPresentState = useCallback(
    (nextData: ResumeData, nextDesign: ResumeDesign) => {
      setHistory((prev) => {
        if (!prev) return prev;
        return pushHistory(prev, { data: nextData, design: nextDesign });
      });
      scheduleAutosave(nextData, nextDesign);
    },
    [scheduleAutosave]
  );

  const handleUndo = useCallback(() => {
    setHistory((prev) => {
      if (!prev || !canUndo(prev)) return prev;
      const nextStack = undoHistory(prev);
      scheduleAutosave(nextStack.present.data, nextStack.present.design);
      return nextStack;
    });
  }, [scheduleAutosave]);

  const handleRedo = useCallback(() => {
    setHistory((prev) => {
      if (!prev || !canRedo(prev)) return prev;
      const nextStack = redoHistory(prev);
      scheduleAutosave(nextStack.present.data, nextStack.present.design);
      return nextStack;
    });
  }, [scheduleAutosave]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isTextInput =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);
      if (isTextInput) return;

      const isMod = event.ctrlKey || event.metaKey;
      if (!isMod) return;

      if (event.key.toLowerCase() === "z" && !event.shiftKey) {
        event.preventDefault();
        handleUndo();
      } else if (
        event.key.toLowerCase() === "y" ||
        (event.key.toLowerCase() === "z" && event.shiftKey)
      ) {
        event.preventDefault();
        handleRedo();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleUndo, handleRedo]);

  function syncFromUpdatedProject(updated: ResumeProject | null) {
    if (!updated) return;
    projectRef.current = updated;
    setProject(updated);
    const active =
      updated.variants.find((v) => v.id === updated.activeVariantId) ??
      updated.variants[0];
    setHistory(createHistory({ data: active.data, design: active.design }));
  }

  function handleSaveCoverLetter(text: string) {
    const currentProj = projectRef.current;
    if (!currentProj) return;
    const now = new Date().toISOString();
    persistProjectDebounced({
      ...currentProj,
      variants: currentProj.variants.map((v) =>
        v.id === currentProj.activeVariantId
          ? { ...v, coverLetter: text, updatedAt: now }
          : v
      ),
      updatedAt: now,
    });
  }

  function handleUpdateVacancyContext(nextCtx: VacancyContext) {
    const currentProj = projectRef.current;
    if (!currentProj) return;
    if (nextCtx.matchResult?.highlights?.length) {
      setShowHighlights(true);
    }
    const now = new Date().toISOString();
    persistProjectDebounced({
      ...currentProj,
      variants: currentProj.variants.map((v) =>
        v.id === currentProj.activeVariantId
          ? { ...v, vacancyContext: nextCtx, updatedAt: now }
          : v
      ),
      updatedAt: now,
    });
  }

  async function handleSaveAsNewVariant(
    variantName: string,
    ctx: VacancyContext
  ) {
    if (!project) return;
    const created = await createVacancyVariant(
      project.id,
      variantName,
      project.activeVariantId
    );
    if (!created) return;
    const now = new Date().toISOString();
    const withCtx: ResumeProject = {
      ...created,
      variants: created.variants.map((v) =>
        v.id === created.activeVariantId
          ? { ...v, vacancyContext: ctx, updatedAt: now }
          : v
      ),
      updatedAt: now,
    };
    await saveProject(withCtx);
    syncFromUpdatedProject(withCtx);
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--rf-desk)]">
        <TopNav title="Редактор A4" />
        <div className="mx-auto max-w-4xl p-8 text-sm text-[var(--rf-muted)]">
          Загрузка редактора резюме…
        </div>
      </div>
    );
  }

  if (!project || !history) {
    return (
      <div className="min-h-screen bg-[var(--rf-desk)]">
        <TopNav title="Проект не найден" />
        <div className="mx-auto max-w-xl p-8">
          <div className="rounded-xl border border-[var(--rf-border)] bg-[var(--rf-surface)] p-6 text-center">
            <h1 className="text-base font-semibold text-[var(--rf-ink)]">
              Резюме не найдено в локальной базе
            </h1>
            <Link
              href="/"
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[var(--rf-accent)] px-4 py-2 text-xs font-medium text-white"
            >
              <ArrowLeft size={14} />
              Вернуться к проектам
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const activeVariant =
    project.variants.find((v) => v.id === project.activeVariantId) ??
    project.variants[0];
  const activeHighlights =
    activeVariant.vacancyContext?.matchResult?.highlights ?? [];

  async function handleExport(format: "pdf" | "docx") {
    if (!project || !history) return;
    setExportBusy(format);
    setExportError(null);
    try {
      await downloadResumeFile(
        format,
        history.present.data,
        history.present.design,
        project.title
      );
    } catch (err) {
      setExportError(
        err instanceof Error ? err.message : "Ошибка при экспорте файла"
      );
    } finally {
      setExportBusy(null);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[var(--rf-desk)]">
      <TopNav
        title={project.title}
        subtitle={activeVariant.name}
        rightSlot={
          <EditorToolbar
            projectId={project.id}
            variants={project.variants}
            activeVariantId={activeVariant.id}
            canUndo={canUndo(history)}
            canRedo={canRedo(history)}
            saveStatus={saveStatus}
            provider={provider}
            lastTelemetry={lastTelemetry}
            exportBusy={exportBusy}
            onChangeProvider={(next) => {
              setProvider(next);
              void setPreferredProvider(next);
            }}
            onUndo={handleUndo}
            onRedo={handleRedo}
            onSelectVariant={(variantId) => {
              void setActiveVariant(project.id, variantId).then(
                syncFromUpdatedProject
              );
            }}
            onOpenVersions={() => setDrawerOpen(true)}
            onOpenImport={() => setImportOpen(true)}
            onExportPdf={() => void handleExport("pdf")}
            onExportDocx={() => void handleExport("docx")}
          />
        }
      />

      {exportError ? (
        <div className="no-print border-b border-red-200 bg-[var(--rf-danger-soft)] px-4 py-2 text-xs text-[var(--rf-danger)]">
          {exportError}
        </div>
      ) : null}

      <div className="no-print grid grid-cols-2 border-b border-[var(--rf-border)] bg-[var(--rf-surface)] p-1.5 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileView("editor")}
          className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium ${
            mobileView === "editor"
              ? "bg-[var(--rf-ink)] text-white"
              : "text-[var(--rf-muted)]"
          }`}
        >
          <PencilSimpleLine size={15} />
          Редактор
        </button>
        <button
          type="button"
          onClick={() => setMobileView("preview")}
          className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium ${
            mobileView === "preview"
              ? "bg-[var(--rf-ink)] text-white"
              : "text-[var(--rf-muted)]"
          }`}
        >
          <Eye size={15} />
          Лист A4
        </button>
      </div>

      <div className="flex flex-1 flex-col lg:h-[calc(100vh-56px)] lg:flex-row lg:overflow-hidden">
        <aside
          className={`no-print flex-col border-r border-[var(--rf-border)] bg-[var(--rf-surface)] lg:flex lg:w-[460px] lg:shrink-0 xl:w-[500px] ${
            mobileView === "editor" ? "flex flex-1 lg:flex-none" : "hidden"
          }`}
        >
          <div className="grid grid-cols-4 border-b border-[var(--rf-border)] bg-[var(--rf-surface)] px-1.5 pt-2">
            <button
              type="button"
              onClick={() => setLeftTab("data")}
              className={`flex items-center justify-center gap-1 border-b-2 py-2.5 text-xs font-semibold transition-colors ${
                leftTab === "data"
                  ? "border-[var(--rf-accent)] text-[var(--rf-accent)]"
                  : "border-transparent text-[var(--rf-muted)] hover:text-[var(--rf-ink)]"
              }`}
            >
              <PencilSimpleLine size={14} />
              Данные
            </button>
            <button
              type="button"
              onClick={() => setLeftTab("design")}
              data-testid="tab-design"
              className={`flex items-center justify-center gap-1 border-b-2 py-2.5 text-xs font-semibold transition-colors ${
                leftTab === "design"
                  ? "border-[var(--rf-accent)] text-[var(--rf-accent)]"
                  : "border-transparent text-[var(--rf-muted)] hover:text-[var(--rf-ink)]"
              }`}
            >
              <Palette size={14} />
              Дизайн
            </button>
            <button
              type="button"
              onClick={() => setLeftTab("ai")}
              data-testid="tab-ai"
              className={`flex items-center justify-center gap-1 border-b-2 py-2.5 text-xs font-semibold transition-colors ${
                leftTab === "ai"
                  ? "border-[var(--rf-accent)] text-[var(--rf-accent)]"
                  : "border-transparent text-[var(--rf-muted)] hover:text-[var(--rf-ink)]"
              }`}
            >
              <Sparkle size={14} />
              AI
            </button>
            <button
              type="button"
              onClick={() => setLeftTab("vacancy")}
              data-testid="tab-vacancy"
              className={`flex items-center justify-center gap-1 border-b-2 py-2.5 text-xs font-semibold transition-colors ${
                leftTab === "vacancy"
                  ? "border-[var(--rf-accent)] text-[var(--rf-accent)]"
                  : "border-transparent text-[var(--rf-muted)] hover:text-[var(--rf-ink)]"
              }`}
            >
              <Briefcase size={14} />
              Вакансия
            </button>
          </div>

          <div className="flex min-h-0 flex-1 flex-col">
            {leftTab === "data" ? (
              <StepWizardForm
                data={history.present.data}
                onChange={(nextData) =>
                  applyPresentState(nextData, history.present.design)
                }
              />
            ) : leftTab === "design" ? (
              <DesignPanel
                design={history.present.design}
                onChange={(nextDesign) =>
                  applyPresentState(history.present.data, nextDesign)
                }
              />
            ) : leftTab === "ai" ? (
              <AiAssistantPanel
                resumeData={history.present.data}
                provider={provider}
                savedCoverLetter={activeVariant.coverLetter}
                onTelemetry={setLastTelemetry}
                onOpenDiff={setPendingDiffModal}
                onSaveCoverLetter={handleSaveCoverLetter}
              />
            ) : (
              <VacancyMatchPanel
                key={activeVariant.id}
                resumeData={history.present.data}
                provider={provider}
                vacancyContext={activeVariant.vacancyContext}
                showHighlights={showHighlights}
                onToggleHighlights={() => setShowHighlights((s) => !s)}
                onUpdateVacancyContext={handleUpdateVacancyContext}
                onSaveAsNewVariant={handleSaveAsNewVariant}
                onTelemetry={setLastTelemetry}
                onOpenAdaptDiff={setPendingDiffModal}
              />
            )}
          </div>
        </aside>

        <main
          className={`min-w-0 flex-1 overflow-hidden bg-[var(--rf-desk)] ${
            mobileView === "preview"
              ? "flex flex-col"
              : "hidden lg:flex lg:flex-col"
          }`}
        >
          <A4SheetStack
            data={history.present.data}
            design={history.present.design}
            onChangeData={(nextData) =>
              applyPresentState(nextData, history.present.design)
            }
            highlights={activeHighlights}
            showHighlights={showHighlights}
            onToggleHighlights={() => setShowHighlights((s) => !s)}
          />
        </main>
      </div>

      {pendingDiffModal ? (
        <AiDiffModal
          title={pendingDiffModal.title}
          summaryNote={pendingDiffModal.summaryNote}
          diffs={pendingDiffModal.diffs}
          telemetry={pendingDiffModal.telemetry}
          onCancel={() => setPendingDiffModal(null)}
          onApply={(selectedDiffs) => {
            const nextData = applyAiDiffChanges(
              history.present.data,
              selectedDiffs
            );
            applyPresentState(nextData, history.present.design);
            setPendingDiffModal(null);
          }}
        />
      ) : null}

      {importOpen ? (
        <ImportModal
          provider={provider}
          confirmLabel="Заменить поля текущей версии"
          onClose={() => setImportOpen(false)}
          onConfirm={(importedData) => {
            applyPresentState(
              {
                ...importedData,
                personal: {
                  ...importedData.personal,
                  photoDataUrl:
                    history.present.data.personal.photoDataUrl ??
                    importedData.personal.photoDataUrl,
                },
              },
              history.present.design
            );
            setImportOpen(false);
          }}
        />
      ) : null}

      {drawerOpen ? (
        <VersionHistoryDrawer
          key={project.id}
          project={project}
          initialTab="variants"
          onClose={() => setDrawerOpen(false)}
          onSelectVariant={async (pId, vId) => {
            syncFromUpdatedProject(await setActiveVariant(pId, vId));
          }}
          onCreateVariant={async (pId, name, sourceId) => {
            syncFromUpdatedProject(
              await createVacancyVariant(pId, name, sourceId)
            );
          }}
          onDeleteVariant={async (pId, vId) => {
            syncFromUpdatedProject(await deleteVacancyVariant(pId, vId));
          }}
          onCreateSnapshot={async (pId, label) => {
            syncFromUpdatedProject(await createSnapshot(pId, label));
          }}
          onRestoreSnapshot={async (pId, snapId) => {
            syncFromUpdatedProject(await restoreSnapshot(pId, snapId));
          }}
        />
      ) : null}
    </div>
  );
}
