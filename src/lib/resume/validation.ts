import { z } from "zod";
import type { ResumeData } from "@/types/resume";

export const templateIdSchema = z.enum([
  "classic",
  "minimal",
  "corporate",
  "creative",
  "tech",
]);

export const sectionKeySchema = z.enum([
  "summary",
  "experience",
  "education",
  "courses",
  "certificates",
  "skills",
  "languages",
  "projects",
  "recommendations",
  "custom",
]);

export const fontPairIdSchema = z.enum([
  "sans-clean",
  "editorial-serif",
  "swiss-grotesk",
  "tech-mono",
]);

export const pageMarginPresetSchema = z.enum(["narrow", "normal", "wide"]);

export const photoShapeSchema = z.enum(["circle", "rounded", "rect"]);

export const extraLinkSchema = z.object({
  id: z.string(),
  label: z.string(),
  url: z.string(),
});

export const personalInfoSchema = z.object({
  fullName: z.string(),
  targetRole: z.string(),
  city: z.string(),
  relocationReady: z.boolean().optional(),
  remoteReady: z.boolean().optional(),
  photoDataUrl: z.string().optional(),
  photoShape: photoShapeSchema.default("rounded"),
  showPhoto: z.boolean().default(true),
  email: z.string(),
  phone: z.string(),
  website: z.string().optional(),
  telegram: z.string().optional(),
  github: z.string().optional(),
  linkedin: z.string().optional(),
  extraLinks: z.array(extraLinkSchema).default([]),
});

export const experienceItemSchema = z.object({
  id: z.string(),
  company: z.string(),
  role: z.string(),
  location: z.string().optional(),
  startDate: z.string(),
  endDate: z.string(),
  isCurrent: z.boolean().default(false),
  description: z.string().optional(),
  highlights: z.array(z.string()).default([]),
});

export const educationItemSchema = z.object({
  id: z.string(),
  institution: z.string(),
  degree: z.string(),
  field: z.string().optional(),
  startDate: z.string(),
  endDate: z.string(),
  details: z.string().optional(),
});

export const courseItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  provider: z.string(),
  year: z.string(),
  url: z.string().optional(),
});

export const certificateItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  issuer: z.string(),
  date: z.string(),
  credentialId: z.string().optional(),
  url: z.string().optional(),
});

export const skillGroupSchema = z.object({
  id: z.string(),
  category: z.string(),
  items: z.array(z.string()).default([]),
});

export const languageItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  level: z.string(),
});

export const projectItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  role: z.string().optional(),
  period: z.string().optional(),
  stack: z.array(z.string()).default([]),
  description: z.string(),
  outcome: z.string().optional(),
  url: z.string().optional(),
  imageDataUrl: z.string().optional(),
});

export const recommendationItemSchema = z.object({
  id: z.string(),
  author: z.string(),
  position: z.string(),
  text: z.string(),
  contact: z.string().optional(),
});

export const customSectionItemSchema = z.object({
  id: z.string(),
  heading: z.string(),
  subheading: z.string().optional(),
  body: z.string(),
});

export const customSectionSchema = z.object({
  id: z.string(),
  title: z.string(),
  items: z.array(customSectionItemSchema).default([]),
});

const DEFAULT_SECTIONS = [
  "summary",
  "experience",
  "projects",
  "skills",
  "education",
  "courses",
  "certificates",
  "languages",
  "recommendations",
  "custom",
] as const;

export const resumeDataSchema = z.object({
  personal: personalInfoSchema,
  summary: z.string().default(""),
  experience: z.array(experienceItemSchema).default([]),
  education: z.array(educationItemSchema).default([]),
  courses: z.array(courseItemSchema).default([]),
  certificates: z.array(certificateItemSchema).default([]),
  skillGroups: z.array(skillGroupSchema).default([]),
  languages: z.array(languageItemSchema).default([]),
  projects: z.array(projectItemSchema).default([]),
  recommendations: z.array(recommendationItemSchema).default([]),
  customSections: z.array(customSectionSchema).default([]),
  sectionOrder: z.array(sectionKeySchema).default([...DEFAULT_SECTIONS]),
  hiddenSections: z.array(sectionKeySchema).default([]),
});

