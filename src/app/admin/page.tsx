import fs from "node:fs";
import path from "node:path";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  DEFAULT_CATEGORIES,
  DEFAULT_HOMEPAGE_SECTIONS,
  DEFAULT_PRODUCTS,
  DEFAULT_SITE_SETTINGS,
  DEFAULT_SPECIES,
} from "@/lib/seed-data";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";
import type {
  Category,
  EnquiryRecord,
  HomepageSection,
  Product,
  SiteSettings,
  Species,
} from "@/types/catalog";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  if (!isSupabaseConfigured()) {
    return (
      <AdminDashboardClient
        initialSettings={DEFAULT_SITE_SETTINGS}
        initialSections={DEFAULT_HOMEPAGE_SECTIONS}
        initialCategories={DEFAULT_CATEGORIES}
        initialSpecies={DEFAULT_SPECIES}
        initialProducts={DEFAULT_PRODUCTS}
        initialEnquiries={[]}
        isDemoMode={true}
        schemaMissing={false}
      />
    );
  }

  const supabase = await createClient();
  if (!supabase) {
    redirect("/admin/login");
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/admin/login");
  }

  const [
    settingsRes,
    sectionsRes,
    categoriesRes,
    speciesRes,
    productsRes,
    enquiriesRes,
  ] = await Promise.all([
    supabase.from("site_settings").select("*").eq("id", 1).maybeSingle(),
    supabase
      .from("homepage_sections")
      .select("*")
      .order("sort_order", { ascending: true }),
    supabase
      .from("categories")
      .select("*")
      .order("sort_order", { ascending: true }),
    supabase.from("species").select("*").order("sort_order", { ascending: true }),
    supabase
      .from("products")
      .select("*")
      .order("created_at", { ascending: false }),
    supabase
      .from("enquiries")
      .select("*")
      .order("created_at", { ascending: false }),
  ]);

  const schemaMissing = Boolean(
    settingsRes.error ||
      sectionsRes.error ||
      categoriesRes.error ||
      speciesRes.error ||
      productsRes.error
  );

  let schemaSql = "";
  if (schemaMissing) {
    try {
      schemaSql = fs.readFileSync(
        path.join(process.cwd(), "supabase", "schema.sql"),
        "utf-8"
      );
    } catch {
      schemaSql = "";
    }
  }

  return (
    <AdminDashboardClient
      initialSettings={
        (settingsRes.data as SiteSettings | null) ?? DEFAULT_SITE_SETTINGS
      }
      initialSections={
        (sectionsRes.data as HomepageSection[] | null)?.length
          ? (sectionsRes.data as HomepageSection[])
          : DEFAULT_HOMEPAGE_SECTIONS
      }
      initialCategories={(categoriesRes.data as Category[] | null) ?? []}
      initialSpecies={(speciesRes.data as Species[] | null) ?? []}
      initialProducts={(productsRes.data as Product[] | null) ?? []}
      initialEnquiries={(enquiriesRes.data as EnquiryRecord[] | null) ?? []}
      isDemoMode={false}
      schemaMissing={schemaMissing}
      schemaSql={schemaSql}
      adminEmail={user.email ?? undefined}
    />
  );
}
