-- ============================================================================
-- Hindustan Saw Mills & Wood Industries — Complete Supabase Schema & Seed
-- Run this entire file in the Supabase SQL Editor on a fresh project.
-- IMPORTANT: After running, go to Authentication -> Providers -> Email and
-- disable "Allow new users to sign up" so only admin users you create in
-- Authentication -> Users can log into /admin.
-- ============================================================================

-- Extensions
create extension if not exists "pgcrypto";

-- ============================================================================
-- 1. TABLES
-- ============================================================================

create table if not exists public.site_settings (
  id integer primary key default 1 check (id = 1),
  brand_name text not null default 'Hindustan Saw Mills & Wood Industries',
  heritage_tagline text not null default 'Trusted Timber Suppliers Since 1971 • Mysuru, Karnataka',
  address text not null default '#99/C, Industrial Suburb, 2nd Stage, Visveshwara Nagar, Mysuru – 570008, Karnataka, India',
  whatsapp_number text not null default '917996222900',
  whatsapp_display text not null default '+91 79962 22900',
  secondary_phone text default '',
  email text not null default 'hindustansawmill@gmail.com',
  google_maps_url text not null default 'https://maps.google.com/?q=Hindustan+Saw+Mills+Visveshwara+Nagar+Mysuru',
  logo_url text not null default '/logo.jpg',
  announcement_enabled boolean not null default true,
  announcement_text text not null default 'Fresh Burma Teak & K-Board Readyboard lots now seasoned and ready for dispatch in Mysuru',
  hero_eyebrow text not null default 'EST. 1971 · MYSURU, KARNATAKA',
  hero_headline text not null default 'Timber That Builds, Homes That Last',
  hero_subheadline text not null default 'Architectural-grade seasoned hardwoods, round logs, custom sawn sizes, and heavy-duty shuttering plywood — milled to exact builder specifications since 1971.',
  hero_primary_cta text not null default 'Explore Limited Arrivals',
  hero_secondary_cta text not null default 'Browse Full Catalog',
  hero_image_url text not null default 'https://images.unsplash.com/photo-1541123437800-1bb1317badc2?auto=format&fit=crop&w=1600&q=80',
  trust_pillars jsonb not null default '[
    "50+ Years Experience",
    "Well-Seasoned Timber",
    "Custom Mill Sizing",
    "Mysuru & Pan-India Dispatch"
  ]'::jsonb,
  whatsapp_header_template text not null default '*HINDUSTAN SAW MILLS & WOOD INDUSTRIES*\n_Product Pricing & Availability Enquiry_',
  whatsapp_footer_template text not null default 'Please share the latest quotation & stock availability.',
  footer_copyright text not null default '© 2026 Hindustan Saw Mills & Wood Industries. All rights reserved.',
  theme_overrides jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.homepage_sections (
  id text primary key,
  title text not null,
  subtitle text not null default '',
  is_visible boolean not null default true,
  max_items integer not null default 12,
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text not null default '',
  sort_order integer not null default 0,
  is_visible boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.species (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  origin_default text not null default 'Local' check (origin_default in ('Imported', 'Local')),
  durability_note text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  sku_lot_code text not null default '',
  category_id uuid references public.categories(id) on delete set null,
  species_id uuid references public.species(id) on delete set null,
  species_name text not null default '',
  origin text not null default 'Local' check (origin in ('Imported', 'Local')),
  grade text not null default 'Grade A',
  stock_status text not null default 'In Stock' check (stock_status in ('In Stock', 'Limited Lot', 'Made to Order', 'Out of Stock')),
  is_limited_arrival boolean not null default false,
  scarcity_badge text not null default '',
  limited_sort_order integer not null default 0,
  is_trending boolean not null default false,
  trending_sort_order integer not null default 0,
  is_published boolean not null default true,
  measurement_mode text not null default 'sawn' check (measurement_mode in ('sawn', 'round_log', 'sheet', 'standard')),
  measurement_config jsonb not null default '{}'::jsonb,
  show_indicative_price boolean not null default false,
  indicative_price_text text not null default '',
  applications text[] not null default '{}',
  seasoning_status text not null default 'Air-Seasoned (12–14% Moisture)',
  moisture_durability text not null default 'High Natural Termite & Weather Resistance',
  description text not null default '',
  images text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null,
  phone text not null,
  delivery_location text not null,
  gstin text default '',
  items jsonb not null default '[]'::jsonb,
  summary_text text not null default '',
  whatsapp_message text not null default '',
  status text not null default 'New' check (status in ('New', 'Quoted', 'Confirmed', 'Closed')),
  admin_notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================================
-- 2. INDEXES
-- ============================================================================

create index if not exists idx_products_published_limited
  on public.products (is_published, is_limited_arrival, limited_sort_order);

create index if not exists idx_products_published_trending
  on public.products (is_published, is_trending, trending_sort_order);

create index if not exists idx_products_category_id on public.products (category_id);
create index if not exists idx_products_species_id on public.products (species_id);
create index if not exists idx_enquiries_status_created on public.enquiries (status, created_at desc);

-- ============================================================================
-- 3. UPDATED_AT TRIGGER
-- ============================================================================

create or replace function public.handle_updated_at()
returns trigger
language plpgsql
security invoker
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_site_settings_updated_at on public.site_settings;
create trigger trg_site_settings_updated_at
  before update on public.site_settings
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_homepage_sections_updated_at on public.homepage_sections;
create trigger trg_homepage_sections_updated_at
  before update on public.homepage_sections
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_products_updated_at on public.products;
create trigger trg_products_updated_at
  before update on public.products
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_enquiries_updated_at on public.enquiries;
create trigger trg_enquiries_updated_at
  before update on public.enquiries
  for each row execute function public.handle_updated_at();

-- ============================================================================
-- 4. ROW LEVEL SECURITY & GRANTS
-- ============================================================================

grant usage on schema public to anon, authenticated;
grant select on public.site_settings, public.homepage_sections, public.categories, public.species, public.products to anon, authenticated;
grant insert on public.enquiries to anon, authenticated;
grant all on public.site_settings, public.homepage_sections, public.categories, public.species, public.products, public.enquiries to authenticated;

alter table public.site_settings enable row level security;
alter table public.homepage_sections enable row level security;
alter table public.categories enable row level security;
alter table public.species enable row level security;
alter table public.products enable row level security;
alter table public.enquiries enable row level security;

-- site_settings policies
drop policy if exists "Public read site_settings" on public.site_settings;
create policy "Public read site_settings"
  on public.site_settings for select
  to anon, authenticated
  using (true);

drop policy if exists "Admin write site_settings" on public.site_settings;
create policy "Admin write site_settings"
  on public.site_settings for all
  to authenticated
  using (true)
  with check (true);

-- homepage_sections policies
drop policy if exists "Public read homepage_sections" on public.homepage_sections;
create policy "Public read homepage_sections"
  on public.homepage_sections for select
  to anon, authenticated
  using (true);

drop policy if exists "Admin write homepage_sections" on public.homepage_sections;
create policy "Admin write homepage_sections"
  on public.homepage_sections for all
  to authenticated
  using (true)
  with check (true);

-- categories policies
drop policy if exists "Public read categories" on public.categories;
create policy "Public read categories"
  on public.categories for select
  to anon, authenticated
  using (true);

drop policy if exists "Admin write categories" on public.categories;
create policy "Admin write categories"
  on public.categories for all
  to authenticated
  using (true)
  with check (true);

-- species policies
drop policy if exists "Public read species" on public.species;
create policy "Public read species"
  on public.species for select
  to anon, authenticated
  using (true);

drop policy if exists "Admin write species" on public.species;
create policy "Admin write species"
  on public.species for all
  to authenticated
  using (true)
  with check (true);

-- products policies
drop policy if exists "Public read published products" on public.products;
create policy "Public read published products"
  on public.products for select
  to anon
  using (is_published = true);

drop policy if exists "Admin read all products" on public.products;
create policy "Admin read all products"
  on public.products for select
  to authenticated
  using (true);

drop policy if exists "Admin write products" on public.products;
create policy "Admin write products"
  on public.products for all
  to authenticated
  using (true)
  with check (true);

-- enquiries policies
drop policy if exists "Public insert enquiries" on public.enquiries;
create policy "Public insert enquiries"
  on public.enquiries for insert
  to anon, authenticated
  with check (true);

drop policy if exists "Admin read enquiries" on public.enquiries;
create policy "Admin read enquiries"
  on public.enquiries for select
  to authenticated
  using (true);

drop policy if exists "Admin update enquiries" on public.enquiries;
create policy "Admin update enquiries"
  on public.enquiries for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "Admin delete enquiries" on public.enquiries;
create policy "Admin delete enquiries"
  on public.enquiries for delete
  to authenticated
  using (true);

-- ============================================================================
-- 5. STORAGE BUCKET FOR PRODUCT & HERO IMAGES
-- ============================================================================

insert into storage.buckets (id, name, public)
values ('catalog-images', 'catalog-images', true)
on conflict (id) do nothing;

drop policy if exists "Public view catalog images" on storage.objects;
create policy "Public view catalog images"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'catalog-images');

drop policy if exists "Admin upload catalog images" on storage.objects;
create policy "Admin upload catalog images"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'catalog-images');

