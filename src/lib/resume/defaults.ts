import type { PortfolioConfig, PortfolioSectionKey } from "@/types/portfolio";
import type {
  ResumeData,
  ResumeDesign,
  ResumeProject,
  ResumeVariant,
  SectionKey,
} from "@/types/resume";

export const DEFAULT_SECTION_ORDER: SectionKey[] = [
  "summary",
  "experience",
  "projects",
  "skills",
  "education",
  "courses",
  "certificates",
  "languages",
  "recommendations",
  "custom",
];

export const DEFAULT_PORTFOLIO_SECTIONS: PortfolioSectionKey[] = [
  "hero",
  "about",
  "experience",
  "projects",
  "skills",
  "education",
  "recommendations",
  "contact",
];

export const DEFAULT_RESUME_DESIGN: ResumeDesign = {
  templateId: "classic",
  accentColor: "#1D4ED8",
  surfaceColor: "#FFFFFF",
  textColor: "#18181B",
  fontPair: "sans-clean",
  baseFontSizePt: 10,
  headingScale: 1.15,
  lineHeight: 1.38,
  pageMarginMm: "normal",
  autoFitOnePage: false,
};

export function createId(prefix = "id"): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export function createEmptyResumeData(): ResumeData {
  return {
    personal: {
      fullName: "",
      targetRole: "",
      city: "",
      relocationReady: false,
      remoteReady: true,
      photoShape: "rounded",
      showPhoto: true,
      email: "",
      phone: "",
      website: "",
      telegram: "",
      github: "",
      linkedin: "",
      extraLinks: [],
    },
    summary: "",
    experience: [],
    education: [],
    courses: [],
    certificates: [],
    skillGroups: [],
    languages: [],
    projects: [],
    recommendations: [],
    customSections: [],
    sectionOrder: [...DEFAULT_SECTION_ORDER],
    hiddenSections: [],
  };
}

export function createDemoResumeData(): ResumeData {
  return {
    personal: {
      fullName: "Алексей Соколов",
      targetRole: "Senior Frontend / Fullstack-разработчик",
      city: "Москва",
      relocationReady: false,
      remoteReady: true,
      photoShape: "rounded",
      showPhoto: true,
      email: "a.sokolov@example.ru",
      phone: "+7 (999) 412-38-19",
      website: "https://sokolov.dev",
      telegram: "@sokolov_dev",
      github: "github.com/sokolov-dev",
      linkedin: "linkedin.com/in/sokolov-dev",
      extraLinks: [],
    },
    summary:
      "Ведущий frontend-разработчик с 6+ годами коммерческого опыта в создании высоконагруженных B2B- и финтех-продуктов на React, Next.js и TypeScript. Выстраиваю дизайн-системы, сокращаю время загрузки критических экранов и довожу продуктовые фичи от архитектуры до продакшена.",
    experience: [
      {
        id: "exp_1",
        company: "ФинТех Платформа «Авангард»",
        role: "Senior Frontend Engineer",
        location: "Москва / Гибрид",
        startDate: "Март 2023",
        endDate: "",
        isCurrent: true,
        description:
          "Разработка расчётного кабинета для корпоративных клиентов (MAU 140 тыс.).",
        highlights: [
          "Перевёл ключевой модуль платёжных поручений на Next.js App Router и React Server Components, сократив LCP с 3.4 с до 1.3 с.",
          "Спроектировал библиотеку из 38 доступных UI-компонентов на TypeScript, ускорив сборку новых сценариев в 2 раза.",
          "Внедрил сквозные E2E-тесты Playwright на критические воронки, снизив число регрессий в релизах на 42%.",
        ],
      },
      {
        id: "exp_2",
        company: "Маркетплейс «Сфера»",
        role: "Frontend Developer",
        location: "Санкт-Петербург",
        startDate: "Июнь 2020",
        endDate: "Февраль 2023",
        isCurrent: false,
        description:
          "Кабинет продавца: аналитика продаж, управление каталогом и отгрузками.",
        highlights: [
          "Оптимизировал виртуализацию таблиц каталога до 50 000 SKU без просадок FPS.",
          "Реализовал мастер массового импорта прайс-листов с клиентской валидацией и предпросмотром ошибок.",
        ],
      },
    ],
    education: [
      {
        id: "edu_1",
        institution: "МГТУ им. Н.Э. Баумана",
        degree: "Бакалавр, Программная инженерия",
        field: "Информатика и системы управления",
        startDate: "2016",
        endDate: "2020",
        details: "Диплом с отличием, тема ВКР: распределённые веб-приложения.",
      },
    ],
    courses: [
      {
        id: "crs_1",
        title: "Архитектура высоконагруженных интерфейсов",
        provider: "Школа разработки интерфейсов",
        year: "2024",
      },
    ],
    certificates: [
      {
        id: "cert_1",
        title: "Web Accessibility Specialist (WCAG 2.2)",
        issuer: "IAAP",
        date: "2024",
        credentialId: "IAAP-88412",
      },
    ],
    skillGroups: [
      {
        id: "sk_1",
        category: "Frontend и язык",
        items: ["TypeScript", "React 19", "Next.js", "Tailwind CSS", "HTML/CSS"],
      },
      {
        id: "sk_2",
        category: "Архитектура и качество",
        items: ["Playwright", "Vitest", "REST / GraphQL", "Node.js", "CI/CD"],
      },
    ],
    languages: [
      { id: "lang_1", name: "Русский", level: "Родной" },
      { id: "lang_2", name: "Английский", level: "C1 — Продвинутый" },
    ],
    projects: [
      {
        id: "proj_1",
        title: "DesignGrid UI",
        role: "Автор и мейнтейнер",
        period: "2024",
        stack: ["TypeScript", "React", "CSS Tokens"],
        description:
          "Открытая библиотека доступных табличных и карточных паттернов для финансовых интерфейсов.",
        outcome: "1.2k звёзд на GitHub, используется в 4 внутренних продуктах.",
        url: "https://github.com/sokolov-dev/designgrid",
      },
      {
        id: "proj_2",
        title: "MetricsPulse Dashboard",
        role: "Fullstack-разработчик",
        period: "2023",
        stack: ["Next.js", "PostgreSQL", "SVG Charts"],
        description:
          "Лёгкий веб-портал мониторинга Web Vitals и конверсии воронок в реальном времени.",
        outcome: "Сократил время разбора инцидентов производительности с 40 до 8 минут.",
      },
    ],
    recommendations: [
      {
        id: "rec_1",
        author: "Марина Волкова",
        position: "Head of Frontend, «Авангард»",
        text: "Алексей берёт ответственность за сложные участки на стыке продукта и архитектуры. Умеет договариваться с дизайном и бэкендом без лишних итераций.",
      },
    ],
    customSections: [],
    sectionOrder: [...DEFAULT_SECTION_ORDER],
    hiddenSections: [],
  };
}

