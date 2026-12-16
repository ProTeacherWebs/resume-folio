"use client";

import {
  A4_PX,
  type ResumeData,
  type ResumeDesign,
} from "@/types/resume";
import type { ResumeHighlight } from "@/types/ai";
import type { A4PagePlan, A4RenderBlock } from "@/lib/pagination/a4-paginator";
import {
  FONT_PAIR_PRESETS,
  marginPresetToPx,
} from "@/lib/templates/presets";
import { InlineEditable } from "./InlineEditable";

interface A4TemplateRendererProps {
  page: A4PagePlan;
  totalPages: number;
  data: ResumeData;
  design: ResumeDesign;
  onChangeData?: (next: ResumeData) => void;
  highlights?: ResumeHighlight[];
  showHighlights?: boolean;
}

function formatContacts(data: ResumeData): string[] {
  const { personal } = data;
  const items: string[] = [];
  if (personal.city.trim()) {
    const flags: string[] = [];
    if (personal.remoteReady) flags.push("удалённо");
    if (personal.relocationReady) flags.push("релокация");
    items.push(
      flags.length > 0
        ? `${personal.city} (${flags.join(", ")})`
        : personal.city
    );
  }
  if (personal.email.trim()) items.push(personal.email.trim());
  if (personal.phone.trim()) items.push(personal.phone.trim());
  if (personal.telegram?.trim()) items.push(`TG: ${personal.telegram.trim()}`);
  if (personal.github?.trim()) items.push(personal.github.trim());
  if (personal.linkedin?.trim()) items.push(personal.linkedin.trim());
  if (personal.website?.trim()) items.push(personal.website.trim());
  for (const extra of personal.extraLinks) {
    if (extra.url.trim()) {
      items.push(
        extra.label.trim() ? `${extra.label}: ${extra.url}` : extra.url
      );
    }
  }
  return items;
}

function CandidatePhoto({
  data,
  sizePx,
  accentColor,
}: {
  data: ResumeData;
  sizePx: number;
  accentColor: string;
}) {
  if (!data.personal.showPhoto || !data.personal.photoDataUrl) return null;
  const radius =
    data.personal.photoShape === "circle"
      ? "9999px"
      : data.personal.photoShape === "rounded"
        ? "10px"
        : "2px";

  return (
    <div
      style={{
        width: sizePx,
        height: sizePx,
        borderRadius: radius,
        border: `1.5px solid ${accentColor}33`,
      }}
      className="shrink-0 overflow-hidden bg-zinc-100"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={data.personal.photoDataUrl}
        alt={data.personal.fullName || "Фото кандидата"}
        className="h-full w-full object-cover"
      />
    </div>
  );
}

