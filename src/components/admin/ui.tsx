"use client";

import * as React from "react";
import { ArrowLeft, Search, X, AlertCircle, CheckCircle2, Clock, Info, Loader2 } from "lucide-react";
import Link from "@/components/ui/app-link";
import { cn } from "@/lib/utils";

/* ─── Page Container ──────────────────────────────────────────────────────── */

export function PageContainer({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mx-auto w-full min-w-0 max-w-6xl space-y-6", className)}>
      {children}
    </div>
  );
}

/* ─── Page Header ─────────────────────────────────────────────────────────── */

export function PageHeader({
  title,
  description,
  backHref,
  backLabel = "Back",
  action,
  className,
}: {
  title: string;
  description?: string;
  backHref?: string;
  backLabel?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between",
        className
      )}
    >
      <div className="min-w-0 space-y-1">
        {backHref && (
          <Link
            href={backHref}
            className="mb-1 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" />
            <span>{backLabel}</span>
          </Link>
        )}
        <h1 className="text-[24px] font-semibold leading-tight tracking-[-0.02em] text-foreground sm:text-[26px]">
          {title}
        </h1>
        {description && (
          <p className="text-[15px] leading-relaxed text-muted-foreground">
            {description}
          </p>
        )}
      </div>
      {action && (
        <div className="flex shrink-0 flex-wrap items-center gap-2.5">{action}</div>
      )}
    </div>
  );
}

/* ─── Primary & Secondary Buttons (48px, flat, no click scaling) ─────────── */

