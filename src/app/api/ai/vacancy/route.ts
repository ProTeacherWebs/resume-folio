import { NextResponse } from "next/server";
import { z } from "zod";
import type { ResumeHighlight, VacancyMatchResult } from "@/types/ai";
import type { ResumeData } from "@/types/resume";
import {
  getResumeFieldByPath,
  reconcileDiffsWithResume,
} from "@/lib/ai/diff-applier";
import { buildVacancyPrompts } from "@/lib/ai/prompts";
import {
  AllProvidersFailedError,
  executeAiJsonTask,
} from "@/lib/ai/providers";
import {
  aiDiffChangeSchema,
  resumeDataSchema,
  vacancyMatchResultSchema,
} from "@/lib/resume/validation";

const vacancyRequestSchema = z.object({
  mode: z.enum(["analyze", "adapt"]).default("analyze"),
  resumeData: resumeDataSchema,
  jobTitle: z.string().trim().max(200).optional(),
  jobDescription: z
    .string()
    .trim()
    .min(15, "Добавьте описание вакансии (минимум 15 символов)")
    .max(12000),
  provider: z.enum(["auto", "gemini", "groq"]).default("auto"),
});

const rawVacancyOutputSchema = vacancyMatchResultSchema.extend({
  suggestedDiffs: z
    .array(
      aiDiffChangeSchema
        .omit({ id: true, before: true })
        .extend({ sectionLabel: z.string().optional() })
    )
    .optional(),
});

function buildDeterministicFallbackHighlights(
  resumeData: ResumeData,
  jobDescription: string
): ResumeHighlight[] {
  const lowerJob = jobDescription.toLowerCase();
  const found: ResumeHighlight[] = [];

  resumeData.skillGroups.forEach((group, groupIdx) => {
    for (const skill of group.items) {
      const token = skill.trim();
      if (token.length >= 2 && lowerJob.includes(token.toLowerCase())) {
        found.push({
          targetPath: `skillGroups[${groupIdx}].items`,
          matchedPhrase: token,
          requirementLabel: `Навык востребован в вакансии: ${token}`,
          strength: "exact",
        });
      }
    }
  });

  if (resumeData.summary.trim()) {
    for (const item of found.slice(0, 4)) {
      if (
        resumeData.summary
          .toLowerCase()
          .includes(item.matchedPhrase.toLowerCase())
      ) {
        found.push({
          targetPath: "summary",
          matchedPhrase: item.matchedPhrase,
          requirementLabel: item.requirementLabel,
          strength: "exact",
        });
      }
    }
  }

  return found;
}

function validateHighlights(
  resumeData: ResumeData,
  rawHighlights: ResumeHighlight[],
  jobDescription: string
): ResumeHighlight[] {
  const valid: ResumeHighlight[] = [];

  for (const hl of rawHighlights) {
    const phrase = hl.matchedPhrase.trim();
    if (!phrase) continue;

    if (hl.targetPath.startsWith("skillGroups[")) {
      const match = hl.targetPath.match(/^skillGroups\[(\d+)\]\.items$/);
      const group = match ? resumeData.skillGroups[Number(match[1])] : null;
      if (
        group &&
        group.items.some((s) =>
          s.toLowerCase().includes(phrase.toLowerCase())
        )
      ) {
        valid.push(hl);
      }
      continue;
    }

    const fieldText = getResumeFieldByPath(resumeData, hl.targetPath);
    if (fieldText && fieldText.toLowerCase().includes(phrase.toLowerCase())) {
      valid.push(hl);
    }
  }

  if (valid.length > 0) {
    return valid;
  }
  return buildDeterministicFallbackHighlights(resumeData, jobDescription);
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = vacancyRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? "Некорректные данные вакансии",
        },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const { systemPrompt, userPrompt } = buildVacancyPrompts({
      mode: input.mode,
      resumeData: input.resumeData,
      jobTitle: input.jobTitle,
      jobDescription: input.jobDescription,
    });

    const result = await executeAiJsonTask({
      task: "heavy",
      requestedProvider: input.provider,
      systemPrompt,
      userPrompt,
      parse: (raw) => rawVacancyOutputSchema.parse(raw),
    });

    const suggestedDiffs =
      input.mode === "adapt" && result.data.suggestedDiffs
        ? reconcileDiffsWithResume(
            input.resumeData,
            result.data.suggestedDiffs
          )
        : undefined;

    const analysis: VacancyMatchResult = {
      jobTitle:
        result.data.jobTitle.trim() ||
        input.jobTitle ||
        input.resumeData.personal.targetRole ||
        "Целевая вакансия",
      matchPercentage: Math.round(
        Math.max(0, Math.min(100, result.data.matchPercentage))
      ),
      breakdown: {
        skillsScore: Math.round(result.data.breakdown.skillsScore),
        experienceScore: Math.round(result.data.breakdown.experienceScore),
        toolsAndStackScore: Math.round(result.data.breakdown.toolsAndStackScore),
        presentationScore: Math.round(result.data.breakdown.presentationScore),
      },
      matchedRequirements: result.data.matchedRequirements,
      missingRequirements: result.data.missingRequirements,
      atsRecommendations: result.data.atsRecommendations,
      highlights: validateHighlights(
        input.resumeData,
        result.data.highlights,
        input.jobDescription
      ),
      suggestedDiffs,
    };

    return NextResponse.json({
      analysis,
      telemetry: result.telemetry,
    });
  } catch (error) {
    if (error instanceof AllProvidersFailedError) {
      return NextResponse.json(
        { error: error.message, reasons: error.reasons },
        { status: 503 }
      );
    }
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Не удалось проанализировать вакансию",
      },
      { status: 500 }
    );
  }
}
