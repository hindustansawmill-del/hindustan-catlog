"use client";

import { ArrowUpRight, Layers, Ruler, Sparkles } from "lucide-react";
import type { Product } from "@/types/catalog";

interface ProductCardProps {
  product: Product;
  variant?: "default" | "obsidian";
  onSelect: (product: Product) => void;
}

export function ProductCard({
  product,
  variant = "default",
  onSelect,
}: ProductCardProps) {
  const isDark = variant === "obsidian";
  const primaryImage =
    product.images?.[0] ||
    "https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=900&q=80";

  const quickSpecHint = (() => {
    const cfg = product.measurement_config || {};
    if (product.measurement_mode === "sawn") {
      const len = cfg.lengths_ft?.slice(0, 3).join("' / ") || "7' / 8' / 10'";
      const sec = cfg.section_sizes?.[0] || '4" × 3"';
      return `${sec} · ${len}'`;
    }
    if (product.measurement_mode === "round_log") {
      return cfg.girth_classes?.slice(0, 2).join(" · ") || 'Above 24" / 36"';
    }
    if (product.measurement_mode === "sheet") {
      const sz = cfg.sheet_sizes?.join(" & ") || "8×4 ft";
      const vr = cfg.variants?.[0]?.split("(")[0]?.trim() || "12mm • 30/34 kg";
      return `${sz} · ${vr}`;
    }
    return cfg.spec_presets?.[0] || "Custom Mill Specification";
  })();

  return (
    <article
      onClick={() => onSelect(product)}
      className={`group cursor-pointer rounded-2xl border p-2.5 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg flex flex-col overflow-hidden ${
        isDark
          ? "bg-[#2B2923] border-[#494331] hover:border-[#C1BCAC] text-[#DCE0D9]"
          : "bg-[#E7EAE4] border-[#C1BCAC] hover:border-[#494331] text-[#222222] shadow-xs"
      }`}
    >
      {/* Image */}
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-[#222222]">
        <img
          src={primaryImage}
          alt={product.name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#222222]/75 via-[#222222]/10 to-transparent" />

        {/* Top badges */}
        <div className="absolute top-3 left-3 right-3 flex items-start justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {product.is_limited_arrival && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#494331] border border-[#C1BCAC]/40 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#DCE0D9]">
                <Sparkles className="h-2.5 w-2.5 text-[#C1BCAC]" />
                LIMITED LOT
              </span>
            )}
            {product.is_trending && !product.is_limited_arrival && (
              <span className="inline-flex items-center rounded-full bg-[#494331] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#DCE0D9]">
                TRENDING
              </span>
            )}
            {product.scarcity_badge && (
              <span className="inline-flex items-center rounded-full bg-[#222222]/90 border border-[#C1BCAC]/40 px-2.5 py-0.5 text-[10px] font-medium text-[#C1BCAC]">
                {product.scarcity_badge}
              </span>
            )}
          </div>
          {product.sku_lot_code && (
            <span className="rounded-full bg-[#222222]/85 px-2.5 py-0.5 font-mono text-[10px] text-[#C1BCAC] tabular-nums">
              {product.sku_lot_code}
            </span>
          )}
        </div>

        {/* Bottom image overlay */}
        <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-[11px] text-[#DCE0D9]">
          <span className="font-medium tracking-wide uppercase">
            {product.species_name} · {product.origin}
          </span>
          <span className="rounded-full bg-[#222222]/70 px-2.5 py-0.5 text-[10px] text-[#DCE0D9]">
            {product.stock_status}
          </span>
        </div>
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col justify-between px-2.5 pt-3.5 pb-2">
        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span
              className={`text-[10px] font-semibold uppercase tracking-[0.16em] ${
                isDark ? "text-[#C1BCAC]" : "text-[#878472]"
              }`}
            >
              {product.grade}
            </span>
            {product.show_indicative_price && product.indicative_price_text ? (
              <span
                className={`font-mono text-xs font-semibold tabular-nums ${
                  isDark ? "text-[#DCE0D9]" : "text-[#494331]"
                }`}
              >
                {product.indicative_price_text}
              </span>
            ) : (
              <span
                className={`text-[10px] font-medium uppercase tracking-wider ${
                  isDark ? "text-[#C1BCAC]" : "text-[#878472]"
                }`}
              >
                Ask Quote
              </span>
            )}
          </div>

          <h3 className="font-serif text-xl font-semibold leading-snug tracking-tight">
            {product.name}
          </h3>

          <div
            className={`mt-2.5 flex items-center gap-1.5 font-mono text-xs tabular-nums ${
              isDark ? "text-[#C1BCAC]" : "text-[#494331]"
            }`}
          >
            {product.measurement_mode === "sheet" ? (
              <Layers className="h-3.5 w-3.5 shrink-0 opacity-75" />
            ) : (
              <Ruler className="h-3.5 w-3.5 shrink-0 opacity-75" />
            )}
            <span className="truncate">{quickSpecHint}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelect(product);
          }}
          className={`mt-4 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] transition-colors ${
            isDark
              ? "bg-[#C1BCAC] text-[#222222] hover:bg-[#DCE0D9]"
              : "bg-[#494331] text-[#DCE0D9] hover:bg-[#222222]"
          }`}
        >
          <span>Select Size &amp; Add to Cart</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </article>
  );
}
