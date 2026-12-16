"use client";

import type {
  FontPairId,
  PageMarginPreset,
  ResumeDesign,
  TemplateId,
} from "@/types/resume";
import {
  ACCENT_PALETTES,
  FONT_PAIR_PRESETS,
  SURFACE_PRESETS,
  TEMPLATE_PRESETS,
  applyTemplateRecommendedDesign,
} from "@/lib/templates/presets";

interface DesignPanelProps {
  design: ResumeDesign;
  onChange: (next: ResumeDesign) => void;
}

function TemplateMiniGlyph({ id, accent }: { id: TemplateId; accent: string }) {
  if (id === "corporate" || id === "creative") {
    return (
      <div className="grid h-10 w-8 grid-cols-[35%_1fr] overflow-hidden rounded-[2px] border border-[var(--rf-border-strong)] bg-white">
        <div
          style={{
            backgroundColor: id === "creative" ? `${accent}26` : "#F4F4F5",
          }}
        />
        <div className="space-y-1 p-1">
          <div className="h-1.5 w-full rounded-xs" style={{ backgroundColor: accent }} />
          <div className="h-1 w-4/5 rounded-xs bg-zinc-300" />
          <div className="h-1 w-3/5 rounded-xs bg-zinc-200" />
        </div>
      </div>
    );
  }
  if (id === "minimal") {
    return (
      <div className="flex h-10 w-8 flex-col gap-1 rounded-[2px] border border-[var(--rf-border-strong)] bg-white p-1">
        <div className="h-1.5 w-4/5 rounded-xs bg-zinc-800" />
        <div className="grid grid-cols-[30%_1fr] gap-1 pt-0.5">
          <div className="h-1 rounded-xs" style={{ backgroundColor: accent }} />
          <div className="h-2 rounded-xs bg-zinc-200" />
        </div>
      </div>
    );
  }
  return (
    <div className="flex h-10 w-8 flex-col gap-1 rounded-[2px] border border-[var(--rf-border-strong)] bg-white p-1">
      <div
        className="h-1.5 w-full rounded-xs"
        style={{ backgroundColor: accent }}
      />
      <div className="h-1 w-4/5 rounded-xs bg-zinc-300" />
      <div className="h-1 w-full rounded-xs bg-zinc-200" />
      <div className="h-1 w-3/4 rounded-xs bg-zinc-200" />
    </div>
  );
}

