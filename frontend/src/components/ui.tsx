"use client";

import { ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { statusLabel } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import type { Page } from "@/lib/types";
import { StatusSquare } from "./Squares";

export function PageHeader({
  title,
  note,
  back,
  children,
}: {
  title: React.ReactNode;
  note?: React.ReactNode;
  back?: { href: string; label: string };
  children?: React.ReactNode;
}) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
      <div className="min-w-0">
        {back && (
          <Link href={back.href} className="no-print -ml-1 mb-3 inline-flex min-h-8 items-center gap-1 text-soft hover:text-ink">
            <ChevronLeft size={16} aria-hidden /> {back.label}
          </Link>
        )}
        <h1>{title}</h1>
        {note && <p className="mt-2 text-soft">{note}</p>}
      </div>
      {children && <div className="no-print flex flex-wrap items-center gap-2">{children}</div>}
    </header>
  );
}

export function PageState({
  loading,
  error,
  empty,
  onRetry,
  children,
}: {
  loading?: boolean;
  error?: string | null;
  empty?: boolean;
  onRetry?: () => void;
  children: React.ReactNode;
}) {
  const { t } = useI18n();
  if (loading) {
    return (
      <div role="status" className="grid gap-6 border-t border-line py-4">
        <span className="sr-only">{t("loading")}</span>
        {["w-3/5", "w-2/5", "w-1/2", "w-1/3"].map((width) => <span key={width} className={`skeleton h-4 ${width}`} />)}
      </div>
    );
  }
  if (error) {
    return (
      <div className="flex flex-wrap items-center gap-4 border-t border-line py-6" role="alert">
        <p>{error}</p>
        {onRetry && <button className="btn btn-line" onClick={onRetry}>{t("retry")}</button>}
      </div>
    );
  }
  if (empty) {
    return <p className="border-t border-line py-6 text-soft">{t("empty")}</p>;
  }
  return <>{children}</>;
}

export function FormError({ children }: { children: string | null }) {
  if (!children) return null;
  return <p role="alert" className="text-sm font-medium text-flame-text">{children}</p>;
}

export function StatusBadge({ status }: { status: string }) {
  const { locale } = useI18n();
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      <StatusSquare status={status} />
      {statusLabel(status, locale)}
    </span>
  );
}

export function Field({ label, className = "", children }: { label: string; className?: string; children: React.ReactNode }) {
  return (
    <label className={`field ${className}`}>
      <span>{label}</span>
      {children}
    </label>
  );
}

export function SearchField({
  label,
  value,
  onChange,
  className = "",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  className?: string;
}) {
  return (
    <label className={`input !flex items-center gap-2.5 !py-0 ${className}`}>
      <Search size={18} aria-hidden className="shrink-0 text-soft" />
      <input
        type="search"
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full bg-transparent py-2 outline-none"
      />
    </label>
  );
}

export function Pagination({
  data,
  countLabel,
  onPage,
}: {
  data: Page<unknown>;
  countLabel: string;
  onPage: (page: number) => void;
}) {
  const { t } = useI18n();
  return (
    <div className="flex items-center justify-between gap-3 py-4 text-soft">
      <span>{data.totalElements} {countLabel}</span>
      {data.totalPages > 1 && (
        <div className="flex items-center gap-2">
          <span>{t("page")} {data.page + 1} {t("of")} {data.totalPages}</span>
          <button className="btn btn-line btn-small" aria-label={t("previous")} disabled={data.page === 0} onClick={() => onPage(data.page - 1)}>
            <ChevronLeft size={18} />
          </button>
          <button className="btn btn-line btn-small" aria-label={t("next")} disabled={data.page + 1 >= data.totalPages} onClick={() => onPage(data.page + 1)}>
            <ChevronRight size={18} />
          </button>
        </div>
      )}
    </div>
  );
}

/** Native modal: the browser handles focus, Escape and the inert page behind. Render it only while open. */
export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const { t } = useI18n();
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    ref.current?.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      className="dialog"
      aria-label={title}
      onClose={onClose}
      onClick={(event) => event.target === ref.current && ref.current?.close()}
    >
      <div className="p-6">
        <div className="mb-5 flex items-center justify-between gap-4">
          <h2 className="text-2xl font-medium tracking-[-0.035em]">{title}</h2>
          <button type="button" className="-m-2 p-2 text-soft hover:text-ink" aria-label={t("close")} onClick={() => ref.current?.close()}>
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

export function LanguageButton({ className }: { className: string }) {
  const { locale, toggle } = useI18n();
  return (
    <button type="button" className={className} onClick={toggle} lang={locale === "pt-BR" ? "en" : "pt-BR"}>
      {locale === "pt-BR" ? "English" : "Português"}
    </button>
  );
}