drop policy if exists "Admin update catalog images" on storage.objects;
create policy "Admin update catalog images"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'catalog-images')
  with check (bucket_id = 'catalog-images');

drop policy if exists "Admin delete catalog images" on storage.objects;
create policy "Admin delete catalog images"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'catalog-images');

-- ============================================================================
-- 6. SEED DATA (IDEMPOTENT)
-- ============================================================================

insert into public.site_settings (id) values (1)
on conflict (id) do nothing;

insert into public.homepage_sections (id, title, subtitle, is_visible, max_items, sort_order) values
  ('limited_arrivals', 'Limited Arrivals', 'Rare & freshly seasoned limited-quantity timber lots — enquire before stock clears.', true, 4, 1),
  ('trending_woods', 'Trending Woods', 'Most requested timber sizes, door frames, and shuttering plywood across Mysuru & Karnataka.', true, 6, 2),
  ('all_woods', 'All Woods & Mill Catalog', 'Filter by category, species, application, or origin and configure exact sawmill dimensions.', true, 100, 3)
on conflict (id) do nothing;

insert into public.categories (name, slug, description, sort_order, is_visible) values
  ('Timber (Round Logs)', 'round-logs', 'Seasoned and green round timber logs for custom resawing and architectural milling.', 1, true),
  ('Wooden Planks (Sawn Sizes)', 'sawn-sizes', 'Precision band-sawn planks, door frames (chaukhats), rafters, and furniture billets.', 2, true),
  ('Shuttering Plywood', 'shuttering-plywood', 'High-density film-faced and commercial shuttering plywood for concrete formwork.', 3, true),
  ('Readyboards', 'readyboards', 'Factory-calibrated 8×4 and 8×6 readyboards for interiors, partitions, and panelling.', 4, true),
  ('Construction Materials', 'construction-materials', 'Centering runners, ballies, battens, and structural site timber.', 5, true)
