# SPEC — Техническая спецификация проекта «ResumeFolio»

**Папка проекта:** `d:\Миша\15-00\resume-folio`  
**Платформа:** Next.js 16 (App Router, TypeScript, React 19)  
**Деплой:** Vercel (Serverless Route Handlers + Vercel Blob)

---

## 1. Технологический стек

- **Фреймворк и язык:** Next.js `16.x` (App Router, `src/`), React `19.x`, TypeScript `5.x` (`strict: true`).
- **Стилизация и UI:** Tailwind CSS `v4` + CSS-переменные, `@phosphor-icons/react` (единый комплект иконок без клишированных AI-глифов).
- **Drag-and-Drop:** `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities` (перестановка секций резюме, записей внутри секций и секций сайта-портфолио с клавиатурной доступностью).
- **Валидация схем:** `zod` (проверка AI-ответов, входных тел API и импортированных структур).
- **Хранение данных клиента:** IndexedDB (`resume-folio-db`) с автоматическим fallback на `localStorage`.
- **Облачное хранилище портфолио (Vercel):** `@vercel/blob` (`BLOB_READ_WRITE_TOKEN`) для опубликованных портфолио; в локальной среде без токена используется файловый адаптер `.data/portfolios/` (в `.gitignore`).
- **Импорт документов:** `unpdf` (извлечение текста из PDF), `mammoth` (извлечение текста из DOCX).
- **Экспорт документов и сайтов:**
  - Векторный PDF: `pdf-lib` + `@pdf-lib/fontkit` + встроенные кириллические TTF-шрифты (`public/fonts/`).
  - Редактируемый DOCX: `docx` (нативное построение таблиц, колонок, списков, стилей и изображений).
  - ZIP-архив портфолио: `jszip`.
- **Тестирование:** `@playwright/test` + `tsx` (локальный mock-сервер LLM и SkillForge API для детерминированных E2E-тестов).

---

## 2. Архитектура и структура директорий

