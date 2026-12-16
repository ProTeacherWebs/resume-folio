import type { AiAssistAction, AiTone } from "@/types/ai";
import type { ResumeData } from "@/types/resume";
import { serializeEditableFields } from "./diff-applier";

export const ANTI_HALLUCINATION_RULES = `
СТРОГИЕ ПРАВИЛА ПРОФЕССИОНАЛЬНОГО РЕДАКТОРА:
1. Никогда не выдумывай новые компании, должности, годы работы, учебные заведения, сертификаты или технологии, которых нет в исходном резюме.
2. Не придумывай числовые показатели (проценты, выручку, количество пользователей), если их нет в оригинале. Если для усиления формулировки по методике STAR/XYZ не хватает метрики, вставь аккуратный плейсхолдер вида [уточните % или объём].
3. Сохраняй фактическую точность имён, брендов, стека и дат.
4. Отвечай строго валидным JSON без markdown-комментариев и без лишнего текста до или после JSON.
`.trim();

const TONE_LABELS: Record<AiTone, string> = {
  corporate: "строгий деловой и структурированный стиль для крупных компаний",
  concise: "максимально лаконичный и ёмкий стиль без лишних слов",
  executive: "лидерский управленческий стиль с фокусом на масштаб и бизнес-результат",
  friendly: "современный энергичный стиль для технологических команд и стартапов",
};

export function buildAssistPrompts(opts: {
  action: AiAssistAction;
  resumeData: ResumeData;
  tone?: AiTone;
  targetLanguage?: string;
  jobDescription?: string;
  customInstruction?: string;
}): { systemPrompt: string; userPrompt: string } {
  if (opts.action === "cover-letter") {
    const systemPrompt = `${ANTI_HALLUCINATION_RULES}
Ты карьерный редактор. Напиши убедительное сопроводительное письмо (Cover Letter) строго на основе реального опыта кандидата из переданного резюме.
Формат ответа JSON:
{
  "summaryNote": "Краткое описание акцентов письма (1 предложение)",
  "coverLetter": "Готовый текст сопроводительного письма с обращением, аргументацией по опыту и призывом к диалогу"
}`;

    const userPrompt = `Данные резюме кандидата:
ФИО: ${opts.resumeData.personal.fullName || "Кандидат"}
Целевая должность: ${opts.resumeData.personal.targetRole || "Специалист"}
О себе: ${opts.resumeData.summary}
Опыт работы:
${opts.resumeData.experience
  .map(
    (e) =>
      `- ${e.role} в ${e.company} (${e.startDate}—${e.isCurrent ? "наст. время" : e.endDate}): ${e.highlights.join("; ")}`
  )
  .join("\n")}
Навыки: ${opts.resumeData.skillGroups.flatMap((g) => g.items).join(", ")}

${
  opts.jobDescription?.trim()
    ? `Целевая вакансия:\n${opts.jobDescription.trim().slice(0, 6000)}`
    : "Вакансия не указана — напиши универсальное сопроводительное письмо под целевую должность кандидата."
}`;

    return { systemPrompt, userPrompt };
  }

  const fields = serializeEditableFields(opts.resumeData);
  const serializedFields = JSON.stringify(fields, null, 2);

  let taskDirective = "";
  switch (opts.action) {
    case "improve":
      taskDirective = opts.customInstruction?.trim()
        ? `Выполни следующую задачу редактирования: "${opts.customInstruction.trim()}". Улучши формулировки, опираясь только на имеющиеся факты.`
        : "Усиль формулировки в резюме: сделай глаголы действия конкретнее, структурируй достижения по STAR/XYZ, убери штампы и воду без добавления вымышленных фактов.";
      break;
    case "proofread":
      taskDirective =
        "Исправь орфографические, грамматические, пунктуационные и стилистические ошибки. Устрани опечатки, канцеляризмы и несогласованность времени, не меняя смысл и не добавляя новых фактов.";
      break;
    case "tone":
      taskDirective = `Перепиши формулировки резюме, выдержав ${TONE_LABELS[opts.tone ?? "corporate"]}. Сохрани все факты и цифры без изменений.`;
      break;
    case "translate":
      taskDirective = `Переведи все текстовые поля резюме на язык: "${opts.targetLanguage?.trim() || "English"}". Названия технических инструментов и общепринятые термины (React, TypeScript, Docker, CI/CD) оставляй в международном виде. Обязательно включи изменения для всех полей, требующих перевода.`;
      break;
  }

  const systemPrompt = `${ANTI_HALLUCINATION_RULES}
Ты помогаешь редактировать резюме. Тебе передан массив полей с точными ключами path.
Возвращай ТОЛЬКО те поля, которые действительно стоит изменить, используя точные значения path из входного списка.

Формат ответа JSON:
{
  "summaryNote": "Краткое резюме предложенных улучшений (1-2 предложения на русском)",
  "changes": [
    {
      "path": "точный_path_из_входного_списка",
      "sectionLabel": "название_раздела",
      "after": "новый текст поля",
      "reason": "почему предложена эта правка (на русском)"
    }
  ]
}`;

  const userPrompt = `Задача: ${taskDirective}

Редактируемые поля резюме:
${serializedFields}`;

  return { systemPrompt, userPrompt };
}

