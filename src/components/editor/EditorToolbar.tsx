"use client";

import Link from "next/link";
import {
  ArrowClockwise,
  ArrowCounterClockwise,
  ClockCounterClockwise,
  FileArrowUp,
  FileDoc,
  FilePdf,
  Globe,
  Printer,
} from "@phosphor-icons/react";
import type { AiProviderChoice, ProviderTelemetry } from "@/types/ai";
import type { ResumeVariant } from "@/types/resume";
import { ProviderSelector } from "@/components/layout/ProviderSelector";

interface EditorToolbarProps {
  projectId: string;
  variants: ResumeVariant[];
  activeVariantId: string;
  canUndo: boolean;
  canRedo: boolean;
  saveStatus: "saved" | "saving";
  provider: AiProviderChoice;
  lastTelemetry?: ProviderTelemetry | null;
  exportBusy: "pdf" | "docx" | null;
  onChangeProvider: (next: AiProviderChoice) => void;
  onUndo: () => void;
  onRedo: () => void;
  onSelectVariant: (variantId: string) => void;
  onOpenVersions: () => void;
  onOpenImport: () => void;
  onExportPdf: () => void;
  onExportDocx: () => void;
}

export function EditorToolbar({
  projectId,
  variants,
  activeVariantId,
  canUndo,
  canRedo,
  saveStatus,
  provider,
  lastTelemetry,
  exportBusy,
  onChangeProvider,
  onUndo,
  onRedo,
  onSelectVariant,
  onOpenVersions,
  onOpenImport,
  onExportPdf,
  onExportDocx,
}: EditorToolbarProps) {
  return (
    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
      <ProviderSelector
        value={provider}
        onChange={onChangeProvider}
        lastTelemetry={lastTelemetry}
      />

      <div className="flex items-center rounded-lg border border-[var(--rf-border)] bg-[var(--rf-desk)] p-0.5">
        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          title="Отменить (Ctrl+Z)"
          aria-label="Отменить"
          data-testid="btn-undo"
          className="rounded-md p-1.5 text-[var(--rf-ink)] transition-colors hover:bg-[var(--rf-surface)] disabled:opacity-35"
        >
          <ArrowCounterClockwise size={15} />
        </button>
        <button
          type="button"
          onClick={onRedo}
          disabled={!canRedo}
          title="Повторить (Ctrl+Y)"
          aria-label="Повторить"
          data-testid="btn-redo"
          className="rounded-md p-1.5 text-[var(--rf-ink)] transition-colors hover:bg-[var(--rf-surface)] disabled:opacity-35"
        >
          <ArrowClockwise size={15} />
        </button>
      </div>

      <span
        data-testid="autosave-status"
        className="hidden text-[11px] font-medium text-[var(--rf-muted)] xl:inline"
      >
        {saveStatus === "saving" ? "Сохранение…" : "Сохранено"}
      </span>

      <select
        value={activeVariantId}
        onChange={(e) => onSelectVariant(e.target.value)}
        aria-label="Активная версия резюме"
        className="max-w-[140px] rounded-lg border border-[var(--rf-border-strong)] bg-[var(--rf-surface)] px-2 py-1.5 text-xs font-medium text-[var(--rf-ink)] outline-none focus:border-[var(--rf-accent)]"
      >
        {variants.map((v) => (
          <option key={v.id} value={v.id}>
            {v.name}
          </option>
        ))}
      </select>

      <button
        type="button"
        onClick={onOpenVersions}
        title="Версии и снимки"
        className="inline-flex items-center gap-1 rounded-lg border border-[var(--rf-border-strong)] bg-[var(--rf-surface)] px-2 py-1.5 text-xs font-medium text-[var(--rf-ink)] hover:bg-[var(--rf-subtle)]"
      >
        <ClockCounterClockwise size={14} />
        <span className="hidden xl:inline">Версии</span>
      </button>

      <button
        type="button"
        onClick={onOpenImport}
        data-testid="btn-editor-import"
        title="Импортировать резюме из PDF или DOCX"
        className="inline-flex items-center gap-1 rounded-lg border border-[var(--rf-border-strong)] bg-[var(--rf-surface)] px-2 py-1.5 text-xs font-medium text-[var(--rf-ink)] hover:bg-[var(--rf-subtle)]"
      >
        <FileArrowUp size={14} />
        <span className="hidden lg:inline">Импорт</span>
      </button>

      <button
        type="button"
        disabled={exportBusy !== null}
        onClick={onExportPdf}
        data-testid="btn-export-pdf"
        className="inline-flex items-center gap-1 rounded-lg border border-[var(--rf-border-strong)] bg-[var(--rf-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--rf-ink)] hover:bg-[var(--rf-subtle)] disabled:opacity-50"
      >
        <FilePdf size={14} className="text-red-600" />
        <span>{exportBusy === "pdf" ? "…" : "PDF"}</span>
      </button>

      <button
        type="button"
        disabled={exportBusy !== null}
        onClick={onExportDocx}
        data-testid="btn-export-docx"
        className="inline-flex items-center gap-1 rounded-lg border border-[var(--rf-border-strong)] bg-[var(--rf-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--rf-ink)] hover:bg-[var(--rf-subtle)] disabled:opacity-50"
      >
        <FileDoc size={14} className="text-blue-600" />
        <span>{exportBusy === "docx" ? "…" : "DOCX"}</span>
      </button>

      <button
        type="button"
        onClick={() => window.print()}
        title="Печать A4"
        aria-label="Печать A4"
        className="hidden rounded-lg border border-[var(--rf-border-strong)] bg-[var(--rf-surface)] p-1.5 text-[var(--rf-ink)] hover:bg-[var(--rf-subtle)] sm:inline-flex"
      >
        <Printer size={14} />
      </button>

      <Link
        href={`/portfolio/${projectId}`}
        className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--rf-ink)] px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800"
      >
        <Globe size={14} />
        <span className="hidden sm:inline">Портфолио</span>
      </Link>
    </div>
  );
}
