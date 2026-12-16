"use client";

import { useEffect, useRef, useState } from "react";
import { Highlighter, Warning } from "@phosphor-icons/react";
import { A4_PX, type ResumeData, type ResumeDesign } from "@/types/resume";
import type { ResumeHighlight } from "@/types/ai";
import { paginateResume } from "@/lib/pagination/a4-paginator";
import { A4TemplateRenderer } from "./A4TemplateRenderer";

interface A4SheetStackProps {
  data: ResumeData;
  design: ResumeDesign;
  onChangeData?: (next: ResumeData) => void;
  highlights?: ResumeHighlight[];
  showHighlights?: boolean;
  onToggleHighlights?: () => void;
}

type ZoomMode = "auto" | "0.75" | "1";

export function A4SheetStack({
  data,
  design,
  onChangeData,
  highlights,
  showHighlights = false,
  onToggleHighlights,
}: A4SheetStackProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [containerWidth, setContainerWidth] = useState(820);
  const [zoomMode, setZoomMode] = useState<ZoomMode>("auto");

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.contentRect.width > 0) {
          setContainerWidth(entry.contentRect.width);
        }
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const pagination = paginateResume(data, design);
  const availableWidth = Math.max(280, containerWidth - 32);
  const autoScale = Math.min(1, availableWidth / A4_PX.width);
  const scale = zoomMode === "auto" ? autoScale : Number(zoomMode);
  const lastFill = Math.round(
    (pagination.pages[pagination.pages.length - 1]?.fillRatio ?? 0) * 100
  );

  return (
    <div ref={containerRef} className="flex h-full flex-col">
      <div className="no-print flex flex-wrap items-center justify-between gap-2 border-b border-[var(--rf-border)] bg-[var(--rf-surface)]/80 px-4 py-2 text-xs text-[var(--rf-muted)]">
        <div className="flex items-center gap-3">
          <span>
            Листов A4:{" "}
            <strong
              data-testid="a4-page-count"
              className="text-[var(--rf-ink)]"
            >
              {pagination.pages.length}
            </strong>
          </span>
          <span className="hidden sm:inline">
            Заполненность: <strong>{lastFill}%</strong>
          </span>
          <span className="hidden text-[11px] text-[var(--rf-faint)] md:inline">
            Кликните по тексту на листе для прямого редактирования
          </span>
        </div>

        <div className="flex items-center gap-2">
          {highlights && highlights.length > 0 && onToggleHighlights ? (
            <button
              type="button"
              onClick={onToggleHighlights}
              data-testid="toggle-a4-highlights"
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors ${
                showHighlights
                  ? "border-emerald-500 bg-emerald-50 text-emerald-800"
                  : "border-[var(--rf-border-strong)] bg-[var(--rf-surface)] text-[var(--rf-muted)]"
              }`}
            >
              <Highlighter size={13} weight="bold" />
              Подсветка вакансии ({highlights.length}):{" "}
              {showHighlights ? "Вкл" : "Выкл"}
            </button>
          ) : null}

          <div className="flex items-center gap-1">
            {(
              [
                ["auto", "Авто"],
                ["0.75", "75%"],
                ["1", "100%"],
              ] as const
            ).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                onClick={() => setZoomMode(mode)}
                className={`rounded px-2 py-0.5 text-[11px] font-medium transition-colors ${
                  zoomMode === mode
                    ? "bg-[var(--rf-ink)] text-white"
                    : "bg-[var(--rf-desk)] text-[var(--rf-muted)] hover:text-[var(--rf-ink)]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {pagination.autoFitWarning ? (
        <div className="no-print mx-4 mt-3 flex items-start gap-2 rounded-lg border border-amber-300 bg-[var(--rf-warn-soft)] px-3 py-2 text-xs text-[var(--rf-warn)]">
          <Warning size={16} className="mt-0.5 shrink-0" weight="fill" />
          <span>{pagination.autoFitWarning}</span>
        </div>
      ) : null}

      <div className="flex-1 overflow-auto p-4 sm:p-6">
        <div className="mx-auto flex flex-col items-center gap-6">
          {pagination.pages.map((page) => (
            <div
              key={page.pageIndex}
              style={{
                width: `${Math.round(A4_PX.width * scale)}px`,
                height: `${Math.round(A4_PX.height * scale)}px`,
              }}
              className="relative shrink-0"
            >
              <div
                style={{
                  transform: `scale(${scale})`,
                  transformOrigin: "top left",
                  width: `${A4_PX.width}px`,
                  height: `${A4_PX.height}px`,
                }}
              >
                <A4TemplateRenderer
                  page={page}
                  totalPages={pagination.pages.length}
                  data={data}
                  design={pagination.effectiveDesign}
                  onChangeData={onChangeData}
                  highlights={highlights}
                  showHighlights={showHighlights}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
