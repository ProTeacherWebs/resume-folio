import type { ResumeData, ResumeDesign } from "@/types/resume";

export async function downloadResumeFile(
  format: "pdf" | "docx",
  resumeData: ResumeData,
  design: ResumeDesign,
  baseTitle?: string
): Promise<void> {
  const endpoint = format === "pdf" ? "/api/export/pdf" : "/api/export/docx";
  const fileName =
    baseTitle?.trim() || resumeData.personal.fullName.trim() || "resume";

  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ resumeData, design, fileName }),
  });

  if (!response.ok) {
    let message = `Не удалось экспортировать ${format.toUpperCase()}`;
    try {
      const err = (await response.json()) as { error?: string };
      if (err.error) message = err.error;
    } catch {
      // Оставляем дефолтное сообщение
    }
    throw new Error(message);
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${fileName.replace(/[\\/:*?"<>|]/g, "_")}.${format}`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