```text
d:\Миша\15-00\resume-folio\
├── PRD.md
├── SPEC.md
├── TASKS.md
├── README.md
├── .env.example
├── .env.local
├── next.config.ts
├── playwright.config.ts
├── public/
│   └── fonts/
│       ├── PTSans-Regular.ttf
│       ├── PTSans-Bold.ttf
│       ├── PTSerif-Regular.ttf
│       ├── PTSerif-Bold.ttf
│       ├── Manrope-Regular.ttf
│       ├── Manrope-Bold.ttf
│       ├── IBMPlexMono-Regular.ttf
│       └── IBMPlexMono-Bold.ttf
├── src/
│   ├── types/
│   │   ├── resume.ts                 # ResumeProject, ResumeVariant, ResumeData, ResumeDesign, Snapshot
│   │   ├── ai.ts                     # ProviderId, ProviderTelemetry, VacancyMatchResult, AiDiffProposal
│   │   └── portfolio.ts              # PortfolioConfig, PublishedPortfolioPayload
│   ├── lib/
│   │   ├── resume/
│   │   │   ├── defaults.ts           # Пустое резюме, демо-данные, дефолтные секции и дизайн
│   │   │   └── validation.ts         # Zod-схемы резюме
│   │   ├── templates/
│   │   │   └── presets.ts            # 5 шаблонов A4 (classic, minimal, corporate, creative, tech), палитры и шрифты
│   │   ├── pagination/
│   │   │   └── a4-paginator.ts       # Расчёт высоты блоков, разбиение по страницам A4 и autoFitOnePage
│   │   ├── editor/
│   │   │   └── history.ts            # Атомарный стек Undo/Redo (до 50 шагов)
│   │   ├── storage/
│   │   │   ├── client-db.ts          # IndexedDB + localStorage fallback для проектов, версий, веток
│   │   │   └── portfolio-store.ts    # Абстракция облачного хранилища (Vercel Blob + Local FS dev)
│   │   ├── ai/
│   │   │   ├── config.ts             # Чтение .env (Gemini Hydrogen, Groq 120B, Trainer API)
│   │   │   ├── providers.ts          # Клиенты Gemini & Groq + двусторонний auto-fallback + телеметрия
│   │   │   └── prompts.ts            # Антигаллюцинационные промпты, diff-схемы, анализ вакансии, парсинг
│   │   ├── integrations/
│   │   │   └── trainer-client.ts     # Интеграция с SkillForge AI (/api/integrations/resume-gap)
│   │   ├── import/
│   │   │   └── document-parser.ts    # Парсинг текста из PDF (unpdf) и DOCX (mammoth)
│   │   ├── export/
│   │   │   ├── pdf-exporter.ts       # Векторный PDF-генератор (pdf-lib + fontkit) для всех 5 шаблонов
│   │   │   ├── docx-exporter.ts      # Редактируемый DOCX-генератор (docx) с поддержкой кириллицы и фото
│   │   │   └── portfolio-zip.ts      # Генератор статического сайта HTML/CSS/JS + resume.pdf в ZIP
│   │   └── portfolio/
│   │       ├── templates.ts          # 4 шаблона портфолио и генератор статического HTML/CSS/JS
│   │       └── mapper.ts             # Автогенерация PortfolioConfig из ResumeData
│   ├── components/
│   │   ├── layout/
│   │   │   ├── TopNav.tsx            # Навигация, статус сохранения, ручной переключатель AI-провайдера
│   │   │   └── ProviderSelector.tsx  # Авто / Gemini Hydrogen / Groq 120B + бейдж fallback
│   │   ├── dashboard/
│   │   │   ├── ProjectCard.tsx       # Карточка проекта с мини-превью A4, ветками и действиями
│   │   │   ├── ImportModal.tsx       # Импорт PDF/DOCX с AI-разбором и предпросмотром полей
│   │   │   └── VersionHistoryDrawer.tsx # История снимков и управление ветками под вакансии
│   │   ├── editor/
│   │   │   ├── EditorWorkspace.tsx   # Двухпанельный редактор (форма/AI слева + живой A4 справа, мобильные табы)
│   │   │   ├── StepWizardForm.tsx    # Пошаговое заполнение, фото-кроппер, drag-and-drop секций и записей
│   │   │   ├── DesignPanel.tsx       # Выбор 5 шаблонов, палитры, фона, шрифтов, размеров, отступов, autoFit
│   │   │   └── EditorToolbar.tsx     # Undo/Redo, переключение веток, экспорт PDF/DOCX, переход в портфолио
│   │   ├── a4/
│   │   │   ├── A4SheetStack.tsx      # Многостраничный контейнер A4 (масштабирование, индикатор страниц)
│   │   │   ├── A4TemplateRenderer.tsx # Единый рендерер 5 шаблонов с inline-редактированием и подсветкой
│   │   │   └── HighlightText.tsx     # Рендер фрагментов с подсветкой совпадений вакансии и тултипами
│   │   ├── ai/
│   │   │   ├── AiAssistantPanel.tsx  # Улучшение текста, корректура, тон, перевод, сопроводительное письмо
│   │   │   ├── VacancyMatchPanel.tsx # Ввод/загрузка вакансии, % совпадения, ATS, пробелы и кнопка в тренажёр
│   │   │   └── AiDiffModal.tsx       # Обязательное окно сравнения «До / После» с подтверждением
│   │   └── portfolio/
│   │       ├── PortfolioStudio.tsx   # Редактор портфолио, выбор 4 шаблонов, DnD секций, Desktop/Tablet/Mobile
│   │       └── PublicPortfolioView.tsx # Публичная страница /p/[slug]
│   └── app/
│       ├── layout.tsx                # Кириллические Google Fonts, метаданные, print-стили
│       ├── globals.css               # Токены студии, стили A4, @media print
│       ├── page.tsx                  # Личный дашборд проектов
│       ├── editor/[id]/page.tsx      # Визуальный и AI-редактор резюме
│       ├── portfolio/[id]/page.tsx   # Конструктор мини-сайта портфолио
│       ├── p/[slug]/page.tsx         # Публичный опубликованный мини-сайт портфолио
│       └── api/
│           ├── ai/
│           │   ├── status/route.ts   # GET: доступность провайдеров и имена моделей
│           │   ├── assist/route.ts   # POST: улучшение, корректура, тон, перевод, сопроводительное письмо
│           │   └── vacancy/route.ts  # POST: анализ вакансии, подсветка A4 и адаптация под вакансию
│           ├── import/
│           │   ├── resume/route.ts   # POST: импорт PDF/DOCX → ResumeData через AI
│           │   └── vacancy/route.ts  # POST: извлечение текста вакансии из PDF/DOCX
│           ├── integrations/
│           │   └── trainer/route.ts  # POST: отправка gap-профиля в SkillForge AI и выдача ссылок
│           ├── export/
│           │   ├── pdf/route.ts      # POST: векторный PDF A4 (pdf-lib + кириллические TTF)
│           │   ├── docx/route.ts     # POST: редактируемый DOCX (docx)
│           │   └── portfolio-zip/route.ts # POST: ZIP-архив сайта + resume.pdf
│           └── portfolio/
│               ├── publish/route.ts  # POST: публикация/обновление портфолио в облачном хранилище
│               └── [slug]/route.ts   # GET / DELETE: чтение и снятие с публикации (по editToken)
└── e2e/
    ├── mock-llm-server.ts            # Локальный mock Gemini Hydrogen, Groq 120B и SkillForge API
    └── full-suite.spec.ts            # Комплексный E2E-набор Playwright
```

