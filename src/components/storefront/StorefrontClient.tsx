"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  CheckCircle2,
  Lock,
  MapPin,
  MessageCircle,
  Phone,
  RotateCcw,
  Search,
  ShoppingBag,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import type {
  CartItem,
  CatalogBundle,
  Product,
} from "@/types/catalog";
import { LogoMark } from "./LogoMark";
import { ProductCard } from "./ProductCard";
import { MeasurementConfiguratorModal } from "./MeasurementConfiguratorModal";
import { EnquiryCartDrawer } from "./EnquiryCartDrawer";
import { computeCartTotals } from "@/lib/whatsapp";

const CART_STORAGE_KEY = "hsm_enquiry_cart_v1";

const APPLICATION_OPTIONS = [
  "All",
  "Doors & Windows",
  "Furniture & Cabinets",
  "Construction & Formwork",
  "Stairs & Interiors",
];

export function StorefrontClient({ bundle }: { bundle: CatalogBundle }) {
  const { settings, sections, categories, species, products } = bundle;

  // Cart State (persisted in localStorage)
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartHydrated, setCartHydrated] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Catalog Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedSpecies, setSelectedSpecies] = useState<string>("all");
  const [selectedApplication, setSelectedApplication] = useState<string>("All");
  const [selectedOrigin, setSelectedOrigin] = useState<string>("All");

  useEffect(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setCart(parsed);
      }
    } catch {
      // ignore corrupted storage
    } finally {
      setCartHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!cartHydrated) return;
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore quota errors
    }
  }, [cart, cartHydrated]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  const handleAddToCart = (item: CartItem) => {
    setCart((prev) => [...prev, item]);
    showToast(`Added ${item.productName} to Enquiry Cart`);
  };

  const handleUpdateQty = (cartItemId: string, delta: number) => {
    setCart((prev) =>
      prev.map((item) => {
        if (item.cartItemId !== cartItemId) return item;
        const nextQty = Math.max(1, item.quantity + delta);
        const ratio = nextQty / item.quantity;
        return {
          ...item,
          quantity: nextQty,
          estimatedCft: item.estimatedCft
            ? Number((item.estimatedCft * ratio).toFixed(2))
            : undefined,
          estimatedSqft: item.estimatedSqft
            ? Number((item.estimatedSqft * ratio).toFixed(0))
            : undefined,
        };
      })
    );
  };

  const handleRemoveItem = (cartItemId: string) => {
    setCart((prev) => prev.filter((item) => item.cartItemId !== cartItemId));
  };

  const handleClearCart = () => setCart([]);

  // Section configs
  const limitedSection = sections.find((s) => s.id === "limited_arrivals");
  const trendingSection = sections.find((s) => s.id === "trending_woods");
  const allWoodsSection = sections.find((s) => s.id === "all_woods");

  const limitedProducts = useMemo(() => {
    return products
      .filter((p) => p.is_limited_arrival)
      .sort((a, b) => a.limited_sort_order - b.limited_sort_order)
      .slice(0, limitedSection?.max_items ?? 4);
  }, [products, limitedSection]);

  const trendingProducts = useMemo(() => {
    return products
      .filter((p) => p.is_trending)
      .sort((a, b) => a.trending_sort_order - b.trending_sort_order)
      .slice(0, trendingSection?.max_items ?? 6);
  }, [products, trendingSection]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (selectedCategory !== "all" && p.category_id !== selectedCategory) {
        return false;
      }
      if (selectedSpecies !== "all" && p.species_name !== selectedSpecies) {
        return false;
      }
      if (
        selectedApplication !== "All" &&
        !(p.applications || []).includes(selectedApplication)
      ) {
        return false;
      }
      if (selectedOrigin !== "All" && p.origin !== selectedOrigin) {
        return false;
      }
      if (q) {
        const haystack = [
          p.name,
          p.species_name,
          p.sku_lot_code,
          p.grade,
          p.origin,
          p.description,
          ...(p.applications || []),
          JSON.stringify(p.measurement_config || {}),
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [
    products,
    searchQuery,
    selectedCategory,
    selectedSpecies,
    selectedApplication,
    selectedOrigin,
  ]);

  const resetFilters = () => {
    setSearchQuery("");
    setSelectedCategory("all");
    setSelectedSpecies("all");
    setSelectedApplication("All");
    setSelectedOrigin("All");
  };

  const cartTotals = computeCartTotals(cart);

  return (
    <div className="min-h-screen flex flex-col bg-[#DCE0D9] text-[#222222]">
      {/* 1. Optional Announcement Bar */}
      {settings.announcement_enabled && settings.announcement_text && (
        <div className="bg-[#171717] border-b border-[#2E2D28] px-4 py-2 text-center text-[11px] sm:text-xs font-medium tracking-wide text-[#EAECE7]">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#E09F5A] mr-2 align-middle" />
          <span>{settings.announcement_text}</span>
        </div>
      )}

      {/* 2. Sticky Top Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-[#C1BCAC] bg-[#EAECE7]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          {/* Left: Logo + HINDUSTAN */}
          <a href="#" className="flex items-center gap-3 min-w-0">
            <LogoMark
              src={settings.logo_url}
              className="h-10 w-10 sm:h-11 sm:w-11 shrink-0 rounded-sm object-contain"
            />
            <div className="min-w-0">
              <div className="font-serif text-lg sm:text-xl font-bold tracking-[0.08em] text-[#171717] leading-none">
                HINDUSTAN
              </div>
              <div className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#878472]">
                EST. 1971 · MYSURU
              </div>
            </div>
          </a>

          {/* Center Links */}
          <nav className="hidden md:flex items-center gap-6 text-xs font-semibold uppercase tracking-[0.14em] text-[#494331]">
            <a
              href="#limited-arrivals"
              className="hover:text-[#171717] transition-colors flex items-center gap-1.5"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#E09F5A]" />
              Limited Arrivals
            </a>
            <a
              href="#trending-woods"
              className="hover:text-[#171717] transition-colors"
            >
              Trending
            </a>
            <a
              href="#all-woods"
              className="hover:text-[#171717] transition-colors"
            >
              All Woods
            </a>
            <Link
              href="/admin"
              className="inline-flex items-center gap-1 text-[#878472] hover:text-[#171717] transition-colors"
            >
              <Lock className="h-3 w-3" />
              Admin
            </Link>
          </nav>

          {/* Right: Live Search + Enquiry Cart */}
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="relative hidden sm:block">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#878472]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  const el = document.getElementById("all-woods");
                  if (e.target.value && el) {
                    el.scrollIntoView({ behavior: "smooth", block: "start" });
                  }
                }}
                placeholder="Search timber, ply..."
                className="w-40 lg:w-52 rounded-sm border border-[#C1BCAC] bg-[#DCE0D9]/70 py-1.5 pl-8 pr-3 text-xs text-[#222222] placeholder:text-[#878472] focus:border-[#494331] focus:outline-none"
              />
            </div>

            <Link
              href="/admin"
              className="md:hidden rounded-sm border border-[#C1BCAC] bg-[#DCE0D9] p-2 text-[#494331]"
              aria-label="Admin CMS"
            >
              <Lock className="h-4 w-4" />
            </Link>

            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="relative inline-flex items-center gap-2 rounded-sm bg-[#171717] px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#EAECE7] hover:bg-[#494331] transition-colors"
            >
              <ShoppingBag className="h-4 w-4 text-[#E09F5A]" />
              <span className="hidden sm:inline">Enquiry Cart</span>
              <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-sm bg-[#E09F5A] px-1.5 font-mono text-[11px] font-bold text-[#171717] tabular-nums">
                {cart.length}
              </span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* 3. Hero Section */}
        <section className="relative overflow-hidden border-b border-[#C1BCAC] bg-[#EAECE7]">
          <div className="mx-auto grid max-w-7xl grid-cols-1 lg:grid-cols-12">
            {/* Left Editorial Copy */}
            <div className="flex flex-col justify-center px-4 py-10 sm:px-6 sm:py-14 lg:col-span-7 lg:py-20">
              <div className="inline-flex items-center gap-3">
                <LogoMark
                  src={settings.logo_url}
                  className="h-8 w-8 rounded-sm object-contain"
                />
                <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#494331]">
                  {settings.hero_eyebrow}
                </span>
              </div>

              <h1 className="mt-5 font-serif text-4xl font-semibold leading-[1.08] tracking-tight text-[#171717] sm:text-5xl lg:text-6xl">
                {settings.hero_headline}
              </h1>

              <p className="mt-4 max-w-xl text-sm sm:text-base leading-relaxed text-[#494331]">
                {settings.hero_subheadline}
              </p>

              {/* CTAs */}
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <a
                  href="#limited-arrivals"
                  className="inline-flex items-center gap-2 rounded-sm bg-[#171717] px-5 py-3 text-xs font-bold uppercase tracking-[0.14em] text-[#EAECE7] hover:bg-[#494331] transition-colors"
                >
                  <Sparkles className="h-4 w-4 text-[#E09F5A]" />
                  <span>{settings.hero_primary_cta}</span>
                </a>
                <a
                  href="#all-woods"
                  className="inline-flex items-center gap-2 rounded-sm border border-[#494331] bg-transparent px-5 py-3 text-xs font-bold uppercase tracking-[0.14em] text-[#222222] hover:bg-[#DCE0D9] transition-colors"
                >
                  <span>{settings.hero_secondary_cta}</span>
                  <ArrowDown className="h-3.5 w-3.5" />
                </a>
              </div>

              {/* Trust Strip */}
              <div className="mt-9 grid grid-cols-2 gap-2.5 border-t border-[#C1BCAC] pt-6 sm:flex sm:flex-wrap sm:gap-x-6 sm:gap-y-2">
                {(settings.trust_pillars || []).map((pillar) => (
                  <div
                    key={pillar}
                    className="flex items-center gap-1.5 text-xs font-medium text-[#494331]"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#B87333]" />
                    <span>{pillar}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Architectural Showcase Image */}
            <div className="relative min-h-[260px] sm:min-h-[340px] lg:col-span-5 lg:min-h-full bg-[#171717]">
              <img
                src={settings.hero_image_url}
                alt="Seasoned Timber Yard — Hindustan Saw Mills"
                className="h-full w-full object-cover opacity-90"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#171717]/80 via-transparent to-transparent lg:bg-gradient-to-r lg:from-[#EAECE7]/25 lg:to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 rounded-sm border border-[#C1BCAC]/30 bg-[#171717]/85 p-3.5 text-[#EAECE7] backdrop-blur-sm">
                <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#E09F5A]">
                  Mysuru Timber Yard &amp; Band-Saw Mill
                </div>
                <div className="mt-1 text-xs text-[#C1BCAC]">
                  {settings.heritage_tagline}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4. Limited Arrivals Section (Immediately Below Hero — Obsidian Contrast Band) */}
        {limitedSection?.is_visible !== false && limitedProducts.length > 0 && (
          <section
            id="limited-arrivals"
            className="border-b border-[#2E2D28] bg-[#171717] py-12 sm:py-16 text-[#EAECE7]"
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#E09F5A]">
                    <span className="h-2 w-2 rounded-full bg-[#E09F5A] animate-pulse" />
                    <span>Fresh Yard Drops</span>
                  </div>
                  <h2 className="mt-1.5 font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-[#EAECE7]">
                    {limitedSection?.title || "Limited Arrivals"}
                  </h2>
                  {limitedSection?.subtitle && (
                    <p className="mt-1.5 max-w-2xl text-sm text-[#C1BCAC]">
                      {limitedSection.subtitle}
                    </p>
                  )}
                </div>
                <span className="font-mono text-xs text-[#878472] tabular-nums">
                  {limitedProducts.length} Active Lot
                  {limitedProducts.length === 1 ? "" : "s"}
                </span>
              </div>

              <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {limitedProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    variant="obsidian"
                    onSelect={setActiveProduct}
                  />
                ))}
              </div>
            </div>
          </section>
        )}

        {/* 5. Trending Woods Section */}
        {trendingSection?.is_visible !== false &&
          trendingProducts.length > 0 && (
            <section
              id="trending-woods"
              className="border-b border-[#C1BCAC] bg-[#DCE0D9] py-12 sm:py-16"
            >
              <div className="mx-auto max-w-7xl px-4 sm:px-6">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#B87333]">
                      <TrendingUp className="h-3.5 w-3.5" />
                      <span>Most Requested</span>
                    </div>
                    <h2 className="mt-1.5 font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-[#171717]">
                      {trendingSection?.title || "Trending Woods"}
                    </h2>
                    {trendingSection?.subtitle && (
                      <p className="mt-1.5 max-w-2xl text-sm text-[#494331]">
                        {trendingSection.subtitle}
                      </p>
                    )}
                  </div>
                </div>

                {/* Horizontal scroll on mobile, 3-col grid on desktop */}
                <div className="mt-7 flex gap-4 overflow-x-auto pb-3 no-scrollbar snap-x snap-mandatory sm:grid sm:grid-cols-2 lg:grid-cols-3 sm:overflow-visible sm:pb-0">
                  {trendingProducts.map((product) => (
                    <div
                      key={product.id}
                      className="w-[82vw] max-w-[340px] shrink-0 snap-start sm:w-auto sm:max-w-none"
                    >
                      <ProductCard
                        product={product}
                        onSelect={setActiveProduct}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

        {/* 6. All Woods — Complete Interactive Catalog */}
        {allWoodsSection?.is_visible !== false && (
          <section id="all-woods" className="py-12 sm:py-16 bg-[#DCE0D9]">
            <div className="mx-auto max-w-7xl px-4 sm:px-6">
              <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#878472]">
                    Complete Mill Inventory
                  </div>
                  <h2 className="mt-1 font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-[#171717]">
                    {allWoodsSection?.title || "All Woods & Mill Catalog"}
                  </h2>
                  {allWoodsSection?.subtitle && (
                    <p className="mt-1 max-w-2xl text-sm text-[#494331]">
                      {allWoodsSection.subtitle}
                    </p>
                  )}
                </div>

                {/* Catalog Search */}
                <div className="relative w-full md:w-80">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#878472]" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search species, dimensions, K-Board..."
                    className="w-full rounded-sm border border-[#C1BCAC] bg-[#EAECE7] py-2.5 pl-9 pr-3 text-xs text-[#222222] placeholder:text-[#878472] focus:border-[#494331] focus:outline-none"
                  />
                </div>
              </div>

              {/* Category Tabs */}
              <div className="mt-6 flex gap-2 overflow-x-auto pb-2 no-scrollbar">
                <button
                  type="button"
                  onClick={() => setSelectedCategory("all")}
                  className={`shrink-0 rounded-sm border px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.12em] transition-colors ${
                    selectedCategory === "all"
                      ? "border-[#171717] bg-[#171717] text-[#EAECE7]"
                      : "border-[#C1BCAC] bg-[#EAECE7] text-[#494331] hover:border-[#494331]"
                  }`}
                >
                  All Woods
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`shrink-0 rounded-sm border px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.12em] transition-colors ${
                      selectedCategory === cat.id
                        ? "border-[#171717] bg-[#171717] text-[#EAECE7]"
                        : "border-[#C1BCAC] bg-[#EAECE7] text-[#494331] hover:border-[#494331]"
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>

              {/* Secondary Filters: Species, Application, Origin */}
              <div className="mt-3 grid grid-cols-1 gap-2.5 rounded-sm border border-[#C1BCAC] bg-[#EAECE7] p-3 sm:grid-cols-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-[0.16em] text-[#878472] mb-1">
                    Species
                  </label>
                  <select
                    value={selectedSpecies}
                    onChange={(e) => setSelectedSpecies(e.target.value)}
                    className="w-full rounded-sm border border-[#C1BCAC] bg-[#DCE0D9]/60 px-2.5 py-1.5 text-xs text-[#222222] focus:border-[#494331] focus:outline-none"
                  >
                    <option value="all">All Species</option>
                    {species.map((sp) => (
                      <option key={sp.id} value={sp.name}>
                        {sp.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-[0.16em] text-[#878472] mb-1">
                    Application
                  </label>
                  <select
                    value={selectedApplication}
                    onChange={(e) => setSelectedApplication(e.target.value)}
                    className="w-full rounded-sm border border-[#C1BCAC] bg-[#DCE0D9]/60 px-2.5 py-1.5 text-xs text-[#222222] focus:border-[#494331] focus:outline-none"
                  >
                    {APPLICATION_OPTIONS.map((app) => (
                      <option key={app} value={app}>
                        {app === "All" ? "All Applications" : app}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-[0.16em] text-[#878472] mb-1">
                    Origin
                  </label>
                  <select
                    value={selectedOrigin}
                    onChange={(e) => setSelectedOrigin(e.target.value)}
                    className="w-full rounded-sm border border-[#C1BCAC] bg-[#DCE0D9]/60 px-2.5 py-1.5 text-xs text-[#222222] focus:border-[#494331] focus:outline-none"
                  >
                    <option value="All">All Origins</option>
                    <option value="Imported">Imported</option>
                    <option value="Local">Local</option>
                  </select>
                </div>

                <div className="flex items-end justify-between gap-2">
                  <span className="font-mono text-xs text-[#494331] tabular-nums pb-1.5">
                    {filteredProducts.length} result
                    {filteredProducts.length === 1 ? "" : "s"}
                  </span>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex items-center gap-1.5 rounded-sm border border-[#C1BCAC] bg-[#DCE0D9] px-3 py-1.5 text-xs font-medium text-[#222222] hover:border-[#494331]"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Reset
                  </button>
                </div>
              </div>

              {/* Product Grid or Empty State */}
              {filteredProducts.length === 0 ? (
                <div className="mt-8 rounded-sm border border-[#C1BCAC] bg-[#EAECE7] px-6 py-14 text-center">
                  <p className="font-serif text-2xl font-semibold text-[#222222]">
                    No matching timber or plywood lots found
                  </p>
                  <p className="mt-1.5 text-xs text-[#878472]">
                    Try clearing one of your filters or search by another wood
                    species.
                  </p>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="mt-4 inline-flex items-center gap-2 rounded-sm bg-[#171717] px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#EAECE7]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset All Filters
                  </button>
                </div>
              ) : (
                <div className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      onSelect={setActiveProduct}
                    />
                  ))}
                </div>
              )}
            </div>
          </section>
        )}
      </main>

      {/* 7. Footer (#171717 Dark Theme) */}
      <footer className="border-t border-[#2E2D28] bg-[#171717] text-[#EAECE7] pb-24 sm:pb-10">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-12 sm:px-6 md:grid-cols-12">
          <div className="md:col-span-5 space-y-3">
            <div className="flex items-center gap-3">
              <LogoMark
                src={settings.logo_url}
                className="h-11 w-11 rounded-sm object-contain"
              />
              <div>
                <div className="font-serif text-xl font-bold tracking-wide text-[#EAECE7]">
                  {settings.brand_name}
                </div>
                <div className="text-[11px] uppercase tracking-[0.18em] text-[#E09F5A]">
                  {settings.heritage_tagline}
                </div>
              </div>
            </div>
            <p className="text-xs leading-relaxed text-[#C1BCAC] max-w-md">
              {settings.address}
            </p>
            <div className="flex flex-wrap gap-2.5 pt-1">
              <a
                href={`tel:${settings.whatsapp_display.replace(/\s+/g, "")}`}
                className="inline-flex items-center gap-1.5 rounded-sm border border-[#2E2D28] bg-[#1A1A1A] px-3 py-1.5 text-xs text-[#EAECE7] hover:border-[#E09F5A]"
              >
                <Phone className="h-3.5 w-3.5 text-[#E09F5A]" />
                <span>{settings.whatsapp_display}</span>
              </a>
              <a
                href={`https://wa.me/${settings.whatsapp_number.replace(/\D/g, "")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-sm bg-[#16A34A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#15803D]"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>WhatsApp Yard</span>
              </a>
              {settings.google_maps_url && (
                <a
                  href={settings.google_maps_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-sm border border-[#2E2D28] px-3 py-1.5 text-xs text-[#C1BCAC] hover:text-white"
                >
                  <MapPin className="h-3.5 w-3.5 text-[#E09F5A]" />
                  <span>Directions</span>
                </a>
              )}
            </div>
          </div>

          <div className="md:col-span-4 space-y-2.5">
            <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#878472]">
              Timber Categories
            </div>
            <ul className="space-y-1.5 text-xs text-[#C1BCAC]">
              {categories.map((cat) => (
                <li key={cat.id}>
                  <a
                    href="#all-woods"
                    onClick={() => setSelectedCategory(cat.id)}
                    className="hover:text-[#E09F5A] transition-colors"
                  >
                    {cat.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-3 space-y-2.5">
            <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#878472]">
              Direct Desk
            </div>
            <p className="text-xs text-[#C1BCAC]">{settings.email}</p>
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 text-xs text-[#878472] hover:text-[#E09F5A]"
            >
              <Lock className="h-3 w-3" />
              <span>Admin CMS Portal</span>
            </Link>
          </div>
        </div>

        <div className="border-t border-[#2E2D28] px-4 py-4 text-center text-[11px] text-[#878472]">
          {settings.footer_copyright}
        </div>
      </footer>

      {/* Mobile Sticky Floating Cart Summary Bar */}
      {cart.length > 0 && !isCartOpen && (
        <div className="fixed bottom-3 left-3 right-3 z-40 sm:hidden">
          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="flex w-full items-center justify-between rounded-sm border border-[#E09F5A]/50 bg-[#171717] px-4 py-3 text-[#EAECE7] shadow-2xl"
          >
            <div className="flex items-center gap-2.5">
              <ShoppingBag className="h-4 w-4 text-[#E09F5A]" />
              <div className="text-left">
                <div className="text-xs font-bold">
                  {cartTotals.totalProducts} Item
                  {cartTotals.totalProducts === 1 ? "" : "s"} in Enquiry Cart
                </div>
                <div className="font-mono text-[10px] text-[#C1BCAC] tabular-nums">
                  {cartTotals.totalCft > 0 ? `${cartTotals.totalCft} CFT ` : ""}
                  {cartTotals.totalSqft > 0
                    ? `${cartTotals.totalSqft} Sq.Ft`
                    : ""}
                </div>
              </div>
            </div>
            <span className="rounded-sm bg-[#16A34A] px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-white">
              Ask WhatsApp
            </span>
          </button>
        </div>
      )}

      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-20 sm:bottom-5 right-4 z-50 flex items-center gap-2 rounded-sm border border-[#E09F5A] bg-[#171717] px-4 py-2.5 text-xs font-medium text-[#EAECE7] shadow-xl">
          <CheckCircle2 className="h-4 w-4 text-[#E09F5A]" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Product Detail & Measurement Configurator */}
      <MeasurementConfiguratorModal
        product={activeProduct}
        onClose={() => setActiveProduct(null)}
        onAddToCart={handleAddToCart}
      />

      {/* Slide-Over Enquiry Cart Drawer */}
      <EnquiryCartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cart}
        settings={settings}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onClearCart={handleClearCart}
      />
    </div>
  );
}
