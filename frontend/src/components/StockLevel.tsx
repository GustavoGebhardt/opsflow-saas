import type { Product } from "@/lib/types";
import { useI18n } from "@/lib/i18n";
import { count } from "@/lib/format";
import { Meter } from "./Squares";

/** Twenty squares are the product's minimum. All filled means nothing to do. */
export function StockLevel({ product }: { product: Pick<Product, "stockQuantity" | "lowStockThreshold" | "lowStock"> }) {
  const { t, locale } = useI18n();
  return (
    <div className="flex items-center gap-3 max-sm:flex-col-reverse max-sm:items-end max-sm:gap-1.5">
      <Meter value={product.stockQuantity} limit={product.lowStockThreshold} alert={product.lowStock} className="w-full max-w-68 flex-1 max-sm:w-36 max-sm:flex-none" />
      <span className="min-w-19 text-right whitespace-nowrap">
        <strong className="font-semibold">{count(product.stockQuantity, locale)}</strong>
        <span className="text-soft" aria-hidden> / {count(product.lowStockThreshold, locale)}</span>
        <span className="sr-only">, {t("minimum")} {product.lowStockThreshold}</span>
      </span>
    </div>
  );
}