---

## 3. Модель данных

### 3.1. Проект, ветки под вакансии и история версий (`src/types/resume.ts`)

```ts
export type TemplateId = "classic" | "minimal" | "corporate" | "creative" | "tech";

export type SectionKey =
  | "summary"
  | "experience"
  | "education"
  | "courses"
  | "certificates"
  | "skills"
  | "languages"
  | "projects"
  | "recommendations"
  | "custom";

export interface ResumeProject {
  id: string;
  title: string;
  activeVariantId: string;
  variants: ResumeVariant[];       // "Базовая" + отдельные версии под вакансии
  snapshots: ResumeSnapshot[];     // История версий (ручные и автоснимки)
  portfolio: PortfolioConfig;      // Настройки мини-сайта портфолио
  publishedSlug?: string;
  publishedEditToken?: string;     // Локальный токен автора для обновления/удаления публикации
  createdAt: string;
  updatedAt: string;
}

export interface ResumeVariant {
  id: string;
  name: string;                    // Например: "Базовое резюме" или "Яндекс — Frontend"
  isMaster: boolean;
  data: ResumeData;
  design: ResumeDesign;
  vacancyContext?: {
    jobTitle: string;
    jobDescription: string;
    matchResult?: VacancyMatchResult;
    trainerLinks?: {
      shortCode: string;
      webUrl: string;
      telegramUrl: string | null;
      createdAt: string;
    };
  };
  coverLetter?: string;
  updatedAt: string;
}

export interface ResumeSnapshot {
  id: string;
  variantId: string;
  label: string;
  data: ResumeData;
  design: ResumeDesign;
  createdAt: string;
}
```

### 3.2. Контент и дизайн резюме

```ts
export interface ResumeData {
  personal: {
    fullName: string;
    targetRole: string;
    city: string;
    relocationReady?: boolean;
    remoteReady?: boolean;
    photoDataUrl?: string;         // Встроенное изображение base64 data URL (PNG/JPEG)
    photoShape: "circle" | "rounded" | "rect";
    showPhoto: boolean;
    email: string;
    phone: string;
    website?: string;
    telegram?: string;
    github?: string;
    linkedin?: string;
    extraLinks: Array<{ id: string; label: string; url: string }>;
  };
  summary: string;
  experience: Array<{
    id: string;
    company: string;
    role: string;
    location?: string;
    startDate: string;
    endDate: string;
    isCurrent: boolean;
    description?: string;
    highlights: string[];          // Обязанности и достижения
  }>;
  education: Array<{
    id: string;
    institution: string;
    degree: string;
    field?: string;
    startDate: string;
    endDate: string;
    details?: string;
  }>;
  courses: Array<{
    id: string;
    title: string;
    provider: string;
    year: string;
    url?: string;
  }>;
  certificates: Array<{
    id: string;
    title: string;
    issuer: string;
    date: string;
    credentialId?: string;
    url?: string;
  }>;
  skillGroups: Array<{
    id: string;
    category: string;
    items: string[];
  }>;
  languages: Array<{
    id: string;
    name: string;
    level: string;                 // Например: "C1 — Продвинутый", "Родной"
  }>;
  projects: Array<{
    id: string;
    title: string;
    role?: string;
    period?: string;
    stack: string[];
    description: string;
    outcome?: string;
    url?: string;
    imageDataUrl?: string;         // Используется в галерее портфолио
  }>;
  recommendations: Array<{
    id: string;
    author: string;
    position: string;
    text: string;
    contact?: string;
  }>;
  customSections: Array<{
    id: string;
    title: string;
    items: Array<{ id: string; heading: string; subheading?: string; body: string }>;
  }>;
  sectionOrder: SectionKey[];      // Порядок секций (drag-and-drop)
  hiddenSections: SectionKey[];    // Скрытые секции без удаления данных
}

export interface ResumeDesign {
  templateId: TemplateId;
  accentColor: string;             // Например: "#1D4ED8"
  surfaceColor: string;            // Цвет фона листа A4 ("#FFFFFF", "#FAF9F5", "#F8FAFC")
  textColor: string;               // Основной цвет чернил ("#18181B")
  fontPair: "sans-clean" | "editorial-serif" | "swiss-grotesk" | "tech-mono";
  baseFontSizePt: number;          // 9.0 .. 11.5 pt
  headingScale: number;            // 1.0 .. 1.35
  lineHeight: number;              // 1.25 .. 1.6
  pageMarginMm: "narrow" | "normal" | "wide"; // 10mm / 15mm / 20mm
  autoFitOnePage: boolean;
}
```