export function buildVacancyPrompts(opts: {
  mode: "analyze" | "adapt";
  resumeData: ResumeData;
  jobTitle?: string;
  jobDescription: string;
}): { systemPrompt: string; userPrompt: string } {
  const fields = serializeEditableFields(opts.resumeData);
  const skillEntries = opts.resumeData.skillGroups.map((g, idx) => ({
    path: `skillGroups[${idx}].items`,
    category: g.category,
    items: g.items,
  }));

  const adaptSection =
    opts.mode === "adapt"
      ? `Также заполни массив "suggestedDiffs" — предложи точечные улучшения формулировок для существующих полей из списка (используя точные ключи path), чтобы резюме точнее отвечало формулировкам вакансии БЕЗ выдумывания отсутствующих технологий и опыта.`
      : `Поле "suggestedDiffs" оставь пустым массивом [].`;

  const systemPrompt = `${ANTI_HALLUCINATION_RULES}
Ты — ATS-аналитик и карьерный эксперт. Сравни резюме кандидата с описанием вакансии.
Оцени процент совпадения от 0 до 100, выяви совпавшие и недостающие требования, сформируй ATS-рекомендации и укажи точные фразы в резюме для визуальной подсветки на листе A4.
${adaptSection}

Формат ответа строго JSON:
{
  "jobTitle": "Название целевой должности из вакансии",
  "matchPercentage": 0..100,
  "breakdown": {
    "skillsScore": 0..100,
    "experienceScore": 0..100,
    "toolsAndStackScore": 0..100,
    "presentationScore": 0..100
  },
  "matchedRequirements": [
    { "requirement": "требование вакансии", "evidenceInResume": "подтверждение из резюме" }
  ],
  "missingRequirements": [
    { "skill": "недостающий навык или требование", "priority": "critical" | "important" | "nice-to-have", "explanation": "почему это важно для вакансии" }
  ],
  "atsRecommendations": ["конкретная ATS-рекомендация на русском"],
  "highlights": [
    {
      "targetPath": "точный path поля (например summary, experience[0].highlights[0], skillGroups[0].items)",
      "matchedPhrase": "точная подстрока из резюме (для skillGroups[i].items — точное название навыка)",
      "requirementLabel": "какому требованию вакансии соответствует",
      "strength": "exact" | "partial"
    }
  ],
  "suggestedDiffs": [
    {
      "path": "точный_path_из_списка_редактируемых_полей",
      "sectionLabel": "название_раздела",
      "after": "адаптированный текст",
      "reason": "пояснение для кандидата"
    }
  ]
}`;

  const userPrompt = `Режим: ${opts.mode === "adapt" ? "Анализ + адаптация формулировок" : "Только анализ соответствия"}
Указанная должность: ${opts.jobTitle?.trim() || "определи из текста вакансии"}

Описание вакансии:
${opts.jobDescription.trim().slice(0, 10000)}

Редактируемые текстовые поля резюме (с ключами path):
${JSON.stringify(fields, null, 2)}

Группы навыков резюме:
${JSON.stringify(skillEntries, null, 2)}`;

  return { systemPrompt, userPrompt };
}

export function buildResumeImportPrompts(rawText: string): {
  systemPrompt: string;
  userPrompt: string;
} {
  const systemPrompt = `${ANTI_HALLUCINATION_RULES}
Ты — парсер резюме. Извлеки структурированные данные из исходного текста резюме.
Если каких-то полей нет в тексте, оставляй пустые строки "" или пустые массивы [].
Не добавляй контакты, опыт или навыки, которых нет в исходном тексте.

Верни строго JSON по структуре:
{
  "personal": {
    "fullName": "ФИО",
    "targetRole": "Желаемая должность",
    "city": "Город",
    "relocationReady": false,
    "remoteReady": false,
    "email": "",
    "phone": "",
    "website": "",
    "telegram": "",
    "github": "",
    "linkedin": "",
    "extraLinks": [{ "label": "", "url": "" }]
  },
  "summary": "Краткое профессиональное описание",
  "experience": [
    {
      "company": "",
      "role": "",
      "location": "",
      "startDate": "",
      "endDate": "",
      "isCurrent": false,
      "description": "",
      "highlights": ["обязанность или достижение"]
    }
  ],
  "education": [
    {
      "institution": "",
      "degree": "",
      "field": "",
      "startDate": "",
      "endDate": "",
      "details": ""
    }
  ],
  "courses": [{ "title": "", "provider": "", "year": "" }],
  "certificates": [{ "title": "", "issuer": "", "date": "", "credentialId": "" }],
  "skillGroups": [{ "category": "Ключевые навыки", "items": ["навык"] }],
  "languages": [{ "name": "", "level": "" }],
  "projects": [
    {
      "title": "",
      "role": "",
      "period": "",
      "stack": [],
      "description": "",
      "outcome": "",
      "url": ""
    }
  ],
  "recommendations": [{ "author": "", "position": "", "text": "" }]
}`;

  const userPrompt = `Исходный текст резюме для разбора:\n\n${rawText.slice(0, 14000)}`;
  return { systemPrompt, userPrompt };
}
