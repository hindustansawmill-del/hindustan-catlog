import { createClient } from "./supabase/server";
import { isSupabaseConfigured } from "./supabase/config";
import {
  DEFAULT_CATEGORIES,
  DEFAULT_HOMEPAGE_SECTIONS,
  DEFAULT_PRODUCTS,
  DEFAULT_SITE_SETTINGS,
  DEFAULT_SPECIES,
} from "./seed-data";
import type {
  CatalogBundle,
  Category,
  HomepageSection,
  Product,
  SiteSettings,
  Species,
} from "@/types/catalog";

export async function getStorefrontCatalog(): Promise<CatalogBundle> {
  if (!isSupabaseConfigured()) {
    return {
      settings: DEFAULT_SITE_SETTINGS,
      sections: DEFAULT_HOMEPAGE_SECTIONS,
      categories: DEFAULT_CATEGORIES,
      species: DEFAULT_SPECIES,
      products: DEFAULT_PRODUCTS,
      isDemoFallback: true,
    };
  }

  try {
    const supabase = await createClient();
    if (!supabase) {
      return {
        settings: DEFAULT_SITE_SETTINGS,
        sections: DEFAULT_HOMEPAGE_SECTIONS,
        categories: [],
        species: [],
        products: [],
        isDemoFallback: false,
      };
    }

    const [settingsRes, sectionsRes, categoriesRes, speciesRes, productsRes] =
      await Promise.all([
        supabase.from("site_settings").select("*").eq("id", 1).maybeSingle(),
        supabase
          .from("homepage_sections")
          .select("*")
          .order("sort_order", { ascending: true }),
        supabase
          .from("categories")
          .select("*")
          .eq("is_visible", true)
          .order("sort_order", { ascending: true }),
        supabase
          .from("species")
          .select("*")
          .order("sort_order", { ascending: true }),
        supabase
          .from("products")
          .select("*")
          .eq("is_published", true)
          .order("created_at", { ascending: false }),
      ]);

    return {
      settings:
        (settingsRes.data as SiteSettings | null) ?? DEFAULT_SITE_SETTINGS,
      sections:
        (sectionsRes.data as HomepageSection[] | null)?.length
          ? (sectionsRes.data as HomepageSection[])
          : DEFAULT_HOMEPAGE_SECTIONS,
      categories: (categoriesRes.data as Category[] | null) ?? [],
      species: (speciesRes.data as Species[] | null) ?? [],
      products: (productsRes.data as Product[] | null) ?? [],
      isDemoFallback: false,
    };
  } catch {
    return {
      settings: DEFAULT_SITE_SETTINGS,
      sections: DEFAULT_HOMEPAGE_SECTIONS,
      categories: [],
      species: [],
      products: [],
      isDemoFallback: false,
    };
  }
}
