import { NextResponse } from "next/server";
import { z } from "zod";
import {
  reconcileDiffsWithResume,
} from "@/lib/ai/diff-applier";
import { buildAssistPrompts } from "@/lib/ai/prompts";
import {
  AllProvidersFailedError,
  executeAiJsonTask,
} from "@/lib/ai/providers";
import { resumeDataSchema } from "@/lib/resume/validation";

const assistRequestSchema = z.object({
  action: z.enum(["improve", "proofread", "tone", "translate", "cover-letter"]),
  resumeData: resumeDataSchema,
  tone: z.enum(["corporate", "concise", "executive", "friendly"]).optional(),
  targetLanguage: z.string().trim().max(60).optional(),
  jobDescription: z.string().trim().max(12000).optional(),
  customInstruction: z.string().trim().max(1000).optional(),
  provider: z.enum(["auto", "gemini", "groq"]).default("auto"),
});

const diffResponseSchema = z.object({
  summaryNote: z.string().default("Предложены улучшения формулировок."),
  changes: z
    .array(
      z.object({
        path: z.string(),
        sectionLabel: z.string().optional(),
        after: z.string(),
        reason: z.string().default("Редакционная правка"),
      })
    )
    .default([]),
});

const coverLetterResponseSchema = z.object({
  summaryNote: z.string().default("Сопроводительное письмо сформировано."),
  coverLetter: z.string().min(10, "Пустой текст сопроводительного письма"),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = assistRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? "Некорректные параметры запроса",
        },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const { systemPrompt, userPrompt } = buildAssistPrompts({
      action: input.action,
      resumeData: input.resumeData,
      tone: input.tone,
      targetLanguage: input.targetLanguage,
      jobDescription: input.jobDescription,
      customInstruction: input.customInstruction,
    });

    if (input.action === "cover-letter") {
      const result = await executeAiJsonTask({
        task: "fast",
        requestedProvider: input.provider,
        systemPrompt,
        userPrompt,
        parse: (raw) => coverLetterResponseSchema.parse(raw),
      });

      return NextResponse.json({
        diffs: [],
        coverLetter: result.data.coverLetter,
        summaryNote: result.data.summaryNote,
        telemetry: result.telemetry,
      });
    }

    const taskKind = input.action === "translate" ? "heavy" : "fast";
    const result = await executeAiJsonTask({
      task: taskKind,
      requestedProvider: input.provider,
      systemPrompt,
      userPrompt,
      parse: (raw) => diffResponseSchema.parse(raw),
    });

    const diffs = reconcileDiffsWithResume(
      input.resumeData,
      result.data.changes
    );

    return NextResponse.json({
      diffs,
      summaryNote: result.data.summaryNote,
      telemetry: result.telemetry,
    });
  } catch (error) {
    if (error instanceof AllProvidersFailedError) {
      return NextResponse.json(
        {
          error: error.message,
          reasons: error.reasons,
        },
        { status: 503 }
      );
    }
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Внутренняя ошибка AI-ассистента",
      },
      { status: 500 }
    );
  }
}