export const PrimaryButton = React.forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement> & { loading?: boolean }
>(({ className, loading, disabled, children, ...props }, ref) => (
  <button
    ref={ref}
    disabled={disabled || loading}
    className={cn(
      "inline-flex min-h-[48px] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-[0.625rem] border border-transparent bg-primary px-5 text-[15px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90 active:border-primary-foreground/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:pointer-events-none disabled:opacity-50",
      className
    )}
    {...props}
  >
    {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
    {children}
  </button>
));
PrimaryButton.displayName = "PrimaryButton";

export const SecondaryButton = React.forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement>
>(({ className, ...props }, ref) => (
  <button
    ref={ref}
    className={cn(
      "inline-flex min-h-[48px] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-[0.625rem] border border-border bg-background px-4 text-[15px] font-medium text-foreground transition-colors hover:bg-muted active:border-foreground/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:pointer-events-none disabled:opacity-50",
      className
    )}
    {...props}
  />
));
SecondaryButton.displayName = "SecondaryButton";

/* ─── Search Field (48px touch target) ────────────────────────────────────── */

export function SearchField({
  value,
  onChange,
  placeholder = "Search…",
  label = "Search",
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  label?: string;
  className?: string;
}) {
  return (
    <div className={cn("relative min-w-0 flex-1", className)}>
      <label className="sr-only">{label}</label>
      <Search
        className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden="true"
      />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="h-12 w-full min-w-0 rounded-[0.625rem] border border-border bg-background ps-10 pe-10 text-[16px] text-foreground placeholder:text-muted-foreground outline-none transition-colors focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear search"
          className="absolute end-1.5 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-[0.625rem] text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

/* ─── Filter Bar ──────────────────────────────────────────────────────────── */

export function FilterBar<T extends string>({
  options,
  value,
  onChange,
  className,
}: {
  options: Array<{ label: string; value: T; count?: number }>;
  value: T;
  onChange: (next: T) => void;
  className?: string;
}) {
  return (
    <div
      role="group"
      aria-label="Filter options"
      className={cn(
        "flex items-center gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
        className
      )}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(opt.value)}
            className={cn(
              "inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 rounded-[0.625rem] border px-4 text-[14px] font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
              active
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-background text-foreground hover:bg-muted"
            )}
          >
            <span>{opt.label}</span>
            {opt.count !== undefined && (
              <span
                className={cn(
                  "text-[13px] tabular-nums",
                  active ? "text-primary-foreground/85" : "text-muted-foreground"
                )}
              >
                {opt.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/* ─── Status Badge (never color-only: includes icon) ─────────────────────── */

type BadgeTone = "success" | "warning" | "danger" | "info" | "neutral";

const toneStyles: Record<BadgeTone, string> = {
  success: "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300",
  warning: "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300",
  danger: "border-red-200 bg-red-50 text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300",
  info: "border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-300",
  neutral: "border-border bg-muted text-foreground",
};

const toneIcons: Record<BadgeTone, React.ComponentType<{ className?: string }>> = {
  success: CheckCircle2,
  warning: Clock,
  danger: AlertCircle,
  info: Info,
  neutral: Info,
};

export function StatusBadge({
  label,
  tone = "neutral",
  className,
}: {
  label: string;
  tone?: BadgeTone;
  className?: string;
}) {
  const Icon = toneIcons[tone];
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-[0.5rem] border px-2.5 py-1 text-[13px] font-medium whitespace-nowrap",
        toneStyles[tone],
        className
      )}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

/* ─── Empty / Loading / Error States ──────────────────────────────────────── */

export function EmptyState({
  title,
  description,
  action,
  icon: Icon,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
  icon?: React.ComponentType<{ className?: string }>;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[0.75rem] border border-dashed border-border bg-background px-6 py-12 text-center">
      {Icon && <Icon className="mb-3 h-8 w-8 text-muted-foreground" aria-hidden="true" />}
      <h2 className="text-[18px] font-semibold text-foreground">{title}</h2>
      {description && (
        <p className="mt-1.5 max-w-md text-[15px] text-muted-foreground">
          {description}
        </p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function LoadingState({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="h-16 w-full animate-pulse rounded-[0.75rem] border border-border bg-muted/50"
        />
      ))}
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-[0.75rem] border border-red-200 bg-red-50 p-5 text-red-900 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <p className="text-[15px] font-medium">{message}</p>
      </div>
      {onRetry && (
        <SecondaryButton type="button" onClick={onRetry}>
          Try again
        </SecondaryButton>
      )}
    </div>
  );
}

/* ─── Form Section & Form Field ───────────────────────────────────────────── */

export function FormSection({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-4 rounded-[0.75rem] border border-border bg-card p-5 sm:p-6">
      <div className="space-y-1">
        <h2 className="text-[18px] font-semibold text-foreground">{title}</h2>
        {description && (
          <p className="text-[14px] text-muted-foreground">{description}</p>
        )}
      </div>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

export function FormField({
  label,
  htmlFor,
  error,
  hint,
  required,
  children,
}: {
  label: string;
  htmlFor?: string;
  error?: string;
  hint?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label
        htmlFor={htmlFor}
        className="block text-[14px] font-medium text-foreground"
      >
        {label}
        {required && <span className="ms-1 text-red-600">*</span>}
      </label>
      {children}
      {hint && !error && (
        <p className="text-[13px] text-muted-foreground">{hint}</p>
      )}
      {error && (
        <p role="alert" className="text-[13px] font-medium text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

/* ─── Mobile Data Card ────────────────────────────────────────────────────── */

export function MobileDataCard({
  leading,
  trailing,
  footer,
  onClick,
  className,
}: {
  leading: React.ReactNode;
  trailing?: React.ReactNode;
  footer?: React.ReactNode;
  onClick?: () => void;
  className?: string;
}) {
  const Component = onClick ? "button" : "div";
  return (
    <Component
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={cn(
        "flex w-full flex-col gap-2.5 rounded-[0.75rem] border border-border bg-card p-4 text-start transition-colors",
        onClick &&
          "cursor-pointer hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">{leading}</div>
        {trailing && <div className="shrink-0 text-end">{trailing}</div>}
      </div>
      {footer && <div className="flex flex-wrap items-center gap-2 pt-1">{footer}</div>}
    </Component>
  );
}