export const resumeDesignSchema = z.object({
  templateId: templateIdSchema.default("classic"),
  accentColor: z.string().default("#1D4ED8"),
  surfaceColor: z.string().default("#FFFFFF"),
  textColor: z.string().default("#18181B"),
  fontPair: fontPairIdSchema.default("sans-clean"),
  baseFontSizePt: z.number().min(8.5).max(12).default(10),
  headingScale: z.number().min(1).max(1.4).default(1.15),
  lineHeight: z.number().min(1.15).max(1.7).default(1.38),
  pageMarginMm: pageMarginPresetSchema.default("normal"),
  autoFitOnePage: z.boolean().default(false),
});

export const aiDiffChangeSchema = z.object({
  id: z.string(),
  path: z.string(),
  sectionLabel: z.string(),
  before: z.string(),
  after: z.string(),
  reason: z.string(),
});

export const vacancyMatchResultSchema = z.object({
  jobTitle: z.string(),
  matchPercentage: z.number().min(0).max(100),
  breakdown: z.object({
    skillsScore: z.number().min(0).max(100),
    experienceScore: z.number().min(0).max(100),
    toolsAndStackScore: z.number().min(0).max(100),
    presentationScore: z.number().min(0).max(100),
  }),
  matchedRequirements: z.array(
    z.object({
      requirement: z.string(),
      evidenceInResume: z.string(),
    })
  ),
  missingRequirements: z.array(
    z.object({
      skill: z.string(),
      priority: z.enum(["critical", "important", "nice-to-have"]),
      explanation: z.string(),
    })
  ),
  atsRecommendations: z.array(z.string()),
  highlights: z.array(
    z.object({
      targetPath: z.string(),
      matchedPhrase: z.string(),
      requirementLabel: z.string(),
      strength: z.enum(["exact", "partial"]),
    })
  ),
  suggestedDiffs: z.array(aiDiffChangeSchema).optional(),
});

export const portfolioSectionKeySchema = z.enum([
  "hero",
  "about",
  "experience",
  "education",
  "skills",
  "projects",
  "recommendations",
  "contact",
]);

export const portfolioConfigSchema = z.object({
  templateId: z.enum([
    "editorial-studio",
    "minimal-bento",
    "dark-engineer",
    "executive-folio",
  ]),
  accentColor: z.string(),
  backgroundColor: z.string(),
  textColor: z.string(),
  fontPair: fontPairIdSchema,
  animationStyle: z.enum(["none", "subtle", "editorial"]),
  sectionOrder: z.array(portfolioSectionKeySchema),
  hiddenSections: z.array(portfolioSectionKeySchema),
  heroHeadline: z.string(),
  heroSubheadline: z.string(),
  ctaLabel: z.string(),
  showResumeDownload: z.boolean(),
  aboutHeading: z.string(),
  aboutBody: z.string(),
});

export const trainerLinksSchema = z.object({
  shortCode: z.string(),
  webUrl: z.string(),
  telegramUrl: z.string().nullable(),
  createdAt: z.string(),
});

export const resumeVariantSchema = z.object({
  id: z.string(),
  name: z.string(),
  isMaster: z.boolean(),
  data: resumeDataSchema,
  design: resumeDesignSchema,
  vacancyContext: z
    .object({
      jobTitle: z.string(),
      jobDescription: z.string(),
      matchResult: vacancyMatchResultSchema.optional(),
      trainerLinks: trainerLinksSchema.optional(),
    })
    .optional(),
  coverLetter: z.string().optional(),
  updatedAt: z.string(),
});

export const resumeSnapshotSchema = z.object({
  id: z.string(),
  variantId: z.string(),
  label: z.string(),
  data: resumeDataSchema,
  design: resumeDesignSchema,
  createdAt: z.string(),
});

