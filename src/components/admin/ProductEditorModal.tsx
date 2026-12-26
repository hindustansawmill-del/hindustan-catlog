"use client";

import { useState } from "react";
import { ArrowUp, Plus, Trash2, Upload, X } from "lucide-react";
import type {
  Category,
  MeasurementMode,
  OriginType,
  Product,
  Species,
  StockStatus,
} from "@/types/catalog";
import { createClient } from "@/lib/supabase/client";

interface ProductEditorModalProps {
  product: Partial<Product> | null;
  categories: Category[];
  speciesList: Species[];
  isDemoMode: boolean;
  onClose: () => void;
  onSave: (product: Product) => Promise<void>;
}

const APPLICATION_CHOICES = [
  "Doors & Windows",
  "Furniture & Cabinets",
  "Construction & Formwork",
  "Stairs & Interiors",
];

function slugify(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}

function splitCsv(val: string): string[] {
  return val
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export function ProductEditorModal({
  product,
  categories,
  speciesList,
  isDemoMode,
  onClose,
  onSave,
}: ProductEditorModalProps) {
  const isNew = !product?.id;
  const supabase = createClient();

  const [name, setName] = useState(product?.name || "");
  const [slug, setSlug] = useState(product?.slug || "");
  const [skuLotCode, setSkuLotCode] = useState(product?.sku_lot_code || "");
  const [categoryId, setCategoryId] = useState(
    product?.category_id || categories[0]?.id || ""
  );
  const [speciesId, setSpeciesId] = useState(
    product?.species_id ||
      speciesList.find((s) => s.name === product?.species_name)?.id ||
      speciesList[0]?.id ||
      ""
  );
  const [origin, setOrigin] = useState<OriginType>(product?.origin || "Local");
  const [grade, setGrade] = useState(product?.grade || "Grade A");
  const [stockStatus, setStockStatus] = useState<StockStatus>(
    product?.stock_status || "In Stock"
  );

  const [isLimitedArrival, setIsLimitedArrival] = useState(
    Boolean(product?.is_limited_arrival)
  );
  const [scarcityBadge, setScarcityBadge] = useState(
    product?.scarcity_badge || ""
  );
  const [limitedSortOrder, setLimitedSortOrder] = useState(
    product?.limited_sort_order ?? 1
  );

  const [isTrending, setIsTrending] = useState(Boolean(product?.is_trending));
  const [trendingSortOrder, setTrendingSortOrder] = useState(
    product?.trending_sort_order ?? 1
  );
  const [isPublished, setIsPublished] = useState(
    product?.is_published !== false
  );

  const [measurementMode, setMeasurementMode] = useState<MeasurementMode>(
    product?.measurement_mode || "sawn"
  );

  const cfg = product?.measurement_config || {};
  const [lengthsCsv, setLengthsCsv] = useState(
    (cfg.lengths_ft || [6, 7, 8, 9, 10, 12]).join(", ")
  );
  const [sectionsCsv, setSectionsCsv] = useState(
    (cfg.section_sizes || ['3" × 2"', '4" × 3"', '5" × 3"', '6" × 4"']).join(
      ", "
    )
  );
  const [gradesCsv, setGradesCsv] = useState(
    (cfg.grades || ["Grade A", "Commercial", "Rough Sawn", "Planed"]).join(", ")
  );
  const [girthCsv, setGirthCsv] = useState(
    (cfg.girth_classes || ['Above 24"', 'Above 36"', 'Above 48"']).join(", ")
  );
  const [lengthRangesCsv, setLengthRangesCsv] = useState(
    (cfg.length_ranges || ["8' – 12'", "12' – 16'", "Custom Length"]).join(", ")
  );
  const [unitOptionsCsv, setUnitOptionsCsv] = useState(
    (cfg.unit_options || ["No. of Logs", "Estimated CFT", "CBM"]).join(", ")
  );
  const [sheetSizesCsv, setSheetSizesCsv] = useState(
    (cfg.sheet_sizes || ["8 × 4 ft", "8 × 6 ft"]).join(", ")
  );
  const [variantsCsv, setVariantsCsv] = useState(
    (
      cfg.variants || [
        "12mm • 30 kg",
        "12mm • 34 kg",
        "18mm • 30 kg",
        "18mm • 34 kg",
      ]
    ).join(", ")
  );
  const [brandsCsv, setBrandsCsv] = useState(
    (cfg.brands || ["K-Board", "Hindustan Select"]).join(", ")
  );
  const [specPresetsCsv, setSpecPresetsCsv] = useState(
    (cfg.spec_presets || ["Standard Mill Specification"]).join(", ")
  );
  const [unitLabel, setUnitLabel] = useState(cfg.unit_label || "Units");
  const [allowCustom, setAllowCustom] = useState(cfg.allow_custom !== false);

  const [showIndicativePrice, setShowIndicativePrice] = useState(
    Boolean(product?.show_indicative_price)
  );
  const [indicativePriceText, setIndicativePriceText] = useState(
    product?.indicative_price_text || ""
  );

  const [applications, setApplications] = useState<string[]>(
    product?.applications || ["Doors & Windows"]
  );
  const [seasoningStatus, setSeasoningStatus] = useState(
    product?.seasoning_status || "Air-Seasoned (12–14% Moisture)"
  );
  const [moistureDurability, setMoistureDurability] = useState(
    product?.moisture_durability || "High Natural Termite & Weather Resistance"
  );
  const [description, setDescription] = useState(product?.description || "");
  const [images, setImages] = useState<string[]>(product?.images || []);
  const [newImageUrl, setNewImageUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  if (!product) return null;

  const toggleApplication = (app: string) => {
    setApplications((prev) =>
      prev.includes(app) ? prev.filter((a) => a !== app) : [...prev, app]
    );
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!supabase || isDemoMode) {
      setErrorMsg(
        "Image upload to Supabase Storage requires live Supabase keys in .env.local. You can paste any image URL below in demo mode."
      );
      return;
    }
    setUploading(true);
    setErrorMsg("");
    const ext = file.name.split(".").pop() || "jpg";
    const filePath = `products/${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 7)}.${ext}`;

    const { error } = await supabase.storage
      .from("catalog-images")
      .upload(filePath, file, { upsert: true });

    if (error) {
      if (error.message.toLowerCase().includes("bucket not found")) {
        setErrorMsg(
          "Storage bucket 'catalog-images' not found. Run supabase/schema.sql in your Supabase SQL Editor first (it creates all tables + the 'catalog-images' bucket), or paste an image URL below."
        );
      } else {
        setErrorMsg(`Upload failed: ${error.message}`);
      }
      setUploading(false);
      return;
    }

    const { data } = supabase.storage
      .from("catalog-images")
      .getPublicUrl(filePath);
    if (data?.publicUrl) {
      setImages((prev) => [...prev, data.publicUrl]);
    }
    setUploading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMsg("Product name is required.");
      return;
    }
    setSaving(true);
    setErrorMsg("");

    const matchedSpecies = speciesList.find((s) => s.id === speciesId);
    const finalSlug = slug.trim() || `${slugify(name)}-${Date.now().toString().slice(-4)}`;

    const measurement_config =
      measurementMode === "sawn"
        ? {
            lengths_ft: splitCsv(lengthsCsv)
              .map((n) => parseFloat(n))
              .filter((n) => !isNaN(n)),
            section_sizes: splitCsv(sectionsCsv),
            grades: splitCsv(gradesCsv),
            allow_custom: allowCustom,
          }
        : measurementMode === "round_log"
        ? {
            girth_classes: splitCsv(girthCsv),
            length_ranges: splitCsv(lengthRangesCsv),
            unit_options: splitCsv(unitOptionsCsv),
            allow_custom: allowCustom,
          }
        : measurementMode === "sheet"
        ? {
            sheet_sizes: splitCsv(sheetSizesCsv),
            variants: splitCsv(variantsCsv),
            brands: splitCsv(brandsCsv),
            allow_custom: allowCustom,
          }
        : {
            spec_presets: splitCsv(specPresetsCsv),
            unit_label: unitLabel.trim() || "Units",
            allow_custom: allowCustom,
          };

    const payload: Product = {
      id: product.id || `prod-${Date.now()}`,
      name: name.trim(),
      slug: finalSlug,
      sku_lot_code: skuLotCode.trim(),
      category_id: categoryId || null,
      species_id: speciesId || null,
      species_name: matchedSpecies?.name || product.species_name || "Teakwood",
      origin,
      grade: grade.trim(),
      stock_status: stockStatus,
      is_limited_arrival: isLimitedArrival,
      scarcity_badge: scarcityBadge.trim(),
      limited_sort_order: Number(limitedSortOrder) || 0,
      is_trending: isTrending,
      trending_sort_order: Number(trendingSortOrder) || 0,
      is_published: isPublished,
      measurement_mode: measurementMode,
      measurement_config,
      show_indicative_price: showIndicativePrice,
      indicative_price_text: indicativePriceText.trim(),
      applications,
      seasoning_status: seasoningStatus.trim(),
      moisture_durability: moistureDurability.trim(),
      description: description.trim(),
      images,
    };

    try {
      await onSave(payload);
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to save product."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-2 sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-[#C1BCAC] bg-[#E7EAE4] text-[#222222] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#C1BCAC] bg-[#222222] px-5 py-3.5 text-[#E7EAE4]">
          <h2 className="font-serif text-xl font-semibold">
            {isNew ? "Add New Timber / Wood Product" : `Edit: ${product.name}`}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#3a3832] p-1 text-[#E7EAE4]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6"
        >
          {/* Core Identity */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#494331] mb-1">
                Product Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (isNew) setSlug(slugify(e.target.value));
                }}
                className="w-full rounded-xl border border-[#C1BCAC] bg-white px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#494331] mb-1">
                SKU / Lot Code
              </label>
              <input
                type="text"
                value={skuLotCode}
                onChange={(e) => setSkuLotCode(e.target.value)}
                placeholder="e.g. LOT #T-402"
                className="w-full rounded-xl border border-[#C1BCAC] bg-white px-3 py-2 font-mono text-xs"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#494331] mb-1">
                Category
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full rounded-xl border border-[#C1BCAC] bg-white px-3 py-2 text-xs"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#494331] mb-1">
                Wood Species
              </label>
              <select
                value={speciesId}
                onChange={(e) => setSpeciesId(e.target.value)}
                className="w-full rounded-xl border border-[#C1BCAC] bg-white px-3 py-2 text-xs"
              >
                {speciesList.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#494331] mb-1">
                Origin
              </label>
              <select
                value={origin}
                onChange={(e) => setOrigin(e.target.value as OriginType)}
                className="w-full rounded-xl border border-[#C1BCAC] bg-white px-3 py-2 text-xs"
              >
                <option value="Imported">Imported</option>
                <option value="Local">Local</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#494331] mb-1">
                Stock Status
              </label>
              <select
                value={stockStatus}
                onChange={(e) => setStockStatus(e.target.value as StockStatus)}
                className="w-full rounded-xl border border-[#C1BCAC] bg-white px-3 py-2 text-xs"
              >
                <option value="In Stock">In Stock</option>
                <option value="Limited Lot">Limited Lot</option>
                <option value="Made to Order">Made to Order</option>
                <option value="Out of Stock">Out of Stock</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#494331] mb-1">
                Grade Label
              </label>
              <input
                type="text"
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                className="w-full rounded-xl border border-[#C1BCAC] bg-white px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#494331] mb-1">
                URL Slug
              </label>
              <input
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                className="w-full rounded-xl border border-[#C1BCAC] bg-white px-3 py-2 font-mono text-xs"
              />
            </div>
          </div>

          {/* Placement Toggles */}
          <div className="rounded-xl border border-[#C1BCAC] bg-[#DCE0D9]/60 p-4 space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-[#494331]">
              Homepage Placement &amp; Visibility
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <label className="flex items-center gap-2 text-xs font-semibold">
                <input
                  type="checkbox"
                  checked={isLimitedArrival}
                  onChange={(e) => setIsLimitedArrival(e.target.checked)}
                  className="h-4 w-4 accent-[#494331]"
                />
                Show in &quot;Limited Arrivals&quot;
              </label>
              <label className="flex items-center gap-2 text-xs font-semibold">
                <input
                  type="checkbox"
                  checked={isTrending}
                  onChange={(e) => setIsTrending(e.target.checked)}
                  className="h-4 w-4 accent-[#494331]"
                />
                Show in &quot;Trending Woods&quot;
              </label>
              <label className="flex items-center gap-2 text-xs font-semibold">
                <input
                  type="checkbox"
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                  className="h-4 w-4 accent-[#494331]"
                />
                Published / Active
              </label>
            </div>

            {isLimitedArrival && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 pt-1">
                <input
                  type="text"
                  value={scarcityBadge}
                  onChange={(e) => setScarcityBadge(e.target.value)}
                  placeholder='Scarcity badge e.g. "Only 14 Logs Remaining"'
                  className="rounded-xl border border-[#C1BCAC] bg-white px-3 py-1.5 text-xs"
                />
                <input
                  type="number"
                  value={limitedSortOrder}
                  onChange={(e) =>
                    setLimitedSortOrder(parseInt(e.target.value) || 0)
                  }
                  placeholder="Limited Arrivals Sort Order"
                  className="rounded-xl border border-[#C1BCAC] bg-white px-3 py-1.5 font-mono text-xs"
                />
              </div>
            )}

            {isTrending && (
              <div className="pt-1">
                <label className="text-[11px] text-[#494331] mr-2">
                  Trending Sort Priority:
                </label>
                <input
                  type="number"
                  value={trendingSortOrder}
                  onChange={(e) =>
                    setTrendingSortOrder(parseInt(e.target.value) || 0)
                  }
                  className="w-24 rounded-xl border border-[#C1BCAC] bg-white px-2.5 py-1 font-mono text-xs"
                />
              </div>
            )}
          </div>

          {/* Measurement Configurator Mode */}
          <div className="rounded-xl border border-[#C1BCAC] bg-[#DCE0D9]/60 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold uppercase tracking-wider text-[#494331]">
                Measurement Configurator Mode
              </div>
              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={allowCustom}
                  onChange={(e) => setAllowCustom(e.target.checked)}
                  className="h-4 w-4 accent-[#494331]"
                />
                Allow Custom Manual Sizes
              </label>
            </div>

            <select
              value={measurementMode}
              onChange={(e) =>
                setMeasurementMode(e.target.value as MeasurementMode)
              }
              className="w-full rounded-xl border border-[#C1BCAC] bg-white px-3 py-2 text-xs font-semibold"
            >
              <option value="sawn">
                Mode A: Sawn Sizes / Wooden Planks (CFT Calculator)
              </option>
              <option value="round_log">
                Mode B: Round Logs (Girth &amp; Length Range)
              </option>
              <option value="sheet">
                Mode C: Shuttering Plywood &amp; Readyboards (Sq.Ft Calculator)
              </option>
              <option value="standard">
                Mode D: Construction Materials &amp; Custom Mill Services
              </option>
            </select>

            {measurementMode === "sawn" && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#878472] mb-1">
                    Lengths ft (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={lengthsCsv}
                    onChange={(e) => setLengthsCsv(e.target.value)}
                    className="w-full rounded-xl border border-[#C1BCAC] bg-white px-2.5 py-1.5 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#878472] mb-1">
                    Section Sizes W×T (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={sectionsCsv}
                    onChange={(e) => setSectionsCsv(e.target.value)}
                    className="w-full rounded-xl border border-[#C1BCAC] bg-white px-2.5 py-1.5 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#878472] mb-1">
                    Grades / Finishes
                  </label>
                  <input
                    type="text"
                    value={gradesCsv}
                    onChange={(e) => setGradesCsv(e.target.value)}
                    className="w-full rounded-xl border border-[#C1BCAC] bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
              </div>
            )}

            {measurementMode === "round_log" && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#878472] mb-1">
                    Girth Classes
                  </label>
                  <input
                    type="text"
                    value={girthCsv}
                    onChange={(e) => setGirthCsv(e.target.value)}
                    className="w-full rounded-xl border border-[#C1BCAC] bg-white px-2.5 py-1.5 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#878472] mb-1">
                    Length Ranges
                  </label>
                  <input
                    type="text"
                    value={lengthRangesCsv}
                    onChange={(e) => setLengthRangesCsv(e.target.value)}
                    className="w-full rounded-xl border border-[#C1BCAC] bg-white px-2.5 py-1.5 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#878472] mb-1">
                    Unit Options
                  </label>
                  <input
                    type="text"
                    value={unitOptionsCsv}
                    onChange={(e) => setUnitOptionsCsv(e.target.value)}
                    className="w-full rounded-xl border border-[#C1BCAC] bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
              </div>
            )}

            {measurementMode === "sheet" && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#878472] mb-1">
                    Sheet Sizes
                  </label>
                  <input
                    type="text"
                    value={sheetSizesCsv}
                    onChange={(e) => setSheetSizesCsv(e.target.value)}
                    className="w-full rounded-xl border border-[#C1BCAC] bg-white px-2.5 py-1.5 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#878472] mb-1">
                    Thickness &amp; Weight Variants
                  </label>
                  <input
                    type="text"
                    value={variantsCsv}
                    onChange={(e) => setVariantsCsv(e.target.value)}
                    className="w-full rounded-xl border border-[#C1BCAC] bg-white px-2.5 py-1.5 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#878472] mb-1">
                    Brands
                  </label>
                  <input
                    type="text"
                    value={brandsCsv}
                    onChange={(e) => setBrandsCsv(e.target.value)}
                    className="w-full rounded-xl border border-[#C1BCAC] bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
              </div>
            )}

            {measurementMode === "standard" && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#878472] mb-1">
                    Spec Presets (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={specPresetsCsv}
                    onChange={(e) => setSpecPresetsCsv(e.target.value)}
                    className="w-full rounded-xl border border-[#C1BCAC] bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#878472] mb-1">
                    Unit Label (Pieces, Sets, Load)
                  </label>
                  <input
                    type="text"
                    value={unitLabel}
                    onChange={(e) => setUnitLabel(e.target.value)}
                    className="w-full rounded-xl border border-[#C1BCAC] bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Images Manager */}
          <div className="rounded-xl border border-[#C1BCAC] bg-[#DCE0D9]/60 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold uppercase tracking-wider text-[#494331]">
                Product Images (First image is primary)
              </div>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#222222] px-3 py-1.5 text-[11px] font-semibold text-[#E7EAE4] hover:bg-[#494331]">
                <Upload className="h-3.5 w-3.5 text-[#C1BCAC]" />
                <span>{uploading ? "Uploading..." : "Upload Image"}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>
            </div>

            <div className="flex gap-2">
              <input
                type="url"
                value={newImageUrl}
                onChange={(e) => setNewImageUrl(e.target.value)}
                placeholder="Or paste image URL (https://...)"
                className="flex-1 rounded-xl border border-[#C1BCAC] bg-white px-3 py-1.5 text-xs"
              />
              <button
                type="button"
                onClick={() => {
                  if (newImageUrl.trim()) {
                    setImages((prev) => [...prev, newImageUrl.trim()]);
                    setNewImageUrl("");
                  }
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-[#494331] px-3 py-1.5 text-xs font-semibold"
              >
                <Plus className="h-3.5 w-3.5" />
                Add URL
              </button>
            </div>

            {images.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {images.map((img, i) => (
                  <div
                    key={`${img}-${i}`}
                    className="relative rounded-xl border border-[#C1BCAC] bg-white p-1"
                  >
                    <img
                      src={img}
                      alt=""
                      className="h-20 w-full object-cover rounded-xl"
                    />
                    <div className="mt-1 flex items-center justify-between text-[10px]">
                      <span className="font-mono text-[#878472]">
                        {i === 0 ? "PRIMARY" : `#${i + 1}`}
                      </span>
                      <div className="flex gap-1">
                        {i > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              const next = [...images];
                              const [moved] = next.splice(i, 1);
                              next.unshift(moved);
                              setImages(next);
                            }}
                            title="Make Primary"
                            className="p-0.5 text-[#494331] hover:text-black"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setImages((prev) =>
                              prev.filter((_, idx) => idx !== i)
                            )
                          }
                          className="p-0.5 text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Indicative Price, Applications & Specs */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#494331] mb-1">
                Seasoning Status
              </label>
              <input
                type="text"
                value={seasoningStatus}
                onChange={(e) => setSeasoningStatus(e.target.value)}
                className="w-full rounded-xl border border-[#C1BCAC] bg-white px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#494331] mb-1">
                Moisture / Durability Summary
              </label>
              <input
                type="text"
                value={moistureDurability}
                onChange={(e) => setMoistureDurability(e.target.value)}
                className="w-full rounded-xl border border-[#C1BCAC] bg-white px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#494331] mb-1.5">
              Applications
            </label>
            <div className="flex flex-wrap gap-3">
              {APPLICATION_CHOICES.map((app) => (
                <label key={app} className="flex items-center gap-1.5 text-xs">
                  <input
                    type="checkbox"
                    checked={applications.includes(app)}
                    onChange={() => toggleApplication(app)}
                    className="h-4 w-4 accent-[#494331]"
                  />
                  {app}
                </label>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-2 text-xs font-semibold">
              <input
                type="checkbox"
                checked={showIndicativePrice}
                onChange={(e) => setShowIndicativePrice(e.target.checked)}
                className="h-4 w-4 accent-[#494331]"
              />
              Show Indicative Base Rate (optional)
            </label>
            {showIndicativePrice && (
              <input
                type="text"
                value={indicativePriceText}
                onChange={(e) => setIndicativePriceText(e.target.value)}
                placeholder="e.g. From ₹3,400 / CFT"
                className="rounded-xl border border-[#C1BCAC] bg-white px-3 py-1.5 font-mono text-xs"
              />
            )}
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#494331] mb-1">
              Description
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-[#C1BCAC] bg-white px-3 py-2 text-xs"
            />
          </div>

          {errorMsg && (
            <p className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
              {errorMsg}
            </p>
          )}

          <div className="flex justify-end gap-3 border-t border-[#C1BCAC] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#C1BCAC] px-4 py-2 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[#222222] px-5 py-2 text-xs font-bold uppercase tracking-wider text-[#E7EAE4] hover:bg-[#494331] disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save Product"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
