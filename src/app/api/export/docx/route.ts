import { NextResponse } from "next/server";
import { z } from "zod";
import { generateResumeDocx } from "@/lib/export/docx-exporter";
import { resumeDataSchema, resumeDesignSchema } from "@/lib/resume/validation";

const exportDocxSchema = z.object({
  resumeData: resumeDataSchema,
  design: resumeDesignSchema,
  fileName: z.string().trim().max(120).optional(),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = exportDocxSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? "Некорректные данные для DOCX",
        },
        { status: 400 }
      );
    }

    const docxBytes = await generateResumeDocx(
      parsed.data.resumeData,
      parsed.data.design
    );
    const baseName = (
      parsed.data.fileName ||
      parsed.data.resumeData.personal.fullName ||
      "resume"
    )
      .replace(/[\\/:*?"<>|]/g, "_")
      .trim();
    const asciiFallback =
      baseName.replace(/[^\x20-\x7E]/g, "_").replace(/_+/g, "_") || "resume";

    return new NextResponse(Buffer.from(docxBytes), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": `attachment; filename="${asciiFallback}.docx"; filename*=UTF-8''${encodeURIComponent(baseName)}.docx`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Не удалось сформировать файл DOCX",
      },
      { status: 500 }
    );
  }
}
