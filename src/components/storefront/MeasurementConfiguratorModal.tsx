"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Check,
  Minus,
  Plus,
  Ruler,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  X,
} from "lucide-react";
import type { CartItem, Product } from "@/types/catalog";

interface MeasurementConfiguratorModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (item: CartItem) => void;
}

function parseSectionDimensions(section: string): { w: number; t: number } {
  const nums = section.match(/[\d.]+/g);
  if (nums && nums.length >= 2) {
    return { w: parseFloat(nums[0]) || 4, t: parseFloat(nums[1]) || 3 };
  }
  return { w: 4, t: 3 };
}

function parseSheetDimensions(size: string): { l: number; w: number } {
  const nums = size.match(/[\d.]+/g);
  if (nums && nums.length >= 2) {
    return { l: parseFloat(nums[0]) || 8, w: parseFloat(nums[1]) || 4 };
  }
  return { l: 8, w: 4 };
}

export function MeasurementConfiguratorModal({
  product,
  onClose,
  onAddToCart,
}: MeasurementConfiguratorModalProps) {
  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [quantity, setQuantity] = useState(10);
  const [cuttingNote, setCuttingNote] = useState("");

  // Mode A: sawn
  const [selectedLength, setSelectedLength] = useState<number>(8);
  const [isCustomLength, setIsCustomLength] = useState(false);
  const [customLengthFt, setCustomLengthFt] = useState<string>("8");
  const [selectedSection, setSelectedSection] = useState<string>('4" × 3"');
  const [isCustomSection, setIsCustomSection] = useState(false);
  const [customWidthIn, setCustomWidthIn] = useState<string>("4");
  const [customThickIn, setCustomThickIn] = useState<string>("3");
  const [selectedGrade, setSelectedGrade] = useState<string>("Grade A");

  // Mode B: round_log
  const [selectedGirth, setSelectedGirth] = useState<string>('Above 36"');
  const [customGirth, setCustomGirth] = useState<string>("");
  const [selectedLengthRange, setSelectedLengthRange] =
    useState<string>("8' – 12'");
  const [selectedLogUnit, setSelectedLogUnit] =
    useState<string>("No. of Logs");

  // Mode C: sheet
  const [selectedSheetSize, setSelectedSheetSize] =
    useState<string>("8 × 4 ft");
  const [isCustomSheet, setIsCustomSheet] = useState(false);
  const [customSheetL, setCustomSheetL] = useState<string>("8");
  const [customSheetW, setCustomSheetW] = useState<string>("4");
  const [selectedVariant, setSelectedVariant] = useState<string>(
    "12mm • 34 kg"
  );
  const [selectedBrand, setSelectedBrand] = useState<string>("K-Board");

  // Mode D: standard
  const [selectedStandardSpec, setSelectedStandardSpec] = useState<string>("");

  useEffect(() => {
    if (!product) return;
    setActiveImgIdx(0);
    setCuttingNote("");
    const cfg = product.measurement_config || {};

    if (product.measurement_mode === "sawn") {
      setQuantity(10);
      setSelectedLength(cfg.lengths_ft?.[1] ?? cfg.lengths_ft?.[0] ?? 8);
      setIsCustomLength(false);
      setSelectedSection(cfg.section_sizes?.[0] ?? '4" × 3"');
      setIsCustomSection(false);
      setSelectedGrade(cfg.grades?.[0] ?? product.grade ?? "Grade A");
    } else if (product.measurement_mode === "round_log") {
      setQuantity(2);
      setSelectedGirth(cfg.girth_classes?.[1] ?? cfg.girth_classes?.[0] ?? 'Above 36"');
      setCustomGirth("");
      setSelectedLengthRange(cfg.length_ranges?.[0] ?? "8' – 12'");
      setSelectedLogUnit(cfg.unit_options?.[0] ?? "No. of Logs");
    } else if (product.measurement_mode === "sheet") {
      setQuantity(20);
      setSelectedSheetSize(cfg.sheet_sizes?.[0] ?? "8 × 4 ft");
      setIsCustomSheet(false);
      setSelectedVariant(cfg.variants?.[0] ?? "12mm • 34 kg");
      setSelectedBrand(cfg.brands?.[0] ?? "K-Board");
    } else {
      setQuantity(1);
      setSelectedStandardSpec(
        cfg.spec_presets?.[0] ?? "Standard Mill Specification"
      );
    }
  }, [product]);

  // Live volume computations
  const effectiveLengthFt = useMemo(() => {
    if (isCustomLength) return Math.max(0.5, parseFloat(customLengthFt) || 0);
    return selectedLength;
  }, [isCustomLength, customLengthFt, selectedLength]);

  const effectiveSection = useMemo(() => {
    if (isCustomSection) {
      return {
        w: Math.max(0.25, parseFloat(customWidthIn) || 0),
        t: Math.max(0.25, parseFloat(customThickIn) || 0),
      };
    }
    return parseSectionDimensions(selectedSection);
  }, [isCustomSection, customWidthIn, customThickIn, selectedSection]);

  const estimatedCft = useMemo(() => {
    if (!product || product.measurement_mode !== "sawn") return 0;
    const raw =
      (effectiveLengthFt *
        effectiveSection.w *
        effectiveSection.t *
        quantity) /
      144;
    return Number(raw.toFixed(2));
  }, [product, effectiveLengthFt, effectiveSection, quantity]);

  const effectiveSheetDims = useMemo(() => {
    if (isCustomSheet) {
      return {
        l: Math.max(1, parseFloat(customSheetL) || 0),
        w: Math.max(1, parseFloat(customSheetW) || 0),
      };
    }
    return parseSheetDimensions(selectedSheetSize);
  }, [isCustomSheet, customSheetL, customSheetW, selectedSheetSize]);

  const estimatedSqft = useMemo(() => {
    if (!product || product.measurement_mode !== "sheet") return 0;
    return Number(
      (effectiveSheetDims.l * effectiveSheetDims.w * quantity).toFixed(0)
    );
  }, [product, effectiveSheetDims, quantity]);

  if (!product) return null;

  const images =
    product.images?.length > 0
      ? product.images
      : [
          "https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=1200&q=80",
        ];
  const cfg = product.measurement_config || {};

  const handleAdd = () => {
    let specSummary = "";
    let unitLabel = "pcs";
    let cft: number | undefined;
    let sqft: number | undefined;
    const details: CartItem["details"] = {};

    if (product.measurement_mode === "sawn") {
      const secLabel = isCustomSection
        ? `${effectiveSection.w}" × ${effectiveSection.t}"`
        : selectedSection;
      specSummary = `${effectiveLengthFt}' × ${secLabel} (${selectedGrade})`;
      unitLabel = "pcs";
      cft = estimatedCft;
      details.lengthFt = effectiveLengthFt;
      details.widthIn = effectiveSection.w;
      details.thicknessIn = effectiveSection.t;
      details.sectionLabel = secLabel;
    } else if (product.measurement_mode === "round_log") {
      const girthStr =
        selectedGirth === "Custom" && customGirth.trim()
          ? customGirth.trim()
          : selectedGirth;
      specSummary = `Girth ${girthStr} · Length ${selectedLengthRange}`;
      unitLabel = selectedLogUnit === "No. of Logs" ? "logs" : selectedLogUnit;
      details.girthClass = girthStr;
      details.lengthRange = selectedLengthRange;
      details.unitPreference = selectedLogUnit;
    } else if (product.measurement_mode === "sheet") {
      const sheetStr = isCustomSheet
        ? `${effectiveSheetDims.l} × ${effectiveSheetDims.w} ft`
        : selectedSheetSize;
      specSummary = `${sheetStr} · ${selectedVariant}${
        selectedBrand ? ` (${selectedBrand})` : ""
      }`;
      unitLabel = "sheets";
      sqft = estimatedSqft;
      details.sheetSize = sheetStr;
      details.variantLabel = selectedVariant;
      details.brand = selectedBrand;
    } else {
      specSummary = selectedStandardSpec || "Standard Specification";
      unitLabel = cfg.unit_label || "units";
      details.standardSpec = specSummary;
    }

    const item: CartItem = {
      cartItemId: `${product.id}-${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 6)}`,
      productId: product.id,
      productName: product.name,
      speciesName: product.species_name,
      origin: product.origin,
      grade:
        product.measurement_mode === "sawn" ? selectedGrade : product.grade,
      skuLotCode: product.sku_lot_code,
      thumbnail: images[0],
      measurementMode: product.measurement_mode,
      specSummary,
      quantity,
      unitLabel,
      estimatedCft: cft,
      estimatedSqft: sqft,
      cuttingNote: cuttingNote.trim() || undefined,
      details,
    };

    onAddToCart(item);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-t-3xl sm:rounded-2xl border border-[#C1BCAC] bg-[#E7EAE4] text-[#222222] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="flex items-center justify-between border-b border-[#C1BCAC] bg-[#DCE0D9] px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5 min-w-0">
            {product.is_limited_arrival && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#C1BCAC] px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.15em] text-[#222222]">
                <Sparkles className="h-2.5 w-2.5" />
                Limited Lot
              </span>
            )}
            <span className="truncate font-mono text-xs text-[#494331] tabular-nums">
              {product.sku_lot_code || product.species_name}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-xl border border-[#C1BCAC] bg-[#E7EAE4] p-1.5 text-[#222222] hover:bg-[#222222] hover:text-[#E7EAE4] transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left: Gallery & Specs */}
            <div className="lg:col-span-5 space-y-4">
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-[#C1BCAC] bg-[#222222]">
                <img
                  src={images[activeImgIdx] || images[0]}
                  alt={product.name}
                  className="h-full w-full object-cover"
                />
                {product.scarcity_badge && (
                  <span className="absolute bottom-3 left-3 rounded-xl bg-[#222222]/90 border border-[#C1BCAC]/50 px-2.5 py-1 text-[11px] font-medium text-[#C1BCAC]">
                    {product.scarcity_badge}
                  </span>
                )}
              </div>

              {images.length > 1 && (
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {images.map((img, i) => (
                    <button
                      key={`${img}-${i}`}
                      type="button"
                      onClick={() => setActiveImgIdx(i)}
                      className={`relative h-16 w-20 shrink-0 overflow-hidden rounded-xl border transition-all ${
                        i === activeImgIdx
                          ? "border-[#494331] ring-2 ring-[#494331]"
                          : "border-[#C1BCAC] opacity-70 hover:opacity-100"
                      }`}
                    >
                      <img
                        src={img}
                        alt={`${product.name} view ${i + 1}`}
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}

              {/* Specifications Table */}
              <div className="rounded-xl border border-[#C1BCAC] bg-[#DCE0D9]/60 p-3.5 text-xs space-y-2">
                <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#494331]">
                  Timber Specifications
                </div>
                <dl className="divide-y divide-[#C1BCAC]/70">
                  <div className="flex justify-between py-1.5 gap-2">
                    <dt className="text-[#878472]">Species</dt>
                    <dd className="font-medium text-right">
                      {product.species_name}
                    </dd>
                  </div>
                  <div className="flex justify-between py-1.5 gap-2">
                    <dt className="text-[#878472]">Origin</dt>
                    <dd className="font-medium text-right">{product.origin}</dd>
                  </div>
                  <div className="flex justify-between py-1.5 gap-2">
                    <dt className="text-[#878472]">Seasoning</dt>
                    <dd className="font-medium text-right">
                      {product.seasoning_status}
                    </dd>
                  </div>
                  <div className="flex justify-between py-1.5 gap-2">
                    <dt className="text-[#878472]">Durability</dt>
                    <dd className="font-medium text-right max-w-[65%]">
                      {product.moisture_durability}
                    </dd>
                  </div>
                </dl>
                {product.applications?.length > 0 && (
                  <div className="pt-1.5 flex flex-wrap gap-1.5">
                    {product.applications.map((app) => (
                      <span
                        key={app}
                        className="rounded-xl border border-[#C1BCAC] bg-[#E7EAE4] px-2 py-0.5 text-[10px] font-medium text-[#494331]"
                      >
                        {app}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Right: Configurator */}
            <div className="lg:col-span-7 flex flex-col justify-between space-y-5">
              <div className="space-y-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#878472]">
                    <span>{product.species_name}</span>
                    <span>•</span>
                    <span>{product.origin}</span>
                    <span>•</span>
                    <span className="text-[#494331]">{product.stock_status}</span>
                  </div>
                  <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-semibold text-[#222222]">
                    {product.name}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#494331]">
                    {product.description}
                  </p>

                  {/* Pricing Policy Badge */}
                  <div className="mt-3 inline-flex items-center gap-2 rounded-xl border border-[#C1BCAC] bg-[#DCE0D9] px-3 py-1.5 text-xs font-medium text-[#222222]">
                    <ShieldCheck className="h-4 w-4 text-[#494331]" />
                    {product.show_indicative_price &&
                    product.indicative_price_text ? (
                      <span>
                        Indicative Rate:{" "}
                        <strong className="font-mono">
                          {product.indicative_price_text}
                        </strong>{" "}
                        · Final Quote on WhatsApp
                      </span>
                    ) : (
                      <span>
                        Price on Request — Ask Quote directly on WhatsApp
                      </span>
                    )}
                  </div>
                </div>

                {/* MODE A: SAWN */}
                {product.measurement_mode === "sawn" && (
                  <div className="space-y-4 rounded-xl border border-[#C1BCAC] bg-[#DCE0D9]/50 p-4">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-[#494331]">
                      <Ruler className="h-4 w-4" />
                      <span>Configure Sawn Plank Dimensions</span>
                    </div>

                    {/* Length */}
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-[#494331] mb-2">
                        1. Length (Feet)
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {(cfg.lengths_ft || [6, 7, 8, 9, 10, 12]).map((len) => (
                          <button
                            key={len}
                            type="button"
                            onClick={() => {
                              setSelectedLength(len);
                              setIsCustomLength(false);
                            }}
                            className={`rounded-xl border px-3 py-1.5 font-mono text-xs tabular-nums transition-colors ${
                              !isCustomLength && selectedLength === len
                                ? "border-[#222222] bg-[#222222] text-[#E7EAE4]"
                                : "border-[#C1BCAC] bg-[#E7EAE4] text-[#222222] hover:border-[#494331]"
                            }`}
                          >
                            {len}&apos;
                          </button>
                        ))}
                        {cfg.allow_custom !== false && (
                          <button
                            type="button"
                            onClick={() => setIsCustomLength(true)}
                            className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
                              isCustomLength
                                ? "border-[#222222] bg-[#222222] text-[#E7EAE4]"
                                : "border-[#C1BCAC] bg-[#E7EAE4] text-[#222222] hover:border-[#494331]"
                            }`}
                          >
                            Custom ft
                          </button>
                        )}
                      </div>
                      {isCustomLength && (
                        <div className="mt-2 flex items-center gap-2">
                          <input
                            type="number"
                            step="0.5"
                            min="1"
                            value={customLengthFt}
                            onChange={(e) => setCustomLengthFt(e.target.value)}
                            className="w-28 rounded-xl border border-[#C1BCAC] bg-[#E7EAE4] px-2.5 py-1.5 font-mono text-xs"
                            placeholder="e.g. 7.5"
                          />
                          <span className="text-xs text-[#878472]">ft</span>
                        </div>
                      )}
                    </div>

                    {/* Section Size */}
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-[#494331] mb-2">
                        2. Section Size (Width × Thickness in Inches)
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {(
                          cfg.section_sizes || [
                            '3" × 2"',
                            '4" × 3"',
                            '5" × 3"',
                            '6" × 4"',
                          ]
                        ).map((sec) => (
                          <button
                            key={sec}
                            type="button"
                            onClick={() => {
                              setSelectedSection(sec);
                              setIsCustomSection(false);
                            }}
                            className={`rounded-xl border px-3 py-1.5 font-mono text-xs tabular-nums transition-colors ${
                              !isCustomSection && selectedSection === sec
                                ? "border-[#222222] bg-[#222222] text-[#E7EAE4]"
                                : "border-[#C1BCAC] bg-[#E7EAE4] text-[#222222] hover:border-[#494331]"
                            }`}
                          >
                            {sec}
                          </button>
                        ))}
                        {cfg.allow_custom !== false && (
                          <button
                            type="button"
                            onClick={() => setIsCustomSection(true)}
                            className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
                              isCustomSection
                                ? "border-[#222222] bg-[#222222] text-[#E7EAE4]"
                                : "border-[#C1BCAC] bg-[#E7EAE4] text-[#222222] hover:border-[#494331]"
                            }`}
                          >
                            Custom W × T
                          </button>
                        )}
                      </div>
                      {isCustomSection && (
                        <div className="mt-2 flex items-center gap-2">
                          <input
                            type="number"
                            step="0.25"
                            min="0.5"
                            value={customWidthIn}
                            onChange={(e) => setCustomWidthIn(e.target.value)}
                            className="w-20 rounded-xl border border-[#C1BCAC] bg-[#E7EAE4] px-2.5 py-1.5 font-mono text-xs"
                            placeholder="W"
                          />
                          <span className="text-xs text-[#878472]">×</span>
                          <input
                            type="number"
                            step="0.25"
                            min="0.5"
                            value={customThickIn}
                            onChange={(e) => setCustomThickIn(e.target.value)}
                            className="w-20 rounded-xl border border-[#C1BCAC] bg-[#E7EAE4] px-2.5 py-1.5 font-mono text-xs"
                            placeholder="T"
                          />
                          <span className="text-xs text-[#878472]">inches</span>
                        </div>
                      )}
                    </div>

                    {/* Grade / Finish */}
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-[#494331] mb-2">
                        3. Grade / Finish
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {(
                          cfg.grades || [
                            "Grade A",
                            "Commercial",
                            "Rough Sawn",
                            "Planed",
                          ]
                        ).map((gr) => (
                          <button
                            key={gr}
                            type="button"
                            onClick={() => setSelectedGrade(gr)}
                            className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
                              selectedGrade === gr
                                ? "border-[#494331] bg-[#494331] text-[#E7EAE4]"
                                : "border-[#C1BCAC] bg-[#E7EAE4] text-[#222222] hover:border-[#494331]"
                            }`}
                          >
                            {gr}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Live CFT Estimator */}
                    <div className="flex items-center justify-between rounded-xl border border-[#494331]/40 bg-[#222222] px-3.5 py-2.5 text-[#E7EAE4]">
                      <div>
                        <div className="text-[10px] uppercase tracking-[0.16em] text-[#C1BCAC]">
                          Estimated Timber Volume
                        </div>
                        <div className="text-[11px] text-[#878472]">
                          ({effectiveLengthFt}&apos; × {effectiveSection.w}&quot; ×{" "}
                          {effectiveSection.t}&quot; × {quantity} pcs) ÷ 144
                        </div>
                      </div>
                      <div className="font-mono text-lg font-bold text-[#C1BCAC] tabular-nums">
                        {estimatedCft.toFixed(2)} CFT
                      </div>
                    </div>
                  </div>
                )}

                {/* MODE B: ROUND LOG */}
                {product.measurement_mode === "round_log" && (
                  <div className="space-y-4 rounded-xl border border-[#C1BCAC] bg-[#DCE0D9]/50 p-4">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-[#494331]">
                      <Ruler className="h-4 w-4" />
                      <span>Configure Round Log Specs</span>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-[#494331] mb-2">
                        1. Girth Class
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {(
                          cfg.girth_classes || [
                            'Above 24"',
                            'Above 36"',
                            'Above 48"',
                          ]
                        ).map((g) => (
                          <button
                            key={g}
                            type="button"
                            onClick={() => setSelectedGirth(g)}
                            className={`rounded-xl border px-3 py-1.5 font-mono text-xs tabular-nums transition-colors ${
                              selectedGirth === g
                                ? "border-[#222222] bg-[#222222] text-[#E7EAE4]"
                                : "border-[#C1BCAC] bg-[#E7EAE4] text-[#222222]"
                            }`}
                          >
                            {g}
                          </button>
                        ))}
                        {cfg.allow_custom !== false && (
                          <button
                            type="button"
                            onClick={() => setSelectedGirth("Custom")}
                            className={`rounded-xl border px-3 py-1.5 text-xs font-medium ${
                              selectedGirth === "Custom"
                                ? "border-[#222222] bg-[#222222] text-[#E7EAE4]"
                                : "border-[#C1BCAC] bg-[#E7EAE4]"
                            }`}
                          >
                            Custom Girth
                          </button>
                        )}
                      </div>
                      {selectedGirth === "Custom" && (
                        <input
                          type="text"
                          value={customGirth}
                          onChange={(e) => setCustomGirth(e.target.value)}
                          placeholder='e.g. 42" – 54" mid-girth'
                          className="mt-2 w-full rounded-xl border border-[#C1BCAC] bg-[#E7EAE4] px-3 py-1.5 font-mono text-xs"
                        />
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-[#494331] mb-2">
                        2. Length Range
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {(
                          cfg.length_ranges || [
                            "8' – 12'",
                            "12' – 16'",
                            "Custom Length",
                          ]
                        ).map((lr) => (
                          <button
                            key={lr}
                            type="button"
                            onClick={() => setSelectedLengthRange(lr)}
                            className={`rounded-xl border px-3 py-1.5 font-mono text-xs ${
                              selectedLengthRange === lr
                                ? "border-[#222222] bg-[#222222] text-[#E7EAE4]"
                                : "border-[#C1BCAC] bg-[#E7EAE4]"
                            }`}
                          >
                            {lr}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-[#494331] mb-2">
                        3. Unit Preference
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {(
                          cfg.unit_options || [
                            "No. of Logs",
                            "Estimated CFT",
                            "CBM",
                          ]
                        ).map((u) => (
                          <button
                            key={u}
                            type="button"
                            onClick={() => setSelectedLogUnit(u)}
                            className={`rounded-xl border px-3 py-1.5 text-xs font-medium ${
                              selectedLogUnit === u
                                ? "border-[#494331] bg-[#494331] text-[#E7EAE4]"
                                : "border-[#C1BCAC] bg-[#E7EAE4]"
                            }`}
                          >
                            {u}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* MODE C: SHEET (PLYWOOD & READYBOARDS) */}
                {product.measurement_mode === "sheet" && (
                  <div className="space-y-4 rounded-xl border border-[#C1BCAC] bg-[#DCE0D9]/50 p-4">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-[#494331]">
                      <Ruler className="h-4 w-4" />
                      <span>Configure Sheet &amp; Weight Variant</span>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-[#494331] mb-2">
                        1. Sheet Size
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {(cfg.sheet_sizes || ["8 × 4 ft", "8 × 6 ft"]).map(
                          (sz) => (
                            <button
                              key={sz}
                              type="button"
                              onClick={() => {
                                setSelectedSheetSize(sz);
                                setIsCustomSheet(false);
                              }}
                              className={`rounded-xl border px-3 py-1.5 font-mono text-xs tabular-nums ${
                                !isCustomSheet && selectedSheetSize === sz
                                  ? "border-[#222222] bg-[#222222] text-[#E7EAE4]"
                                  : "border-[#C1BCAC] bg-[#E7EAE4]"
                              }`}
                            >
                              {sz}
                            </button>
                          )
                        )}
                        {cfg.allow_custom && (
                          <button
                            type="button"
                            onClick={() => setIsCustomSheet(true)}
                            className={`rounded-xl border px-3 py-1.5 text-xs font-medium ${
                              isCustomSheet
                                ? "border-[#222222] bg-[#222222] text-[#E7EAE4]"
                                : "border-[#C1BCAC] bg-[#E7EAE4]"
                            }`}
                          >
                            Custom Size
                          </button>
                        )}
                      </div>
                      {isCustomSheet && (
                        <div className="mt-2 flex items-center gap-2">
                          <input
                            type="number"
                            value={customSheetL}
                            onChange={(e) => setCustomSheetL(e.target.value)}
                            className="w-20 rounded-xl border border-[#C1BCAC] bg-[#E7EAE4] px-2.5 py-1.5 font-mono text-xs"
                          />
                          <span className="text-xs">×</span>
                          <input
                            type="number"
                            value={customSheetW}
                            onChange={(e) => setCustomSheetW(e.target.value)}
                            className="w-20 rounded-xl border border-[#C1BCAC] bg-[#E7EAE4] px-2.5 py-1.5 font-mono text-xs"
                          />
                          <span className="text-xs text-[#878472]">ft</span>
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-[#494331] mb-2">
                        2. Thickness &amp; Weight Grade
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {(
                          cfg.variants || [
                            "12mm • 30 kg",
                            "12mm • 34 kg",
                            "18mm • 34 kg",
                          ]
                        ).map((vr) => (
                          <button
                            key={vr}
                            type="button"
                            onClick={() => setSelectedVariant(vr)}
                            className={`rounded-xl border px-3 py-1.5 font-mono text-xs ${
                              selectedVariant === vr
                                ? "border-[#222222] bg-[#222222] text-[#E7EAE4]"
                                : "border-[#C1BCAC] bg-[#E7EAE4]"
                            }`}
                          >
                            {vr}
                          </button>
                        ))}
                      </div>
                    </div>

                    {cfg.brands && cfg.brands.length > 0 && (
                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-[#494331] mb-2">
                          3. Brand
                        </label>
                        <div className="flex flex-wrap gap-2">
                          {cfg.brands.map((br) => (
                            <button
                              key={br}
                              type="button"
                              onClick={() => setSelectedBrand(br)}
                              className={`rounded-xl border px-3 py-1.5 text-xs font-medium ${
                                selectedBrand === br
                                  ? "border-[#494331] bg-[#494331] text-[#E7EAE4]"
                                  : "border-[#C1BCAC] bg-[#E7EAE4]"
                              }`}
                            >
                              {br}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="flex items-center justify-between rounded-xl border border-[#494331]/40 bg-[#222222] px-3.5 py-2.5 text-[#E7EAE4]">
                      <div>
                        <div className="text-[10px] uppercase tracking-[0.16em] text-[#C1BCAC]">
                          Total Sheet Coverage
                        </div>
                        <div className="text-[11px] text-[#878472]">
                          {effectiveSheetDims.l}×{effectiveSheetDims.w} ft ×{" "}
                          {quantity} sheets
                        </div>
                      </div>
                      <div className="font-mono text-lg font-bold text-[#C1BCAC] tabular-nums">
                        {estimatedSqft} Sq.Ft
                      </div>
                    </div>
                  </div>
                )}

                {/* MODE D: STANDARD */}
                {product.measurement_mode === "standard" && (
                  <div className="space-y-3 rounded-xl border border-[#C1BCAC] bg-[#DCE0D9]/50 p-4">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#494331]">
                      Select Specification
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {(
                        cfg.spec_presets || ["Standard Mill Specification"]
                      ).map((sp) => (
                        <button
                          key={sp}
                          type="button"
                          onClick={() => setSelectedStandardSpec(sp)}
                          className={`rounded-xl border px-3 py-1.5 text-xs font-medium ${
                            selectedStandardSpec === sp
                              ? "border-[#222222] bg-[#222222] text-[#E7EAE4]"
                              : "border-[#C1BCAC] bg-[#E7EAE4]"
                          }`}
                        >
                          {sp}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Quantity & Cutting Note */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                  <div className="sm:col-span-5">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#494331] mb-1.5">
                      Quantity (
                      {product.measurement_mode === "sheet"
                        ? "Sheets"
                        : product.measurement_mode === "round_log"
                        ? selectedLogUnit
                        : product.measurement_mode === "standard"
                        ? cfg.unit_label || "Units"
                        : "Pieces / Nos"}
                      )
                    </label>
                    <div className="flex items-center rounded-xl border border-[#C1BCAC] bg-[#E7EAE4]">
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        className="px-3 py-2.5 text-[#222222] hover:bg-[#DCE0D9]"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <input
                        type="number"
                        min={1}
                        value={quantity}
                        onChange={(e) =>
                          setQuantity(Math.max(1, parseInt(e.target.value) || 1))
                        }
                        className="w-full bg-transparent text-center font-mono text-sm font-semibold tabular-nums focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => q + 1)}
                        className="px-3 py-2.5 text-[#222222] hover:bg-[#DCE0D9]"
                        aria-label="Increase quantity"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="sm:col-span-7">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#494331] mb-1.5">
                      Custom Size List / Cutting Note (Optional)
                    </label>
                    <input
                      type="text"
                      value={cuttingNote}
                      onChange={(e) => setCuttingNote(e.target.value)}
                      placeholder='e.g. "Need 12 pcs cut to 7&apos;6&quot;, planed finish"'
                      className="w-full rounded-xl border border-[#C1BCAC] bg-[#E7EAE4] px-3 py-2.5 text-xs text-[#222222] placeholder:text-[#878472] focus:border-[#494331] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Sticky Add Button */}
              <div className="pt-2 border-t border-[#C1BCAC]">
                <button
                  type="button"
                  onClick={handleAdd}
                  className="flex w-full items-center justify-center gap-2.5 rounded-xl bg-[#222222] px-5 py-3.5 text-xs font-bold uppercase tracking-[0.16em] text-[#E7EAE4] hover:bg-[#494331] transition-colors"
                >
                  <ShoppingBag className="h-4 w-4 text-[#C1BCAC]" />
                  <span>Add to Enquiry Cart</span>
                  <Check className="h-4 w-4 opacity-70" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
