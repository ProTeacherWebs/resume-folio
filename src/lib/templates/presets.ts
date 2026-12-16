import type {
  FontPairId,
  PageMarginPreset,
  ResumeDesign,
  SectionKey,
  TemplateId,
} from "@/types/resume";

export type TemplateLayoutKind =
  | "single"
  | "minimal-split"
  | "two-col-corporate"
  | "two-col-creative"
  | "tech-modular";

export interface TemplatePreset {
  id: TemplateId;
  name: string;
  description: string;
  layoutKind: TemplateLayoutKind;
  recommendedAccent: string;
  recommendedSurface: string;
  recommendedFontPair: FontPairId;
}

export const TEMPLATE_PRESETS: TemplatePreset[] = [
  {
    id: "classic",
    name: "Классический",
    description:
      "Одноколоночный академическо-деловой макет с горизонтальными линейками и классической шапкой.",
    layoutKind: "single",
    recommendedAccent: "#1D4ED8",
    recommendedSurface: "#FFFFFF",
    recommendedFontPair: "editorial-serif",
  },
  {
    id: "minimal",
    name: "Минималистичный",
    description:
      "Швейцарская асимметричная сетка с левыми заголовками секций и чистым воздухом.",
    layoutKind: "minimal-split",
    recommendedAccent: "#18181B",
    recommendedSurface: "#FFFFFF",
    recommendedFontPair: "swiss-grotesk",
  },
  {
    id: "corporate",
    name: "Корпоративный",
    description:
      "Двухколоночный деловой формат: строгая шапка и структурная колонка навыков и сертификатов.",
    layoutKind: "two-col-corporate",
    recommendedAccent: "#0F4C81",
    recommendedSurface: "#FFFFFF",
    recommendedFontPair: "sans-clean",
  },
  {
    id: "creative",
    name: "Креативный",
    description:
      "Тонированная левая панель с фото, акцентом роли и визуальными тегами навыков.",
    layoutKind: "two-col-creative",
    recommendedAccent: "#9F1239",
    recommendedSurface: "#FAF9F5",
    recommendedFontPair: "swiss-grotesk",
  },
  {
    id: "tech",
    name: "Технологичный",
    description:
      "Модульный инженерный паспорт с моноширинными метаданными и акцентом на стеке и проектах.",
    layoutKind: "tech-modular",
    recommendedAccent: "#0F766E",
    recommendedSurface: "#F8FAFC",
    recommendedFontPair: "tech-mono",
  },
];

export interface AccentPaletteOption {
  id: string;
  name: string;
  hex: string;
}

export const ACCENT_PALETTES: AccentPaletteOption[] = [
  { id: "cobalt", name: "Кобальт", hex: "#1D4ED8" },
  { id: "navy", name: "Деловой синий", hex: "#0F4C81" },
  { id: "graphite", name: "Графит", hex: "#18181B" },
  { id: "teal", name: "Изумруд", hex: "#0F766E" },
  { id: "burgundy", name: "Бордо", hex: "#9F1239" },
  { id: "amber", name: "Терракота", hex: "#B45309" },
  { id: "forest", name: "Хвойный", hex: "#166534" },
  { id: "slate", name: "Стальной", hex: "#334155" },
];

export interface SurfacePresetOption {
  id: string;
  name: string;
  surfaceHex: string;
  textHex: string;
}

export const SURFACE_PRESETS: SurfacePresetOption[] = [
  { id: "pure", name: "Чисто белый", surfaceHex: "#FFFFFF", textHex: "#18181B" },
  { id: "cream", name: "Тёплая бумага", surfaceHex: "#FAF9F5", textHex: "#1C1917" },
  { id: "linen", name: "Льняной", surfaceHex: "#F7F6F1", textHex: "#18181B" },
  { id: "ice", name: "Холодный сланец", surfaceHex: "#F8FAFC", textHex: "#0F172A" },
];

export interface FontPairPreset {
  id: FontPairId;
  name: string;
  description: string;
  headingFamily: string;
  bodyFamily: string;
}

