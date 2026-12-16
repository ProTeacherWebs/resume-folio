import fs from "node:fs/promises";
import path from "node:path";
import fontkit from "@pdf-lib/fontkit";
import {
  PDFDocument,
  PDFFont,
  PDFImage,
  PDFPage,
  rgb,
  type RGB,
} from "pdf-lib";
import {
  A4_PT,
  type FontPairId,
  type ResumeData,
  type ResumeDesign,
  type SectionKey,
} from "@/types/resume";
import { paginateResume } from "@/lib/pagination/a4-paginator";
import { marginPresetToPt, SECTION_META } from "@/lib/templates/presets";

const fontCache = new Map<string, Uint8Array>();

async function loadFontBytes(fileName: string): Promise<Uint8Array> {
  const cached = fontCache.get(fileName);
  if (cached) return cached;
  const fullPath = path.join(process.cwd(), "public", "fonts", fileName);
  const buf = await fs.readFile(fullPath);
  const bytes = new Uint8Array(buf);
  fontCache.set(fileName, bytes);
  return bytes;
}

function hexToRgb(hex: string, fallback: RGB): RGB {
  const cleaned = hex.replace("#", "").trim();
  const full =
    cleaned.length === 3
      ? cleaned
          .split("")
          .map((c) => c + c)
          .join("")
      : cleaned;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return fallback;
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;
  return rgb(r, g, b);
}

function mixWithWhite(color: RGB, ratio: number): RGB {
  const c = color as unknown as { red: number; green: number; blue: number };
  return rgb(
    c.red + (1 - c.red) * (1 - ratio),
    c.green + (1 - c.green) * (1 - ratio),
    c.blue + (1 - c.blue) * (1 - ratio)
  );
}

interface FontBundle {
  bodyRegular: PDFFont;
  bodyBold: PDFFont;
  headingBold: PDFFont;
  monoRegular: PDFFont;
}

async function embedFontBundle(
  doc: PDFDocument,
  pair: FontPairId
): Promise<FontBundle> {
  const ptSansReg = await doc.embedFont(
    await loadFontBytes("PTSans-Regular.ttf")
  );
  const ptSansBold = await doc.embedFont(
    await loadFontBytes("PTSans-Bold.ttf")
  );
  const monoReg = await doc.embedFont(
    await loadFontBytes("IBMPlexMono-Regular.ttf")
  );

  if (pair === "editorial-serif") {
    const ptSerifBold = await doc.embedFont(
      await loadFontBytes("PTSerif-Bold.ttf")
    );
    return {
      bodyRegular: ptSansReg,
      bodyBold: ptSansBold,
      headingBold: ptSerifBold,
      monoRegular: monoReg,
    };
  }

  if (pair === "swiss-grotesk") {
    const manropeReg = await doc.embedFont(
      await loadFontBytes("Manrope-Regular.ttf")
    );
    const manropeBold = await doc.embedFont(
      await loadFontBytes("Manrope-Bold.ttf")
    );
    return {
      bodyRegular: manropeReg,
      bodyBold: manropeBold,
      headingBold: manropeBold,
      monoRegular: monoReg,
    };
  }

  if (pair === "tech-mono") {
    const monoBold = await doc.embedFont(
      await loadFontBytes("IBMPlexMono-Bold.ttf")
    );
    return {
      bodyRegular: ptSansReg,
      bodyBold: ptSansBold,
      headingBold: monoBold,
      monoRegular: monoReg,
    };
  }

  return {
    bodyRegular: ptSansReg,
    bodyBold: ptSansBold,
    headingBold: ptSansBold,
    monoRegular: monoReg,
  };
}

function sanitizeForFont(font: PDFFont, input: string): string {
  const normalized = input.replace(/\r\n/g, "\n").replace(/\t/g, "  ");
  let out = "";
  for (const ch of normalized) {
    if (ch === "\n") {
      out += ch;
      continue;
    }
    try {
      font.encodeText(ch);
      out += ch;
    } catch {
      // Пропускаем символы/эмодзи, отсутствующие в глифах шрифта
    }
  }
  return out;
}

