import {
  A4_PX,
  type ResumeData,
  type ResumeDesign,
  type SectionKey,
} from "@/types/resume";
import { marginPresetToPx, SECTION_META } from "@/lib/templates/presets";

export interface A4RenderBlock {
  id: string;
  sectionKey: SectionKey;
  itemId?: string;
  sectionTitle: string;
  showSectionHeader: boolean;
  continued?: boolean;
  highlightSlice?: [number, number];
  estimatedHeightPx: number;
}

export interface A4PagePlan {
  pageIndex: number;
  fillRatio: number;
  mainBlocks: A4RenderBlock[];
  sidebarBlocks: A4RenderBlock[];
}

export interface PaginationResult {
  pages: A4PagePlan[];
  effectiveDesign: ResumeDesign;
  autoFitApplied: boolean;
  autoFitWarning?: string;
}

function ptToPx(pt: number): number {
  return pt * (96 / 72);
}

function estimateLines(text: string, charsPerLine: number): number {
  if (!text.trim()) return 0;
  const paragraphs = text.split(/\n+/);
  let total = 0;
  for (const p of paragraphs) {
    total += Math.max(1, Math.ceil(p.trim().length / Math.max(18, charsPerLine)));
  }
  return total;
}

function hasSectionContent(data: ResumeData, key: SectionKey): boolean {
  switch (key) {
    case "summary":
      return Boolean(data.summary.trim());
    case "experience":
      return data.experience.length > 0;
    case "education":
      return data.education.length > 0;
    case "courses":
      return data.courses.length > 0;
    case "certificates":
      return data.certificates.length > 0;
    case "skills":
      return data.skillGroups.some((g) => g.items.length > 0 || g.category.trim());
    case "languages":
      return data.languages.length > 0;
    case "projects":
      return data.projects.length > 0;
    case "recommendations":
      return data.recommendations.length > 0;
    case "custom":
      return data.customSections.some((s) => s.items.length > 0);
  }
}

function estimateHeaderHeightPx(data: ResumeData, design: ResumeDesign): number {
  const baseLine = ptToPx(design.baseFontSizePt) * design.lineHeight;
  const isTwoCol =
    design.templateId === "corporate" || design.templateId === "creative";
  const hasPhoto = Boolean(data.personal.showPhoto && data.personal.photoDataUrl);

  if (design.templateId === "creative") {
    return 18;
  }
  if (design.templateId === "corporate") {
    return hasPhoto ? 124 : 106;
  }
  if (design.templateId === "tech") {
    return 118 + Math.round(baseLine);
  }
  if (isTwoCol) {
    return 112;
  }
  return hasPhoto ? 126 : 108;
}