---

## 4. Движок 5 шаблонов A4 и автоматической пагинации

### 4.1. Единая координатная и размерная система A4

| Среда | Ширина | Высота | Масштабирование |
|---|---|---|---|
| Экран (CSS A4) | `794 px` (`210 mm` @ 96 DPI) | `1123 px` (`297 mm` @ 96 DPI) | Адаптивный CSS `transform: scale(...)` |
| Векторный PDF (`pdf-lib`) | `595.28 pt` | `841.89 pt` | `1 pt = 794 / 595.28 ≈ 1.3338 px` (`1 mm = 2.83465 pt`) |
| Редактируемый DOCX (`docx`) | `11906 twips` (`210 mm`) | `16838 twips` (`297 mm`) | `1 mm = 56.6929 twips` |

### 4.2. Конструктивные отличия 5 шаблонов

| Шаблон | Сетка | Шапка и фото | Типографика и разделители | Поведение на стр. 2+ |
|---|---|---|---|---|
| `classic` | 1 колонка | Центрированный или строгий верхний блок, фото справа или скрыто | Заголовки `PT Serif` + текст `PT Sans`, тонкие 1pt линейки под секциями | Продолжение 1-колоночного потока, компактный колонтитул «ФИО — стр. N» |
| `minimal` | 1 широкая колонка с левой мета-меткой секции (`24% / 76%`) | Асимметричная шапка с крупным именем и обилием воздуха | `Manrope`, без рамок и фоновых заливок, короткий акцентный штрих | Сохраняет сетку левых заголовков секций |
| `corporate` | 2 колонки (`33%` левая / `67%` правая) | Полноширинная сдержанная шапка-полоса, фото слева в рамке | `PT Sans`, чёткий вертикальный разделитель колонок, структурированные карточки | Левая колонка отдаётся под навыки/языки/сертификаты, правая — продолжает опыт и проекты |
| `creative` | Асимметричный боковой сайдбар (`35%` с тонированным фоном / `65%` основа) | Фото и контакты внутри бокового сайдбара, акцентный бейдж должности | `Manrope` + акцентные плашки тегов навыков | Сайдбар-полоса протягивается на высоту страницы, основной контент перетекает по страницам |
| `tech` | Модульная шапка-паспорт + плотная сетка | Моноширинный паспорт метаданных (`GitHub`, `Telegram`, стек), компактное фото | `IBM Plex Mono` (заголовки/теги) + `PT Sans` (описания), точечные/пунктирные разделители | Компактный перенос проектов, опыта и сертификатов с нумерацией страниц `01 / 02` |

### 4.3. Алгоритм автоматического контроля переполнения (`a4-paginator.ts`)

1. Каждая секция разбивается на **атомарные логические блоки** (`header + firstItem` склеиваются в первый блок, чтобы заголовок секции никогда не оставался одиноким внизу страницы; далее идут отдельные записи опыта/проектов/образования и буллиты).
2. На клиенте движок измеряет фактические высоты блоков (или использует детерминированную метрику высот, общую с PDF-экспортом), рассчитывает доступную высоту страницы (`1123 - 2 * marginPx`) и распределяет блоки по массиву `A4PagePlan[]`.
3. **Защита от поломки текста:** на всех текстовых узлах применяются правила `word-break: normal; hyphens: none; overflow-wrap: break-word;`. Сверхдлинный список достижений внутри одной позиции опыта разрешается переносить на следующую страницу по границе буллита с подписью `(продолжение)`.
4. **Режим `autoFitOnePage`:** при включении опции движок пошагово уменьшает `baseFontSizePt` (не ниже `8.5 pt`) и `lineHeight` (не ниже `1.18`), а также переводит поля в `narrow`, пока контент не уложится на 1 лист, либо честно предупреждает пользователя о необходимости сократить текст.

---

## 5. AI-подсистема (`Gemini Hydrogen` + `Groq openai/gpt-oss-120b`)

