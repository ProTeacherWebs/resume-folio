export type AiProviderChoice = "auto" | "gemini" | "groq";

export type ResolvedAiProvider = "gemini" | "groq";

export interface ProviderTelemetry {
  requestedProvider: AiProviderChoice;
  usedProvider: ResolvedAiProvider;
  model: string;
  fallbackTriggered: boolean;
  fallbackReason?: string;
  latencyMs: number;
}

export interface PublicAiStatus {
  gemini: {
    configured: boolean;
    model: string;
  };
  groq: {
    configured: boolean;
    model: string;
  };
  anyConfigured: boolean;
  trainerConfigured: boolean;
}

export type AiAssistAction =
  | "improve"
  | "proofread"
  | "tone"
  | "translate"
  | "cover-letter";

export type AiTone = "corporate" | "concise" | "executive" | "friendly";

export interface AiDiffChange {
  id: string;
  path: string;
  sectionLabel: string;
  before: string;
  after: string;
  reason: string;
}

export interface VacancyRequirementMatch {
  requirement: string;
  evidenceInResume: string;
}

export interface VacancyMissingSkill {
  skill: string;
  priority: "critical" | "important" | "nice-to-have";
  explanation: string;
}

export interface ResumeHighlight {
  targetPath: string;
  matchedPhrase: string;
  requirementLabel: string;
  strength: "exact" | "partial";
}

export interface VacancyMatchResult {
  jobTitle: string;
  matchPercentage: number;
  breakdown: {
    skillsScore: number;
    experienceScore: number;
    toolsAndStackScore: number;
    presentationScore: number;
  };
  matchedRequirements: VacancyRequirementMatch[];
  missingRequirements: VacancyMissingSkill[];
  atsRecommendations: string[];
  highlights: ResumeHighlight[];
  suggestedDiffs?: AiDiffChange[];
}

export interface TrainerIntegrationResponse {
  status: "connected" | "fallback";
  shortCode?: string;
  webUrl?: string;
  telegramUrl?: string | null;
  message?: string;
  localPrepChecklist?: Array<{
    skill: string;
    questions: string[];
  }>;
}
