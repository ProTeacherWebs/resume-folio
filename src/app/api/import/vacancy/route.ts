import { NextResponse } from "next/server";
import { extractTextFromUploadedFile } from "@/lib/import/document-parser";

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Прикрепите файл вакансии в формате PDF или DOCX" },
        { status: 400 }
      );
    }

    const result = await extractTextFromUploadedFile(file);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Не удалось прочитать файл вакансии",
      },
      { status: 400 }
    );
  }
}
