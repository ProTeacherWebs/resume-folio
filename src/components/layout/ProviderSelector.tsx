"use client";

import { useEffect, useState } from "react";
import { Robot, WarningCircle } from "@phosphor-icons/react";
import type {
  AiProviderChoice,
  ProviderTelemetry,
  PublicAiStatus,
} from "@/types/ai";

interface ProviderSelectorProps {
  value: AiProviderChoice;
  onChange: (next: AiProviderChoice) => void;
  lastTelemetry?: ProviderTelemetry | null;
}

export function ProviderSelector({
  value,
  onChange,
  lastTelemetry,
}: ProviderSelectorProps) {
  const [status, setStatus] = useState<PublicAiStatus | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/ai/status", { cache: "no-store" });
        if (!res.ok) return;
        const json = (await res.json()) as PublicAiStatus;
        if (!cancelled) {
          setStatus(json);
        }
      } catch {
        // Статус недоступен в офлайне — оставляем переключатель интерактивным
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="flex items-center gap-1.5">
      <div className="flex items-center gap-1 rounded-lg border border-[var(--rf-border-strong)] bg-[var(--rf-surface)] px-2 py-1">
        <Robot
          size={14}
          className={
            status?.anyConfigured
              ? "text-[var(--rf-accent)]"
              : "text-[var(--rf-faint)]"
          }
        />
        <select
          value={value}
          onChange={(e) => onChange(e.target.value as AiProviderChoice)}
          aria-label="Выбор AI-провайдера"
          data-testid="provider-selector"
          className="bg-transparent text-xs font-medium text-[var(--rf-ink)] outline-none"
        >
          <option value="auto">AI: Авто</option>
          <option value="gemini">
            Gemini Hydrogen{status && !status.gemini.configured ? " (нет ключа)" : ""}
          </option>
          <option value="groq">
            Groq 120B{status && !status.groq.configured ? " (нет ключа)" : ""}
          </option>
        </select>
      </div>

      {lastTelemetry?.fallbackTriggered ? (
        <span
          data-testid="fallback-badge"
          title={
            lastTelemetry.fallbackReason ||
            "Сработал автоматический переход на резервный провайдер"
          }
          className="hidden items-center gap-1 rounded-md border border-amber-300 bg-[var(--rf-warn-soft)] px-2 py-1 text-[11px] font-medium text-[var(--rf-warn)] xl:inline-flex"
        >
          <WarningCircle size={13} weight="fill" />
          Fallback →{" "}
          {lastTelemetry.usedProvider === "gemini"
            ? "Gemini Hydrogen"
            : "Groq 120B"}
        </span>
      ) : null}
    </div>
  );
}
