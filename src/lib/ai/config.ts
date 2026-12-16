import type { PublicAiStatus } from "@/types/ai";

export interface AiServerConfig {
  geminiApiKey: string;
  geminiModel: string;
  geminiBaseUrl: string;
  groqApiKey: string;
  groqModel: string;
  groqBaseUrl: string;
  trainerApiUrl: string;
  telegramBotUsername: string;
}

export function getAiConfig(): AiServerConfig {
  return {
    geminiApiKey: (process.env.GEMINI_API_KEY ?? "").trim(),
    geminiModel:
      (process.env.GEMINI_MODEL ?? "gemini-4-hydrogen").trim() ||
      "gemini-4-hydrogen",
    geminiBaseUrl: (
      process.env.GEMINI_BASE_URL ??
      "https://generativelanguage.googleapis.com/v1beta"
    )
      .trim()
      .replace(/\/+$/, ""),
    groqApiKey: (process.env.GROQ_API_KEY ?? "").trim(),
    groqModel:
      (process.env.GROQ_MODEL ?? "openai/gpt-oss-120b").trim() ||
      "openai/gpt-oss-120b",
    groqBaseUrl: (
      process.env.GROQ_BASE_URL ?? "https://api.groq.com/openai/v1"
    )
      .trim()
      .replace(/\/+$/, ""),
    trainerApiUrl: (process.env.AI_TRAINER_API_URL ?? "")
      .trim()
      .replace(/\/+$/, ""),
    telegramBotUsername: (process.env.TELEGRAM_BOT_USERNAME ?? "")
      .trim()
      .replace(/^@/, ""),
  };
}

export function getPublicAiStatus(): PublicAiStatus {
  const cfg = getAiConfig();
  const geminiConfigured = Boolean(cfg.geminiApiKey);
  const groqConfigured = Boolean(cfg.groqApiKey);

  return {
    gemini: {
      configured: geminiConfigured,
      model: cfg.geminiModel,
    },
    groq: {
      configured: groqConfigured,
      model: cfg.groqModel,
    },
    anyConfigured: geminiConfigured || groqConfigured,
    trainerConfigured: Boolean(cfg.trainerApiUrl),
  };
}
