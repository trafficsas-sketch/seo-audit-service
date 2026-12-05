// ── Enums ──────────────────────────────────────────────────────────────────

export type Severity = "critical" | "warning" | "info" | "pass";

export type AuditSection = "technical" | "onpage" | "content" | "architecture";

export type PassStatus = "pass" | "fail" | "warn" | "na";

// ── Issue / Check models ───────────────────────────────────────────────────

export interface AuditIssue {
  id: string;
  title: string;
  description: string;
  severity: Severity;
  status: PassStatus;
  recommendation: string;
  details?: string;
}

export interface SectionResult {
  section: AuditSection;
  issues: AuditIssue[];
  score: number;
  summary: string;
}

// ── Page-level scan models ─────────────────────────────────────────────────

export interface PageMeta {
  url: string;
  title: string;
  description: string;
  h1: string[];
  h2: string[];
  h3: string[];
  canonical: string;
  robots: string;
  charset: string;
  viewport: string;
  language: string;
  favicon: string;
  og_title: string;
  og_description: string;
  og_image: string;
  twitter_card: string;
}

export interface PageHeaders {
  status_code: number;
  server: string;
  content_type: string;
  content_length: number;
  cache_control: string;
  x_frame_options: string;
  strict_transport_security: string;
  x_xss_protection: string;
  x_content_type_options: string;
  content_security_policy: string;
  page_size_bytes: number;
  load_time_ms: number;
}

export interface RobotsInfo {
  raw: string;
  sitemap: string;
  has_sitemap_directive: boolean;
  disallowed_paths: string[];
  allowed_paths: string[];
  blocks_css: boolean;
  blocks_js: boolean;
  has_crawl_traps: boolean;
}

export interface SitemapInfo {
  raw: string;
  has_index: boolean;
  sub_sitemaps: string[];
  urls: string[];
  url_count: number;
  last_modified: string;
}

export interface InternalLink {
  href: string;
  text: string;
  is_internal: boolean;
  has_nofollow: boolean;
}

export interface PageLinks {
  internal_links: InternalLink[];
  external_links: InternalLink[];
  broken_links: string[];
  total_internal: number;
  total_external: number;
}

export interface SchemaMarkup {
  has_schema: boolean;
  types: string[];
  raw_json: string;
  errors: string[];
}

export interface CoreWebVitals {
  lcp_ms: number | null;
  inp_ms: number | null;
  cls_score: number | null;
  ttfb_ms: number | null;
  fcp_ms: number | null;
  fid_ms: number | null;
  speed_index_ms: number | null;
  total_blocking_ms: number | null;
  source: string;
  overall_rating: string;
}

export interface MobileInfo {
  is_mobile_friendly: boolean;
  has_viewport_meta: boolean;
  has_font_size_too_small: boolean;
  has_tap_targets_too_close: boolean;
  has_content_wider_than_screen: boolean;
  has_interstitial: boolean;
}

// ── Scan result ────────────────────────────────────────────────────────────

export interface ScanResult {
  url: string;
  scanned_at: string;
  page_meta: PageMeta | null;
  headers: PageHeaders | null;
  robots: RobotsInfo | null;
  sitemap: SitemapInfo | null;
  links: PageLinks | null;
  schema_markup: SchemaMarkup | null;
  cwv: CoreWebVitals | null;
  mobile: MobileInfo | null;
  sections: SectionResult[];
  overall_score: number;
}

// ── API request/response models ────────────────────────────────────────────

export interface ScanRequest {
  url: string;
  depth: number;
}

export interface ScanResponse {
  scan_id: string;
  url: string;
  status: string;
  result: ScanResult | null;
  error: string | null;
  scanned_at: string;
}
