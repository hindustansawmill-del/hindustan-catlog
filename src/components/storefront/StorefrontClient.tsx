"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Lock,
  MapPin,
  MessageCircle,
  Phone,
  RotateCcw,
  Search,
  ShoppingBag,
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
      {/* 1. Sticky Top Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-[#C1BCAC] bg-[#DCE0D9]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          {/* Left: Logo + HINDUSTAN */}
          <a href="#" className="flex items-center gap-3 min-w-0">
            <LogoMark
              src={settings.logo_url}
              className="h-10 w-10 sm:h-11 sm:w-11 shrink-0 object-contain"
            />
            <div className="min-w-0">
              <div className="font-serif text-lg sm:text-xl font-bold tracking-[0.08em] text-[#222222] leading-none">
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
              className="hover:text-[#222222] transition-colors flex items-center gap-1.5"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#494331]" />
              Limited Arrivals
            </a>
            <a
              href="#trending-woods"
              className="hover:text-[#222222] transition-colors"
            >
              Trending
            </a>
            <a
              href="#all-woods"
              className="hover:text-[#222222] transition-colors"
            >
              All Woods
            </a>
            <Link
              href="/admin"
              className="inline-flex items-center gap-1 text-[#878472] hover:text-[#222222] transition-colors"
            >
              <Lock className="h-3 w-3" />
              Admin
            </Link>
          </nav>

          {/* Right: Live Search + Enquiry Cart */}
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="relative hidden sm:block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#878472]" />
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
                className="w-40 lg:w-52 rounded-xl border border-[#C1BCAC] bg-[#E7EAE4] py-2 pl-9 pr-3 text-xs text-[#222222] placeholder:text-[#878472] focus:border-[#494331] focus:outline-none"
              />
            </div>

            <Link
              href="/admin"
              className="md:hidden rounded-xl border border-[#C1BCAC] bg-[#E7EAE4] p-2 text-[#494331]"
              aria-label="Admin CMS"
            >
              <Lock className="h-4 w-4" />
            </Link>

            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="relative inline-flex items-center gap-2 rounded-xl bg-[#494331] px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#DCE0D9] hover:bg-[#222222] transition-colors shadow-xs"
            >
              <ShoppingBag className="h-4 w-4 text-[#C1BCAC]" />
              <span className="hidden sm:inline">Enquiry Cart</span>
              <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#DCE0D9] px-1.5 font-mono text-[11px] font-bold text-[#222222] tabular-nums">
                {cart.length}
              </span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* 2. Limited Arrivals Section (Directly at top — Charcoal Contrast Band) */}
        {limitedSection?.is_visible !== false && limitedProducts.length > 0 && (
          <section
            id="limited-arrivals"
            className="border-b border-[#494331]/40 bg-[#222222] py-12 sm:py-16 text-[#DCE0D9]"
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C1BCAC]">
                    <span className="h-2 w-2 rounded-full bg-[#C1BCAC] animate-pulse" />
                    <span>Fresh Yard Drops</span>
                  </div>
                  <h2 className="mt-1.5 font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-[#DCE0D9]">
                    {limitedSection?.title || "Limited Arrivals"}
                  </h2>
                  {limitedSection?.subtitle && (
                    <p className="mt-1.5 max-w-2xl text-sm text-[#C1BCAC]">
                      {limitedSection.subtitle}
                    </p>
                  )}
                </div>
                <span className="rounded-full border border-[#494331] bg-[#2B2923] px-3 py-1 font-mono text-xs text-[#C1BCAC] tabular-nums">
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

        {/* 3. Trending Woods Section */}
        {trendingSection?.is_visible !== false &&
          trendingProducts.length > 0 && (
            <section
              id="trending-woods"
              className="border-b border-[#C1BCAC] bg-[#DCE0D9] py-12 sm:py-16"
            >
              <div className="mx-auto max-w-7xl px-4 sm:px-6">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#494331]">
                      <TrendingUp className="h-3.5 w-3.5" />
                      <span>Most Requested</span>
                    </div>
                    <h2 className="mt-1.5 font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-[#222222]">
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

        {/* 4. All Woods — Complete Interactive Catalog */}
        {allWoodsSection?.is_visible !== false && (
          <section id="all-woods" className="py-12 sm:py-16 bg-[#DCE0D9]">
            <div className="mx-auto max-w-7xl px-4 sm:px-6">
              <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#878472]">
                    Complete Mill Inventory
                  </div>
                  <h2 className="mt-1 font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-[#222222]">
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
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#878472]" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search species, dimensions, K-Board..."
                    className="w-full rounded-xl border border-[#C1BCAC] bg-[#E7EAE4] py-2.5 pl-10 pr-3 text-xs text-[#222222] placeholder:text-[#878472] focus:border-[#494331] focus:outline-none"
                  />
                </div>
              </div>

              {/* Category Tabs */}
              <div className="mt-6 flex gap-2 overflow-x-auto pb-2 no-scrollbar">
                <button
                  type="button"
                  onClick={() => setSelectedCategory("all")}
                  className={`shrink-0 rounded-full border px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] transition-colors ${
                    selectedCategory === "all"
                      ? "border-[#494331] bg-[#494331] text-[#DCE0D9]"
                      : "border-[#C1BCAC] bg-[#E7EAE4] text-[#494331] hover:border-[#494331]"
                  }`}
                >
                  All Woods
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`shrink-0 rounded-full border px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] transition-colors ${
                      selectedCategory === cat.id
                        ? "border-[#494331] bg-[#494331] text-[#DCE0D9]"
                        : "border-[#C1BCAC] bg-[#E7EAE4] text-[#494331] hover:border-[#494331]"
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>

              {/* Secondary Filters: Species, Application, Origin */}
              <div className="mt-3 grid grid-cols-1 gap-3 rounded-2xl border border-[#C1BCAC] bg-[#E7EAE4] p-3.5 sm:grid-cols-4 shadow-xs">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-[0.16em] text-[#878472] mb-1">
                    Species
                  </label>
                  <select
                    value={selectedSpecies}
                    onChange={(e) => setSelectedSpecies(e.target.value)}
                    className="w-full rounded-xl border border-[#C1BCAC] bg-[#DCE0D9]/70 px-3 py-2 text-xs text-[#222222] focus:border-[#494331] focus:outline-none"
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
                    className="w-full rounded-xl border border-[#C1BCAC] bg-[#DCE0D9]/70 px-3 py-2 text-xs text-[#222222] focus:border-[#494331] focus:outline-none"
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
                    className="w-full rounded-xl border border-[#C1BCAC] bg-[#DCE0D9]/70 px-3 py-2 text-xs text-[#222222] focus:border-[#494331] focus:outline-none"
                  >
                    <option value="All">All Origins</option>
                    <option value="Imported">Imported</option>
                    <option value="Local">Local</option>
                  </select>
                </div>

                <div className="flex items-end justify-between gap-2">
                  <span className="font-mono text-xs text-[#494331] tabular-nums pb-2">
                    {filteredProducts.length} result
                    {filteredProducts.length === 1 ? "" : "s"}
                  </span>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#C1BCAC] bg-[#DCE0D9] px-3.5 py-2 text-xs font-medium text-[#222222] hover:border-[#494331]"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Reset
                  </button>
                </div>
              </div>

              {/* Product Grid or Empty State */}
              {filteredProducts.length === 0 ? (
                <div className="mt-8 rounded-2xl border border-[#C1BCAC] bg-[#E7EAE4] px-6 py-14 text-center">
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
                    className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#494331] px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#DCE0D9]"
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

      {/* 5. Footer (#222222 Charcoal Theme) */}
      <footer className="border-t border-[#494331]/40 bg-[#222222] text-[#DCE0D9] pb-24 sm:pb-10">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-12 sm:px-6 md:grid-cols-12">
          <div className="md:col-span-5 space-y-3">
            <div className="flex items-center gap-3">
              <LogoMark
                src={settings.logo_url}
                className="h-11 w-11 object-contain"
              />
              <div>
                <div className="font-serif text-xl font-bold tracking-wide text-[#DCE0D9]">
                  {settings.brand_name}
                </div>
                <div className="text-[11px] uppercase tracking-[0.18em] text-[#C1BCAC]">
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
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#494331] bg-[#2B2923] px-3.5 py-2 text-xs text-[#DCE0D9] hover:border-[#C1BCAC]"
              >
                <Phone className="h-3.5 w-3.5 text-[#C1BCAC]" />
                <span>{settings.whatsapp_display}</span>
              </a>
              <a
                href={`https://wa.me/${settings.whatsapp_number.replace(/\D/g, "")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#16A34A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#15803D]"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>WhatsApp Yard</span>
              </a>
              {settings.google_maps_url && (
                <a
                  href={settings.google_maps_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#494331] px-3.5 py-2 text-xs text-[#C1BCAC] hover:text-white"
                >
                  <MapPin className="h-3.5 w-3.5 text-[#C1BCAC]" />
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
                    className="hover:text-[#DCE0D9] transition-colors"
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
              className="inline-flex items-center gap-1.5 text-xs text-[#878472] hover:text-[#DCE0D9]"
            >
              <Lock className="h-3 w-3" />
              <span>Admin CMS Portal</span>
            </Link>
          </div>
        </div>

        <div className="border-t border-[#494331]/40 px-4 py-4 text-center text-[11px] text-[#878472]">
          {settings.footer_copyright}
        </div>
      </footer>

      {/* Mobile Sticky Floating Cart Summary Bar */}
      {cart.length > 0 && !isCartOpen && (
        <div className="fixed bottom-3 left-3 right-3 z-40 sm:hidden">
          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="flex w-full items-center justify-between rounded-2xl border border-[#494331] bg-[#222222] px-4 py-3 text-[#DCE0D9] shadow-2xl"
          >
            <div className="flex items-center gap-2.5">
              <ShoppingBag className="h-4 w-4 text-[#C1BCAC]" />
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
            <span className="rounded-xl bg-[#16A34A] px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-white">
              Ask WhatsApp
            </span>
          </button>
        </div>
      )}

      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-20 sm:bottom-5 right-4 z-50 flex items-center gap-2 rounded-xl border border-[#494331] bg-[#222222] px-4 py-2.5 text-xs font-medium text-[#DCE0D9] shadow-xl">
          <CheckCircle2 className="h-4 w-4 text-[#C1BCAC]" />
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