### 5.1. Переменные окружения (`.env.example`)

```env
# Google AI Studio — Gemini Hydrogen
GEMINI_API_KEY=
GEMINI_MODEL=gemini-4-hydrogen
GEMINI_BASE_URL=https://generativelanguage.googleapis.com/v1beta

# Groq Cloud — OpenAI-compatible
GROQ_API_KEY=
GROQ_MODEL=openai/gpt-oss-120b
GROQ_BASE_URL=https://api.groq.com/openai/v1

# Внешний AI-тренажёр (SkillForge AI) и Telegram-бот
AI_TRAINER_API_URL=
TELEGRAM_BOT_USERNAME=

# Облачное хранилище опубликованных портфолио на Vercel
BLOB_READ_WRITE_TOKEN=

# Публичный URL приложения
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 5.2. Протоколы вызовов, fallback и телеметрия

- **Gemini Hydrogen (`gemini-4-hydrogen`):** запрос на `${GEMINI_BASE_URL}/models/${GEMINI_MODEL}:generateContent` с заголовком `x-goog-api-key`. Обязательные параметры `generationConfig`:
  - `responseMimeType: "application/json"`
  - `thinkingConfig: { thinkingLevel: "LOW" }` *(принципиально важно: модели `gemini-4-hydrogen` принимают `LOW`/`MEDIUM`/`HIGH`/`XHIGH` и отвергают `thinking_budget` или `MINIMAL`)*.
- **Groq (`openai/gpt-oss-120b`):** запрос на `${GROQ_BASE_URL}/chat/completions` с `Authorization: Bearer ${GROQ_API_KEY}`, `response_format: { type: "json_object" }`. Из текстового ответа предварительно вырезаются блоки `<think>...</think>` и markdown-ограждения ```` ```json ```` перед `JSON.parse` и Zod-валидацией.
- **Матрица выбора провайдера по умолчанию (при режиме `Авто`):**
  - **Gemini Hydrogen** — первичная роль для объёмных и структурных задач: импорт резюме из PDF/DOCX, глубокий анализ вакансии с картой подсветки, комплексная адаптация резюме под вакансию, перевод всего резюме.
  - **Groq (`openai/gpt-oss-120b`)** — первичная роль для быстрых точечных задач: улучшение формулировки, исправление ошибок, смена тональности, генерация сопроводительного письма.
- **Двусторонний автоматический fallback:** при HTTP `401/403/404/429/5xx`, таймауте (`45s`) или невалидном JSON/Zod-ошибке движок автоматически повторяет вызов через второй настроенный провайдер. В ответе каждого AI Route Handler возвращается объект `telemetry: ProviderTelemetry`:
  ```ts
  export interface ProviderTelemetry {
    requestedProvider: "auto" | "gemini" | "groq";
    usedProvider: "gemini" | "groq";
    model: string;
    fallbackTriggered: boolean;
    fallbackReason?: string;
    latencyMs: number;
  }
  ```
- **Ручное переключение:** пользователь может принудительно выбрать `Gemini Hydrogen` или `Groq 120B` в шапке (`ProviderSelector`); при отказе выбранного провайдера в ручном режиме fallback всё равно страхует запрос (или может быть отключён флагом `strictProvider` для отладки) с уведомлением в UI.

### 5.3. Антигаллюцинационный контракт и Diff «До / После»

Каждый AI-маршрут редактирования возвращает не «новое резюме целиком», а массив патчей `AiDiffChange[]`:
```ts
export interface AiDiffChange {
  id: string;
  path: string;          // Например: "summary" или "experience[0].highlights[1]"
  sectionLabel: string;  // Человекочитаемое название поля
  before: string;
  after: string;
  reason: string;        // Краткое объяснение, почему предложена правка
}
```
В системные промпты жёстко вшиты правила:
1. Запрещено добавлять навыки, технологии, компании, годы работы или сертификаты, которых нет во входном `ResumeData`.
2. Если для усиления достижения не хватает конкретных цифр, модель вставляет явный маркер `[укажите % / сумму / срок]`, а не выдумывает статистику.
3. Клиент открывает `AiDiffModal` и применяет только подтверждённые пользователем `AiDiffChange`.

### 5.4. Контракт анализа вакансии и визуальной подсветки на A4

