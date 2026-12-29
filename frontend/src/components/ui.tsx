"use client";

import { useI18n } from "@/lib/i18n";
import { statusLabel } from "@/lib/format";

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
    return <div className="card p-10 text-[var(--ink-soft)]">{t("loading")}</div>;
  }
  if (error) {
    return (
      <div className="card p-10">
        <p className="mb-4 text-[var(--danger)]">{error}</p>
        {onRetry && (
          <button className="btn btn-ghost" onClick={onRetry}>
            {t("retry")}
          </button>
        )}
      </div>
    );
  }
  if (empty) {
    return <div className="card p-10 text-[var(--ink-soft)]">{t("empty")}</div>;
  }
  return <>{children}</>;
}

export function StatusBadge({ status }: { status: string }) {
  const { locale } = useI18n();
  const tone =
    status === "FULFILLED" || status === "PAID" || status === "ACTIVE"
      ? "badge-ok"
      : status === "CONFIRMED" || status === "PENDING"
        ? "badge-warn"
        : status === "CANCELLED"
          ? "badge-danger"
          : "badge-muted";
  return <span className={`badge ${tone}`}>{statusLabel(status, locale)}</span>;
}