function buildSectionBlocks(
  data: ResumeData,
  key: SectionKey,
  design: ResumeDesign,
  columnWidthPx: number
): A4RenderBlock[] {
  if (!hasSectionContent(data, key)) return [];

  const fontPx = ptToPx(design.baseFontSizePt);
  const linePx = fontPx * design.lineHeight;
  const charWidth = fontPx * 0.52;
  const charsPerLine = Math.max(22, Math.floor(columnWidthPx / charWidth));
  const sectionTitle = SECTION_META[key].shortLabel;
  const sectionHeaderPx = Math.round(fontPx * design.headingScale * 1.45 + 14);

  const blocks: A4RenderBlock[] = [];

  if (key === "summary") {
    const lines = estimateLines(data.summary, charsPerLine);
    blocks.push({
      id: "summary-0",
      sectionKey: "summary",
      sectionTitle,
      showSectionHeader: true,
      estimatedHeightPx: sectionHeaderPx + Math.round(lines * linePx) + 12,
    });
    return blocks;
  }

  if (key === "experience") {
    data.experience.forEach((exp, idx) => {
      const descLines = exp.description
        ? estimateLines(exp.description, charsPerLine)
        : 0;
      const baseMetaPx = Math.round(linePx * 2.2) + Math.round(descLines * linePx) + 10;

      // Если буллитов много (> 5), дробим по кускам для безопасного переноса страниц
      if (exp.highlights.length > 5) {
        const chunkSize = 4;
        for (let start = 0; start < exp.highlights.length; start += chunkSize) {
          const end = Math.min(exp.highlights.length, start + chunkSize);
          const sliceLines = exp.highlights
            .slice(start, end)
            .reduce(
              (acc, item) => acc + estimateLines(item, charsPerLine - 4),
              0
            );
          const isFirstChunk = start === 0;
          const isFirstItem = idx === 0 && isFirstChunk;
          blocks.push({
            id: `exp-${exp.id}-${start}`,
            sectionKey: "experience",
            itemId: exp.id,
            sectionTitle,
            showSectionHeader: isFirstItem,
            continued: !isFirstChunk,
            highlightSlice: [start, end],
            estimatedHeightPx:
              (isFirstItem ? sectionHeaderPx : 0) +
              (isFirstChunk ? baseMetaPx : Math.round(linePx * 1.3)) +
              Math.round(sliceLines * linePx) +
              (end - start) * 4 +
              10,
          });
        }
      } else {
        const bulletLines = exp.highlights.reduce(
          (acc, item) => acc + estimateLines(item, charsPerLine - 4),
          0
        );
        blocks.push({
          id: `exp-${exp.id}`,
          sectionKey: "experience",
          itemId: exp.id,
          sectionTitle,
          showSectionHeader: idx === 0,
          estimatedHeightPx:
            (idx === 0 ? sectionHeaderPx : 0) +
            baseMetaPx +
            Math.round(bulletLines * linePx) +
            exp.highlights.length * 4 +
            10,
        });
      }
    });
    return blocks;
  }

  if (key === "projects") {
    data.projects.forEach((proj, idx) => {
      const descLines = estimateLines(proj.description, charsPerLine);
      const outcomeLines = proj.outcome
        ? estimateLines(proj.outcome, charsPerLine)
        : 0;
      const stackRows = proj.stack.length > 0 ? 1.4 : 0;
      blocks.push({
        id: `proj-${proj.id}`,
        sectionKey: "projects",
        itemId: proj.id,
        sectionTitle,
        showSectionHeader: idx === 0,
        estimatedHeightPx:
          (idx === 0 ? sectionHeaderPx : 0) +
          Math.round((1.5 + descLines + outcomeLines + stackRows) * linePx) +
          14,
      });
    });
    return blocks;
  }

  if (key === "education") {
    data.education.forEach((edu, idx) => {
      const detailsLines = edu.details
        ? estimateLines(edu.details, charsPerLine)
        : 0;
      blocks.push({
        id: `edu-${edu.id}`,
        sectionKey: "education",
        itemId: edu.id,
        sectionTitle,
        showSectionHeader: idx === 0,
        estimatedHeightPx:
          (idx === 0 ? sectionHeaderPx : 0) +
          Math.round((2.2 + detailsLines) * linePx) +
          10,
      });
    });
    return blocks;
  }

  if (key === "courses") {
    data.courses.forEach((course, idx) => {
      const titleLines = estimateLines(course.title, charsPerLine);
      blocks.push({
        id: `crs-${course.id}`,
        sectionKey: "courses",
        itemId: course.id,
        sectionTitle,
        showSectionHeader: idx === 0,
        estimatedHeightPx:
          (idx === 0 ? sectionHeaderPx : 0) +
          Math.round((1.2 + titleLines) * linePx) +
          8,
      });
    });
    return blocks;
  }

  if (key === "certificates") {
    data.certificates.forEach((cert, idx) => {
      const titleLines = estimateLines(cert.title, charsPerLine);
      blocks.push({
        id: `cert-${cert.id}`,
        sectionKey: "certificates",
        itemId: cert.id,
        sectionTitle,
        showSectionHeader: idx === 0,
        estimatedHeightPx:
          (idx === 0 ? sectionHeaderPx : 0) +
          Math.round((1.2 + titleLines) * linePx) +
          8,
      });
    });
    return blocks;
  }

  if (key === "skills") {
    data.skillGroups.forEach((group, idx) => {
      const joined = group.items.join(", ");
      const lines = Math.max(1, estimateLines(joined, charsPerLine - 4));
      blocks.push({
        id: `sk-${group.id}`,
        sectionKey: "skills",
        itemId: group.id,
        sectionTitle,
        showSectionHeader: idx === 0,
        estimatedHeightPx:
          (idx === 0 ? sectionHeaderPx : 0) +
          Math.round((1.2 + lines * 1.25) * linePx) +
          10,
      });
    });
    return blocks;
  }

  if (key === "languages") {
    blocks.push({
      id: "lang-all",
      sectionKey: "languages",
      sectionTitle,
      showSectionHeader: true,
      estimatedHeightPx:
        sectionHeaderPx +
        Math.round(data.languages.length * linePx * 1.15) +
        10,
    });
    return blocks;
  }

  if (key === "recommendations") {
    data.recommendations.forEach((rec, idx) => {
      const textLines = estimateLines(rec.text, charsPerLine);
      blocks.push({
        id: `rec-${rec.id}`,
        sectionKey: "recommendations",
        itemId: rec.id,
        sectionTitle,
        showSectionHeader: idx === 0,
        estimatedHeightPx:
          (idx === 0 ? sectionHeaderPx : 0) +
          Math.round((1.8 + textLines) * linePx) +
          12,
      });
    });
    return blocks;
  }

  if (key === "custom") {
    data.customSections.forEach((sec) => {
      sec.items.forEach((item, idx) => {
        const bodyLines = estimateLines(item.body, charsPerLine);
        blocks.push({
          id: `custom-${sec.id}-${item.id}`,
          sectionKey: "custom",
          itemId: `${sec.id}:${item.id}`,
          sectionTitle: sec.title || sectionTitle,
          showSectionHeader: idx === 0,
          estimatedHeightPx:
            (idx === 0 ? sectionHeaderPx : 0) +
            Math.round((1.4 + bodyLines) * linePx) +
            10,
        });
      });
    });
    return blocks;
  }

  return blocks;
}