on conflict (slug) do nothing;

insert into public.species (name, slug, origin_default, durability_note, sort_order) values
  ('Teakwood', 'teakwood', 'Imported', 'Class-1 natural oil durability; premier choice for main doors & heirloom furniture.', 1),
  ('Honne', 'honne', 'Local', 'Rich golden-brown Karnataka hardwood ideal for heavy door frames and staircases.', 2),
  ('Mahogany', 'mahogany', 'Imported', 'Fine straight grain, warm reddish-brown polish finish for cabinetry & interiors.', 3),
  ('Silverwood', 'silverwood', 'Local', 'Lightweight plantation timber suited for formwork, packaging, and utility framing.', 4),
  ('Pine', 'pine', 'Imported', 'Clean knot-free imported softwood for interior joinery, panelling, and mouldings.', 5),
  ('Neem', 'neem', 'Local', 'Naturally pest-resistant local hardwood for durable utility frames and rural joinery.', 6),
  ('Nandi', 'nandi', 'Local', 'Dense structural Karnataka timber valued for rafters, beams, and heavy carpentry.', 7),
  ('Mathi', 'mathi', 'Local', 'High-strength dark-grained timber for structural beams, pillars, and exterior frames.', 8),
  ('Engineered / Plywood', 'engineered-plywood', 'Local', 'High-density hardwood-core plywood and calibrated readyboards.', 9)
