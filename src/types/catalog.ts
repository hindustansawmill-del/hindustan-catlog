export type OriginType = 'Imported' | 'Local';
export type StockStatus = 'In Stock' | 'Limited Lot' | 'Made to Order' | 'Out of Stock';
export type MeasurementMode = 'sawn' | 'round_log' | 'sheet' | 'standard';
export type EnquiryStatus = 'New' | 'Quoted' | 'Confirmed' | 'Closed';

export interface MeasurementConfig {
  // Mode A: sawn
  lengths_ft?: number[];
  section_sizes?: string[];
  grades?: string[];
  // Mode B: round_log
  girth_classes?: string[];
  length_ranges?: string[];
  unit_options?: string[];
  // Mode C: sheet
  sheet_sizes?: string[];
  variants?: string[];
  brands?: string[];
  // Mode D: standard
  spec_presets?: string[];
  unit_label?: string;
  // Shared
  allow_custom?: boolean;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  sort_order: number;
  is_visible: boolean;
  created_at?: string;
}

export interface Species {
  id: string;
  name: string;
  slug: string;
  origin_default: OriginType;
  durability_note: string;
  sort_order: number;
  created_at?: string;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  sku_lot_code: string;
  category_id: string | null;
  species_id: string | null;
  species_name: string;
  origin: OriginType;
  grade: string;
  stock_status: StockStatus;
  is_limited_arrival: boolean;
  scarcity_badge: string;
  limited_sort_order: number;
  is_trending: boolean;
  trending_sort_order: number;
  is_published: boolean;
  measurement_mode: MeasurementMode;
  measurement_config: MeasurementConfig;
  show_indicative_price: boolean;
  indicative_price_text: string;
  applications: string[];
  seasoning_status: string;
  moisture_durability: string;
  description: string;
  images: string[];
  created_at?: string;
  updated_at?: string;
}

export interface SiteSettings {
  id: number;
  brand_name: string;
  heritage_tagline: string;
  address: string;
  whatsapp_number: string;
  whatsapp_display: string;
  secondary_phone: string;
  email: string;
  google_maps_url: string;
  logo_url: string;
  announcement_enabled: boolean;
  announcement_text: string;
  hero_eyebrow: string;
  hero_headline: string;
  hero_subheadline: string;
  hero_primary_cta: string;
  hero_secondary_cta: string;
  hero_image_url: string;
  trust_pillars: string[];
  whatsapp_header_template: string;
  whatsapp_footer_template: string;
  footer_copyright: string;
  theme_overrides?: Record<string, string>;
}

export interface HomepageSection {
  id: 'limited_arrivals' | 'trending_woods' | 'all_woods' | string;
  title: string;
  subtitle: string;
  is_visible: boolean;
  max_items: number;
  sort_order: number;
}

export interface CartItem {
  cartItemId: string;
  productId: string;
  productName: string;
  speciesName: string;
  origin: OriginType;
  grade: string;
  skuLotCode: string;
  thumbnail: string;
  measurementMode: MeasurementMode;
  // Configured specs
  specSummary: string;
  quantity: number;
  unitLabel: string;
  estimatedCft?: number;
  estimatedSqft?: number;
  cuttingNote?: string;
  // Raw details for editing/display
  details: {
    lengthFt?: number;
    widthIn?: number;
    thicknessIn?: number;
    sectionLabel?: string;
    girthClass?: string;
    lengthRange?: string;
    unitPreference?: string;
    sheetSize?: string;
    variantLabel?: string;
    brand?: string;
    standardSpec?: string;
  };
}

export interface EnquiryRecord {
  id: string;
  customer_name: string;
  phone: string;
  delivery_location: string;
  gstin: string;
  items: CartItem[];
  summary_text: string;
  whatsapp_message: string;
  status: EnquiryStatus;
  admin_notes: string;
  created_at: string;
  updated_at?: string;
}

export interface CatalogBundle {
  settings: SiteSettings;
  sections: HomepageSection[];
  categories: Category[];
  species: Species[];
  products: Product[];
  isDemoFallback: boolean;
}
