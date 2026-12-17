"use client";

import React from "react";
import { RotateCcw } from "lucide-react";

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  actionLabel?: string;
  actionIcon?: React.ReactNode;
  onAction?: () => void;
  actionVariant?: "primary" | "secondary";
}

export default function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  actionIcon,
  onAction,
  actionVariant = "primary",
}: EmptyStateProps) {
  return (
    <div className="py-10 sm:py-12 px-6 text-center bg-plate flex flex-col items-center justify-center">
      {icon && (
        <div
          aria-hidden="true"
          className="w-11 h-11 rounded-xl bg-paper-2 text-rust flex items-center justify-center mb-3"
        >
          {icon}
        </div>
      )}
      <p className="font-bold text-sm sm:text-base text-ink">{title}</p>
      {description && (
        <p className="text-xs sm:text-sm text-muted mt-1 max-w-md leading-relaxed">
          {description}
        </p>
      )}
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className={`mt-5 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer min-h-[44px] ${
            actionVariant === "primary"
              ? "bg-ink text-paper hover:bg-rust hover:text-rust-ink"
              : "border border-control-border bg-plate hover:border-ink text-ink"
          }`}
        >
          {actionIcon ?? <RotateCcw aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />}
          <span>{actionLabel}</span>
        </button>
      )}
    </div>
  );
}
