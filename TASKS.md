# TASKS — Пошаговый план разработки проекта «ResumeFolio»

Работа выполняется строго по этапам. После каждого этапа обязательно выполняются проверки (`npm.cmd run lint`, `npx.cmd tsc --noEmit`, `npm.cmd run build`), а после Этапа 1 — обязательное создание репозитория в GitHub, первый коммит и `git push` через CLI. Финальное комплексное E2E-тестирование Playwright вынесено в последний этап.

---

## Этап 1. Инициализация проекта, шрифты, базовые типы и первый пуш на GitHub
- [x] **1.1** Инициализировать проект Next.js (App Router, TypeScript, Tailwind CSS v4, ESLint) в `d:\Миша\15-00\resume-folio` и установить ключевые зависимости (`@phosphor-icons/react`, `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities`, `zod`, `pdf-lib`, `@pdf-lib/fontkit`, `docx`, `jszip`, `mammoth`, `unpdf`, `@vercel/blob`, `@playwright/test`, `tsx`).
- [x] **1.2** Настроить `next.config.ts`, `.gitignore` (включая `.data/` и `.env.local`), `.env.example` и `.env.local` с переменными `GEMINI_API_KEY`, `GEMINI_MODEL=gemini-4-hydrogen`, `GEMINI_BASE_URL`, `GROQ_API_KEY`, `GROQ_MODEL=openai/gpt-oss-120b`, `GROQ_BASE_URL`, `AI_TRAINER_API_URL`, `TELEGRAM_BOT_USERNAME`, `BLOB_READ_WRITE_TOKEN`, `NEXT_PUBLIC_APP_URL`.
- [x] **1.3** Скачать и проверить открытые кириллические TTF-шрифты (`PTSans`, `PTSerif`, `Manrope`, `IBMPlexMono` Regular/Bold) в `public/fonts/` для векторного PDF-экспорта.
- [x] **1.4** Описать базовые TypeScript-интерфейсы и Zod-схемы в `src/types/` (`resume.ts`, `ai.ts`, `portfolio.ts`) и `src/lib/resume/defaults.ts` (включая полноценное русскоязычное демо-резюме).
- [x] **1.5** Проверить `npm.cmd run lint`, `npx.cmd tsc --noEmit`, `npm.cmd run build`, создать репозиторий `resume-folio` на GitHub через CLI (`gh repo create`), выполнить первый коммит и `git push`.

---

## Этап 2. Дизайн-система, IndexedDB, версионность и личный дашборд (`/`)
- [ ] **2.1** Настроить кириллические Google Fonts (`Golos Text`, `PT Sans`, `PT Serif`, `Manrope`, `IBM Plex Mono`) и дизайн-токены студийного интерфейса без шаблонного AI-вида в `src/app/layout.tsx` и `src/app/globals.css`, включая базовые правила `@media print`.
- [ ] **2.2** Реализовать клиентское хранилище IndexedDB (`src/lib/storage/client-db.ts` с fallback на `localStorage`) для проектов, веток резюме под разные вакансии, истории снимков (`ResumeSnapshot`) и настроек.
- [ ] **2.3** Реализовать шапку `TopNav.tsx` и личный дашборд (`src/app/page.tsx`, `ProjectCard.tsx`): список проектов с живой миниатюрой, поиск/сортировка, создание с нуля или из демо-резюме, открытие, переименование, дублирование, удаление с подтверждением и переключение между сохранёнными ветками вакансий.
- [ ] **2.4** Проверить `npm.cmd run lint`, `npx.cmd tsc --noEmit`, `npm.cmd run build` и зафиксировать этап в GitHub.

---

