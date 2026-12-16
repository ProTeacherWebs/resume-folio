import {
  AlignmentType,
  BorderStyle,
  Document,
  ImageRun,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from "docx";
import {
  A4_TWIPS,
  type ResumeData,
  type ResumeDesign,
  type SectionKey,
} from "@/types/resume";
import { PAGE_MARGIN_MM, SECTION_META } from "@/lib/templates/presets";

function cleanHex(hex: string, fallback = "1D4ED8"): string {
  const s = hex.replace("#", "").trim();
  return /^[0-9a-fA-F]{6}$/.test(s) ? s.toUpperCase() : fallback;
}

function mmToTwips(mm: number): number {
  return Math.round(mm * 56.6929);
}

function parseDataUrlImage(dataUrl?: string): {
  bytes: Uint8Array;
  type: "jpg" | "png";
} | null {
  if (!dataUrl || !dataUrl.startsWith("data:image/")) return null;
  const match = dataUrl.match(/^data:image\/(png|jpe?g);base64,(.+)$/i);
  if (!match) return null;
  return {
    type: match[1].toLowerCase() === "png" ? "png" : "jpg",
    bytes: Uint8Array.from(Buffer.from(match[2], "base64")),
  };
}

function buildSectionParagraphs(
  data: ResumeData,
  key: SectionKey,
  accentHex: string,
  textHex: string,
  fontName: string,
  baseHalfPt: number
): Paragraph[] {
  const title = SECTION_META[key].shortLabel.toUpperCase();
  const paragraphs: Paragraph[] = [];

  const pushHeading = (customTitle?: string) => {
    paragraphs.push(
      new Paragraph({
        spacing: { before: 180, after: 80 },
        border: {
          bottom: {
            color: accentHex,
            space: 3,
            style: BorderStyle.SINGLE,
            size: 6,
          },
        },
        children: [
          new TextRun({
            text: (customTitle || title).toUpperCase(),
            bold: true,
            color: accentHex,
            font: fontName,
            size: baseHalfPt + 2,
          }),
        ],
      })
    );
  };

  if (key === "summary" && data.summary.trim()) {
    pushHeading();
    paragraphs.push(
      new Paragraph({
        spacing: { after: 100 },
        children: [
          new TextRun({
            text: data.summary.trim(),
            font: fontName,
            color: textHex,
            size: baseHalfPt,
          }),
        ],
      })
    );
    return paragraphs;
  }

  if (key === "experience" && data.experience.length > 0) {
    pushHeading();
    for (const exp of data.experience) {
      paragraphs.push(
        new Paragraph({
          spacing: { before: 80, after: 20 },
          children: [
            new TextRun({
              text: exp.role || "Должность",
              bold: true,
              font: fontName,
              color: textHex,
              size: baseHalfPt + 1,
            }),
            new TextRun({
              text: `   (${exp.startDate} — ${exp.isCurrent ? "по наст. время" : exp.endDate})`,
              font: fontName,
              color: "52525B",
              size: baseHalfPt - 2,
            }),
          ],
        })
      );
      paragraphs.push(
        new Paragraph({
          spacing: { after: 40 },
          children: [
            new TextRun({
              text: [exp.company, exp.location].filter(Boolean).join(" · "),
              bold: true,
              font: fontName,
              color: accentHex,
              size: baseHalfPt - 1,
            }),
          ],
        })
      );
      if (exp.description?.trim()) {
        paragraphs.push(
          new Paragraph({
            spacing: { after: 40 },
            children: [
              new TextRun({
                text: exp.description.trim(),
                font: fontName,
                color: "52525B",
                size: baseHalfPt - 1,
              }),
            ],
          })
        );
      }
      for (const hl of exp.highlights) {
        if (!hl.trim()) continue;
        paragraphs.push(
          new Paragraph({
            bullet: { level: 0 },
            spacing: { after: 30 },
            children: [
              new TextRun({
                text: hl.trim(),
                font: fontName,
                color: textHex,
                size: baseHalfPt,
              }),
            ],
          })
        );
      }
    }
    return paragraphs;
  }

  if (key === "projects" && data.projects.length > 0) {
    pushHeading();
    for (const proj of data.projects) {
      paragraphs.push(
        new Paragraph({
          spacing: { before: 80, after: 20 },
          children: [
            new TextRun({
              text: proj.title || "Проект",
              bold: true,
              font: fontName,
              color: textHex,
              size: baseHalfPt + 1,
            }),
            ...(proj.period
              ? [
                  new TextRun({
                    text: `  (${proj.period})`,
                    font: fontName,
                    color: "52525B",
                    size: baseHalfPt - 2,
                  }),
                ]
              : []),
          ],
        })
      );
      if (proj.description.trim()) {
        paragraphs.push(
          new Paragraph({
            spacing: { after: 30 },
            children: [
              new TextRun({
                text: proj.description.trim(),
                font: fontName,
                color: textHex,
                size: baseHalfPt,
              }),
            ],
          })
        );
      }
      if (proj.outcome?.trim()) {
        paragraphs.push(
          new Paragraph({
            spacing: { after: 30 },
            children: [
              new TextRun({
                text: `Результат: ${proj.outcome.trim()}`,
                bold: true,
                font: fontName,
                color: "52525B",
                size: baseHalfPt - 1,
              }),
            ],
          })
        );
      }
      if (proj.stack.length > 0) {
        paragraphs.push(
          new Paragraph({
            spacing: { after: 50 },
            children: [
              new TextRun({
                text: `Стек: ${proj.stack.join(", ")}`,
                font: fontName,
                color: accentHex,
                size: baseHalfPt - 2,
              }),
            ],
          })
        );
      }
    }
    return paragraphs;
  }

  if (key === "education" && data.education.length > 0) {
    pushHeading();
    for (const edu of data.education) {
      paragraphs.push(
        new Paragraph({
          spacing: { before: 60, after: 20 },
          children: [
            new TextRun({
              text: edu.institution,
              bold: true,
              font: fontName,
              color: textHex,
              size: baseHalfPt,
            }),
            new TextRun({
              text: `  (${[edu.startDate, edu.endDate].filter(Boolean).join(" — ")})`,
              font: fontName,
              color: "52525B",
              size: baseHalfPt - 2,
            }),
          ],
        })
      );
      paragraphs.push(
        new Paragraph({
          spacing: { after: 40 },
          children: [
            new TextRun({
              text: [edu.degree, edu.field, edu.details]
                .filter(Boolean)
                .join(" · "),
              font: fontName,
              color: textHex,
              size: baseHalfPt - 1,
            }),
          ],
        })
      );
    }
    return paragraphs;
  }

  if (
    key === "skills" &&
    data.skillGroups.some((g) => g.items.length > 0 || g.category.trim())
  ) {
    pushHeading();
    for (const group of data.skillGroups) {
      paragraphs.push(
        new Paragraph({
          spacing: { after: 40 },
          children: [
            ...(group.category.trim()
              ? [
                  new TextRun({
                    text: `${group.category}: `,
                    bold: true,
                    font: fontName,
                    color: textHex,
                    size: baseHalfPt - 1,
                  }),
                ]
              : []),
            new TextRun({
              text: group.items.join(", "),
              font: fontName,
              color: "52525B",
              size: baseHalfPt - 1,
            }),
          ],
        })
      );
    }
    return paragraphs;
  }

  if (key === "languages" && data.languages.length > 0) {
    pushHeading();
    for (const lang of data.languages) {
      paragraphs.push(
        new Paragraph({
          spacing: { after: 30 },
          children: [
            new TextRun({
              text: `${lang.name}: `,
              bold: true,
              font: fontName,
              color: textHex,
              size: baseHalfPt - 1,
            }),
            new TextRun({
              text: lang.level,
              font: fontName,
              color: "52525B",
              size: baseHalfPt - 1,
            }),
          ],
        })
      );
    }
    return paragraphs;
  }

  if (key === "courses" && data.courses.length > 0) {
    pushHeading();
    for (const crs of data.courses) {
      paragraphs.push(
        new Paragraph({
          spacing: { after: 30 },
          children: [
            new TextRun({
              text: crs.title,
              bold: true,
              font: fontName,
              color: textHex,
              size: baseHalfPt - 1,
            }),
            new TextRun({
              text: ` — ${[crs.provider, crs.year].filter(Boolean).join(", ")}`,
              font: fontName,
              color: "52525B",
              size: baseHalfPt - 2,
            }),
          ],
        })
      );
    }
    return paragraphs;
  }

  if (key === "certificates" && data.certificates.length > 0) {
    pushHeading();
    for (const cert of data.certificates) {
      paragraphs.push(
        new Paragraph({
          spacing: { after: 30 },
          children: [
            new TextRun({
              text: cert.title,
              bold: true,
              font: fontName,
              color: textHex,
              size: baseHalfPt - 1,
            }),
            new TextRun({
              text: ` — ${[cert.issuer, cert.date, cert.credentialId].filter(Boolean).join(", ")}`,
              font: fontName,
              color: "52525B",
              size: baseHalfPt - 2,
            }),
          ],
        })
      );
    }
    return paragraphs;
  }

  if (key === "recommendations" && data.recommendations.length > 0) {
    pushHeading();
    for (const rec of data.recommendations) {
      paragraphs.push(
        new Paragraph({
          spacing: { after: 25 },
          children: [
            new TextRun({
              text: `«${rec.text}»`,
              italics: true,
              font: fontName,
              color: textHex,
              size: baseHalfPt - 1,
            }),
          ],
        })
      );
      paragraphs.push(
        new Paragraph({
          spacing: { after: 50 },
          children: [
            new TextRun({
              text: `— ${rec.author}${rec.position ? `, ${rec.position}` : ""}`,
              bold: true,
              font: fontName,
              color: "52525B",
              size: baseHalfPt - 2,
            }),
          ],
        })
      );
    }
    return paragraphs;
  }

  if (key === "custom" && data.customSections.length > 0) {
    for (const sec of data.customSections) {
      if (sec.items.length === 0) continue;
      pushHeading(sec.title);
      for (const item of sec.items) {
        paragraphs.push(
          new Paragraph({
            spacing: { after: 20 },
            children: [
              new TextRun({
                text: item.heading,
                bold: true,
                font: fontName,
                color: textHex,
                size: baseHalfPt,
              }),
            ],
          })
        );
        if (item.body.trim()) {
          paragraphs.push(
            new Paragraph({
              spacing: { after: 50 },
              children: [
                new TextRun({
                  text: item.body.trim(),
                  font: fontName,
                  color: textHex,
                  size: baseHalfPt - 1,
                }),
              ],
            })
          );
        }
      }
    }
    return paragraphs;
  }

  return paragraphs;
}

export async function generateResumeDocx(
  data: ResumeData,
  design: ResumeDesign
): Promise<Uint8Array> {
  const accentHex = cleanHex(design.accentColor, "1D4ED8");
  const textHex = cleanHex(design.textColor, "18181B");
  const marginTwips = mmToTwips(PAGE_MARGIN_MM[design.pageMarginMm] ?? 15);
  const baseHalfPt = Math.round(design.baseFontSizePt * 2);
  const fontName =
    design.fontPair === "editorial-serif"
      ? "Georgia"
      : design.fontPair === "tech-mono"
        ? "Consolas"
        : "Calibri";

  const photo =
    data.personal.showPhoto && data.personal.photoDataUrl
      ? parseDataUrlImage(data.personal.photoDataUrl)
      : null;

  const contacts = [
    data.personal.city,
    data.personal.email,
    data.personal.phone,
    data.personal.telegram ? `TG: ${data.personal.telegram}` : "",
    data.personal.github,
    data.personal.linkedin,
    data.personal.website,
    ...data.personal.extraLinks.map((l) =>
      l.label ? `${l.label}: ${l.url}` : l.url
    ),
  ]
    .filter((v): v is string => Boolean(v && v.trim()))
    .join("  ·  ");

  const headerParagraphs: Paragraph[] = [
    ...(photo
      ? [
          new Paragraph({
            alignment: AlignmentType.LEFT,
            spacing: { after: 80 },
            children: [
              new ImageRun({
                type: photo.type,
                data: photo.bytes,
                transformation: { width: 76, height: 76 },
              }),
            ],
          }),
        ]
      : []),
    new Paragraph({
      spacing: { after: 40 },
      children: [
        new TextRun({
          text: data.personal.fullName || "Имя Фамилия",
          bold: true,
          font: fontName,
          color: textHex,
          size: Math.round(baseHalfPt * 1.65),
        }),
      ],
    }),
    new Paragraph({
      spacing: { after: 60 },
      children: [
        new TextRun({
          text: data.personal.targetRole || "Желаемая должность",
          bold: true,
          font: fontName,
          color: accentHex,
          size: Math.round(baseHalfPt * 1.15),
        }),
      ],
    }),
    ...(contacts
      ? [
          new Paragraph({
            spacing: { after: 120 },
            border: {
              bottom: {
                color: accentHex,
                space: 4,
                style: BorderStyle.SINGLE,
                size: 10,
              },
            },
            children: [
              new TextRun({
                text: contacts,
                font: fontName,
                color: "52525B",
                size: baseHalfPt - 2,
              }),
            ],
          }),
        ]
      : []),
  ];

  const hidden = new Set(data.hiddenSections);
  const visibleSections = data.sectionOrder.filter((k) => !hidden.has(k));
  const isTwoCol =
    design.templateId === "corporate" || design.templateId === "creative";

  const children: Array<Paragraph | Table> = [...headerParagraphs];

  if (isTwoCol) {
    const sidebarParagraphs: Paragraph[] = [];
    const mainParagraphs: Paragraph[] = [];

    for (const sk of visibleSections) {
      const built = buildSectionParagraphs(
        data,
        sk,
        accentHex,
        textHex,
        fontName,
        baseHalfPt
      );
      if (built.length === 0) continue;
      if (SECTION_META[sk].columnPreference === "sidebar") {
        sidebarParagraphs.push(...built);
      } else {
        mainParagraphs.push(...built);
      }
    }

    if (sidebarParagraphs.length === 0) {
      sidebarParagraphs.push(new Paragraph({ text: "" }));
    }
    if (mainParagraphs.length === 0) {
      mainParagraphs.push(new Paragraph({ text: "" }));
    }

    const noBorder = {
      style: BorderStyle.NONE,
      size: 0,
      color: "FFFFFF",
    };

    const twoColTable = new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: {
        top: noBorder,
        bottom: noBorder,
        left: noBorder,
        right: noBorder,
        insideHorizontal: noBorder,
        insideVertical:
          design.templateId === "corporate"
            ? {
                style: BorderStyle.SINGLE,
                size: 4,
                color: accentHex,
              }
            : noBorder,
      },
      rows: [
        new TableRow({
          children: [
            new TableCell({
              width: { size: 34, type: WidthType.PERCENTAGE },
              shading:
                design.templateId === "creative"
                  ? {
                      type: ShadingType.CLEAR,
                      color: "auto",
                      fill: "F4F4F5",
                    }
                  : undefined,
              margins: { right: 200, left: 120, top: 80, bottom: 80 },
              children: sidebarParagraphs,
            }),
            new TableCell({
              width: { size: 66, type: WidthType.PERCENTAGE },
              margins: { left: 220, right: 60, top: 80, bottom: 80 },
              children: mainParagraphs,
            }),
          ],
        }),
      ],
    });

    children.push(twoColTable);
  } else {
    for (const sk of visibleSections) {
      const built = buildSectionParagraphs(
        data,
        sk,
        accentHex,
        textHex,
        fontName,
        baseHalfPt
      );
      children.push(...built);
    }
  }

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: {
              width: A4_TWIPS.width,
              height: A4_TWIPS.height,
            },
            margin: {
              top: marginTwips,
              bottom: marginTwips,
              left: marginTwips,
              right: marginTwips,
            },
          },
        },
        children,
      },
    ],
  });

  const buffer = await Packer.toBuffer(doc);
  return new Uint8Array(buffer);
}
