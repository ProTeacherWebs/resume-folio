"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft } from "@phosphor-icons/react";
import type { ResumeProject } from "@/types/resume";
import { getProject } from "@/lib/storage/client-db";
import { TopNav } from "@/components/layout/TopNav";

export default function EditorRoutePlaceholder() {
  const params = useParams<{ id: string }>();
  const [project, setProject] = useState<ResumeProject | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const found = await getProject(params.id);
        if (!cancelled) {
          setProject(found);
        }
      } finally {
        if (!cancelled) {
          setLoaded(true);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [params.id]);

  return (
    <div className="min-h-screen bg-[var(--rf-desk)]">
      <TopNav
        title={project?.title ?? "Редактор A4"}
        subtitle="Подготовка рабочей зоны"
        rightSlot={
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--rf-border-strong)] bg-[var(--rf-surface)] px-3 py-1.5 text-xs font-medium text-[var(--rf-ink)] hover:bg-[var(--rf-subtle)]"
          >
            <ArrowLeft size={14} />
            К проектам
          </Link>
        }
      />
      <main className="mx-auto max-w-3xl px-6 py-12">
        <div className="rounded-xl border border-[var(--rf-border)] bg-[var(--rf-surface)] p-6">
          {!loaded ? (
            <p className="text-sm text-[var(--rf-muted)]">Загрузка проекта…</p>
          ) : project ? (
            <div className="space-y-2">
              <h1 className="text-lg font-semibold text-[var(--rf-ink)]">
                {project.title}
              </h1>
              <p className="text-sm text-[var(--rf-muted)]">
                Активная версия:{" "}
                <span className="font-medium text-[var(--rf-ink)]">
                  {project.variants.find((v) => v.id === project.activeVariantId)
                    ?.name ?? project.variants[0]?.name}
                </span>
              </p>
              <p className="text-xs text-[var(--rf-faint)]">
                Пошаговый визуальный редактор A4 и 5 шаблонов будут подключены на
                Этапе 3.
              </p>
            </div>
          ) : (
            <p className="text-sm text-[var(--rf-danger)]">
              Проект не найден в локальном хранилище.
            </p>
          )}
        </div>
      </main>
    </div>
  );
}