export function A4TemplateRenderer({
  page,
  totalPages,
  data,
  design,
  onChangeData,
  highlights,
  showHighlights = false,
}: A4TemplateRendererProps) {
  const marginPx = marginPresetToPx(design.pageMarginMm);
  const fontPreset = FONT_PAIR_PRESETS[design.fontPair];
  const baseFontPx = design.baseFontSizePt * (96 / 72);
  const sectionTitlePx = Math.round(baseFontPx * design.headingScale * 1.05);
  const contacts = formatContacts(data);

  const commit = onChangeData
    ? (updater: (prev: ResumeData) => ResumeData) => {
        onChangeData(updater(data));
      }
    : undefined;

  function renderSectionHeading(title: string) {
    if (design.templateId === "minimal") {
      return (
        <div
          style={{
            fontFamily: fontPreset.headingFamily,
            fontSize: `${sectionTitlePx}px`,
            color: design.accentColor,
          }}
          className="mb-1.5 font-semibold tracking-tight"
        >
          {title}
        </div>
      );
    }
    if (design.templateId === "tech") {
      return (
        <div
          style={{
            fontFamily: fontPreset.headingFamily,
            fontSize: `${Math.max(10, sectionTitlePx - 1)}px`,
            color: design.accentColor,
            borderBottom: `1px dashed ${design.accentColor}55`,
          }}
          className="mb-2 pb-1 font-semibold uppercase tracking-wider"
        >
          {"// "}
          {title}
        </div>
      );
    }
    if (design.templateId === "creative") {
      return (
        <div className="mb-2 flex items-center gap-2">
          <span
            style={{ backgroundColor: design.accentColor }}
            className="h-3 w-1 rounded-full"
          />
          <span
            style={{
              fontFamily: fontPreset.headingFamily,
              fontSize: `${sectionTitlePx}px`,
              color: design.textColor,
            }}
            className="font-bold uppercase tracking-wide"
          >
            {title}
          </span>
        </div>
      );
    }
    return (
      <div
        style={{
          fontFamily: fontPreset.headingFamily,
          fontSize: `${sectionTitlePx}px`,
          color: design.accentColor,
          borderBottom: `1px solid ${design.accentColor}40`,
        }}
        className="mb-2 pb-0.5 font-bold uppercase tracking-wider"
      >
        {title}
      </div>
    );
  }

  function renderBlock(block: A4RenderBlock) {
    const headerNode = block.showSectionHeader
      ? renderSectionHeading(block.sectionTitle)
      : null;

    if (block.sectionKey === "summary") {
      return (
        <section key={block.id} className="mb-3.5">
          {headerNode}
          <InlineEditable
            value={data.summary}
            multiline
            targetPath="summary"
            highlights={highlights}
            showHighlights={showHighlights}
            testId="a4-inline-summary"
            onCommit={
              commit
                ? (next) => commit((prev) => ({ ...prev, summary: next }))
                : undefined
            }
            className="block w-full opacity-90"
          />
        </section>
      );
    }

    if (block.sectionKey === "experience") {
      const exp = data.experience.find((e) => e.id === block.itemId);
      if (!exp) return null;
      const expIndex = data.experience.findIndex((e) => e.id === exp.id);
      const sliceRange = block.highlightSlice;
      const bullets = sliceRange
        ? exp.highlights.slice(sliceRange[0], sliceRange[1])
        : exp.highlights;
      const startBulletOffset = sliceRange ? sliceRange[0] : 0;

      return (
        <section key={block.id} className="mb-3">
          {headerNode}
          {!block.continued ? (
            <div className="mb-1">
              <div className="flex items-baseline justify-between gap-2">
                <InlineEditable
                  value={exp.role}
                  testId={`a4-inline-exp-role-${expIndex}`}
                  onCommit={
                    commit
                      ? (next) =>
                          commit((prev) => ({
                            ...prev,
                            experience: prev.experience.map((item) =>
                              item.id === exp.id
                                ? { ...item, role: next }
                                : item
                            ),
                          }))
                      : undefined
                  }
                  className="font-bold"
                />
                <span className="shrink-0 text-[0.88em] opacity-70">
                  {exp.startDate} — {exp.isCurrent ? "по наст. время" : exp.endDate}
                </span>
              </div>
              <div
                style={{ color: design.accentColor }}
                className="flex items-baseline justify-between gap-2 text-[0.94em] font-medium"
              >
                <InlineEditable
                  value={exp.company}
                  onCommit={
                    commit
                      ? (next) =>
                          commit((prev) => ({
                            ...prev,
                            experience: prev.experience.map((item) =>
                              item.id === exp.id
                                ? { ...item, company: next }
                                : item
                            ),
                          }))
                      : undefined
                  }
                />
                {exp.location ? (
                  <span className="shrink-0 text-[0.9em] opacity-75">
                    {exp.location}
                  </span>
                ) : null}
              </div>
              {exp.description ? (
                <InlineEditable
                  value={exp.description}
                  multiline
                  onCommit={
                    commit
                      ? (next) =>
                          commit((prev) => ({
                            ...prev,
                            experience: prev.experience.map((item) =>
                              item.id === exp.id
                                ? { ...item, description: next }
                                : item
                            ),
                          }))
                      : undefined
                  }
                  className="mt-1 block w-full text-[0.94em] opacity-85"
                />
              ) : null}
            </div>
          ) : (
            <div className="mb-1 text-[0.88em] font-semibold opacity-70">
              {exp.role} · {exp.company} (продолжение)
            </div>
          )}

          {bullets.length > 0 ? (
            <ul className="mt-1 space-y-1 pl-4">
              {bullets.map((bullet, bIdx) => {
                const realIdx = startBulletOffset + bIdx;
                if (!bullet.trim()) return null;
                return (
                  <li
                    key={`${exp.id}-hl-${realIdx}`}
                    className="list-disc marker:text-current"
                  >
                    <InlineEditable
                      value={bullet}
                      multiline
                      targetPath={`experience[${expIndex}].highlights[${realIdx}]`}
                      highlights={highlights}
                      showHighlights={showHighlights}
                      onCommit={
                        commit
                          ? (next) =>
                              commit((prev) => ({
                                ...prev,
                                experience: prev.experience.map((item) =>
                                  item.id === exp.id
                                    ? {
                                        ...item,
                                        highlights: item.highlights.map(
                                          (h, i) => (i === realIdx ? next : h)
                                        ),
                                      }
                                    : item
                                ),
                              }))
                          : undefined
                      }
                      className="block w-full"
                    />
                  </li>
                );
              })}
            </ul>
          ) : null}
        </section>
      );
    }

    if (block.sectionKey === "projects") {
      const proj = data.projects.find((p) => p.id === block.itemId);
      if (!proj) return null;
      const projIdx = data.projects.findIndex((p) => p.id === proj.id);

      return (
        <section key={block.id} className="mb-3">
          {headerNode}
          <div className="flex items-baseline justify-between gap-2">
            <InlineEditable
              value={proj.title}
              onCommit={
                commit
                  ? (next) =>
                      commit((prev) => ({
                        ...prev,
                        projects: prev.projects.map((p) =>
                          p.id === proj.id ? { ...p, title: next } : p
                        ),
                      }))
                  : undefined
              }
              className="font-bold"
            />
            {proj.period ? (
              <span className="shrink-0 text-[0.86em] opacity-70">
                {proj.period}
              </span>
            ) : null}
          </div>
          {proj.role || proj.url ? (
            <div className="flex flex-wrap items-center gap-x-2 text-[0.9em] opacity-75">
              {proj.role ? <span>{proj.role}</span> : null}
              {proj.url ? (
                <span style={{ color: design.accentColor }}>{proj.url}</span>
              ) : null}
            </div>
          ) : null}
          {proj.description ? (
            <InlineEditable
              value={proj.description}
              multiline
              targetPath={`projects[${projIdx}].description`}
              highlights={highlights}
              showHighlights={showHighlights}
              onCommit={
                commit
                  ? (next) =>
                      commit((prev) => ({
                        ...prev,
                        projects: prev.projects.map((p) =>
                          p.id === proj.id ? { ...p, description: next } : p
                        ),
                      }))
                  : undefined
              }
              className="mt-0.5 block w-full opacity-90"
            />
          ) : null}
          {proj.outcome ? (
            <div className="mt-0.5 text-[0.92em] font-medium opacity-85">
              Результат: {proj.outcome}
            </div>
          ) : null}
          {proj.stack.length > 0 ? (
            <div className="mt-1 flex flex-wrap gap-1">
              {proj.stack.map((tech, idx) => (
                <span
                  key={`${proj.id}-st-${idx}`}
                  style={{
                    borderColor: `${design.accentColor}40`,
                    backgroundColor: `${design.accentColor}0D`,
                  }}
                  className="rounded-[3px] border px-1.5 py-0.5 text-[0.82em]"
                >
                  {tech}
                </span>
              ))}
            </div>
          ) : null}
        </section>
      );
    }

    if (block.sectionKey === "education") {
      const edu = data.education.find((e) => e.id === block.itemId);
      if (!edu) return null;
      return (
        <section key={block.id} className="mb-2.5">
          {headerNode}
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-bold">{edu.institution}</span>
            <span className="shrink-0 text-[0.88em] opacity-70">
              {edu.startDate}
              {edu.endDate ? ` — ${edu.endDate}` : ""}
            </span>
          </div>
          <div className="opacity-90">
            {edu.degree}
            {edu.field ? ` · ${edu.field}` : ""}
          </div>
          {edu.details ? (
            <p className="mt-0.5 text-[0.92em] opacity-75">{edu.details}</p>
          ) : null}
        </section>
      );
    }

    if (block.sectionKey === "courses") {
      const course = data.courses.find((c) => c.id === block.itemId);
      if (!course) return null;
      return (
        <section key={block.id} className="mb-2">
          {headerNode}
          <div className="font-semibold">{course.title}</div>
          <div className="text-[0.9em] opacity-75">
            {course.provider}
            {course.year ? ` · ${course.year}` : ""}
          </div>
        </section>
      );
    }

    if (block.sectionKey === "certificates") {
      const cert = data.certificates.find((c) => c.id === block.itemId);
      if (!cert) return null;
      return (
        <section key={block.id} className="mb-2">
          {headerNode}
          <div className="font-semibold">{cert.title}</div>
          <div className="text-[0.9em] opacity-75">
            {cert.issuer}
            {cert.date ? ` · ${cert.date}` : ""}
            {cert.credentialId ? ` (${cert.credentialId})` : ""}
          </div>
        </section>
      );
    }

    if (block.sectionKey === "skills") {
      const group = data.skillGroups.find((g) => g.id === block.itemId);
      if (!group) return null;
      const groupIdx = data.skillGroups.findIndex((g) => g.id === group.id);
      const relevant =
        showHighlights && highlights
          ? highlights.filter((h) =>
              h.targetPath.startsWith(`skillGroups[${groupIdx}]`)
            )
          : [];

      return (
        <section key={block.id} className="mb-2.5">
          {headerNode}
          {group.category ? (
            <div className="mb-1 text-[0.9em] font-semibold opacity-80">
              {group.category}
            </div>
          ) : null}
          <div className="flex flex-wrap gap-1">
            {group.items.map((skill, idx) => {
              const matched = relevant.find(
                (h) =>
                  h.matchedPhrase.toLowerCase() === skill.toLowerCase() ||
                  skill.toLowerCase().includes(h.matchedPhrase.toLowerCase())
              );
              return (
                <span
                  key={`${group.id}-${idx}`}
                  title={
                    matched
                      ? `Требование вакансии: ${matched.requirementLabel}`
                      : undefined
                  }
                  style={{
                    backgroundColor: matched
                      ? "#D1FAE5"
                      : `${design.accentColor}14`,
                    borderColor: matched
                      ? "#059669"
                      : `${design.accentColor}30`,
                  }}
                  className={`rounded-[3px] border px-1.5 py-0.5 text-[0.86em] ${
                    matched ? "rf-vacancy-mark font-semibold text-zinc-900" : ""
                  }`}
                >
                  {skill}
                </span>
              );
            })}
          </div>
        </section>
      );
    }

    if (block.sectionKey === "languages") {
      return (
        <section key={block.id} className="mb-2.5">
          {headerNode}
          <div className="space-y-1">
            {data.languages.map((lang) => (
              <div
                key={lang.id}
                className="flex items-baseline justify-between gap-2 text-[0.94em]"
              >
                <span className="font-medium">{lang.name}</span>
                <span className="opacity-75">{lang.level}</span>
              </div>
            ))}
          </div>
        </section>
      );
    }

    if (block.sectionKey === "recommendations") {
      const rec = data.recommendations.find((r) => r.id === block.itemId);
      if (!rec) return null;
      return (
        <section key={block.id} className="mb-2.5">
          {headerNode}
          <p className="italic opacity-90">«{rec.text}»</p>
          <div className="mt-0.5 text-[0.9em] font-semibold opacity-80">
            — {rec.author}
            {rec.position ? `, ${rec.position}` : ""}
          </div>
        </section>
      );
    }

    if (block.sectionKey === "custom" && block.itemId) {
      const [secId, itemId] = block.itemId.split(":");
      const sec = data.customSections.find((s) => s.id === secId);
      const item = sec?.items.find((i) => i.id === itemId);
      if (!sec || !item) return null;
      return (
        <section key={block.id} className="mb-2.5">
          {headerNode}
          <div className="font-semibold">{item.heading}</div>
          <p className="opacity-90">{item.body}</p>
        </section>
      );
    }

    return null;
  }

  const isFirstPage = page.pageIndex === 0;
  const isTwoCol =
    design.templateId === "corporate" || design.templateId === "creative";
  const isMinimal = design.templateId === "minimal";
  const isTech = design.templateId === "tech";

  const nameFontSize = Math.round(baseFontPx * design.headingScale * 1.65);
  const roleFontSize = Math.round(baseFontPx * design.headingScale * 1.05);

  return (
    <article
      data-testid={`a4-page-${page.pageIndex}`}
      className="rf-a4-page relative shrink-0 overflow-hidden border border-[var(--rf-border)] shadow-[0_8px_30px_rgba(24,24,27,0.1)]"
      style={{
        width: `${A4_PX.width}px`,
        height: `${A4_PX.height}px`,
        backgroundColor: design.surfaceColor,
        color: design.textColor,
        fontFamily: fontPreset.bodyFamily,
        fontSize: `${baseFontPx}px`,
        lineHeight: design.lineHeight,
      }}
    >
      {/* Креативный боковой фон на всю высоту листа */}
      {design.templateId === "creative" ? (
        <div
          aria-hidden="true"
          style={{
            backgroundColor: `${design.accentColor}12`,
            borderRight: `2px solid ${design.accentColor}30`,
            width: `${Math.round(A4_PX.width * 0.34)}px`,
          }}
          className="pointer-events-none absolute inset-y-0 left-0"
        />
      ) : null}

      <div
        className="relative flex h-full flex-col"
        style={{ padding: `${marginPx}px` }}
      >
        {/* ШАПКА НА ПЕРВОЙ СТРАНИЦЕ */}
        {isFirstPage ? (
          design.templateId === "corporate" ? (
            <header
              style={{ borderBottom: `2px solid ${design.accentColor}` }}
              className="mb-4 flex items-center justify-between gap-4 pb-3.5"
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <CandidatePhoto
                  data={data}
                  sizePx={72}
                  accentColor={design.accentColor}
                />
                <div className="min-w-0">
                  <h1
                    style={{
                      fontFamily: fontPreset.headingFamily,
                      fontSize: `${nameFontSize}px`,
                      lineHeight: 1.15,
                    }}
                    className="font-bold tracking-tight"
                  >
                    <InlineEditable
                      value={data.personal.fullName}
                      placeholder="Имя и фамилия"
                      testId="a4-inline-fullName"
                      onCommit={
                        commit
                          ? (next) =>
                              commit((prev) => ({
                                ...prev,
                                personal: { ...prev.personal, fullName: next },
                              }))
                          : undefined
                      }
                    />
                  </h1>
                  <div
                    style={{
                      color: design.accentColor,
                      fontSize: `${roleFontSize}px`,
                    }}
                    className="mt-0.5 font-semibold"
                  >
                    <InlineEditable
                      value={data.personal.targetRole}
                      placeholder="Желаемая должность"
                      testId="a4-inline-targetRole"
                      onCommit={
                        commit
                          ? (next) =>
                              commit((prev) => ({
                                ...prev,
                                personal: { ...prev.personal, targetRole: next },
                              }))
                          : undefined
                      }
                    />
                  </div>
                </div>
              </div>
              <div className="max-w-[260px] space-y-0.5 text-right text-[0.88em] opacity-85">
                {contacts.slice(0, 5).map((item, idx) => (
                  <div key={`c-${idx}`} className="truncate">
                    {item}
                  </div>
                ))}
              </div>
            </header>
          ) : design.templateId === "creative" ? null : (
            <header
              style={{
                borderBottom: isMinimal
                  ? "none"
                  : isTech
                    ? `1.5px dashed ${design.accentColor}`
                    : `1.5px solid ${design.accentColor}`,
              }}
              className="mb-4 flex items-start justify-between gap-4 pb-3"
            >
              <div className="min-w-0 flex-1">
                {isTech ? (
                  <div
                    style={{
                      fontFamily: fontPreset.headingFamily,
                      color: design.accentColor,
                    }}
                    className="mb-1 text-[0.82em] font-semibold uppercase tracking-widest"
                  >
                    CANDIDATE.PROFILE // A4
                  </div>
                ) : null}
                <h1
                  style={{
                    fontFamily: fontPreset.headingFamily,
                    fontSize: `${nameFontSize}px`,
                    lineHeight: 1.12,
                  }}
                  className="font-bold tracking-tight"
                >
                  <InlineEditable
                    value={data.personal.fullName}
                    placeholder="Имя и фамилия"
                    testId="a4-inline-fullName"
                    onCommit={
                      commit
                        ? (next) =>
                            commit((prev) => ({
                              ...prev,
                              personal: { ...prev.personal, fullName: next },
                            }))
                        : undefined
                    }
                  />
                </h1>
                <div
                  style={{
                    color: design.accentColor,
                    fontSize: `${roleFontSize}px`,
                  }}
                  className="mt-1 font-semibold"
                >
                  <InlineEditable
                    value={data.personal.targetRole}
                    placeholder="Желаемая должность"
                    testId="a4-inline-targetRole"
                    onCommit={
                      commit
                        ? (next) =>
                            commit((prev) => ({
                              ...prev,
                              personal: { ...prev.personal, targetRole: next },
                            }))
                        : undefined
                    }
                  />
                </div>
                {contacts.length > 0 ? (
                  <div className="mt-2 flex flex-wrap gap-x-3 gap-y-0.5 text-[0.88em] opacity-80">
                    {contacts.map((item, idx) => (
                      <span key={`c-${idx}`}>{item}</span>
                    ))}
                  </div>
                ) : null}
              </div>

              <CandidatePhoto
                data={data}
                sizePx={78}
                accentColor={design.accentColor}
              />
            </header>
          )
        ) : (
          <div className="mb-3 flex items-center justify-between border-b border-zinc-200 pb-1.5 text-[0.82em] opacity-60">
            <span>
              {data.personal.fullName} — {data.personal.targetRole}
            </span>
            <span>
              Страница {page.pageIndex + 1} / {totalPages}
            </span>
          </div>
        )}

        {/* ТЕЛО СТРАНИЦЫ */}
        {isTwoCol ? (
          <div className="grid flex-1 grid-cols-[33%_1fr] gap-5">
            <aside
              style={{
                borderRight:
                  design.templateId === "corporate"
                    ? `1px solid ${design.accentColor}28`
                    : undefined,
                paddingRight:
                  design.templateId === "corporate" ? "14px" : "8px",
              }}
              className="flex flex-col"
            >
              {design.templateId === "creative" && isFirstPage ? (
                <div className="mb-4 space-y-2.5">
                  <CandidatePhoto
                    data={data}
                    sizePx={86}
                    accentColor={design.accentColor}
                  />
                  <div>
                    <h1
                      style={{
                        fontFamily: fontPreset.headingFamily,
                        fontSize: `${Math.round(nameFontSize * 0.92)}px`,
                        lineHeight: 1.15,
                      }}
                      className="font-bold"
                    >
                      <InlineEditable
                        value={data.personal.fullName}
                        placeholder="Имя и фамилия"
                        testId="a4-inline-fullName"
                        onCommit={
                          commit
                            ? (next) =>
                                commit((prev) => ({
                                  ...prev,
                                  personal: { ...prev.personal, fullName: next },
                                }))
                            : undefined
                        }
                      />
                    </h1>
                    <div
                      style={{
                        backgroundColor: design.accentColor,
                      }}
                      className="mt-1.5 inline-block rounded px-2 py-0.5 text-[0.85em] font-semibold text-white"
                    >
                      <InlineEditable
                        value={data.personal.targetRole}
                        placeholder="Должность"
                        testId="a4-inline-targetRole"
                        onCommit={
                          commit
                            ? (next) =>
                                commit((prev) => ({
                                  ...prev,
                                  personal: {
                                    ...prev.personal,
                                    targetRole: next,
                                  },
                                }))
                            : undefined
                        }
                      />
                    </div>
                  </div>
                  {contacts.length > 0 ? (
                    <div className="space-y-0.5 pt-1 text-[0.86em] opacity-85">
                      {contacts.map((c, idx) => (
                        <div key={`cr-c-${idx}`} className="break-words">
                          {c}
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
              ) : null}

              {page.sidebarBlocks.map(renderBlock)}
            </aside>

            <div className="min-w-0">
              {page.mainBlocks.map(renderBlock)}
            </div>
          </div>
        ) : isMinimal ? (
          <div className="flex-1 space-y-1">
            {page.mainBlocks.map((block) => (
              <div
                key={block.id}
                className="grid grid-cols-[150px_1fr] gap-4"
              >
                <div className="pt-0.5">
                  {block.showSectionHeader ? (
                    <span
                      style={{
                        fontFamily: fontPreset.headingFamily,
                        color: design.accentColor,
                      }}
                      className="text-[0.86em] font-semibold uppercase tracking-wider"
                    >
                      {block.sectionTitle}
                    </span>
                  ) : null}
                </div>
                <div className="min-w-0">
                  {renderBlock({ ...block, showSectionHeader: false })}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex-1">{page.mainBlocks.map(renderBlock)}</div>
        )}

        {totalPages > 1 && isFirstPage ? (
          <div className="mt-auto pt-2 text-right text-[0.78em] opacity-50">
            Страница 1 / {totalPages}
          </div>
        ) : null}
      </div>
    </article>
  );
}