on conflict (slug) do nothing;

-- Seed Products (12 realistic items covering Limited Arrivals, Trending Woods, and All Woods)
with cats as (select id, slug from public.categories),
     sp as (select id, slug, name from public.species)
insert into public.products (
  name, slug, sku_lot_code, category_id, species_id, species_name, origin, grade,
  stock_status, is_limited_arrival, scarcity_badge, limited_sort_order,
  is_trending, trending_sort_order, is_published, measurement_mode, measurement_config,
  applications, seasoning_status, moisture_durability, description, images
)
values
(
  'Imported Burma Teakwood Round Logs',
  'imported-burma-teakwood-round-logs',
  'LOT #T-402',
  (select id from cats where slug = 'round-logs'),
  (select id from sp where slug = 'teakwood'),
  'Teakwood',
  'Imported',
  'Grade A (Select)',
  'Limited Lot',
  true,
  'Only 14 Logs Remaining',
  1,
  false,
  0,
  true,
  'round_log',
  '{
    "girth_classes": ["Above 24\"", "Above 36\"", "Above 48\""],
    "length_ranges": ["8'' – 12''", "12'' – 16''", "Custom Length"],
    "unit_options": ["No. of Logs", "Estimated CFT", "CBM"],
    "allow_custom": true
  }'::jsonb,
  array['Doors & Windows', 'Furniture & Cabinets', 'Stairs & Interiors'],
  'Naturally Air-Seasoned (24+ Months)',
  'Superior natural teak oil content; 50+ year termite & weather resistance',
  'Authentic old-growth imported Burma Teak round logs from Lot #T-402. Tight annual rings, rich golden-brown heartwood, and minimal sapwood — ideal for custom band-sawing into main entrance doors and temple/heritage joinery.',
  array[
    'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1200&q=80'
  ]
),
(
  'Old-Seasoned Honne Main Door Planks',
  'old-seasoned-honne-main-door-planks',
  'LOT #H-118',
  (select id from cats where slug = 'sawn-sizes'),
  (select id from sp where slug = 'honne'),
  'Honne',
  'Local',
  'Grade A',
  'Limited Lot',
  true,
  'Freshly Seasoned Lot · 18 Pcs',
  2,
  true,
  2,
  true,
  'sawn',
  '{
    "lengths_ft": [7, 8, 9, 10],
    "section_sizes": ["4\" × 3\"", "5\" × 3\"", "6\" × 4\"", "5\" × 2.5\""],
    "grades": ["Grade A (Heartwood)", "Planed Finish", "Rough Sawn"],
    "allow_custom": true
  }'::jsonb,
  array['Doors & Windows', 'Stairs & Interiors'],
  'Air-Seasoned 18 Months (11–13% Moisture)',
  'Dense Karnataka Honne; zero warping, deep natural lustre',
  'Carefully stacked and air-seasoned Honne planks milled specifically for main door frames (chaukhats) and heavy window chowkhats. Ready for immediate carpentry without shrinkage risk.',
  array[
    'https://images.unsplash.com/photo-1589939705384-5185137a7f0f?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1610557892470-55d9e80c0bce?auto=format&fit=crop&w=1200&q=80'
  ]
),
(
  'Ghana Teak Furniture Billets',
  'ghana-teak-furniture-billets',
  'LOT #GT-209',
  (select id from cats where slug = 'sawn-sizes'),
  (select id from sp where slug = 'teakwood'),
  'Teakwood',
  'Imported',
  'Grade A',
  'Limited Lot',
  true,
  'Only 1 Container Lot Left',
  3,
  false,
  0,
  true,
  'sawn',
  '{
    "lengths_ft": [6, 7, 8, 10],
    "section_sizes": ["3\" × 2\"", "4\" × 2\"", "4\" × 3\"", "6\" × 2\""],
    "grades": ["Grade A", "Planed", "Rough Sawn"],
    "allow_custom": true
  }'::jsonb,
  array['Furniture & Cabinets', 'Doors & Windows'],
  'Kiln & Air-Seasoned (10–12% Moisture)',
  'High-density imported Ghana Teak; crisp straight grain',
  'Uniformly milled Ghana Teak billets prized by furniture makers for beds, dining tables, sofa frames, and flush door stiles. Clean edges with minimal wastage.',
  array[
    'https://images.unsplash.com/photo-1533090161767-e6ffed986c88?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&w=1200&q=80'
  ]
),
(
  'K-Board Calibrated Readyboards (8×4 & 8×6)',
  'k-board-calibrated-readyboards',
  'SKU #KB-846',
  (select id from cats where slug = 'readyboards'),
  (select id from sp where slug = 'engineered-plywood'),
  'Engineered / Plywood',
  'Local',
  'BWP / Commercial',
  'In Stock',
  false,
  '',
  0,
  true,
  1,
  true,
  'sheet',
  '{
    "sheet_sizes": ["8 × 4 ft", "8 × 6 ft"],
    "variants": ["12mm • 30 kg (K-Board)", "12mm • 34 kg (K-Board)", "18mm • 30 kg (K-Board)", "18mm • 34 kg (K-Board)"],
    "brands": ["K-Board", "Hindustan Select"],
    "allow_custom": true
  }'::jsonb,
  array['Furniture & Cabinets', 'Stairs & Interiors'],
  'Factory Calibrated & Pressed',
  'Boiling water resistant core; zero core-gap calibration',
  'High-demand K-Board Readyboards available in standard 8×4 ft and jumbo 8×6 ft formats. Engineered for modular wardrobes, office partitions, and smooth laminate pressing.',
  array[
    'https://images.unsplash.com/photo-1617104551722-3b2d51366400?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=1200&q=80'
  ]
),
(
  'Film-Faced Shuttering Plywood (30kg & 34kg)',
  'film-faced-shuttering-plywood',
  'SKU #SP-340',
  (select id from cats where slug = 'shuttering-plywood'),
  (select id from sp where slug = 'engineered-plywood'),
  'Engineered / Plywood',
  'Local',
  'IS:4990 Heavy Duty',
  'In Stock',
  false,
  '',
  0,
  true,
  3,
  true,
  'sheet',
  '{
    "sheet_sizes": ["8 × 4 ft"],
    "variants": ["12mm • 30 kg (Film-Faced)", "12mm • 34 kg (Heavy Duty)", "18mm • 34 kg (Extra Heavy)"],
    "brands": ["K-Board Shuttering", "Hindustan ProForm"],
    "allow_custom": false
  }'::jsonb,
  array['Construction & Formwork'],
  'Phenolic Film-Faced, High-Pressure Bonded',
  '12–18+ concrete pour repetitions; water & alkali resistant',
  'Mirror-smooth phenolic film-faced shuttering plywood built for slab casting, columns, and bridge formwork. Available in 30 kg and 34 kg full-weight sheets.',
  array[
    'https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1541888946425-d81bb19240f5?auto=format&fit=crop&w=1200&q=80'
  ]
),
(
  'Teakwood Standard Door Frame Sawn Sizes',
  'teakwood-standard-door-frame-sawn-sizes',
  'SKU #TW-DF1',
  (select id from cats where slug = 'sawn-sizes'),
  (select id from sp where slug = 'teakwood'),
  'Teakwood',
  'Imported',
  'Grade A / Commercial',
  'In Stock',
  false,
  '',
  0,
  true,
  4,
  true,
  'sawn',
  '{
    "lengths_ft": [7, 8, 9, 10, 12],
    "section_sizes": ["3\" × 2\"", "4\" × 3\"", "5\" × 3\"", "6\" × 4\""],
    "grades": ["Grade A", "Commercial", "Rough Sawn", "Planed"],
    "allow_custom": true
  }'::jsonb,
  array['Doors & Windows', 'Stairs & Interiors'],
  'Well-Seasoned (12% Moisture)',
  'Termite-proof heartwood; crisp mortise & tenon machinability',
  'Ready-to-dispatch Teakwood cut sizes for residential and commercial door frames, window shutters, and architraves. Custom resawing available at our Mysuru mill.',
  array[
    'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1589939705384-5185137a7f0f?auto=format&fit=crop&w=1200&q=80'
  ]
),
(
  'African Mahogany Furniture Planks',
  'african-mahogany-furniture-planks',
  'SKU #MH-310',
  (select id from cats where slug = 'sawn-sizes'),
  (select id from sp where slug = 'mahogany'),
  'Mahogany',
  'Imported',
  'Grade A',
  'In Stock',
  false,
  '',
  0,
  true,
  5,
  true,
  'sawn',
  '{
    "lengths_ft": [6, 7, 8, 9, 10, 12],
    "section_sizes": ["3\" × 2\"", "4\" × 2\"", "5\" × 2\"", "6\" × 3\""],
    "grades": ["Grade A", "Planed", "Rough Sawn"],
    "allow_custom": true
  }'::jsonb,
  array['Furniture & Cabinets', 'Stairs & Interiors'],
  'Kiln-Seasoned (10–12% Moisture)',
  'Stable grain; takes PU, melamine, and French polish effortlessly',
  'Rich reddish-brown Mahogany planks favoured by interior contractors for bespoke cabinetry, bedroom furniture, staircase handrails, and wall panelling.',
  array[
    'https://images.unsplash.com/photo-1565538810643-b5bdb714032a?auto=format&fit=crop&w=1200&q=80'
  ]
),
(
  'Imported Radiata Pine Joinery Planks',
  'imported-radiata-pine-joinery-planks',
  'SKU #PN-104',
  (select id from cats where slug = 'sawn-sizes'),
  (select id from sp where slug = 'pine'),
  'Pine',
  'Imported',
  'Clear Grade',
  'In Stock',
  false,
  '',
  0,
  false,
  0,
  true,
  'sawn',
  '{
    "lengths_ft": [8, 10, 12],
    "section_sizes": ["3\" × 1.5\"", "4\" × 2\"", "6\" × 1.5\"", "8\" × 2\""],
    "grades": ["Clear Grade", "Planed"],
    "allow_custom": true
  }'::jsonb,
  array['Stairs & Interiors', 'Furniture & Cabinets'],
  'Kiln-Dried (10% Moisture)',
  'Lightweight, clean pale grain ideal for ceiling rafters & panelling',
  'Clean, knot-minimal imported Pine planks suited for false ceilings, louvres, decorative wall battens, and contemporary furniture.',
  array[
    'https://images.unsplash.com/photo-1595428774223-ef52624120d2?auto=format&fit=crop&w=1200&q=80'
  ]
),
(
  'Silverwood Centering & Formwork Runners',
  'silverwood-centering-formwork-runners',
  'SKU #SW-088',
  (select id from cats where slug = 'construction-materials'),
  (select id from sp where slug = 'silverwood'),
  'Silverwood',
  'Local',
  'Commercial',
  'In Stock',
  false,
  '',
  0,
  false,
  0,
  true,
  'sawn',
  '{
    "lengths_ft": [8, 10, 12],
    "section_sizes": ["3\" × 2\"", "4\" × 2\"", "4\" × 3\""],
    "grades": ["Commercial", "Rough Sawn"],
    "allow_custom": true
  }'::jsonb,
  array['Construction & Formwork'],
  'Air-Seasoned Site Grade',
  'High nail-holding strength and economical site reuse',
  'Economical Silverwood runners and battens milled for slab centering support, shuttering bracing, and site scaffolding.',
  array[
    'https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=1200&q=80'
  ]
),
(
  'Neem Wood Utility Frames & Chowkhats',
  'neem-wood-utility-frames',
  'SKU #NM-215',
  (select id from cats where slug = 'sawn-sizes'),
  (select id from sp where slug = 'neem'),
  'Neem',
  'Local',
  'Commercial',
  'In Stock',
  false,
  '',
  0,
  false,
  0,
  true,
  'sawn',
  '{
    "lengths_ft": [7, 8, 9],
    "section_sizes": ["4\" × 2.5\"", "4\" × 3\"", "5\" × 3\""],
    "grades": ["Commercial", "Rough Sawn"],
    "allow_custom": true
  }'::jsonb,
  array['Doors & Windows', 'Construction & Formwork'],
  'Air-Seasoned (13–15% Moisture)',
  'Naturally insect & borer-repellent local hardwood',
  'Cost-effective Neem hardwood frames for interior bedroom doors, utility rooms, and agricultural/industrial sheds.',
  array[
    'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&w=1200&q=80'
  ]
),
(
  'Nandi & Mathi Structural Beams & Rafters',
  'nandi-mathi-structural-beams',
  'SKU #NM-502',
  (select id from cats where slug = 'round-logs'),
  (select id from sp where slug = 'mathi'),
  'Mathi',
  'Local',
  'Structural Grade',
  'Made to Order',
  false,
  '',
  0,
  false,
  0,
  true,
  'round_log',
  '{
    "girth_classes": ["Above 24\"", "Above 36\"", "Above 48\""],
    "length_ranges": ["10'' – 14''", "14'' – 18''", "Custom Length"],
    "unit_options": ["No. of Logs", "Estimated CFT"],
    "allow_custom": true
  }'::jsonb,
  array['Construction & Formwork', 'Stairs & Interiors'],
  'Heavy Structural Hardwood',
  'Exceptional load-bearing capacity for roof trusses & pillars',
  'Traditional South Indian Nandi and Mathi logs and heavy-section beams for heritage Mangalore-tile roofs, temple mandapams, and heavy structural spans.',
  array[
    'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1200&q=80'
  ]
),
(
  'Custom Sawmill Resawing & Planing Service',
  'custom-sawmill-resawing-planing',
  'SVC #MILL-01',
  (select id from cats where slug = 'construction-materials'),
  (select id from sp where slug = 'nandi'),
  'Nandi',
  'Local',
  'Custom Spec',
  'Made to Order',
  false,
  '',
  0,
  false,
  0,
  true,
  'standard',
  '{
    "spec_presets": ["Band-Saw Resawing (Custom Sizes)", "4-Side Thickness Planing", "Door Frame Grooving & Rebating"],
    "unit_label": "Loads / Lots",
    "allow_custom": true
  }'::jsonb,
  array['Doors & Windows', 'Furniture & Cabinets', 'Construction & Formwork'],
  'Custom Mill Processing',
  'Precision band-saw & thicknesser accuracy (±1mm)',
  'Submit your contractor cutting list or architectural schedule for custom band-saw resawing, four-side planing, and bulk site dispatch from our Mysuru mill.',
  array[
    'https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=1200&q=80'
  ]
)
on conflict (slug) do nothing;
