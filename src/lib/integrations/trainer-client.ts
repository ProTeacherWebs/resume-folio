import type { TrainerIntegrationResponse } from "@/types/ai";
import { getAiConfig } from "@/lib/ai/config";

interface TrainerGapPayload {
  jobTitle: string;
  matchPercentage: number;
  missingSkills: string[];
  jobDescription: string;
}

function buildLocalPrepChecklist(
  jobTitle: string,
  missingSkills: string[]
): Array<{ skill: string; questions: string[] }> {
  return missingSkills.slice(0, 8).map((skill) => ({
    skill,
    questions: [
      `Какие типовые задачи для роли «${jobTitle}» решаются с помощью ${skill}?`,
      `Назовите ключевые ограничения, риски и компромиссы при использовании ${skill} в продакшене.`,
    ],
  }));
}

export async function sendGapToTrainer(
  payload: TrainerGapPayload
): Promise<TrainerIntegrationResponse> {
  const cfg = getAiConfig();
  const baseTelegramUrl = cfg.telegramBotUsername
    ? `https://t.me/${cfg.telegramBotUsername}`
    : null;

  if (!cfg.trainerApiUrl) {
    return {
      status: "fallback",
      telegramUrl: baseTelegramUrl,
      message:
        "Внешний AI-тренажёр пока не подключён (AI_TRAINER_API_URL не задан в .env). Сформирован локальный чек-лист подготовки.",
      localPrepChecklist: buildLocalPrepChecklist(
        payload.jobTitle,
        payload.missingSkills
      ),
    };
  }

  try {
    const endpoint = `${cfg.trainerApiUrl}/api/integrations/resume-gap`;
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jobTitle: payload.jobTitle,
        matchPercentage: Math.round(payload.matchPercentage),
        missingSkills: payload.missingSkills,
        jobDescription: payload.jobDescription,
      }),
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => "");
      throw new Error(
        `AI-тренажёр вернул HTTP ${response.status}${errText ? `: ${errText.slice(0, 120)}` : ""}`
      );
    }

    const data = (await response.json()) as {
      shortCode?: string;
      webUrl?: string;
      telegramUrl?: string | null;
    };

    if (!data.webUrl || !data.shortCode) {
      throw new Error("Некорректный ответ внешнего тренажёра");
    }

    return {
      status: "connected",
      shortCode: data.shortCode,
      webUrl: data.webUrl,
      telegramUrl: data.telegramUrl ?? baseTelegramUrl,
    };
  } catch (err) {
    return {
      status: "fallback",
      telegramUrl: baseTelegramUrl,
      message:
        err instanceof Error
          ? `Внешний тренажёр временно недоступен (${err.message}). Подготовлен локальный список вопросов.`
          : "Внешний тренажёр временно недоступен.",
      localPrepChecklist: buildLocalPrepChecklist(
        payload.jobTitle,
        payload.missingSkills
      ),
    };
  }
}
