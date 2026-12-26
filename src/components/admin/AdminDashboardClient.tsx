"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Copy,
  Edit3,
  ExternalLink,
  FolderTree,
  LayoutTemplate,
  LogOut,
  MessageCircle,
  MessageSquare,
  Package,
  Plus,
  Search,
  Settings,
  Sparkles,
  Trash2,
  TrendingUp,
  Upload,
} from "lucide-react";
import type {
  Category,
  EnquiryRecord,
  EnquiryStatus,
  HomepageSection,
  Product,
  SiteSettings,
  Species,
} from "@/types/catalog";
import { createClient } from "@/lib/supabase/client";
import { LogoMark } from "@/components/storefront/LogoMark";
import { ProductEditorModal } from "./ProductEditorModal";

type AdminTab =
  | "products"
  | "taxonomy"
  | "homepage"
  | "settings"
  | "enquiries";

interface AdminDashboardClientProps {
  initialSettings: SiteSettings;
  initialSections: HomepageSection[];
  initialCategories: Category[];
  initialSpecies: Species[];
  initialProducts: Product[];
  initialEnquiries: EnquiryRecord[];
  isDemoMode: boolean;
  schemaMissing?: boolean;
  schemaSql?: string;
  adminEmail?: string;
}

function slugify(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}

export function AdminDashboardClient({
  initialSettings,
  initialSections,
  initialCategories,
  initialSpecies,
  initialProducts,
  initialEnquiries,
  isDemoMode,
  schemaMissing = false,
  schemaSql = "",
  adminEmail,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const supabase = createClient();

  const revalidateStorefront = () => {
    fetch("/api/revalidate", { method: "POST" }).catch(() => {});
    router.refresh();
  };

  const [activeTab, setActiveTab] = useState<AdminTab>("products");
  const [toast, setToast] = useState<string | null>(null);

  // State
  const [settings, setSettings] = useState<SiteSettings>(initialSettings);
  const [sections, setSections] = useState<HomepageSection[]>(initialSections);
  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [speciesList, setSpeciesList] = useState<Species[]>(initialSpecies);
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [enquiries, setEnquiries] = useState<EnquiryRecord[]>(initialEnquiries);

  // Products UI state
  const [prodSearch, setProdSearch] = useState("");
  const [editingProduct, setEditingProduct] =
    useState<Partial<Product> | null>(null);

  // New Category / Species form state
  const [newCatName, setNewCatName] = useState("");
  const [newCatDesc, setNewCatDesc] = useState("");
  const [newSpeciesName, setNewSpeciesName] = useState("");
  const [newSpeciesOrigin, setNewSpeciesOrigin] = useState<"Imported" | "Local">(
    "Local"
  );

  // Enquiries filter
  const [enquiryStatusFilter, setEnquiryStatusFilter] = useState<string>("All");
  const [savingGlobal, setSavingGlobal] = useState(false);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  const handleLogout = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    router.push("/admin/login");
    router.refresh();
  };

  // ==================== PRODUCTS CRUD ====================
  const filteredProducts = useMemo(() => {
    const q = prodSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter((p) =>
      [p.name, p.species_name, p.sku_lot_code, p.origin]
        .join(" ")
        .toLowerCase()
        .includes(q)
    );
  }, [products, prodSearch]);

  const handleSaveProduct = async (payload: Product) => {
    if (isDemoMode || !supabase) {
      setProducts((prev) => {
        const exists = prev.some((p) => p.id === payload.id);
        return exists
          ? prev.map((p) => (p.id === payload.id ? payload : p))
          : [payload, ...prev];
      });
      notify("Saved product (Demo Mode — connect Supabase to persist)");
      return;
    }

    const exists = products.some((p) => p.id === payload.id);
    const dbRow = {
      name: payload.name,
      slug: payload.slug,
      sku_lot_code: payload.sku_lot_code,
      category_id: payload.category_id,
      species_id: payload.species_id,
      species_name: payload.species_name,
      origin: payload.origin,
      grade: payload.grade,
      stock_status: payload.stock_status,
      is_limited_arrival: payload.is_limited_arrival,
      scarcity_badge: payload.scarcity_badge,
      limited_sort_order: payload.limited_sort_order,
      is_trending: payload.is_trending,
      trending_sort_order: payload.trending_sort_order,
      is_published: payload.is_published,
      measurement_mode: payload.measurement_mode,
      measurement_config: payload.measurement_config,
      show_indicative_price: payload.show_indicative_price,
      indicative_price_text: payload.indicative_price_text,
      applications: payload.applications,
      seasoning_status: payload.seasoning_status,
      moisture_durability: payload.moisture_durability,
      description: payload.description,
      images: payload.images,
    };

    if (exists) {
      const { data, error } = await supabase
        .from("products")
        .update(dbRow)
        .eq("id", payload.id)
        .select("*")
        .single();
      if (error) throw new Error(error.message);
      setProducts((prev) =>
        prev.map((p) => (p.id === payload.id ? (data as Product) : p))
      );
      revalidateStorefront();
      notify("Product updated in Supabase");
    } else {
      const { data, error } = await supabase
        .from("products")
        .insert(dbRow)
        .select("*")
        .single();
      if (error) throw new Error(error.message);
      setProducts((prev) => [data as Product, ...prev]);
      revalidateStorefront();
      notify("Product created in Supabase");
    }
  };

  const handleDuplicateProduct = async (p: Product) => {
    const copy: Partial<Product> = {
      ...p,
      id: undefined,
      name: `${p.name} (Copy)`,
      slug: `${p.slug}-copy-${Date.now().toString().slice(-4)}`,
      is_published: false,
    };
    setEditingProduct(copy);
  };

  const handleDeleteProduct = async (id: string) => {
    if (!confirm("Delete this product permanently?")) return;
    if (!isDemoMode && supabase) {
      const { error } = await supabase.from("products").delete().eq("id", id);
      if (error) {
        notify(`Error: ${error.message}`);
        return;
      }
      revalidateStorefront();
    }
    setProducts((prev) => prev.filter((p) => p.id !== id));
    notify("Product deleted");
  };

  const handleQuickToggle = async (
    p: Product,
    field: "is_limited_arrival" | "is_trending" | "is_published"
  ) => {
    const nextVal = !p[field];
    setProducts((prev) =>
      prev.map((item) =>
        item.id === p.id ? { ...item, [field]: nextVal } : item
      )
    );
    if (!isDemoMode && supabase) {
      const { error } = await supabase
        .from("products")
        .update({ [field]: nextVal })
        .eq("id", p.id);
      if (error) notify(`Sync failed: ${error.message}`);
      else revalidateStorefront();
    }
  };

  // ==================== TAXONOMY CRUD ====================
  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    const row = {
      name: newCatName.trim(),
      slug: slugify(newCatName),
      description: newCatDesc.trim(),
      sort_order: categories.length + 1,
      is_visible: true,
    };

    if (!isDemoMode && supabase) {
      const { data, error } = await supabase
        .from("categories")
        .insert(row)
        .select("*")
        .single();
      if (error) {
        notify(`Error: ${error.message}`);
        return;
      }
      setCategories((prev) => [...prev, data as Category]);
    } else {
      setCategories((prev) => [...prev, { id: `cat-${Date.now()}`, ...row }]);
    }
    setNewCatName("");
    setNewCatDesc("");
    notify("Category added");
  };

  const handleToggleCategoryVisibility = async (cat: Category) => {
    const next = !cat.is_visible;
    setCategories((prev) =>
      prev.map((c) => (c.id === cat.id ? { ...c, is_visible: next } : c))
    );
    if (!isDemoMode && supabase) {
      await supabase
        .from("categories")
        .update({ is_visible: next })
        .eq("id", cat.id);
    }
  };

  const handleDeleteCategory = async (id: string) => {
    if (!confirm("Delete this category?")) return;
    if (!isDemoMode && supabase) {
      await supabase.from("categories").delete().eq("id", id);
    }
    setCategories((prev) => prev.filter((c) => c.id !== id));
    notify("Category removed");
  };

  const handleAddSpecies = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSpeciesName.trim()) return;
    const row = {
      name: newSpeciesName.trim(),
      slug: slugify(newSpeciesName),
      origin_default: newSpeciesOrigin,
      durability_note: "",
      sort_order: speciesList.length + 1,
    };
    if (!isDemoMode && supabase) {
      const { data, error } = await supabase
        .from("species")
        .insert(row)
        .select("*")
        .single();
      if (error) {
        notify(`Error: ${error.message}`);
        return;
      }
      setSpeciesList((prev) => [...prev, data as Species]);
    } else {
      setSpeciesList((prev) => [...prev, { id: `sp-${Date.now()}`, ...row }]);
    }
    setNewSpeciesName("");
    notify("Species added");
  };

  const handleDeleteSpecies = async (id: string) => {
    if (!confirm("Delete this species?")) return;
    if (!isDemoMode && supabase) {
      await supabase.from("species").delete().eq("id", id);
    }
    setSpeciesList((prev) => prev.filter((s) => s.id !== id));
    notify("Species removed");
  };

  // ==================== HOMEPAGE & SETTINGS SAVE ====================
  const handleAssetUpload = async (
    file: File,
    targetField: "hero_image_url" | "logo_url"
  ) => {
    if (isDemoMode || !supabase) {
      notify("Connect Supabase to upload files directly to Storage.");
      return;
    }
    const ext = file.name.split(".").pop() || "png";
    const filePath = `brand/${targetField}-${Date.now()}.${ext}`;
    const { error } = await supabase.storage
      .from("catalog-images")
      .upload(filePath, file, { upsert: true });
    if (error) {
      if (error.message.toLowerCase().includes("bucket not found")) {
        notify(
          "Bucket 'catalog-images' not found — run supabase/schema.sql in Supabase SQL Editor first."
        );
      } else {
        notify(`Upload error: ${error.message}`);
      }
      return;
    }
    const { data } = supabase.storage
      .from("catalog-images")
      .getPublicUrl(filePath);
    if (data?.publicUrl) {
      setSettings((prev) => ({ ...prev, [targetField]: data.publicUrl }));
      notify("Image uploaded — click Save Changes to publish");
    }
  };

  const handleSaveSettingsAndSections = async () => {
    setSavingGlobal(true);
    if (!isDemoMode && supabase) {
      const { error: setErr } = await supabase
        .from("site_settings")
        .upsert({ ...settings, id: 1 });
      if (setErr) {
        notify(`Settings save error: ${setErr.message}`);
        setSavingGlobal(false);
        return;
      }

      for (const sec of sections) {
        await supabase.from("homepage_sections").upsert(sec);
      }
      revalidateStorefront();
      notify("All CMS settings & homepage sections saved!");
    } else {
      notify("Saved in local preview (connect Supabase to persist)");
    }
    setSavingGlobal(false);
  };

  // ==================== ENQUIRIES ====================
  const filteredEnquiries = useMemo(() => {
    if (enquiryStatusFilter === "All") return enquiries;
    return enquiries.filter((e) => e.status === enquiryStatusFilter);
  }, [enquiries, enquiryStatusFilter]);

  const handleUpdateEnquiry = async (
    id: string,
    updates: Partial<Pick<EnquiryRecord, "status" | "admin_notes">>
  ) => {
    setEnquiries((prev) =>
      prev.map((e) => (e.id === id ? { ...e, ...updates } : e))
    );
    if (!isDemoMode && supabase) {
      const { error } = await supabase
        .from("enquiries")
        .update(updates)
        .eq("id", id);
      if (error) notify(`Failed to update enquiry: ${error.message}`);
      else notify("Enquiry updated");
    }
  };

  return (
    <div className="min-h-screen bg-[#DCE0D9] text-[#222222]">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#2E2D28] bg-[#222222] text-[#E7EAE4]">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <LogoMark
              src={settings.logo_url}
              className="h-9 w-9 rounded-xl object-contain"
            />
            <div>
              <div className="font-serif text-lg font-bold leading-none">
                Hindustan CMS
              </div>
              <div className="mt-0.5 text-[10px] uppercase tracking-[0.18em] text-[#C1BCAC]">
                {isDemoMode
                  ? "Demo Preview Mode"
                  : adminEmail || "Authenticated Admin"}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#3a3832] px-3 py-1.5 text-xs text-[#E7EAE4] hover:border-[#C1BCAC]"
            >
              <ExternalLink className="h-3.5 w-3.5 text-[#C1BCAC]" />
              <span className="hidden sm:inline">View Live Catalog</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#3a3832] px-3 py-1.5 text-xs text-[#C1BCAC] hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 sm:px-6 no-scrollbar border-t border-[#2E2D28]">
          {[
            { id: "products", label: "Products", icon: Package },
            { id: "taxonomy", label: "Categories & Species", icon: FolderTree },
            { id: "homepage", label: "Homepage & Hero", icon: LayoutTemplate },
            { id: "settings", label: "WhatsApp & Business", icon: Settings },
            { id: "enquiries", label: "Enquiries", icon: MessageSquare },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as AdminTab)}
                className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-3.5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] transition-colors ${
                  active
                    ? "border-[#C1BCAC] text-[#C1BCAC]"
                    : "border-transparent text-[#C1BCAC] hover:text-white"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        {schemaMissing && (
          <div className="mb-6 rounded-xl border border-[#C1BCAC] bg-[#222222] p-4 sm:p-5 text-xs text-[#E7EAE4] shadow-md">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-semibold text-[#C1BCAC] uppercase tracking-wider">
                  Database Tables &amp; Storage Bucket Not Initialized Yet
                </p>
                <p className="mt-1 text-[#C1BCAC]">
                  Your Supabase project is connected, but{" "}
                  <code className="font-mono text-[#E7EAE4]">
                    supabase/schema.sql
                  </code>{" "}
                  has not been executed in your Supabase SQL Editor yet. Run it
                  once to create all tables, seed data, and the{" "}
                  <code className="font-mono text-[#E7EAE4]">
                    catalog-images
                  </code>{" "}
                  upload bucket.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {schemaSql && (
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard.writeText(schemaSql);
                      notify("Copied supabase/schema.sql to clipboard!");
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#C1BCAC] px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-[#C1BCAC] hover:bg-[#C1BCAC]/10"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Copy schema.sql
                  </button>
                )}
                <a
                  href="https://supabase.com/dashboard/project/wlfeqgscefyoazyaabcs/sql/new"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#C1BCAC] px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-[#222222] hover:bg-[#DCE0D9]"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Open SQL Editor
                </a>
              </div>
            </div>
          </div>
        )}

        {/* Quick Stats Bar */}
        <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-[#C1BCAC] bg-[#E7EAE4] p-3.5 shadow-xs">
            <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#878472]">
              Total Products
            </div>
            <div className="mt-1 font-mono text-2xl font-bold text-[#222222] tabular-nums">
              {products.length}
            </div>
          </div>
          <div className="rounded-xl border border-[#C1BCAC] bg-[#222222] p-3.5 text-[#E7EAE4] shadow-xs">
            <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#C1BCAC]">
              Limited Arrivals
            </div>
            <div className="mt-1 font-mono text-2xl font-bold tabular-nums">
              {products.filter((p) => p.is_limited_arrival).length}
            </div>
          </div>
          <div className="rounded-xl border border-[#C1BCAC] bg-[#E7EAE4] p-3.5 shadow-xs">
            <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#878472]">
              Trending Woods
            </div>
            <div className="mt-1 font-mono text-2xl font-bold text-[#494331] tabular-nums">
              {products.filter((p) => p.is_trending).length}
            </div>
          </div>
          <div className="rounded-xl border border-[#C1BCAC] bg-[#E7EAE4] p-3.5 shadow-xs">
            <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#878472]">
              New Enquiries
            </div>
            <div className="mt-1 font-mono text-2xl font-bold text-[#16A34A] tabular-nums">
              {enquiries.filter((e) => e.status === "New").length}
            </div>
          </div>
        </div>
        {isDemoMode && (
          <div className="mb-6 rounded-xl border border-[#C1BCAC] bg-[#222222] p-4 text-xs text-[#E7EAE4]">
            <strong className="text-[#C1BCAC]">Demo Mode Active:</strong>{" "}
            Supabase environment variables are not configured in{" "}
            <code className="font-mono">.env.local</code> yet. You can test the
            entire Admin CMS UI below; connect your fresh Supabase project and
            run <code className="font-mono">supabase/schema.sql</code> to
            persist changes live.
          </div>
        )}

        {/* ==================== TAB 1: PRODUCTS ==================== */}
        {activeTab === "products" && (
          <div className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative w-full sm:w-80">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#878472]" />
                <input
                  type="search"
                  value={prodSearch}
                  onChange={(e) => setProdSearch(e.target.value)}
                  placeholder="Search products, lots, species..."
                  className="w-full rounded-xl border border-[#C1BCAC] bg-[#E7EAE4] py-2 pl-9 pr-3 text-xs"
                />
              </div>

              <button
                type="button"
                onClick={() => setEditingProduct({})}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#222222] px-4 py-2.5 text-xs font-bold uppercase tracking-[0.14em] text-[#E7EAE4] hover:bg-[#494331]"
              >
                <Plus className="h-4 w-4 text-[#C1BCAC]" />
                <span>Add Wood Product</span>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3">
              {filteredProducts.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-col gap-3 rounded-xl border border-[#C1BCAC] bg-[#E7EAE4] p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <img
                      src={
                        p.images?.[0] ||
                        "https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=400&q=60"
                      }
                      alt={p.name}
                      className="h-16 w-16 shrink-0 rounded-xl border border-[#C1BCAC] object-cover"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-serif text-lg font-semibold truncate">
                          {p.name}
                        </h3>
                        {p.sku_lot_code && (
                          <span className="rounded-xl bg-[#DCE0D9] px-1.5 py-0.5 font-mono text-[10px] text-[#494331]">
                            {p.sku_lot_code}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#878472]">
                        {p.species_name} · {p.origin} · Mode:{" "}
                        <span className="font-mono">{p.measurement_mode}</span>{" "}
                        · {p.stock_status}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        handleQuickToggle(p, "is_limited_arrival")
                      }
                      className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-[11px] font-semibold ${
                        p.is_limited_arrival
                          ? "border-[#C1BCAC] bg-[#222222] text-[#C1BCAC]"
                          : "border-[#C1BCAC] bg-[#DCE0D9] text-[#878472]"
                      }`}
                    >
                      <Sparkles className="h-3 w-3" />
                      Limited
                    </button>

                    <button
                      type="button"
                      onClick={() => handleQuickToggle(p, "is_trending")}
                      className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-[11px] font-semibold ${
                        p.is_trending
                          ? "border-[#494331] bg-[#494331] text-white"
                          : "border-[#C1BCAC] bg-[#DCE0D9] text-[#878472]"
                      }`}
                    >
                      <TrendingUp className="h-3 w-3" />
                      Trending
                    </button>

                    <button
                      type="button"
                      onClick={() => handleQuickToggle(p, "is_published")}
                      className={`rounded-xl border px-2.5 py-1 text-[11px] font-semibold ${
                        p.is_published
                          ? "border-[#16A34A] bg-[#16A34A]/15 text-[#15803D]"
                          : "border-[#C1BCAC] bg-[#DCE0D9] text-[#878472]"
                      }`}
                    >
                      {p.is_published ? "Published" : "Draft"}
                    </button>

                    <button
                      type="button"
                      onClick={() => setEditingProduct(p)}
                      className="rounded-xl border border-[#C1BCAC] bg-white p-1.5 hover:border-[#494331]"
                      title="Edit"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDuplicateProduct(p)}
                      className="rounded-xl border border-[#C1BCAC] bg-white p-1.5 hover:border-[#494331]"
                      title="Duplicate"
                    >
                      <Copy className="h-4 w-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteProduct(p.id)}
                      className="rounded-xl border border-[#C1BCAC] bg-white p-1.5 text-red-600 hover:border-red-600"
                      title="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ==================== TAB 2: CATEGORIES & SPECIES ==================== */}
        {activeTab === "taxonomy" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Categories */}
            <div className="rounded-xl border border-[#C1BCAC] bg-[#E7EAE4] p-5 space-y-4">
              <h2 className="font-serif text-2xl font-semibold">Categories</h2>
              <form onSubmit={handleAddCategory} className="flex gap-2">
                <input
                  type="text"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="New Category Name"
                  className="flex-1 rounded-xl border border-[#C1BCAC] bg-white px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-[#222222] px-4 py-2 text-xs font-bold uppercase text-[#E7EAE4]"
                >
                  Add
                </button>
              </form>
              <div className="divide-y divide-[#C1BCAC]">
                {categories.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between py-2.5 text-xs"
                  >
                    <div>
                      <div className="font-semibold">{c.name}</div>
                      <div className="font-mono text-[10px] text-[#878472]">
                        /{c.slug}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggleCategoryVisibility(c)}
                        className={`rounded-xl border px-2 py-0.5 text-[10px] font-semibold ${
                          c.is_visible
                            ? "border-[#16A34A] text-[#15803D]"
                            : "border-[#C1BCAC] text-[#878472]"
                        }`}
                      >
                        {c.is_visible ? "Visible" : "Hidden"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCategory(c.id)}
                        className="text-red-600 p-1"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Species */}
            <div className="rounded-xl border border-[#C1BCAC] bg-[#E7EAE4] p-5 space-y-4">
              <h2 className="font-serif text-2xl font-semibold">
                Wood Species
              </h2>
              <form onSubmit={handleAddSpecies} className="flex gap-2">
                <input
                  type="text"
                  value={newSpeciesName}
                  onChange={(e) => setNewSpeciesName(e.target.value)}
                  placeholder="New Species (e.g. Burma Sal)"
                  className="flex-1 rounded-xl border border-[#C1BCAC] bg-white px-3 py-2 text-xs"
                />
                <select
                  value={newSpeciesOrigin}
                  onChange={(e) =>
                    setNewSpeciesOrigin(e.target.value as "Imported" | "Local")
                  }
                  className="rounded-xl border border-[#C1BCAC] bg-white px-2.5 py-2 text-xs"
                >
                  <option value="Local">Local</option>
                  <option value="Imported">Imported</option>
                </select>
                <button
                  type="submit"
                  className="rounded-xl bg-[#222222] px-4 py-2 text-xs font-bold uppercase text-[#E7EAE4]"
                >
                  Add
                </button>
              </form>
              <div className="divide-y divide-[#C1BCAC]">
                {speciesList.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between py-2.5 text-xs"
                  >
                    <div>
                      <span className="font-semibold">{s.name}</span>
                      <span className="ml-2 rounded-xl bg-[#DCE0D9] px-1.5 py-0.5 text-[10px] text-[#494331]">
                        {s.origin_default}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteSpecies(s.id)}
                      className="text-red-600 p-1"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ==================== TAB 3: HOMEPAGE & HERO EDITOR ==================== */}
        {activeTab === "homepage" && (
          <div className="space-y-6">
            <div className="rounded-xl border border-[#C1BCAC] bg-[#E7EAE4] p-5 space-y-4">
              <h2 className="font-serif text-2xl font-semibold">
                Announcement Bar &amp; Hero Section
              </h2>

              <label className="flex items-center gap-2 text-xs font-semibold">
                <input
                  type="checkbox"
                  checked={settings.announcement_enabled}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      announcement_enabled: e.target.checked,
                    })
                  }
                  className="h-4 w-4 accent-[#494331]"
                />
                Enable Top Announcement Ribbon
              </label>

              <input
                type="text"
                value={settings.announcement_text}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    announcement_text: e.target.value,
                  })
                }
                placeholder="Announcement ribbon text..."
                className="w-full rounded-xl border border-[#C1BCAC] bg-white px-3 py-2 text-xs"
              />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 pt-2">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#878472] mb-1">
                    Hero Eyebrow
                  </label>
                  <input
                    type="text"
                    value={settings.hero_eyebrow}
                    onChange={(e) =>
                      setSettings({ ...settings, hero_eyebrow: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#C1BCAC] bg-white px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#878472] mb-1">
                    Hero Headline
                  </label>
                  <input
                    type="text"
                    value={settings.hero_headline}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        hero_headline: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-[#C1BCAC] bg-white px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-[#878472] mb-1">
                  Hero Subheadline
                </label>
                <textarea
                  rows={2}
                  value={settings.hero_subheadline}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      hero_subheadline: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-[#C1BCAC] bg-white px-3 py-2 text-xs"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#878472] mb-1">
                    Primary CTA Label
                  </label>
                  <input
                    type="text"
                    value={settings.hero_primary_cta}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        hero_primary_cta: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-[#C1BCAC] bg-white px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#878472] mb-1">
                    Secondary CTA Label
                  </label>
                  <input
                    type="text"
                    value={settings.hero_secondary_cta}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        hero_secondary_cta: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-[#C1BCAC] bg-white px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-[#878472] mb-1">
                  Hero Showcase Image URL
                </label>
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={settings.hero_image_url}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        hero_image_url: e.target.value,
                      })
                    }
                    className="flex-1 rounded-xl border border-[#C1BCAC] bg-white px-3 py-2 text-xs"
                  />
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#222222] px-3 py-2 text-xs font-semibold text-[#E7EAE4]">
                    <Upload className="h-3.5 w-3.5 text-[#C1BCAC]" />
                    <span>Upload</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleAssetUpload(f, "hero_image_url");
                      }}
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-[#878472] mb-1">
                  Trust Strip Pillars (comma-separated)
                </label>
                <input
                  type="text"
                  value={(settings.trust_pillars || []).join(", ")}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      trust_pillars: e.target.value
                        .split(",")
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                  className="w-full rounded-xl border border-[#C1BCAC] bg-white px-3 py-2 text-xs"
                />
              </div>
            </div>

            {/* Section Controls */}
            <div className="rounded-xl border border-[#C1BCAC] bg-[#E7EAE4] p-5 space-y-4">
              <h2 className="font-serif text-2xl font-semibold">
                Storefront Section Controls
              </h2>
              <div className="space-y-4">
                {sections.map((sec) => (
                  <div
                    key={sec.id}
                    className="rounded-xl border border-[#C1BCAC] bg-[#DCE0D9]/50 p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold uppercase text-[#494331]">
                        {sec.id}
                      </span>
                      <label className="flex items-center gap-2 text-xs font-semibold">
                        <input
                          type="checkbox"
                          checked={sec.is_visible}
                          onChange={(e) =>
                            setSections((prev) =>
                              prev.map((s) =>
                                s.id === sec.id
                                  ? { ...s, is_visible: e.target.checked }
                                  : s
                              )
                            )
                          }
                          className="h-4 w-4 accent-[#494331]"
                        />
                        Visible on Storefront
                      </label>
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <input
                        type="text"
                        value={sec.title}
                        onChange={(e) =>
                          setSections((prev) =>
                            prev.map((s) =>
                              s.id === sec.id
                                ? { ...s, title: e.target.value }
                                : s
                            )
                          )
                        }
                        placeholder="Section Title"
                        className="rounded-xl border border-[#C1BCAC] bg-white px-3 py-1.5 text-xs"
                      />
                      <input
                        type="text"
                        value={sec.subtitle}
                        onChange={(e) =>
                          setSections((prev) =>
                            prev.map((s) =>
                              s.id === sec.id
                                ? { ...s, subtitle: e.target.value }
                                : s
                            )
                          )
                        }
                        placeholder="Section Subtitle"
                        className="rounded-xl border border-[#C1BCAC] bg-white px-3 py-1.5 text-xs sm:col-span-2"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-[#494331] mr-2">
                        Max Items Displayed:
                      </label>
                      <input
                        type="number"
                        value={sec.max_items}
                        onChange={(e) =>
                          setSections((prev) =>
                            prev.map((s) =>
                              s.id === sec.id
                                ? {
                                    ...s,
                                    max_items: parseInt(e.target.value) || 6,
                                  }
                                : s
                            )
                          )
                        }
                        className="w-24 rounded-xl border border-[#C1BCAC] bg-white px-2.5 py-1 font-mono text-xs"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                disabled={savingGlobal}
                onClick={handleSaveSettingsAndSections}
                className="rounded-xl bg-[#222222] px-6 py-3 text-xs font-bold uppercase tracking-[0.14em] text-[#E7EAE4] hover:bg-[#494331]"
              >
                {savingGlobal ? "Saving..." : "Save Homepage & Hero"}
              </button>
            </div>
          </div>
        )}

        {/* ==================== TAB 4: WHATSAPP & BUSINESS SETTINGS ==================== */}
        {activeTab === "settings" && (
          <div className="rounded-xl border border-[#C1BCAC] bg-[#E7EAE4] p-5 space-y-4">
            <h2 className="font-serif text-2xl font-semibold">
              WhatsApp, Business &amp; Footer Settings
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#878472] mb-1">
                  Brand Name
                </label>
                <input
                  type="text"
                  value={settings.brand_name}
                  onChange={(e) =>
                    setSettings({ ...settings, brand_name: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#C1BCAC] bg-white px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#878472] mb-1">
                  Heritage Tagline
                </label>
                <input
                  type="text"
                  value={settings.heritage_tagline}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      heritage_tagline: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-[#C1BCAC] bg-white px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#878472] mb-1">
                  Active WhatsApp Enquiry Number (digits with country code)
                </label>
                <input
                  type="text"
                  value={settings.whatsapp_number}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      whatsapp_number: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-[#C1BCAC] bg-white px-3 py-2 font-mono text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#878472] mb-1">
                  WhatsApp Display Number
                </label>
                <input
                  type="text"
                  value={settings.whatsapp_display}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      whatsapp_display: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-[#C1BCAC] bg-white px-3 py-2 font-mono text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#878472] mb-1">
                  Email
                </label>
                <input
                  type="email"
                  value={settings.email}
                  onChange={(e) =>
                    setSettings({ ...settings, email: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#C1BCAC] bg-white px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#878472] mb-1">
                  Google Maps URL
                </label>
                <input
                  type="url"
                  value={settings.google_maps_url}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      google_maps_url: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-[#C1BCAC] bg-white px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase text-[#878472] mb-1">
                Mysuru Yard Address
              </label>
              <textarea
                rows={2}
                value={settings.address}
                onChange={(e) =>
                  setSettings({ ...settings, address: e.target.value })
                }
                className="w-full rounded-xl border border-[#C1BCAC] bg-white px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase text-[#878472] mb-1">
                Brand Logo URL (Default: /logo.png)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={settings.logo_url}
                  onChange={(e) =>
                    setSettings({ ...settings, logo_url: e.target.value })
                  }
                  className="flex-1 rounded-xl border border-[#C1BCAC] bg-white px-3 py-2 text-xs"
                />
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#222222] px-3 py-2 text-xs font-semibold text-[#E7EAE4]">
                  <Upload className="h-3.5 w-3.5 text-[#C1BCAC]" />
                  <span>Upload Logo</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleAssetUpload(f, "logo_url");
                    }}
                  />
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#878472] mb-1">
                  WhatsApp Message Header Template
                </label>
                <textarea
                  rows={2}
                  value={settings.whatsapp_header_template}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      whatsapp_header_template: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-[#C1BCAC] bg-white px-3 py-2 font-mono text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#878472] mb-1">
                  WhatsApp Message Footer Template
                </label>
                <textarea
                  rows={2}
                  value={settings.whatsapp_footer_template}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      whatsapp_footer_template: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-[#C1BCAC] bg-white px-3 py-2 font-mono text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase text-[#878472] mb-1">
                Footer Copyright
              </label>
              <input
                type="text"
                value={settings.footer_copyright}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    footer_copyright: e.target.value,
                  })
                }
                className="w-full rounded-xl border border-[#C1BCAC] bg-white px-3 py-2 text-xs"
              />
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                disabled={savingGlobal}
                onClick={handleSaveSettingsAndSections}
                className="rounded-xl bg-[#222222] px-6 py-3 text-xs font-bold uppercase tracking-[0.14em] text-[#E7EAE4] hover:bg-[#494331]"
              >
                {savingGlobal ? "Saving..." : "Save Business & WhatsApp Settings"}
              </button>
            </div>
          </div>
        )}

        {/* ==================== TAB 5: ENQUIRIES TRACKER ==================== */}
        {activeTab === "enquiries" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-serif text-2xl font-semibold">
                WhatsApp Quotation Enquiries
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {["All", "New", "Quoted", "Confirmed", "Closed"].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setEnquiryStatusFilter(st)}
                    className={`rounded-xl border px-3 py-1 text-xs font-semibold ${
                      enquiryStatusFilter === st
                        ? "border-[#222222] bg-[#222222] text-[#E7EAE4]"
                        : "border-[#C1BCAC] bg-[#E7EAE4] text-[#494331]"
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {filteredEnquiries.length === 0 ? (
              <div className="rounded-xl border border-[#C1BCAC] bg-[#E7EAE4] p-10 text-center text-xs text-[#878472]">
                No enquiries recorded in this status yet. Enquiries triggered
                via &quot;Ask Pricing in WhatsApp&quot; appear here
                automatically.
              </div>
            ) : (
              <div className="space-y-3">
                {filteredEnquiries.map((enq) => {
                  const replyDigits = enq.phone.replace(/\D/g, "");
                  const waReplyNum =
                    replyDigits.length === 10
                      ? `91${replyDigits}`
                      : replyDigits;
                  return (
                    <div
                      key={enq.id}
                      className="rounded-xl border border-[#C1BCAC] bg-[#E7EAE4] p-4 space-y-3"
                    >
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-serif text-lg font-semibold">
                              {enq.customer_name}
                            </h3>
                            <span className="font-mono text-xs text-[#494331]">
                              {enq.phone}
                            </span>
                          </div>
                          <p className="text-xs text-[#878472]">
                            {enq.delivery_location}
                            {enq.gstin ? ` · GSTIN: ${enq.gstin}` : ""} ·{" "}
                            {new Date(enq.created_at).toLocaleString()}
                          </p>
                          <p className="mt-1 font-mono text-xs font-semibold text-[#494331]">
                            {enq.summary_text}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <select
                            value={enq.status}
                            onChange={(e) =>
                              handleUpdateEnquiry(enq.id, {
                                status: e.target.value as EnquiryStatus,
                              })
                            }
                            className="rounded-xl border border-[#C1BCAC] bg-white px-2.5 py-1.5 text-xs font-semibold"
                          >
                            <option value="New">New</option>
                            <option value="Quoted">Quoted</option>
                            <option value="Confirmed">Confirmed</option>
                            <option value="Closed">Closed</option>
                          </select>

                          <a
                            href={`https://wa.me/${waReplyNum}?text=${encodeURIComponent(
                              `Hello ${enq.customer_name}, regarding your timber enquiry with Hindustan Saw Mills & Wood Industries:`
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-xl bg-[#16A34A] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#15803D]"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                            <span>Reply on WhatsApp</span>
                          </a>
                        </div>
                      </div>

                      <div className="rounded-xl border border-[#C1BCAC] bg-[#DCE0D9]/50 p-2.5 font-mono text-[11px] whitespace-pre-wrap text-[#222222]">
                        {enq.whatsapp_message}
                      </div>

                      <input
                        type="text"
                        defaultValue={enq.admin_notes || ""}
                        onBlur={(e) => {
                          if (e.target.value !== (enq.admin_notes || "")) {
                            handleUpdateEnquiry(enq.id, {
                              admin_notes: e.target.value,
                            });
                          }
                        }}
                        placeholder="Add internal yard / quotation notes (auto-saves on blur)..."
                        className="w-full rounded-xl border border-[#C1BCAC] bg-white px-3 py-1.5 text-xs"
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl border border-[#C1BCAC] bg-[#222222] px-4 py-2.5 text-xs font-medium text-[#E7EAE4] shadow-xl">
          <CheckCircle2 className="h-4 w-4 text-[#C1BCAC]" />
          <span>{toast}</span>
        </div>
      )}

      {editingProduct && (
        <ProductEditorModal
          key={
            editingProduct.id ||
            (editingProduct.slug ? `dup-${editingProduct.slug}` : "new-product")
          }
          product={editingProduct}
          categories={categories}
          speciesList={speciesList}
          isDemoMode={isDemoMode}
          onClose={() => setEditingProduct(null)}
          onSave={handleSaveProduct}
        />
      )}
    </div>
  );
}