function packBlocksIntoPages(
  mainQueue: A4RenderBlock[],
  sidebarQueue: A4RenderBlock[],
  firstPageAvailableMainPx: number,
  nextPageAvailablePx: number,
  firstPageAvailableSidebarPx: number,
  isTwoCol: boolean
): A4PagePlan[] {
  const pages: A4PagePlan[] = [];
  let mainIdx = 0;
  let sideIdx = 0;
  let pageIndex = 0;

  while (
    mainIdx < mainQueue.length ||
    sideIdx < sidebarQueue.length ||
    pageIndex === 0
  ) {
    const capMain =
      pageIndex === 0 ? firstPageAvailableMainPx : nextPageAvailablePx;
    const capSide =
      pageIndex === 0 ? firstPageAvailableSidebarPx : nextPageAvailablePx;

    const pageMain: A4RenderBlock[] = [];
    let usedMain = 0;

    while (mainIdx < mainQueue.length) {
      const block = mainQueue[mainIdx];
      if (usedMain + block.estimatedHeightPx <= capMain || pageMain.length === 0) {
        pageMain.push(block);
        usedMain += block.estimatedHeightPx;
        mainIdx += 1;
      } else {
        break;
      }
    }

    const pageSide: A4RenderBlock[] = [];
    let usedSide = 0;
    if (isTwoCol) {
      while (sideIdx < sidebarQueue.length) {
        const block = sidebarQueue[sideIdx];
        if (usedSide + block.estimatedHeightPx <= capSide || pageSide.length === 0) {
          pageSide.push(block);
          usedSide += block.estimatedHeightPx;
          sideIdx += 1;
        } else {
          break;
        }
      }
    }

    const fillMain = capMain > 0 ? usedMain / capMain : 0;
    const fillSide = isTwoCol && capSide > 0 ? usedSide / capSide : 0;
    const fillRatio = Math.min(1, Math.max(fillMain, fillSide));

    pages.push({
      pageIndex,
      fillRatio,
      mainBlocks: pageMain,
      sidebarBlocks: pageSide,
    });

    pageIndex += 1;
    if (pageIndex > 12) break;
  }

  return pages;
}

