export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col justify-center px-6 py-16">
      <div className="rounded-xl border border-[var(--rf-border)] bg-[var(--rf-surface)] p-8 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-widest text-[var(--rf-accent)]">
          ResumeFolio
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[var(--rf-ink)]">
          Конструктор резюме A4 и сайтов-портфолио
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[var(--rf-muted)]">
          Каркас приложения инициализирован (Этап 1): настроены Next.js App Router,
          TypeScript, Tailwind CSS v4, кириллические шрифты и базовые схемы данных.
        </p>
      </div>
    </main>
  );
}