export const resumeProjectSchema = z.object({
  id: z.string(),
  title: z.string(),
  activeVariantId: z.string(),
  variants: z.array(resumeVariantSchema).min(1),
  snapshots: z.array(resumeSnapshotSchema).default([]),
  portfolio: portfolioConfigSchema,
  publishedSlug: z.string().optional(),
  publishedEditToken: z.string().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

function ensureUniqueSectionOrder(order: ResumeData["sectionOrder"]): ResumeData["sectionOrder"] {
  const seen = new Set<string>();
  const result: ResumeData["sectionOrder"] = [];
  for (const key of order) {
    if (!seen.has(key)) {
      seen.add(key);
      result.push(key);
    }
  }
  for (const key of DEFAULT_SECTIONS) {
    if (!seen.has(key)) {
      seen.add(key);
      result.push(key);
    }
  }
  return result;
}

export function sanitizeResumeData(raw: unknown): ResumeData {
  const parsed = resumeDataSchema.safeParse(raw);
  if (parsed.success) {
    return {
      ...parsed.data,
      sectionOrder: ensureUniqueSectionOrder(parsed.data.sectionOrder),
    };
  }

  const obj = (typeof raw === "object" && raw !== null ? raw : {}) as Record<
    string,
    unknown
  >;
  const personal = (
    typeof obj.personal === "object" && obj.personal !== null ? obj.personal : {}
  ) as Record<string, unknown>;

  return {
    personal: {
      fullName: typeof personal.fullName === "string" ? personal.fullName : "",
      targetRole: typeof personal.targetRole === "string" ? personal.targetRole : "",
      city: typeof personal.city === "string" ? personal.city : "",
      relocationReady: Boolean(personal.relocationReady),
      remoteReady: Boolean(personal.remoteReady),
      photoDataUrl:
        typeof personal.photoDataUrl === "string" ? personal.photoDataUrl : undefined,
      photoShape:
        personal.photoShape === "circle" ||
        personal.photoShape === "rounded" ||
        personal.photoShape === "rect"
          ? personal.photoShape
          : "rounded",
      showPhoto:
        typeof personal.showPhoto === "boolean" ? personal.showPhoto : true,
      email: typeof personal.email === "string" ? personal.email : "",
      phone: typeof personal.phone === "string" ? personal.phone : "",
      website: typeof personal.website === "string" ? personal.website : undefined,
      telegram: typeof personal.telegram === "string" ? personal.telegram : undefined,
      github: typeof personal.github === "string" ? personal.github : undefined,
      linkedin: typeof personal.linkedin === "string" ? personal.linkedin : undefined,
      extraLinks: Array.isArray(personal.extraLinks)
        ? extraLinkSchema.array().catch([]).parse(personal.extraLinks)
        : [],
    },
    summary: typeof obj.summary === "string" ? obj.summary : "",
    experience: experienceItemSchema.array().catch([]).parse(obj.experience ?? []),
    education: educationItemSchema.array().catch([]).parse(obj.education ?? []),
    courses: courseItemSchema.array().catch([]).parse(obj.courses ?? []),
    certificates: certificateItemSchema.array().catch([]).parse(obj.certificates ?? []),
    skillGroups: skillGroupSchema.array().catch([]).parse(obj.skillGroups ?? []),
    languages: languageItemSchema.array().catch([]).parse(obj.languages ?? []),
    projects: projectItemSchema.array().catch([]).parse(obj.projects ?? []),
    recommendations: recommendationItemSchema
      .array()
      .catch([])
      .parse(obj.recommendations ?? []),
    customSections: customSectionSchema
      .array()
      .catch([])
      .parse(obj.customSections ?? []),
    sectionOrder: ensureUniqueSectionOrder(
      sectionKeySchema.array().catch([...DEFAULT_SECTIONS]).parse(obj.sectionOrder)
    ),
    hiddenSections: sectionKeySchema.array().catch([]).parse(obj.hiddenSections ?? []),
  };
}