## Этап 3. Пошаговый конструктор резюме, 5 шаблонов A4 и визуальный редактор (`/editor/[id]`)
- [ ] **3.1** Реализовать конфигурацию 5 композиционно разных шаблонов (`classic`, `minimal`, `corporate`, `creative`, `tech`), палитр, фонов листа и шрифтовых пар в `src/lib/templates/presets.ts`.
- [ ] **3.2** Реализовать движок контроля переполнения и пагинации A4 (`src/lib/pagination/a4-paginator.ts`): склейка заголовков с первым элементом, распределение по листам `794×1123 px`, защита от разрыва слов и режим `autoFitOnePage`.
- [ ] **3.3** Реализовать атомарный стек истории `Undo / Redo` (`src/lib/editor/history.ts`) с горячими клавишами `Ctrl+Z` / `Ctrl+Y` и автосохранением с debounce `500 ms`.
- [ ] **3.4** Реализовать пошаговую форму (`StepWizardForm.tsx`): все разделы (фото с кропом/формой, контакты и соцсети, summary, опыт с достижениями, образование, курсы, сертификаты, навыки, языки, проекты, рекомендации, кастомные секции), добавление/удаление/скрытие и **drag-and-drop** сортировку разделов и записей через `@dnd-kit`.
- [ ] **3.5** Реализовать визуальный рендерер 5 шаблонов A4 (`A4SheetStack.tsx`, `A4TemplateRenderer.tsx`) с **inline-редактированием** текста прямо на листе, панель настройки дизайна (`DesignPanel.tsx`), панель управления ветками и историей версий (`VersionHistoryDrawer.tsx`), а также адаптивное переключение панелей на Tablet/Mobile.
- [ ] **3.6** Проверить `npm.cmd run lint`, `npx.cmd tsc --noEmit`, `npm.cmd run build` и зафиксировать этап в GitHub.

---

## Этап 4. Два LLM-провайдера (`Gemini Hydrogen` + `Groq 120B`), AI-ассистент и окно «До / После»
- [ ] **4.1** Реализовать серверную AI-подсистему (`src/lib/ai/config.ts`, `src/lib/ai/providers.ts`): поддержка **Gemini Hydrogen** (`thinkingConfig: { thinkingLevel: "LOW" }`) и **Groq (`openai/gpt-oss-120b`)**, очистка `<think>` и извлечение JSON, автоматический двусторонний fallback при таймаутах, HTTP 429/5xx и ошибках JSON с честной телеметрией.
- [ ] **4.2** Реализовать `GET /api/ai/status` и компонент `ProviderSelector.tsx` в шапке редактора (`Авто` / `Gemini Hydrogen` / `Groq 120B` + индикатор сработавшего fallback).
- [ ] **4.3** Реализовать антигаллюцинационные промпты (`src/lib/ai/prompts.ts`) и `POST /api/ai/assist` для улучшения формулировок, исправления ошибок, смены тональности, перевода резюме и генерации сопроводительного письма.
- [ ] **4.4** Реализовать UI-панель `AiAssistantPanel.tsx` и обязательное модальное окно сравнения **«До / После»** (`AiDiffModal.tsx`) с выборочным подтверждением правок и одношаговым `Undo`.
- [ ] **4.5** Проверить `npm.cmd run lint`, `npx.cmd tsc --noEmit`, `npm.cmd run build` и зафиксировать этап в GitHub.

---

## Этап 5. Анализ вакансии, визуальная подсветка на A4, адаптация и связка с AI-тренажёром
- [ ] **5.1** Реализовать `POST /api/import/vacancy` для извлечения текста вакансии из загруженных файлов PDF (`unpdf`) и DOCX (`mammoth`).
- [ ] **5.2** Реализовать `POST /api/ai/vacancy`: расчёт процента совпадения (`0–100%`) с разбивкой, список совпавших и недостающих требований, ATS-рекомендации, карту фрагментов `highlights` для подсветки на листе A4 и безопасную адаптацию резюме (с выводом в «До / После» и созданием/обновлением ветки под вакансию).
- [ ] **5.3** Реализовать `HighlightText.tsx` и режим подсветки подходящих навыков и формулировок прямо на листе A4 (с тултипами и автоматическим отключением при экспорте/печати).
- [ ] **5.4** Реализовать `src/lib/integrations/trainer-client.ts` и `POST /api/integrations/trainer` для передачи `jobTitle`, `matchPercentage`, `missingSkills` и `jobDescription` во внешний AI-тренажёр (`SkillForge AI`) / Telegram-бот с выдачей персональной веб-ссылки и deep-link (и честным fallback-режимом, если внешний тренажёр не подключён).
- [ ] **5.5** Подключить весь сценарий в `VacancyMatchPanel.tsx` и проверить `npm.cmd run lint`, `npx.cmd tsc --noEmit`, `npm.cmd run build`, зафиксировать в GitHub.

---