export const FONT_PAIR_PRESETS: Record<FontPairId, FontPairPreset> = {
  "sans-clean": {
    id: "sans-clean",
    name: "PT Sans + Golos",
    description: "Нейтральный деловой гротеск",
    headingFamily: "var(--font-pt-sans), var(--font-golos), sans-serif",
    bodyFamily: "var(--font-pt-sans), var(--font-golos), sans-serif",
  },
  "editorial-serif": {
    id: "editorial-serif",
    name: "PT Serif + PT Sans",
    description: "Редакционная антиква и гротеск",
    headingFamily: "var(--font-pt-serif), Georgia, serif",
    bodyFamily: "var(--font-pt-sans), var(--font-golos), sans-serif",
  },
  "swiss-grotesk": {
    id: "swiss-grotesk",
    name: "Manrope",
    description: "Современный геометрический гротеск",
    headingFamily: "var(--font-manrope), var(--font-golos), sans-serif",
    bodyFamily: "var(--font-manrope), var(--font-golos), sans-serif",
  },
  "tech-mono": {
    id: "tech-mono",
    name: "IBM Plex Mono + PT Sans",
    description: "Инженерный моноширинный акцент",
    headingFamily: "var(--font-ibm-mono), monospace",
    bodyFamily: "var(--font-pt-sans), var(--font-golos), sans-serif",
  },
};

export interface SectionMetaInfo {
  key: SectionKey;
  label: string;
  shortLabel: string;
  columnPreference: "main" | "sidebar";
}

export const SECTION_META: Record<SectionKey, SectionMetaInfo> = {
  summary: {
    key: "summary",
    label: "Профессиональное описание",
    shortLabel: "О себе",
    columnPreference: "main",
  },
  experience: {
    key: "experience",
    label: "Опыт работы",
    shortLabel: "Опыт работы",
    columnPreference: "main",
  },
  projects: {
    key: "projects",
    label: "Проекты",
    shortLabel: "Проекты",
    columnPreference: "main",
  },
  education: {
    key: "education",
    label: "Образование",
    shortLabel: "Образование",
    columnPreference: "main",
  },
  courses: {
    key: "courses",
    label: "Курсы",
    shortLabel: "Курсы",
    columnPreference: "sidebar",
  },
  certificates: {
    key: "certificates",
    label: "Сертификаты",
    shortLabel: "Сертификаты",
    columnPreference: "sidebar",
  },
  skills: {
    key: "skills",
    label: "Навыки",
    shortLabel: "Навыки",
    columnPreference: "sidebar",
  },
  languages: {
    key: "languages",
    label: "Языки",
    shortLabel: "Языки",
    columnPreference: "sidebar",
  },
  recommendations: {
    key: "recommendations",
    label: "Рекомендации",
    shortLabel: "Рекомендации",
    columnPreference: "main",
  },
  custom: {
    key: "custom",
    label: "Дополнительные разделы",
    shortLabel: "Дополнительно",
    columnPreference: "main",
  },
};

export const PAGE_MARGIN_MM: Record<PageMarginPreset, number> = {
  narrow: 10,
  normal: 15,
  wide: 20,
};

export function marginPresetToPx(preset: PageMarginPreset): number {
  const mm = PAGE_MARGIN_MM[preset] ?? 15;
  return Math.round((mm / 25.4) * 96);
}

export function marginPresetToPt(preset: PageMarginPreset): number {
  const mm = PAGE_MARGIN_MM[preset] ?? 15;
  return mm * 2.83465;
}

export function getTemplatePreset(templateId: TemplateId): TemplatePreset {
  return (
    TEMPLATE_PRESETS.find((t) => t.id === templateId) ?? TEMPLATE_PRESETS[0]
  );
}

export function applyTemplateRecommendedDesign(
  current: ResumeDesign,
  templateId: TemplateId,
  applyRecommendedPalette = true
): ResumeDesign {
  const preset = getTemplatePreset(templateId);
  if (!applyRecommendedPalette) {
    return { ...current, templateId };
  }
  return {
    ...current,
    templateId,
    accentColor: preset.recommendedAccent,
    surfaceColor: preset.recommendedSurface,
    fontPair: preset.recommendedFontPair,
  };
}
