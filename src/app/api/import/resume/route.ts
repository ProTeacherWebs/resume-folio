import { NextResponse } from "next/server";
import type { AiProviderChoice } from "@/types/ai";
import type { ResumeData } from "@/types/resume";
import { buildResumeImportPrompts } from "@/lib/ai/prompts";
import {
  AllProvidersFailedError,
  executeAiJsonTask,
} from "@/lib/ai/providers";
import { extractTextFromUploadedFile } from "@/lib/import/document-parser";
import { createId } from "@/lib/resume/defaults";
import { sanitizeResumeData } from "@/lib/resume/validation";

function ensureItemIds(data: ResumeData): ResumeData {
  return {
    ...data,
    personal: {
      ...data.personal,
      extraLinks: data.personal.extraLinks.map((lnk) => ({
        ...lnk,
        id: lnk.id || createId("lnk"),
      })),
    },
    experience: data.experience.map((item) => ({
      ...item,
      id: item.id || createId("exp"),
    })),
    education: data.education.map((item) => ({
      ...item,
      id: item.id || createId("edu"),
    })),
    courses: data.courses.map((item) => ({
      ...item,
      id: item.id || createId("crs"),
    })),
    certificates: data.certificates.map((item) => ({
      ...item,
      id: item.id || createId("cert"),
    })),
    skillGroups: data.skillGroups.map((item) => ({
      ...item,
      id: item.id || createId("sk"),
    })),
    languages: data.languages.map((item) => ({
      ...item,
      id: item.id || createId("lang"),
    })),
    projects: data.projects.map((item) => ({
      ...item,
      id: item.id || createId("proj"),
    })),
    recommendations: data.recommendations.map((item) => ({
      ...item,
      id: item.id || createId("rec"),
    })),
  };
}

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const rawProvider = formData.get("provider");
    const provider: AiProviderChoice =
      rawProvider === "gemini" || rawProvider === "groq" ? rawProvider : "auto";

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Прикрепите файл резюме в формате PDF или DOCX" },
        { status: 400 }
      );
    }

    const extracted = await extractTextFromUploadedFile(file);
    const { systemPrompt, userPrompt } = buildResumeImportPrompts(
      extracted.text
    );

    const aiResult = await executeAiJsonTask<ResumeData>({
      task: "heavy",
      requestedProvider: provider,
      systemPrompt,
      userPrompt,
      parse: (raw) => ensureItemIds(sanitizeResumeData(raw)),
    });

    return NextResponse.json({
      resumeData: aiResult.data,
      rawTextPreview: extracted.text.slice(0, 600),
      fileName: extracted.fileName,
      kind: extracted.kind,
      telemetry: aiResult.telemetry,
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
            : "Не удалось импортировать резюме",
      },
      { status: 400 }
    );
  }
}