Ответ `POST /api/ai/vacancy`:
```ts
export interface VacancyMatchResult {
  jobTitle: string;
  matchPercentage: number;         // 0..100
  breakdown: {
    skillsScore: number;
    experienceScore: number;
    toolsAndStackScore: number;
    presentationScore: number;
  };
  matchedRequirements: Array<{
    requirement: string;
    evidenceInResume: string;
  }>;
  missingRequirements: Array<{
    skill: string;
    priority: "critical" | "important" | "nice-to-have";
    explanation: string;
  }>;
  atsRecommendations: string[];
  highlights: Array<{
    targetPath: string;            // Путь в ResumeData (напр. "experience[0].highlights[0]" или "skillGroups[0].items")
    matchedPhrase: string;         // Точная подстрока, присутствующая в резюме, для подсветки на A4
    requirementLabel: string;      // Какому пункту вакансии соответствует
    strength: "exact" | "partial";
  }>;
  suggestedDiffs?: AiDiffChange[]; // Если запрошена адаптация под вакансию
}
```
Компонент `HighlightText` на листе A4 находит `matchedPhrase` по `targetPath` без учёта регистра и оборачивает совпадение в маркер `<mark data-highlight-strength="exact|partial">` с тултипом `requirementLabel`.

---

## 6. Интеграция с внешним AI-тренажёром (`SkillForge AI`) и Telegram-ботом

Серверный Route Handler `POST /api/integrations/trainer`:
1. Принимает от клиента `{ jobTitle, matchPercentage, missingSkills, jobDescription }`.
2. Если задана переменная `AI_TRAINER_API_URL`, выполняет серверный запрос:
   - **URL:** `${AI_TRAINER_API_URL.replace(/\/+$/, "")}/api/integrations/resume-gap`
   - **Method:** `POST`
   - **Body:**
     ```json
     {
       "jobTitle": "Frontend Developer (React/Next.js)",
       "matchPercentage": 64,
       "missingSkills": ["GraphQL", "WebSockets", "Vitest"],
       "jobDescription": "Полный текст вакансии..."
     }
     ```
   - **Ожидаемый ответ (`201 Created`):**
     ```json
     {
       "shortCode": "a8f3k9x2",
       "webUrl": "https://skillforge.example/resume/a8f3k9x2",
       "telegramUrl": "https://t.me/SkillForgeBot?start=gap_a8f3k9x2"
     }
     ```
3. **Устойчивость при отсутствии или сбое тренажёра:** если `AI_TRAINER_API_URL` пуст или сервер тренажёра недоступен, маршрут возвращает `status: "fallback"` с диагностическим сообщением, прямой ссылкой на Telegram-бота (если задан `TELEGRAM_BOT_USERNAME`) и сгенерированным локальным планом вопросов для самопроверки.

---

## 7. Хранение данных и публикация портфолио (Vercel-ready)

### 7.1. Клиентская персистентность (без обязательной авторизации)
- IndexedDB база `resume-folio-db` (`projects` store) с прозрачным fallback на `localStorage` для сред с ограничениями.
- Автосохранение изменений с debounce `500 ms` и автоматическим созданием контрольной точки (`Snapshot`) при значимых операциях (импорт, применение AI-адаптации).
- Стек `Undo/Redo` хранит до `50` атомарных состояний `{ data, design }` на активную ветку.

### 7.2. Облачное хранилище опубликованных портфолио (`src/lib/storage/portfolio-store.ts`)
Интерфейс `PortfolioStorageAdapter`:
- `save(slug: string, payload: StoredPortfolioRecord): Promise<void>`
- `load(slug: string): Promise<StoredPortfolioRecord | null>`
- `remove(slug: string): Promise<void>`

Реализации:
1. **`VercelBlobPortfolioStorage`** (активна при наличии `BLOB_READ_WRITE_TOKEN`): сохраняет JSON-документ в Vercel Blob по детерминированному пути `portfolios/${slug}.json` (`access: "public"`, `addRandomSuffix: false`, `allowOverwrite: true`) и читает его по `head()`/`fetch()` с `cache: "no-store"`.
2. **`LocalFilePortfolioStorage`** (для локальной разработки и E2E-тестов без токена): сохраняет JSON-файлы в `.data/portfolios/${slug}.json` (каталог добавлен в `.gitignore`).

**Безопасность публикаций:** при первой публикации сервер генерирует `editToken` (случайный 32-байтный hex) и сохраняет в записи только его `SHA-256` хэш (`editTokenHash`). Повторная публикация на тот же `slug` или удаление `DELETE /api/portfolio/[slug]` разрешены только при предъявлении исходного `editToken` (который хранится у автора в `ResumeProject.publishedEditToken`). Опубликованный payload содержит `PortfolioConfig` и актуальные `ResumeData` + `ResumeDesign`, благодаря чему публичная страница `/p/[slug]` может в любой момент отдать векторный `resume.pdf` через `POST /api/export/pdf` без отдельного хранения бинарников.

