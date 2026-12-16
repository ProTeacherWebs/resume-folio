"use client";

import type { ResumeVariant } from "@/types/resume";

interface MiniA4PreviewProps {
  variant: ResumeVariant;
}

const TEMPLATE_LABELS: Record<ResumeVariant["design"]["templateId"], string> = {
  classic: "Классический",
  minimal: "Минималистичный",
  corporate: "Корпоративный",
  creative: "Креативный",
  tech: "Технологичный",
};

export function MiniA4Preview({ variant }: MiniA4PreviewProps) {
  const { data, design } = variant;
  const fullName = data.personal.fullName.trim() || "Без имени";
  const targetRole = data.personal.targetRole.trim() || "Желаемая должность";
  const topSkills = data.skillGroups.flatMap((g) => g.items).slice(0, 6);
  const topExp = data.experience.slice(0, 2);
  const isEmpty =
    !data.personal.fullName.trim() &&
    !data.summary.trim() &&
    data.experience.length === 0;

  const isTwoCol =
    design.templateId === "corporate" || design.templateId === "creative";
  const isTech = design.templateId === "tech";
  const isMinimal = design.templateId === "minimal";

  return (
    <div
      className="relative aspect-[210/297] w-full overflow-hidden rounded-md border border-[var(--rf-border)] shadow-[0_2px_10px_rgba(24,24,27,0.06)] transition-transform duration-200 group-hover:-translate-y-0.5"
      style={{
        backgroundColor: design.surfaceColor || "#FFFFFF",
        color: design.textColor || "#18181B",
      }}
    >
      <div className="flex h-full flex-col p-3.5 text-[8px] leading-[1.35]">
        {isEmpty ? (
          <div className="flex h-full flex-col items-center justify-center rounded border border-dashed border-[var(--rf-border-strong)] p-3 text-center">
            <span className="text-[10px] font-medium text-[var(--rf-muted)]">
              Пустой лист A4
            </span>
            <span className="mt-1 text-[8px] text-[var(--rf-faint)]">
              Откройте редактор, чтобы заполнить разделы
            </span>
          </div>
        ) : isTwoCol ? (
          <div className="grid h-full grid-cols-[34%_1fr] gap-2.5">
            <div
              className="flex flex-col gap-2 rounded-sm p-2"
              style={{
                backgroundColor:
                  design.templateId === "creative"
                    ? `${design.accentColor}14`
                    : "rgba(24,24,27,0.03)",
                borderRight:
                  design.templateId === "corporate"
                    ? `1px solid ${design.accentColor}30`
                    : undefined,
              }}
            >
              <div>
                <div
                  className="truncate text-[9px] font-bold"
                  style={{ color: design.accentColor }}
                >
                  {fullName}
                </div>
                <div className="mt-0.5 line-clamp-2 text-[7px] opacity-80">
                  {targetRole}
                </div>
              </div>
              {topSkills.length > 0 ? (
                <div className="mt-1 space-y-1">
                  <div className="text-[6.5px] font-semibold uppercase tracking-wider opacity-60">
                    Навыки
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {topSkills.map((skill, idx) => (
                      <span
                        key={`${skill}-${idx}`}
                        className="rounded-[2px] px-1 py-0.5 text-[6px]"
                        style={{
                          backgroundColor: `${design.accentColor}18`,
                          color: design.textColor,
                        }}
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>

            <div className="flex flex-col gap-2 pt-0.5">
              {data.summary ? (
                <div>
                  <div
                    className="mb-0.5 border-b pb-0.5 text-[6.5px] font-bold uppercase tracking-wider"
                    style={{
                      borderColor: `${design.accentColor}40`,
                      color: design.accentColor,
                    }}
                  >
                    Профиль
                  </div>
                  <p className="line-clamp-3 text-[7px] opacity-85">
                    {data.summary}
                  </p>
                </div>
              ) : null}

              {topExp.length > 0 ? (
                <div className="space-y-1.5">
                  <div
                    className="border-b pb-0.5 text-[6.5px] font-bold uppercase tracking-wider"
                    style={{
                      borderColor: `${design.accentColor}40`,
                      color: design.accentColor,
                    }}
                  >
                    Опыт
                  </div>
                  {topExp.map((exp) => (
                    <div key={exp.id}>
                      <div className="truncate font-semibold">{exp.role}</div>
                      <div className="truncate text-[6.5px] opacity-70">
                        {exp.company}
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        ) : (
          <div className="flex h-full flex-col gap-2">
            <div
              className="pb-1.5"
              style={{
                borderBottom: isMinimal
                  ? "none"
                  : `1.5px ${isTech ? "dashed" : "solid"} ${design.accentColor}`,
              }}
            >
              <div className="flex items-baseline justify-between gap-2">
                <span
                  className={`truncate text-[10.5px] font-bold ${
                    isTech ? "font-mono" : ""
                  }`}
                >
                  {fullName}
                </span>
                {data.personal.city ? (
                  <span className="shrink-0 text-[6.5px] opacity-60">
                    {data.personal.city}
                  </span>
                ) : null}
              </div>
              <div
                className="truncate text-[7.5px] font-medium"
                style={{ color: design.accentColor }}
              >
                {targetRole}
              </div>
            </div>

            {data.summary ? (
              <p className="line-clamp-3 text-[7px] opacity-85">
                {data.summary}
              </p>
            ) : null}

            {topExp.length > 0 ? (
              <div className="space-y-1.5">
                <div
                  className="text-[6.5px] font-bold uppercase tracking-wider"
                  style={{ color: design.accentColor }}
                >
                  Опыт работы
                </div>
                {topExp.map((exp) => (
                  <div key={exp.id} className="space-y-0.5">
                    <div className="flex items-baseline justify-between gap-1">
                      <span className="truncate font-semibold">{exp.role}</span>
                      <span className="shrink-0 text-[6px] opacity-60">
                        {exp.startDate}
                      </span>
                    </div>
                    <div className="truncate text-[6.5px] opacity-70">
                      {exp.company}
                    </div>
                  </div>
                ))}
              </div>
            ) : null}

            {topSkills.length > 0 ? (
              <div className="mt-auto flex flex-wrap gap-1 pt-1">
                {topSkills.map((skill, idx) => (
                  <span
                    key={`${skill}-${idx}`}
                    className="rounded-[2px] border px-1 py-0.5 text-[6px]"
                    style={{ borderColor: `${design.accentColor}40` }}
                  >
                    {skill}
                  </span>
                ))}
              </div>
            ) : null}
          </div>
        )}
      </div>

      <span className="absolute bottom-2 right-2 rounded bg-white/90 px-1.5 py-0.5 text-[9px] font-medium text-[var(--rf-muted)] ring-1 ring-[var(--rf-border)]">
        {TEMPLATE_LABELS[design.templateId]}
      </span>
    </div>
  );
}
