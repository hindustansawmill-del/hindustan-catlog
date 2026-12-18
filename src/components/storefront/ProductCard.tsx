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
  const isObsidian = variant === "obsidian";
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
      className={`group cursor-pointer rounded-sm border transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md flex flex-col overflow-hidden ${
        isObsidian
          ? "bg-[#1A1A1A] border-[#2E2D28] hover:border-[#E09F5A]/70 text-[#EAECE7]"
          : "bg-[#EAECE7] border-[#C1BCAC] hover:border-[#494331] text-[#222222]"
      }`}
    >
      {/* Image */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#222222]">
        <img
          src={primaryImage}
          alt={product.name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/10 to-transparent" />

        {/* Top badges */}
        <div className="absolute top-3 left-3 right-3 flex items-start justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {product.is_limited_arrival && (
              <span className="inline-flex items-center gap-1 rounded-sm bg-[#E09F5A] px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.15em] text-[#171717]">
                <Sparkles className="h-2.5 w-2.5" />
                LIMITED LOT
              </span>
            )}
            {product.is_trending && !product.is_limited_arrival && (
              <span className="inline-flex items-center rounded-sm bg-[#B87333] px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.15em] text-[#EAECE7]">
                TRENDING
              </span>
            )}
            {product.scarcity_badge && (
              <span className="inline-flex items-center rounded-sm bg-[#171717]/90 border border-[#E09F5A]/40 px-2 py-0.5 text-[10px] font-medium text-[#E09F5A]">
                {product.scarcity_badge}
              </span>
            )}
          </div>
          {product.sku_lot_code && (
            <span className="rounded-sm bg-[#171717]/85 px-2 py-0.5 font-mono text-[10px] text-[#C1BCAC] tabular-nums">
              {product.sku_lot_code}
            </span>
          )}
        </div>

        {/* Bottom image overlay */}
        <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-[11px] text-[#EAECE7]">
          <span className="font-medium tracking-wide uppercase">
            {product.species_name} · {product.origin}
          </span>
          <span className="rounded-sm bg-black/55 px-1.5 py-0.5 text-[10px] text-[#EAECE7]">
            {product.stock_status}
          </span>
        </div>
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span
              className={`text-[10px] font-semibold uppercase tracking-[0.18em] ${
                isObsidian ? "text-[#E09F5A]" : "text-[#878472]"
              }`}
            >
              {product.grade}
            </span>
            {product.show_indicative_price && product.indicative_price_text ? (
              <span
                className={`font-mono text-xs font-semibold tabular-nums ${
                  isObsidian ? "text-[#EAECE7]" : "text-[#494331]"
                }`}
              >
                {product.indicative_price_text}
              </span>
            ) : (
              <span
                className={`text-[10px] font-medium uppercase tracking-wider ${
                  isObsidian ? "text-[#C1BCAC]" : "text-[#878472]"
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
              isObsidian ? "text-[#C1BCAC]" : "text-[#494331]"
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
          className={`mt-4 flex w-full items-center justify-center gap-2 rounded-sm px-3.5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] transition-colors ${
            isObsidian
              ? "bg-[#E09F5A] text-[#171717] hover:bg-[#eab173]"
              : "bg-[#171717] text-[#EAECE7] hover:bg-[#494331]"
          }`}
        >
          <span>Select Size &amp; Add to Cart</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </article>
  );
}
