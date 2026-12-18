import { getStorefrontCatalog } from "@/lib/catalog-data";
import { StorefrontClient } from "@/components/storefront/StorefrontClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const bundle = await getStorefrontCatalog();
  return <StorefrontClient bundle={bundle} />;
}