export function createDefaultPortfolioConfig(data: ResumeData): PortfolioConfig {
  const fullName = data.personal.fullName.trim() || "Специалист";
  const role = data.personal.targetRole.trim() || "Цифровой продукт и разработка";

  return {
    templateId: "editorial-studio",
    accentColor: "#1D4ED8",
    backgroundColor: "#FAF9F5",
    textColor: "#18181B",
    fontPair: "editorial-serif",
    animationStyle: "subtle",
    sectionOrder: [...DEFAULT_PORTFOLIO_SECTIONS],
    hiddenSections: [],
    heroHeadline: fullName,
    heroSubheadline: role,
    ctaLabel: "Связаться со мной",
    showResumeDownload: true,
    aboutHeading: "Опыт и подход к работе",
    aboutBody:
      data.summary.trim() ||
      "Создаю надёжные продукты с измеримым результатом и вниманием к деталям.",
  };
}

export function createNewProject(options?: {
  title?: string;
  withDemo?: boolean;
}): ResumeProject {
  const now = new Date().toISOString();
  const withDemo = options?.withDemo ?? true;
  const data = withDemo ? createDemoResumeData() : createEmptyResumeData();
  const defaultTitle =
    options?.title?.trim() ||
    (withDemo ? "Резюме — Алексей Соколов" : "Новое резюме");

  const masterVariant: ResumeVariant = {
    id: createId("var"),
    name: "Базовое резюме",
    isMaster: true,
    data,
    design: { ...DEFAULT_RESUME_DESIGN },
    updatedAt: now,
  };

  return {
    id: createId("proj"),
    title: defaultTitle,
    activeVariantId: masterVariant.id,
    variants: [masterVariant],
    snapshots: [
      {
        id: createId("snap"),
        variantId: masterVariant.id,
        label: "Начальная версия",
        data,
        design: { ...DEFAULT_RESUME_DESIGN },
        createdAt: now,
      },
    ],
    portfolio: createDefaultPortfolioConfig(data),
    createdAt: now,
    updatedAt: now,
  };
}