---

## 8. Спецификация API Route Handlers

| Маршрут | Метод | Назначение | Основные поля запроса / ответа |
|---|---|---|---|
| `/api/ai/status` | `GET` | Статус настроенных LLM-провайдеров | `{ gemini: { configured, model }, groq: { configured, model }, trainerConfigured }` |
| `/api/ai/assist` | `POST` | AI-помощь по резюме | `{ action: "improve" \| "proofread" \| "tone" \| "translate" \| "cover-letter", resumeData, targetPath?, tone?, targetLanguage?, jobDescription?, provider? }` → `{ diffs?: AiDiffChange[], coverLetter?: string, telemetry }` |
| `/api/ai/vacancy` | `POST` | Анализ вакансии, подсветка и адаптация | `{ mode: "analyze" \| "adapt", resumeData, jobTitle?, jobDescription, provider? }` → `{ analysis: VacancyMatchResult, telemetry }` |
| `/api/import/resume` | `POST` | Импорт резюме PDF/DOCX + AI-парсинг | `multipart/form-data` (`file`, `provider?`) → `{ resumeData: ResumeData, rawTextPreview, telemetry }` |
| `/api/import/vacancy` | `POST` | Извлечение текста вакансии из PDF/DOCX | `multipart/form-data` (`file`) → `{ text: string, fileName: string }` |
| `/api/integrations/trainer` | `POST` | Передача пробелов в AI-тренажёр / TG-бот | `{ jobTitle, matchPercentage, missingSkills, jobDescription }` → `{ status: "connected" \| "fallback", shortCode?, webUrl?, telegramUrl?, localPrepChecklist? }` |
| `/api/export/pdf` | `POST` | Векторный экспорт резюме A4 в PDF | `{ resumeData, design, fileName? }` → `application/pdf` |
| `/api/export/docx` | `POST` | Экспорт резюме в редактируемый DOCX | `{ resumeData, design, fileName? }` → `application/vnd.openxmlformats-officedocument.wordprocessingml.document` |
| `/api/export/portfolio-zip` | `POST` | Экспорт статического сайта + `resume.pdf` в ZIP | `{ portfolio, resumeData, design }` → `application/zip` |
| `/api/portfolio/publish` | `POST` | Публикация/обновление сайта по `/p/[slug]` | `{ slug?, editToken?, portfolio, resumeData, design }` → `{ slug, editToken, publicUrl, updatedAt }` |
| `/api/portfolio/[slug]` | `GET` / `DELETE` | Чтение или снятие портфолио с публикации | `GET` → `PublishedPortfolioPayload`; `DELETE` (с `x-edit-token`) → `{ ok: true }` |

---

## 9. Спецификация импорта и экспорта

### 9.1. Векторный PDF (`src/lib/export/pdf-exporter.ts`)
- Библиотеки: `pdf-lib` + `@pdf-lib/fontkit`.
- Встроенные кириллические шрифты из `public/fonts/` (`PTSans`, `PTSerif`, `Manrope`, `IBMPlexMono` — Regular и Bold) гарантируют 100% отображение кириллицы, латиницы и спецсимволов (включая `₽`, `—`, `•`, `«»`).
- Перенос строк по словам (`measureTextWidth` шрифта) с запретом разрыва слов; автоматическое создание новых страниц A4 (`595.28 × 841.89 pt`) при достижении нижнего поля.
- Встраивание фото из `photoDataUrl` через `embedPng` / `embedJpg` с поддержкой скруглённой/круглой векторной маски (`clip` / path) или аккуратного обрамления.
- 5 специализированных layout-функций (`renderClassicPdf`, `renderMinimalPdf`, `renderCorporatePdf`, `renderCreativePdf`, `renderTechPdf`), точно воспроизводящих колонки, боковые панели, цвета и отступы веб-превью.

### 9.2. Редактируемый DOCX (`src/lib/export/docx-exporter.ts`)
- Библиотека `docx` (`Document`, `Packer.toBuffer`, `Paragraph`, `TextRun`, `Table`, `BorderStyle`, `ImageRun`).
- Страница A4 (`11906 × 16838 twips`) и настроенные поля (`narrow`/`normal`/`wide`).
- Для двухколоночных шаблонов (`corporate`, `creative`) используются невидимые структурные таблицы Word, для одноколоночных (`classic`, `minimal`, `tech`) — последовательные стилизованные параграфы и акцентные границы.
- Вся кириллица записывается в UTF-8, фото встраивается через `ImageRun`, маркированные списки — нативными bullet-параграфами Word.