function wrapLines(
  text: string,
  font: PDFFont,
  size: number,
  maxWidth: number
): string[] {
  const safe = sanitizeForFont(font, text).trim();
  if (!safe) return [];
  const lines: string[] = [];

  for (const paragraph of safe.split(/\n+/)) {
    const words = paragraph.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) continue;
    let current = "";

    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, size) <= maxWidth || !current) {
        current = candidate;
      } else {
        lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

async function embedPhotoImage(
  doc: PDFDocument,
  dataUrl?: string
): Promise<PDFImage | null> {
  if (!dataUrl || !dataUrl.startsWith("data:image/")) return null;
  const match = dataUrl.match(/^data:image\/(png|jpe?g|webp);base64,(.+)$/i);
  if (!match) return null;
  const ext = match[1].toLowerCase();
  const bytes = Uint8Array.from(Buffer.from(match[2], "base64"));
  try {
    if (ext === "png") {
      return await doc.embedPng(bytes);
    }
    if (ext === "jpg" || ext === "jpeg") {
      return await doc.embedJpg(bytes);
    }
    return null;
  } catch {
    return null;
  }
}

function formatContactsList(data: ResumeData): string[] {
  const { personal } = data;
  const out: string[] = [];
  if (personal.city.trim()) {
    const flags: string[] = [];
    if (personal.remoteReady) flags.push("удалённо");
    if (personal.relocationReady) flags.push("релокация");
    out.push(
      flags.length > 0 ? `${personal.city} (${flags.join(", ")})` : personal.city
    );
  }
  if (personal.email.trim()) out.push(personal.email.trim());
  if (personal.phone.trim()) out.push(personal.phone.trim());
  if (personal.telegram?.trim()) out.push(`TG: ${personal.telegram.trim()}`);
  if (personal.github?.trim()) out.push(personal.github.trim());
  if (personal.linkedin?.trim()) out.push(personal.linkedin.trim());
  if (personal.website?.trim()) out.push(personal.website.trim());
  for (const extra of personal.extraLinks) {
    if (extra.url.trim()) {
      out.push(
        extra.label.trim() ? `${extra.label}: ${extra.url}` : extra.url
      );
    }
  }
  return out;
}

function hasSectionData(data: ResumeData, key: SectionKey): boolean {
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

class PdfFlowCursor {
  doc: PDFDocument;
  pages: PDFPage[] = [];
  pageIndex = 0;
  y: number;
  margin: number;
  bottomLimit: number;
  surfaceColor: RGB;
  accentColor: RGB;
  templateId: ResumeDesign["templateId"];
  onNewPage?: (page: PDFPage, pageNumber: number) => void;

  constructor(opts: {
    doc: PDFDocument;
    margin: number;
    surfaceColor: RGB;
    accentColor: RGB;
    templateId: ResumeDesign["templateId"];
    onNewPage?: (page: PDFPage, pageNumber: number) => void;
  }) {
    this.doc = opts.doc;
    this.margin = opts.margin;
    this.bottomLimit = opts.margin + 18;
    this.surfaceColor = opts.surfaceColor;
    this.accentColor = opts.accentColor;
    this.templateId = opts.templateId;
    this.onNewPage = opts.onNewPage;
    this.y = A4_PT.height - opts.margin;
    this.addPage();
  }

  get currentPage(): PDFPage {
    return this.pages[this.pageIndex];
  }

  addPage(): PDFPage {
    const page = this.doc.addPage([A4_PT.width, A4_PT.height]);
    page.drawRectangle({
      x: 0,
      y: 0,
      width: A4_PT.width,
      height: A4_PT.height,
      color: this.surfaceColor,
    });
    if (this.templateId === "creative") {
      page.drawRectangle({
        x: 0,
        y: 0,
        width: A4_PT.width * 0.34,
        height: A4_PT.height,
        color: mixWithWhite(this.accentColor, 0.08),
      });
      page.drawLine({
        start: { x: A4_PT.width * 0.34, y: 0 },
        end: { x: A4_PT.width * 0.34, y: A4_PT.height },
        thickness: 1.2,
        color: mixWithWhite(this.accentColor, 0.3),
      });
    }
    this.pages.push(page);
    this.pageIndex = this.pages.length - 1;
    this.y = A4_PT.height - this.margin;
    this.onNewPage?.(page, this.pages.length);
    return page;
  }

  ensureSpace(neededPt: number) {
    if (this.y - neededPt < this.bottomLimit) {
      this.addPage();
    }
  }
}

export async function generateResumePdf(
  data: ResumeData,
  inputDesign: ResumeDesign
): Promise<Uint8Array> {
  const paginated = paginateResume(data, inputDesign);
  const design = paginated.effectiveDesign;

  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);

  const fonts = await embedFontBundle(doc, design.fontPair);
  const photoImage =
    data.personal.showPhoto && data.personal.photoDataUrl
      ? await embedPhotoImage(doc, data.personal.photoDataUrl)
      : null;

  const margin = marginPresetToPt(design.pageMarginMm);
  const accent = hexToRgb(design.accentColor, rgb(0.11, 0.31, 0.85));
  const surface = hexToRgb(design.surfaceColor, rgb(1, 1, 1));
  const ink = hexToRgb(design.textColor, rgb(0.09, 0.09, 0.11));
  const muted = mixWithWhite(ink, 0.62);

  const baseSize = design.baseFontSizePt;
  const linePt = baseSize * design.lineHeight;
  const headingSize = baseSize * design.headingScale;
  const nameSize = headingSize * 1.6;
  const roleSize = headingSize * 1.05;
  const contacts = formatContactsList(data);

  const hidden = new Set(data.hiddenSections);
  const visibleSections = data.sectionOrder.filter(
    (k) => !hidden.has(k) && hasSectionData(data, k)
  );

  const isTwoCol =
    design.templateId === "corporate" || design.templateId === "creative";
  const isMinimal = design.templateId === "minimal";
  const isTech = design.templateId === "tech";

  const drawTextLines = (
    page: PDFPage,
    lines: string[],
    x: number,
    startY: number,
    font: PDFFont,
    size: number,
    color: RGB,
    stepY = linePt
  ): number => {
    let cursorY = startY;
    for (const line of lines) {
      page.drawText(line, { x, y: cursorY, size, font, color });
      cursorY -= stepY;
    }
    return cursorY;
  };

  const drawSectionHeadingOnPage = (
    page: PDFPage,
    title: string,
    x: number,
    y: number,
    width: number
  ): number => {
    const label = sanitizeForFont(
      fonts.headingBold,
      isTech ? `// ${title.toUpperCase()}` : title.toUpperCase()
    );
    if (design.templateId === "creative") {
      page.drawRectangle({
        x,
        y: y - 1,
        width: 3,
        height: headingSize,
        color: accent,
      });
      page.drawText(label, {
        x: x + 8,
        y,
        size: headingSize,
        font: fonts.headingBold,
        color: ink,
      });
      return y - headingSize - 8;
    }

    page.drawText(label, {
      x,
      y,
      size: isTech ? Math.max(8.5, headingSize - 0.5) : headingSize,
      font: fonts.headingBold,
      color: accent,
    });
    if (!isMinimal) {
      page.drawLine({
        start: { x, y: y - 4 },
        end: { x: x + width, y: y - 4 },
        thickness: isTech ? 0.6 : 0.8,
        dashArray: isTech ? [3, 2] : undefined,
        color: mixWithWhite(accent, 0.35),
      });
    }
    return y - headingSize - 9;
  };

  const renderSectionToColumn = (opts: {
    key: SectionKey;
    x: number;
    width: number;
    getPage: () => PDFPage;
    getY: () => number;
    setY: (y: number) => void;
    ensureSpace: (needed: number) => void;
    omitHeader?: boolean;
  }) => {
    const { key, x, width, getPage, getY, setY, ensureSpace, omitHeader } =
      opts;
    const title = SECTION_META[key].shortLabel;

    const ensureSectionHeader = (minFirstBlockPt: number) => {
      ensureSpace(minFirstBlockPt + 24);
      if (!omitHeader) {
        const nextY = drawSectionHeadingOnPage(
          getPage(),
          title,
          x,
          getY(),
          width
        );
        setY(nextY);
      }
    };

    if (key === "summary") {
      const lines = wrapLines(data.summary, fonts.bodyRegular, baseSize, width);
      ensureSectionHeader(lines.length * linePt);
      const nextY = drawTextLines(
        getPage(),
        lines,
        x,
        getY(),
        fonts.bodyRegular,
        baseSize,
        ink
      );
      setY(nextY - 8);
      return;
    }

    if (key === "experience") {
      data.experience.forEach((exp, idx) => {
        const descLines = exp.description
          ? wrapLines(exp.description, fonts.bodyRegular, baseSize * 0.94, width)
          : [];
        const estFirst = (3 + descLines.length) * linePt + 12;
        if (idx === 0) {
          ensureSectionHeader(estFirst);
        } else {
          ensureSpace(estFirst);
        }

        const page = getPage();
        let y = getY();
        const roleTxt = sanitizeForFont(fonts.bodyBold, exp.role || "Должность");
        const periodTxt = sanitizeForFont(
          fonts.bodyRegular,
          `${exp.startDate} — ${exp.isCurrent ? "по наст. время" : exp.endDate}`
        );
        page.drawText(roleTxt, {
          x,
          y,
          size: baseSize + 0.3,
          font: fonts.bodyBold,
          color: ink,
        });
        const periodW = fonts.bodyRegular.widthOfTextAtSize(
          periodTxt,
          baseSize * 0.88
        );
        page.drawText(periodTxt, {
          x: x + Math.max(0, width - periodW),
          y,
          size: baseSize * 0.88,
          font: fonts.bodyRegular,
          color: muted,
        });
        y -= linePt;

        const compTxt = sanitizeForFont(
          fonts.bodyBold,
          exp.location ? `${exp.company} · ${exp.location}` : exp.company
        );
        page.drawText(compTxt, {
          x,
          y,
          size: baseSize * 0.94,
          font: fonts.bodyBold,
          color: accent,
        });
        y -= linePt;

        if (descLines.length > 0) {
          y = drawTextLines(
            page,
            descLines,
            x,
            y,
            fonts.bodyRegular,
            baseSize * 0.94,
            muted
          );
        }

        setY(y);
        for (const bullet of exp.highlights) {
          if (!bullet.trim()) continue;
          const bLines = wrapLines(
            bullet,
            fonts.bodyRegular,
            baseSize,
            width - 14
          );
          ensureSpace(bLines.length * linePt + 4);
          const bPage = getPage();
          let by = getY();
          bPage.drawText("•", {
            x: x + 3,
            y: by,
            size: baseSize,
            font: fonts.bodyBold,
            color: accent,
          });
          by = drawTextLines(
            bPage,
            bLines,
            x + 12,
            by,
            fonts.bodyRegular,
            baseSize,
            ink
          );
          setY(by - 2);
        }
        setY(getY() - 6);
      });
      return;
    }

    if (key === "projects") {
      data.projects.forEach((proj, idx) => {
        const descLines = wrapLines(
          proj.description,
          fonts.bodyRegular,
          baseSize,
          width
        );
        const est = (2 + descLines.length) * linePt + 10;
        if (idx === 0) ensureSectionHeader(est);
        else ensureSpace(est);

        const page = getPage();
        let y = getY();
        const titleTxt = sanitizeForFont(fonts.bodyBold, proj.title || "Проект");
        page.drawText(titleTxt, {
          x,
          y,
          size: baseSize + 0.2,
          font: fonts.bodyBold,
          color: ink,
        });
        if (proj.period) {
          const pTxt = sanitizeForFont(fonts.bodyRegular, proj.period);
          const pw = fonts.bodyRegular.widthOfTextAtSize(pTxt, baseSize * 0.86);
          page.drawText(pTxt, {
            x: x + Math.max(0, width - pw),
            y,
            size: baseSize * 0.86,
            font: fonts.bodyRegular,
            color: muted,
          });
        }
        y -= linePt;

        if (proj.role || proj.url) {
          const sub = sanitizeForFont(
            fonts.bodyRegular,
            [proj.role, proj.url].filter(Boolean).join(" · ")
          );
          page.drawText(sub, {
            x,
            y,
            size: baseSize * 0.9,
            font: fonts.bodyRegular,
            color: accent,
          });
          y -= linePt;
        }

        if (descLines.length > 0) {
          y = drawTextLines(
            page,
            descLines,
            x,
            y,
            fonts.bodyRegular,
            baseSize,
            ink
          );
        }
        if (proj.outcome) {
          const outLines = wrapLines(
            `Результат: ${proj.outcome}`,
            fonts.bodyBold,
            baseSize * 0.92,
            width
          );
          y = drawTextLines(
            page,
            outLines,
            x,
            y,
            fonts.bodyBold,
            baseSize * 0.92,
            muted
          );
        }
        if (proj.stack.length > 0) {
          const stackLines = wrapLines(
            `Стек: ${proj.stack.join(", ")}`,
            fonts.monoRegular,
            baseSize * 0.82,
            width
          );
          y = drawTextLines(
            page,
            stackLines,
            x,
            y,
            fonts.monoRegular,
            baseSize * 0.82,
            muted
          );
        }
        setY(y - 6);
      });
      return;
    }

    if (key === "education") {
      data.education.forEach((edu, idx) => {
        const est = 3.5 * linePt + 8;
        if (idx === 0) ensureSectionHeader(est);
        else ensureSpace(est);

        const page = getPage();
        let y = getY();
        page.drawText(sanitizeForFont(fonts.bodyBold, edu.institution), {
          x,
          y,
          size: baseSize,
          font: fonts.bodyBold,
          color: ink,
        });
        const yrs = sanitizeForFont(
          fonts.bodyRegular,
          [edu.startDate, edu.endDate].filter(Boolean).join(" — ")
        );
        if (yrs) {
          const yw = fonts.bodyRegular.widthOfTextAtSize(yrs, baseSize * 0.86);
          page.drawText(yrs, {
            x: x + Math.max(0, width - yw),
            y,
            size: baseSize * 0.86,
            font: fonts.bodyRegular,
            color: muted,
          });
        }
        y -= linePt;

        const deg = sanitizeForFont(
          fonts.bodyRegular,
          [edu.degree, edu.field].filter(Boolean).join(" · ")
        );
        if (deg) {
          const dLines = wrapLines(deg, fonts.bodyRegular, baseSize, width);
          y = drawTextLines(
            page,
            dLines,
            x,
            y,
            fonts.bodyRegular,
            baseSize,
            ink
          );
        }
        if (edu.details) {
          const dtLines = wrapLines(
            edu.details,
            fonts.bodyRegular,
            baseSize * 0.9,
            width
          );
          y = drawTextLines(
            page,
            dtLines,
            x,
            y,
            fonts.bodyRegular,
            baseSize * 0.9,
            muted
          );
        }
        setY(y - 5);
      });
      return;
    }

    if (key === "skills") {
      data.skillGroups.forEach((group, idx) => {
        const skillsLine = group.items.join(" · ");
        const lines = wrapLines(skillsLine, fonts.bodyRegular, baseSize * 0.92, width);
        const est = (1.5 + lines.length) * linePt + 6;
        if (idx === 0) ensureSectionHeader(est);
        else ensureSpace(est);

        let y = getY();
        if (group.category.trim()) {
          getPage().drawText(sanitizeForFont(fonts.bodyBold, group.category), {
            x,
            y,
            size: baseSize * 0.92,
            font: fonts.bodyBold,
            color: ink,
          });
          y -= linePt;
        }
        y = drawTextLines(
          getPage(),
          lines,
          x,
          y,
          fonts.bodyRegular,
          baseSize * 0.92,
          muted
        );
        setY(y - 4);
      });
      return;
    }

    if (key === "languages") {
      ensureSectionHeader(data.languages.length * linePt + 8);
      const page = getPage();
      let y = getY();
      for (const lang of data.languages) {
        page.drawText(sanitizeForFont(fonts.bodyBold, lang.name), {
          x,
          y,
          size: baseSize * 0.94,
          font: fonts.bodyBold,
          color: ink,
        });
        const lvl = sanitizeForFont(fonts.bodyRegular, lang.level);
        const lw = fonts.bodyRegular.widthOfTextAtSize(lvl, baseSize * 0.9);
        page.drawText(lvl, {
          x: x + Math.max(0, width - lw),
          y,
          size: baseSize * 0.9,
          font: fonts.bodyRegular,
          color: muted,
        });
        y -= linePt;
      }
      setY(y - 6);
      return;
    }

    if (key === "courses") {
      data.courses.forEach((crs, idx) => {
        const tLines = wrapLines(crs.title, fonts.bodyBold, baseSize * 0.94, width);
        if (idx === 0) ensureSectionHeader((tLines.length + 1) * linePt);
        else ensureSpace((tLines.length + 1) * linePt);
        let y = drawTextLines(
          getPage(),
          tLines,
          x,
          getY(),
          fonts.bodyBold,
          baseSize * 0.94,
          ink
        );
        const sub = sanitizeForFont(
          fonts.bodyRegular,
          [crs.provider, crs.year].filter(Boolean).join(" · ")
        );
        if (sub) {
          getPage().drawText(sub, {
            x,
            y,
            size: baseSize * 0.88,
            font: fonts.bodyRegular,
            color: muted,
          });
          y -= linePt;
        }
        setY(y - 4);
      });
      return;
    }

    if (key === "certificates") {
      data.certificates.forEach((cert, idx) => {
        const tLines = wrapLines(
          cert.title,
          fonts.bodyBold,
          baseSize * 0.94,
          width
        );
        if (idx === 0) ensureSectionHeader((tLines.length + 1) * linePt);
        else ensureSpace((tLines.length + 1) * linePt);
        let y = drawTextLines(
          getPage(),
          tLines,
          x,
          getY(),
          fonts.bodyBold,
          baseSize * 0.94,
          ink
        );
        const sub = sanitizeForFont(
          fonts.bodyRegular,
          [cert.issuer, cert.date, cert.credentialId].filter(Boolean).join(" · ")
        );
        if (sub) {
          getPage().drawText(sub, {
            x,
            y,
            size: baseSize * 0.88,
            font: fonts.bodyRegular,
            color: muted,
          });
          y -= linePt;
        }
        setY(y - 4);
      });
      return;
    }

    if (key === "recommendations") {
      data.recommendations.forEach((rec, idx) => {
        const lines = wrapLines(
          `«${rec.text}»`,
          fonts.bodyRegular,
          baseSize * 0.94,
          width
        );
        if (idx === 0) ensureSectionHeader((lines.length + 1.5) * linePt);
        else ensureSpace((lines.length + 1.5) * linePt);
        const y = drawTextLines(
          getPage(),
          lines,
          x,
          getY(),
          fonts.bodyRegular,
          baseSize * 0.94,
          ink
        );
        const author = sanitizeForFont(
          fonts.bodyBold,
          `— ${rec.author}${rec.position ? `, ${rec.position}` : ""}`
        );
        getPage().drawText(author, {
          x,
          y,
          size: baseSize * 0.88,
          font: fonts.bodyBold,
          color: muted,
        });
        setY(y - linePt - 5);
      });
      return;
    }

    if (key === "custom") {
      data.customSections.forEach((sec) => {
        sec.items.forEach((item, idx) => {
          const bLines = wrapLines(item.body, fonts.bodyRegular, baseSize, width);
          if (idx === 0) {
            ensureSpace((bLines.length + 2) * linePt + 24);
            setY(
              drawSectionHeadingOnPage(
                getPage(),
                sec.title || title,
                x,
                getY(),
                width
              )
            );
          } else {
            ensureSpace((bLines.length + 1.5) * linePt);
          }
          getPage().drawText(sanitizeForFont(fonts.bodyBold, item.heading), {
            x,
            y: getY(),
            size: baseSize,
            font: fonts.bodyBold,
            color: ink,
          });
          const nextY = drawTextLines(
            getPage(),
            bLines,
            x,
            getY() - linePt,
            fonts.bodyRegular,
            baseSize,
            ink
          );
          setY(nextY - 5);
        });
      });
    }
  };

  const cursor = new PdfFlowCursor({
    doc,
    margin,
    surfaceColor: surface,
    accentColor: accent,
    templateId: design.templateId,
  });

  const firstPage = cursor.currentPage;
  const contentWidth = A4_PT.width - margin * 2;

  if (isTwoCol) {
    const sidebarWidth =
      design.templateId === "creative"
        ? A4_PT.width * 0.34 - margin * 1.35
        : contentWidth * 0.32;
    const mainX =
      design.templateId === "creative"
        ? A4_PT.width * 0.34 + 18
        : margin + sidebarWidth + 22;
    const mainWidth = A4_PT.width - margin - mainX;

    let bodyStartY = A4_PT.height - margin;

    if (design.templateId === "corporate") {
      let textX = margin;
      if (photoImage) {
        const photoSize = 54;
        firstPage.drawImage(photoImage, {
          x: margin,
          y: bodyStartY - photoSize,
          width: photoSize,
          height: photoSize,
        });
        textX = margin + photoSize + 14;
      }

      firstPage.drawText(
        sanitizeForFont(
          fonts.headingBold,
          data.personal.fullName || "Имя Фамилия"
        ),
        {
          x: textX,
          y: bodyStartY - nameSize + 4,
          size: nameSize,
          font: fonts.headingBold,
          color: ink,
        }
      );
      firstPage.drawText(
        sanitizeForFont(
          fonts.bodyBold,
          data.personal.targetRole || "Желаемая должность"
        ),
        {
          x: textX,
          y: bodyStartY - nameSize - roleSize,
          size: roleSize,
          font: fonts.bodyBold,
          color: accent,
        }
      );

      let cy = bodyStartY - 10;
      for (const c of contacts.slice(0, 5)) {
        const safeC = sanitizeForFont(fonts.bodyRegular, c);
        const cw = fonts.bodyRegular.widthOfTextAtSize(safeC, baseSize * 0.86);
        firstPage.drawText(safeC, {
          x: A4_PT.width - margin - cw,
          y: cy,
          size: baseSize * 0.86,
          font: fonts.bodyRegular,
          color: muted,
        });
        cy -= linePt * 0.92;
      }

      const headerBottom = bodyStartY - 68;
      firstPage.drawLine({
        start: { x: margin, y: headerBottom },
        end: { x: A4_PT.width - margin, y: headerBottom },
        thickness: 1.5,
        color: accent,
      });
      firstPage.drawLine({
        start: { x: margin + sidebarWidth + 11, y: headerBottom - 6 },
        end: { x: margin + sidebarWidth + 11, y: margin },
        thickness: 0.7,
        color: mixWithWhite(accent, 0.25),
      });
      bodyStartY = headerBottom - 20;
    } else {
      // Шаблон creative: шапка прямо в левом сайдбаре
      let sideTop = A4_PT.height - margin;
      if (photoImage) {
        const photoSize = 62;
        firstPage.drawImage(photoImage, {
          x: margin,
          y: sideTop - photoSize,
          width: photoSize,
          height: photoSize,
        });
        sideTop -= photoSize + 14;
      }
      const nLines = wrapLines(
        data.personal.fullName || "Имя Фамилия",
        fonts.headingBold,
        nameSize * 0.86,
        sidebarWidth
      );
      sideTop = drawTextLines(
        firstPage,
        nLines,
        margin,
        sideTop,
        fonts.headingBold,
        nameSize * 0.86,
        ink,
        nameSize * 0.96
      );
      const rLines = wrapLines(
        data.personal.targetRole || "Должность",
        fonts.bodyBold,
        baseSize * 0.94,
        sidebarWidth - 8
      );
      const pillH = rLines.length * linePt + 6;
      firstPage.drawRectangle({
        x: margin,
        y: sideTop - pillH + 8,
        width: sidebarWidth,
        height: pillH,
        color: accent,
      });
      sideTop = drawTextLines(
        firstPage,
        rLines,
        margin + 5,
        sideTop - 2,
        fonts.bodyBold,
        baseSize * 0.94,
        rgb(1, 1, 1)
      );
      sideTop -= 10;

      for (const c of contacts) {
        const cLines = wrapLines(c, fonts.bodyRegular, baseSize * 0.86, sidebarWidth);
        sideTop = drawTextLines(
          firstPage,
          cLines,
          margin,
          sideTop,
          fonts.bodyRegular,
          baseSize * 0.86,
          muted,
          linePt * 0.92
        );
      }

      // Сайдбар-секции рисуем ниже шапки сайдбара
      let sideY = sideTop - 14;
      let sidePageIdx = 0;
      const sideSections = visibleSections.filter(
        (k) => SECTION_META[k].columnPreference === "sidebar"
      );
      for (const sk of sideSections) {
        renderSectionToColumn({
          key: sk,
          x: margin,
          width: sidebarWidth,
          getPage: () => cursor.pages[sidePageIdx] ?? cursor.pages[0],
          getY: () => sideY,
          setY: (next) => {
            sideY = next;
          },
          ensureSpace: (needed) => {
            if (sideY - needed < margin + 18) {
              sidePageIdx += 1;
              if (!cursor.pages[sidePageIdx]) {
                cursor.addPage();
              }
              sideY = A4_PT.height - margin;
            }
          },
        });
      }

      // Основной поток справа начинается с верхней линии
      cursor.pageIndex = 0;
      cursor.y = bodyStartY - 8;
      const mainSections = visibleSections.filter(
        (k) => SECTION_META[k].columnPreference !== "sidebar"
      );
      for (const mk of mainSections) {
        renderSectionToColumn({
          key: mk,
          x: mainX,
          width: mainWidth,
          getPage: () => cursor.currentPage,
          getY: () => cursor.y,
          setY: (next) => {
            cursor.y = next;
          },
          ensureSpace: (needed) => {
            if (cursor.y - needed < margin + 18) {
              if (cursor.pages[cursor.pageIndex + 1]) {
                cursor.pageIndex += 1;
                cursor.y = A4_PT.height - margin;
              } else {
                cursor.addPage();
              }
            }
          },
        });
      }
      bodyStartY = -1; // уже отрисовано
    }

    if (bodyStartY > 0) {
      // Corporate: рендерим сайдбар и основной поток от bodyStartY
      let sideY = bodyStartY;
      let sidePageIdx = 0;
      const sideSections = visibleSections.filter(
        (k) => SECTION_META[k].columnPreference === "sidebar"
      );
      for (const sk of sideSections) {
        renderSectionToColumn({
          key: sk,
          x: margin,
          width: sidebarWidth,
          getPage: () => cursor.pages[sidePageIdx] ?? cursor.pages[0],
          getY: () => sideY,
          setY: (next) => {
            sideY = next;
          },
          ensureSpace: (needed) => {
            if (sideY - needed < margin + 18) {
              sidePageIdx += 1;
              if (!cursor.pages[sidePageIdx]) {
                cursor.addPage();
              }
              sideY = A4_PT.height - margin;
            }
          },
        });
      }

      cursor.pageIndex = 0;
      cursor.y = bodyStartY;
      const mainSections = visibleSections.filter(
        (k) => SECTION_META[k].columnPreference !== "sidebar"
      );
      for (const mk of mainSections) {
        renderSectionToColumn({
          key: mk,
          x: mainX,
          width: mainWidth,
          getPage: () => cursor.currentPage,
          getY: () => cursor.y,
          setY: (next) => {
            cursor.y = next;
          },
          ensureSpace: (needed) => {
            if (cursor.y - needed < margin + 18) {
              if (cursor.pages[cursor.pageIndex + 1]) {
                cursor.pageIndex += 1;
                cursor.y = A4_PT.height - margin;
              } else {
                cursor.addPage();
              }
            }
          },
        });
      }
    }
  } else {
    // Одноколоночные шаблоны: classic, minimal, tech
    let y = A4_PT.height - margin;
    const headerMaxWidth = photoImage ? contentWidth - 72 : contentWidth;

    if (photoImage) {
      const photoSize = 58;
      firstPage.drawImage(photoImage, {
        x: A4_PT.width - margin - photoSize,
        y: y - photoSize,
        width: photoSize,
        height: photoSize,
      });
    }

    if (isTech) {
      firstPage.drawText("CANDIDATE.PROFILE // A4", {
        x: margin,
        y: y - 8,
        size: 8,
        font: fonts.monoRegular,
        color: accent,
      });
      y -= 14;
    }

    firstPage.drawText(
      sanitizeForFont(
        fonts.headingBold,
        data.personal.fullName || "Имя Фамилия"
      ),
      {
        x: margin,
        y: y - nameSize + 4,
        size: nameSize,
        font: fonts.headingBold,
        color: ink,
      }
    );
    y -= nameSize + 4;

    firstPage.drawText(
      sanitizeForFont(
        fonts.bodyBold,
        data.personal.targetRole || "Желаемая должность"
      ),
      {
        x: margin,
        y: y - roleSize + 4,
        size: roleSize,
        font: fonts.bodyBold,
        color: accent,
      }
    );
    y -= roleSize + 8;

    const contactLine = contacts.join("  ·  ");
    if (contactLine) {
      const cLines = wrapLines(
        contactLine,
        fonts.bodyRegular,
        baseSize * 0.88,
        headerMaxWidth
      );
      y = drawTextLines(
        firstPage,
        cLines,
        margin,
        y,
        fonts.bodyRegular,
        baseSize * 0.88,
        muted
      );
    }

    if (!isMinimal) {
      firstPage.drawLine({
        start: { x: margin, y: y - 2 },
        end: { x: A4_PT.width - margin, y: y - 2 },
        thickness: isTech ? 1 : 1.3,
        dashArray: isTech ? [4, 2] : undefined,
        color: accent,
      });
      y -= 16;
    } else {
      y -= 12;
    }

    cursor.y = y;

    if (isMinimal) {
      const labelWidth = 112;
      const trackX = margin + labelWidth + 14;
      const trackWidth = contentWidth - labelWidth - 14;

      for (const sk of visibleSections) {
        cursor.ensureSpace(34);
        const labelLines = wrapLines(
          SECTION_META[sk].shortLabel.toUpperCase(),
          fonts.headingBold,
          baseSize * 0.86,
          labelWidth
        );
        drawTextLines(
          cursor.currentPage,
          labelLines,
          margin,
          cursor.y,
          fonts.headingBold,
          baseSize * 0.86,
          accent,
          linePt * 0.95
        );

        renderSectionToColumn({
          key: sk,
          x: trackX,
          width: trackWidth,
          omitHeader: true,
          getPage: () => cursor.currentPage,
          getY: () => cursor.y,
          setY: (next) => {
            cursor.y = next;
          },
          ensureSpace: (needed) => cursor.ensureSpace(needed),
        });
      }
    } else {
      for (const sk of visibleSections) {
        renderSectionToColumn({
          key: sk,
          x: margin,
          width: contentWidth,
          getPage: () => cursor.currentPage,
          getY: () => cursor.y,
          setY: (next) => {
            cursor.y = next;
          },
          ensureSpace: (needed) => cursor.ensureSpace(needed),
        });
      }
    }
  }

  // Нумерация страниц при многостраничном резюме
  if (cursor.pages.length > 1) {
    cursor.pages.forEach((p, idx) => {
      const footerTxt = sanitizeForFont(
        fonts.bodyRegular,
        `Страница ${idx + 1} / ${cursor.pages.length}`
      );
      const fw = fonts.bodyRegular.widthOfTextAtSize(footerTxt, 8);
      p.drawText(footerTxt, {
        x: A4_PT.width - margin - fw,
        y: margin * 0.45,
        size: 8,
        font: fonts.bodyRegular,
        color: muted,
      });
    });
  }

  return doc.save();
}
