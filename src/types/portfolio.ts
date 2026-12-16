import type { ResumeData, ResumeDesign } from "./resume";

export type PortfolioTemplateId =
  | "editorial-studio"
  | "minimal-bento"
  | "dark-engineer"
  | "executive-folio";

export type PortfolioAnimationStyle = "none" | "subtle" | "editorial";

export type PortfolioSectionKey =
  | "hero"
  | "about"
  | "experience"
  | "education"
  | "skills"
  | "projects"
  | "recommendations"
  | "contact";

export interface PortfolioConfig {
  templateId: PortfolioTemplateId;
  accentColor: string;
  backgroundColor: string;
  textColor: string;
  fontPair: "sans-clean" | "editorial-serif" | "swiss-grotesk" | "tech-mono";
  animationStyle: PortfolioAnimationStyle;
  sectionOrder: PortfolioSectionKey[];
  hiddenSections: PortfolioSectionKey[];
  heroHeadline: string;
  heroSubheadline: string;
  ctaLabel: string;
  showResumeDownload: boolean;
  aboutHeading: string;
  aboutBody: string;
}

export interface PublishedPortfolioPayload {
  slug: string;
  portfolio: PortfolioConfig;
  resumeData: ResumeData;
  resumeDesign: ResumeDesign;
  updatedAt: string;
}

export interface StoredPortfolioRecord extends PublishedPortfolioPayload {
  editTokenHash: string;
}