### 9.3. ZIP-экспорт портфолио (`src/lib/export/portfolio-zip.ts`)
- Использует единый генератор HTML/CSS/JS из `src/lib/portfolio/templates.ts` (тот же код визуально соответствует опубликованной версии, но с автономными относительными путями):
  - `index.html` — семантическая разметка, адаптивный viewport, OpenGraph-теги;
  - `styles.css` — цвета, шрифты, responsive-правила для Desktop/Tablet/Mobile и анимации с `@media (prefers-reduced-motion: reduce)`;
  - `script.js` — мобильное меню, плавный скролл, модалка просмотра проектов, IntersectionObserver-анимации;
  - `assets/` — экспортированные фото и изображения проектов (декодированные из data URL);
  - `resume.pdf` — реальный векторный PDF, сгенерированный `pdf-exporter.ts`.

---

## 10. Тестирование Playwright (`e2e/`)

Для полностью детерминированного тестирования без расхода реальных квот LLM и внешних сетевых вызовов используется локальный HTTP-сервер `e2e/mock-llm-server.ts`, эмулирующий:
1. Google Gemini API (`/v1beta/models/gemini-4-hydrogen:generateContent`), включая проверку наличия `thinkingConfig.thinkingLevel === "LOW"`;
2. Groq OpenAI-compatible API (`/openai/v1/chat/completions` для `openai/gpt-oss-120b`), включая сценарии возврата HTTP `429` / `500` для тестирования двустороннего fallback;
3. SkillForge AI Integration API (`/api/integrations/resume-gap`), возвращающий `shortCode`, `webUrl` и `telegramUrl`.

### Обязательная матрица E2E-проверок (`e2e/full-suite.spec.ts`)
1. **Сборка и адаптивность:** главная, редактор и студия портфолио на `1440×900`, `768×1024`, `390×844` без горизонтального переполнения (`scrollWidth <= clientWidth`).
2. **Пошаговая форма и управление разделами:** заполнение всех секций, загрузка фото, скрытие/добавление секции, drag-and-drop перестановка секций и сохранение в IndexedDB после перезагрузки.
3. **5 шаблонов A4, кастомизация и пагинация:** переключение всех 5 шаблонов (`classic`, `minimal`, `corporate`, `creative`, `tech`), изменение цвета/шрифта/отступов, проверка многостраничного разбиения A4 при длинном опыте и работа `autoFitOnePage`.
4. **Inline-редактирование и Undo/Redo:** правка текста прямо на листе A4, синхронизация с формой, `Ctrl+Z` / `Ctrl+Y`.
5. **AI-провайдеры и fallback:** проверка `Авто`, ручного переключения `Gemini Hydrogen` ↔ `Groq 120B`, а также симуляция ошибки `429/500` у основного провайдера с проверкой срабатывания резервного и отображения уведомления в UI.
6. **Окно «До / После» и антигаллюцинации:** запуск AI-улучшения и AI-адаптации, проверка, что до нажатия «Применить» резюме не меняется, а после применения — обновляется и откатывается одним `Undo`.
7. **Анализ вакансии, подсветка на A4 и связка с тренажёром:** загрузка/ввод вакансии, проверка отображения `%` совпадения, списков совпавших/недостающих навыков, наличия `<mark>` подсветки прямо на листе A4, нажатие кнопки «Перейти к тренировке» и получение персональных веб- и Telegram-ссылок.
8. **Импорт и векторный/редактируемый экспорт:** загрузка реальных тестовых `.docx` и `.pdf` (с кириллицей) → автозаполнение формы; экспорт PDF → проверка сигнатуры `%PDF-`, размера > 0 и извлечение кириллического текста через `unpdf` (доказывает векторный, не растровый PDF); экспорт DOCX → разбор через `mammoth` с проверкой сохранённой кириллицы.
9. **Портфолио, публикация, ветки и ZIP:** создание ветки резюме под вакансию, переход в конструктор портфолио, переключение 4 шаблонов и режимов Desktop/Tablet/Mobile, публикация на `/p/[slug]` с открытием публичной страницы и проверкой скачивания резюме, экспорт в ZIP с проверкой наличия `index.html`, `styles.css`, `script.js` и `resume.pdf` внутри архива.
