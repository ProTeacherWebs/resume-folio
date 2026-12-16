import type { VacancyMatchResult } from "./ai";
import type { PortfolioConfig } from "./portfolio";

export const A4_PX = { width: 794, height: 1123 } as const;
export const A4_PT = { width: 595.28, height: 841.89 } as const;
export const A4_TWIPS = { width: 11906, height: 16838 } as const;

export type TemplateId =
  | "classic"
  | "minimal"
  | "corporate"
  | "creative"
  | "tech";

export type SectionKey =
  | "summary"
  | "experience"
  | "education"
  | "courses"
  | "certificates"
  | "skills"
  | "languages"
  | "projects"
  | "recommendations"
  | "custom";

export type FontPairId =
  | "sans-clean"
  | "editorial-serif"
  | "swiss-grotesk"
  | "tech-mono";

export type PageMarginPreset = "narrow" | "normal" | "wide";

export type PhotoShape = "circle" | "rounded" | "rect";

export interface ExtraLink {
  id: string;
  label: string;
  url: string;
}

export interface PersonalInfo {
  fullName: string;
  targetRole: string;
  city: string;
  relocationReady?: boolean;
  remoteReady?: boolean;
  photoDataUrl?: string;
  photoShape: PhotoShape;
  showPhoto: boolean;
  email: string;
  phone: string;
  website?: string;
  telegram?: string;
  github?: string;
  linkedin?: string;
  extraLinks: ExtraLink[];
}

export interface ExperienceItem {
  id: string;
  company: string;
  role: string;
  location?: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  description?: string;
  highlights: string[];
}

export interface EducationItem {
  id: string;
  institution: string;
  degree: string;
  field?: string;
  startDate: string;
  endDate: string;
  details?: string;
}

export interface CourseItem {
  id: string;
  title: string;
  provider: string;
  year: string;
  url?: string;
}

export interface CertificateItem {
  id: string;
  title: string;
  issuer: string;
  date: string;
  credentialId?: string;
  url?: string;
}

export interface SkillGroup {
  id: string;
  category: string;
  items: string[];
}

export interface LanguageItem {
  id: string;
  name: string;
  level: string;
}

export interface ProjectItem {
  id: string;
  title: string;
  role?: string;
  period?: string;
  stack: string[];
  description: string;
  outcome?: string;
  url?: string;
  imageDataUrl?: string;
}

export interface RecommendationItem {
  id: string;
  author: string;
  position: string;
  text: string;
  contact?: string;
}

export interface CustomSectionItem {
  id: string;
  heading: string;
  subheading?: string;
  body: string;
}

export interface CustomSection {
  id: string;
  title: string;
  items: CustomSectionItem[];
}

export interface ResumeData {
  personal: PersonalInfo;
  summary: string;
  experience: ExperienceItem[];
  education: EducationItem[];
  courses: CourseItem[];
  certificates: CertificateItem[];
  skillGroups: SkillGroup[];
  languages: LanguageItem[];
  projects: ProjectItem[];
  recommendations: RecommendationItem[];
  customSections: CustomSection[];
  sectionOrder: SectionKey[];
  hiddenSections: SectionKey[];
}

export interface ResumeDesign {
  templateId: TemplateId;
  accentColor: string;
  surfaceColor: string;
  textColor: string;
  fontPair: FontPairId;
  baseFontSizePt: number;
  headingScale: number;
  lineHeight: number;
  pageMarginMm: PageMarginPreset;
  autoFitOnePage: boolean;
}

export interface TrainerLinks {
  shortCode: string;
  webUrl: string;
  telegramUrl: string | null;
  createdAt: string;
}

export interface VacancyContext {
  jobTitle: string;
  jobDescription: string;
  matchResult?: VacancyMatchResult;
  trainerLinks?: TrainerLinks;
}

export interface ResumeVariant {
  id: string;
  name: string;
  isMaster: boolean;
  data: ResumeData;
  design: ResumeDesign;
  vacancyContext?: VacancyContext;
  coverLetter?: string;
  updatedAt: string;
}

export interface ResumeSnapshot {
  id: string;
  variantId: string;
  label: string;
  data: ResumeData;
  design: ResumeDesign;
  createdAt: string;
}

export interface ResumeProject {
  id: string;
  title: string;
  activeVariantId: string;
  variants: ResumeVariant[];
  snapshots: ResumeSnapshot[];
  portfolio: PortfolioConfig;
  publishedSlug?: string;
  publishedEditToken?: string;
  createdAt: string;
  updatedAt: string;
}