## Этап 6. Импорт резюме (PDF/DOCX), векторный PDF-экспорт (5 шаблонов) и редактируемый DOCX
- [ ] **6.1** Реализовать `src/lib/import/document-parser.ts` и `POST /api/import/resume` (PDF/DOCX → извлечение текста → AI-структурирование в `ResumeData` без выдумывания данных) + модальное окно импорта на дашборде и в редакторе (`ImportModal.tsx`).
- [ ] **6.2** Реализовать векторный PDF-экспорт (`src/lib/export/pdf-exporter.ts` + `POST /api/export/pdf`) на `pdf-lib` + `@pdf-lib/fontkit` со встроенными кириллическими шрифтами, встроенным фото, выделяемым текстом, многостраничностью и точным layout-рендерингом каждого из 5 шаблонов (`classic`, `minimal`, `corporate`, `creative`, `tech`).
- [ ] **6.3** Реализовать экспорт в редактируемый DOCX (`src/lib/export/docx-exporter.ts` + `POST /api/export/docx`) через `docx` с поддержкой кириллицы, колонок/таблиц под шаблон, встроенного фото и многостраничности A4.
- [ ] **6.4** Подключить кнопки скачивания PDF, DOCX и печати `@media print` в `EditorToolbar.tsx` и на карточках дашборда; проверить `lint`, `tsc`, `build` и зафиксировать этап в GitHub.

---

## Этап 7. Конструктор мини-сайтов портфолио, облачная публикация (Vercel Blob) и экспорт в ZIP
- [ ] **7.1** Реализовать `src/lib/portfolio/mapper.ts` (автогенерация структуры сайта из `ResumeData`) и `src/lib/portfolio/templates.ts` (4 визуально разных шаблона сайта: `editorial-studio`, `minimal-bento`, `dark-engineer`, `executive-folio` + единый генератор чистого HTML/CSS/JS с анимациями и `prefers-reduced-motion`).
- [ ] **7.2** Реализовать студию портфолио (`/portfolio/[id]`, `PortfolioStudio.tsx`): настройка цветов, шрифтов, анимаций, drag-and-drop порядка и видимости секций, редактирование веб-описаний, переключение превью **Компьютер / Планшет / Смартфон**.
- [ ] **7.3** Реализовать облачное хранилище портфолио (`src/lib/storage/portfolio-store.ts`: `@vercel/blob` по `BLOB_READ_WRITE_TOKEN` + локальный dev-адаптер `.data/portfolios/`), эндпоинты `POST /api/portfolio/publish` (с защитой через `editTokenHash`), `GET/DELETE /api/portfolio/[slug]` и публичную страницу `src/app/p/[slug]/page.tsx` со скачиванием векторного `resume.pdf`.
- [ ] **7.4** Реализовать `src/lib/export/portfolio-zip.ts` и `POST /api/export/portfolio-zip` (выгрузка автономного ZIP с `index.html`, `styles.css`, `script.js`, `assets/` и векторным `resume.pdf`); проверить `lint`, `tsc`, `build` и зафиксировать этап в GitHub.

---

## Этап 8. Комплексное тестирование Playwright, исправление дефектов и подготовка к деплою
- [ ] **8.1** Реализовать локальный mock-сервер протоколов Gemini Hydrogen, Groq `openai/gpt-oss-120b` и SkillForge API (`e2e/mock-llm-server.ts`).
- [ ] **8.2** Написать и запустить полный набор E2E-тестов Playwright (`e2e/full-suite.spec.ts`): проверка production-сборки, адаптивности (`1440×900`, `768×1024`, `390×844`), пошаговой формы и фото, drag-and-drop, всех 5 шаблонов A4 и пагинации, inline-редактирования, Undo/Redo, автосохранения, обоих LLM-провайдеров и двустороннего fallback при 429/500, окна «До/После», анализа вакансии с подсветкой на A4, кнопки перехода в AI-тренажёр, импорта PDF/DOCX, публикации портфолио `/p/[slug]`, экспорта ZIP, векторного PDF (с верификацией выделяемого кириллического текста через `unpdf`) и редактируемого DOCX (через `mammoth`).
- [ ] **8.3** Исправить все выявленные замечания, повторно прогнать `npm.cmd run lint`, `npx.cmd tsc --noEmit`, `npm.cmd run build` и `npx.cmd playwright test`.
- [ ] **8.4** Оформить `README.md` с пошаговыми инструкциями по получению ключей Gemini API, Groq API, настройке Vercel Blob, связке с `SkillForge AI` / Telegram-ботом и деплою на Vercel; выполнить финальный коммит и `git push` на GitHub.