function runPaginationPass(
  data: ResumeData,
  design: ResumeDesign
): A4PagePlan[] {
  const marginPx = marginPresetToPx(design.pageMarginMm);
  const contentWidth = A4_PX.width - marginPx * 2;
  const contentHeight = A4_PX.height - marginPx * 2;

  const isTwoCol =
    design.templateId === "corporate" || design.templateId === "creative";
  const mainColWidth =
    design.templateId === "minimal"
      ? contentWidth * 0.74
      : isTwoCol
        ? contentWidth * 0.64
        : contentWidth;
  const sidebarColWidth = isTwoCol ? contentWidth * 0.32 : contentWidth;

  const hidden = new Set(data.hiddenSections);
  const visibleOrder = data.sectionOrder.filter((key) => !hidden.has(key));

  const mainBlocks: A4RenderBlock[] = [];
  const sidebarBlocks: A4RenderBlock[] = [];

  for (const key of visibleOrder) {
    const colPref = SECTION_META[key].columnPreference;
    const goSidebar = isTwoCol && colPref === "sidebar";
    const built = buildSectionBlocks(
      data,
      key,
      design,
      goSidebar ? sidebarColWidth : mainColWidth
    );
    if (goSidebar) {
      sidebarBlocks.push(...built);
    } else {
      mainBlocks.push(...built);
    }
  }

  const headerHeight = estimateHeaderHeightPx(data, design);
  const sidebarHeaderHeight =
    design.templateId === "creative"
      ? data.personal.showPhoto && data.personal.photoDataUrl
        ? 250
        : 165
      : headerHeight;

  const firstMainCap = Math.max(180, contentHeight - headerHeight - 16);
  const firstSideCap = Math.max(180, contentHeight - sidebarHeaderHeight - 16);
  const nextPageCap = Math.max(240, contentHeight - 28);

  return packBlocksIntoPages(
    mainBlocks,
    sidebarBlocks,
    firstMainCap,
    nextPageCap,
    firstSideCap,
    isTwoCol
  );
}

export function paginateResume(
  data: ResumeData,
  design: ResumeDesign
): PaginationResult {
  const initialPages = runPaginationPass(data, design);
  if (!design.autoFitOnePage || initialPages.length <= 1) {
    return {
      pages: initialPages,
      effectiveDesign: design,
      autoFitApplied: false,
    };
  }

  let candidate: ResumeDesign = { ...design };
  const steps: Array<Partial<ResumeDesign>> = [
    { pageMarginMm: "narrow" },
    { baseFontSizePt: Math.max(8.5, Number((design.baseFontSizePt - 0.5).toFixed(1))) },
    { lineHeight: Math.max(1.2, Number((design.lineHeight - 0.1).toFixed(2))) },
    {
      baseFontSizePt: 8.5,
      lineHeight: 1.2,
      headingScale: Math.max(1.05, Number((design.headingScale - 0.1).toFixed(2))),
      pageMarginMm: "narrow",
    },
  ];

  for (const patch of steps) {
    candidate = { ...candidate, ...patch };
    const attempt = runPaginationPass(data, candidate);
    if (attempt.length <= 1) {
      return {
        pages: attempt,
        effectiveDesign: candidate,
        autoFitApplied: true,
      };
    }
  }

  const lastAttempt = runPaginationPass(data, candidate);
  return {
    pages: lastAttempt,
    effectiveDesign: candidate,
    autoFitApplied: true,
    autoFitWarning:
      "Контент превышает 1 страницу A4 даже при минимальном безопасном кегле (8.5 pt). Сократите описания или скройте второстепенные разделы.",
  };
}
