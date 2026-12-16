import mammoth from "mammoth";
import { extractText } from "unpdf";

const MAX_FILE_BYTES = 10 * 1024 * 1024;

function normalizeExtractedText(raw: string): string {
  return raw
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export async function parseDocxBuffer(buffer: Buffer): Promise<{
  plainText: string;
}> {
  const result = await mammoth.extractRawText({ buffer });
  return {
    plainText: normalizeExtractedText(result.value ?? ""),
  };
}

export async function parsePdfBuffer(buffer: Buffer): Promise<{
  plainText: string;
  pageCount: number;
}> {
  const result = await extractText(new Uint8Array(buffer), {
    mergePages: false,
  });
  const pages = Array.isArray(result.text)
    ? result.text.map((p) => p.trim()).filter(Boolean)
    : [];
  return {
    plainText: normalizeExtractedText(pages.join("\n\n")),
    pageCount: result.totalPages ?? pages.length,
  };
}

export async function extractTextFromUploadedFile(file: File): Promise<{
  text: string;
  fileName: string;
  kind: "pdf" | "docx";
}> {
  if (file.size === 0) {
    throw new Error("Загруженный файл пуст");
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error("Файл превышает максимальный размер 10 МБ");
  }

  const lowerName = file.name.toLowerCase();
  const isPdf =
    lowerName.endsWith(".pdf") || file.type === "application/pdf";
  const isDocx =
    lowerName.endsWith(".docx") ||
    file.type ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

  if (!isPdf && !isDocx) {
    throw new Error("Поддерживаются только файлы формата PDF и DOCX");
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  const extracted = isPdf
    ? (await parsePdfBuffer(buffer)).plainText
    : (await parseDocxBuffer(buffer)).plainText;

  if (!extracted || extracted.length < 10) {
    throw new Error(
      "Не удалось извлечь текст из файла. Убедитесь, что PDF не является сканом-картинкой."
    );
  }

  return {
    text: extracted,
    fileName: file.name,
    kind: isPdf ? "pdf" : "docx",
  };
}
