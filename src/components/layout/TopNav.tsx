"use client";

import Link from "next/link";
import type { ReactNode } from "react";

interface TopNavProps {
  title?: string;
  subtitle?: string;
  rightSlot?: ReactNode;
}

export function TopNav({ title, subtitle, rightSlot }: TopNavProps) {
  return (
    <header className="no-print sticky top-0 z-40 border-b border-[var(--rf-border)] bg-[var(--rf-surface)]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2.5 text-[var(--rf-ink)] transition-opacity hover:opacity-80"
          >
            <span
              aria-hidden="true"
              className="flex h-7 w-5 items-center justify-center rounded-[3px] border border-[var(--rf-border-strong)] bg-[var(--rf-desk)] shadow-[inset_0_1px_0_#fff]"
            >
              <span className="h-3.5 w-2.5 border-l-2 border-t border-[var(--rf-accent)]" />
            </span>
            <span className="text-sm font-semibold tracking-tight">
              ResumeFolio
            </span>
          </Link>

          {title ? (
            <>
              <span
                aria-hidden="true"
                className="text-sm text-[var(--rf-border-strong)]"
              >
                /
              </span>
              <div className="flex min-w-0 items-baseline gap-2">
                <span className="truncate text-sm font-medium text-[var(--rf-ink)]">
                  {title}
                </span>
                {subtitle ? (
                  <span className="hidden truncate text-xs text-[var(--rf-muted)] md:inline">
                    {subtitle}
                  </span>
                ) : null}
              </div>
            </>
          ) : null}
        </div>

        {rightSlot ? (
          <div className="flex shrink-0 items-center gap-2">{rightSlot}</div>
        ) : null}
      </div>
    </header>
  );
}
