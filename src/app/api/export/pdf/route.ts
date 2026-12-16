import { NextResponse } from "next/server";
import { z } from "zod";
import { generateResumePdf } from "@/lib/export/pdf-exporter";
import { resumeDataSchema, resumeDesignSchema } from "@/lib/resume/validation";

const exportPdfSchema = z.object({
  resumeData: resumeDataSchema,
  design: resumeDesignSchema,
  fileName: z.string().trim().max(120).optional(),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = exportPdfSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? "Некорректные данные для PDF",
        },
        { status: 400 }
      );
    }

    const pdfBytes = await generateResumePdf(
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

    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${asciiFallback}.pdf"; filename*=UTF-8''${encodeURIComponent(baseName)}.pdf`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Не удалось сформировать векторный PDF",
      },
      { status: 500 }
    );
  }
}