export function DesignPanel({ design, onChange }: DesignPanelProps) {
  return (
    <div className="flex-1 space-y-6 overflow-y-auto p-4">
      <section className="space-y-2.5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--rf-muted)]">
          Шаблон композиции (5)
        </h3>
        <div className="space-y-2">
          {TEMPLATE_PRESETS.map((tpl) => {
            const active = design.templateId === tpl.id;
            return (
              <button
                key={tpl.id}
                type="button"
                data-testid={`template-card-${tpl.id}`}
                onClick={() =>
                  onChange(applyTemplateRecommendedDesign(design, tpl.id, true))
                }
                className={`flex w-full items-start gap-3 rounded-lg border p-2.5 text-left transition-colors ${
                  active
                    ? "border-[var(--rf-accent)] bg-[var(--rf-accent-soft)]/50"
                    : "border-[var(--rf-border)] bg-[var(--rf-surface)] hover:bg-[var(--rf-desk)]/50"
                }`}
              >
                <TemplateMiniGlyph id={tpl.id} accent={tpl.recommendedAccent} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[var(--rf-ink)]">
                      {tpl.name}
                    </span>
                    {active ? (
                      <span className="rounded bg-[var(--rf-accent)] px-1.5 py-0.5 text-[10px] font-medium text-white">
                        Активен
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-0.5 text-[11px] leading-snug text-[var(--rf-muted)]">
                    {tpl.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <section className="space-y-2.5 border-t border-[var(--rf-border)] pt-4">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--rf-muted)]">
          Акцент и фон листа
        </h3>
        <div className="flex flex-wrap items-center gap-2">
          {ACCENT_PALETTES.map((pal) => (
            <button
              key={pal.id}
              type="button"
              title={pal.name}
              aria-label={`Цвет акцента: ${pal.name}`}
              onClick={() => onChange({ ...design, accentColor: pal.hex })}
              style={{ backgroundColor: pal.hex }}
              className={`h-6 w-6 rounded-full transition-transform ${
                design.accentColor.toLowerCase() === pal.hex.toLowerCase()
                  ? "scale-110 ring-2 ring-[var(--rf-ink)] ring-offset-2"
                  : "hover:scale-105"
              }`}
            />
          ))}
          <label className="inline-flex items-center gap-1 rounded-md border border-[var(--rf-border-strong)] bg-[var(--rf-surface)] px-2 py-1 text-[11px] text-[var(--rf-muted)]">
            Свой:
            <input
              type="color"
              value={design.accentColor}
              onChange={(e) =>
                onChange({ ...design, accentColor: e.target.value })
              }
              className="h-4 w-5 cursor-pointer border-0 bg-transparent p-0"
            />
          </label>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1">
          {SURFACE_PRESETS.map((surf) => {
            const active =
              design.surfaceColor.toLowerCase() === surf.surfaceHex.toLowerCase();
            return (
              <button
                key={surf.id}
                type="button"
                onClick={() =>
                  onChange({
                    ...design,
                    surfaceColor: surf.surfaceHex,
                    textColor: surf.textHex,
                  })
                }
                className={`flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-left text-xs ${
                  active
                    ? "border-[var(--rf-accent)] bg-[var(--rf-accent-soft)]/40 font-medium"
                    : "border-[var(--rf-border)] bg-[var(--rf-surface)]"
                }`}
              >
                <span
                  style={{ backgroundColor: surf.surfaceHex }}
                  className="h-4 w-4 shrink-0 rounded border border-[var(--rf-border-strong)]"
                />
                <span className="truncate">{surf.name}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="space-y-3 border-t border-[var(--rf-border)] pt-4">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--rf-muted)]">
          Типографика и отступы A4
        </h3>

        <label className="block space-y-1">
          <span className="text-[11px] font-medium text-[var(--rf-muted)]">
            Шрифтовая пара
          </span>
          <select
            value={design.fontPair}
            onChange={(e) =>
              onChange({ ...design, fontPair: e.target.value as FontPairId })
            }
            className="w-full rounded-md border border-[var(--rf-border-strong)] bg-[var(--rf-surface)] px-2.5 py-1.5 text-xs text-[var(--rf-ink)]"
          >
            {Object.values(FONT_PAIR_PRESETS).map((pair) => (
              <option key={pair.id} value={pair.id}>
                {pair.name} — {pair.description}
              </option>
            ))}
          </select>
        </label>

        <div className="space-y-2.5 text-xs">
          <label className="block">
            <div className="mb-1 flex justify-between text-[11px] text-[var(--rf-muted)]">
              <span>Размер текста</span>
              <span className="font-semibold text-[var(--rf-ink)]">
                {design.baseFontSizePt.toFixed(1)} pt
              </span>
            </div>
            <input
              type="range"
              min={8.5}
              max={11.5}
              step={0.5}
              value={design.baseFontSizePt}
              onChange={(e) =>
                onChange({ ...design, baseFontSizePt: Number(e.target.value) })
              }
              className="w-full accent-[var(--rf-accent)]"
            />
          </label>

          <label className="block">
            <div className="mb-1 flex justify-between text-[11px] text-[var(--rf-muted)]">
              <span>Масштаб заголовков</span>
              <span className="font-semibold text-[var(--rf-ink)]">
                {design.headingScale.toFixed(2)}×
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={1.35}
              step={0.05}
              value={design.headingScale}
              onChange={(e) =>
                onChange({ ...design, headingScale: Number(e.target.value) })
              }
              className="w-full accent-[var(--rf-accent)]"
            />
          </label>

          <label className="block">
            <div className="mb-1 flex justify-between text-[11px] text-[var(--rf-muted)]">
              <span>Межстрочный интервал</span>
              <span className="font-semibold text-[var(--rf-ink)]">
                {design.lineHeight.toFixed(2)}
              </span>
            </div>
            <input
              type="range"
              min={1.2}
              max={1.6}
              step={0.04}
              value={design.lineHeight}
              onChange={(e) =>
                onChange({ ...design, lineHeight: Number(e.target.value) })
              }
              className="w-full accent-[var(--rf-accent)]"
            />
          </label>
        </div>

        <div className="space-y-1">
          <span className="text-[11px] font-medium text-[var(--rf-muted)]">
            Поля страницы A4
          </span>
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                ["narrow", "Узкие (10 мм)"],
                ["normal", "Стандарт (15 мм)"],
                ["wide", "Широкие (20 мм)"],
              ] as Array<[PageMarginPreset, string]>
            ).map(([preset, label]) => (
              <button
                key={preset}
                type="button"
                onClick={() => onChange({ ...design, pageMarginMm: preset })}
                className={`rounded-md border px-2 py-1.5 text-[11px] font-medium ${
                  design.pageMarginMm === preset
                    ? "border-[var(--rf-accent)] bg-[var(--rf-accent-soft)] text-[var(--rf-accent)]"
                    : "border-[var(--rf-border)] bg-[var(--rf-surface)] text-[var(--rf-muted)]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <label className="flex items-center justify-between gap-3 rounded-lg border border-[var(--rf-border)] bg-[var(--rf-desk)]/50 p-3">
          <div>
            <span className="block text-xs font-semibold text-[var(--rf-ink)]">
              Автоподгон под 1 страницу
            </span>
            <span className="text-[11px] text-[var(--rf-muted)]">
              Безопасно сжимает кегль и поля при переполнении
            </span>
          </div>
          <input
            type="checkbox"
            checked={design.autoFitOnePage}
            onChange={(e) =>
              onChange({ ...design, autoFitOnePage: e.target.checked })
            }
            className="h-4 w-4 accent-[var(--rf-accent)]"
          />
        </label>
      </section>
    </div>
  );
}
