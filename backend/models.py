
import enum
from typing import Optional

from pydantic import BaseModel, Field, HttpUrl


# ── Enums ──────────────────────────────────────────────────────────────────

class Severity(str, enum.Enum):
    """Severity level of an issue."""
    CRITICAL = "critical"
    WARNING = "warning"
    INFO = "info"
    PASS = "pass"
    


class AuditSection(str, enum.Enum):
    """Section of the audit."""
    TECHNICAL = "technical"
    ONPAGE = "onpage"
    CONTENT = "content"
    ARCHITECTURE = "architecture"
    LINKS = "links"
    METRICS = "metrics"
    LOCAL_SEO = "local_seo"


class PassStatus(str, enum.Enum):
    """Pass/fail status for a check."""
    PASS = "pass"
    FAIL = "fail"
    WARN = "warn"
    NA = "na"


# ── Issue / Check models ───────────────────────────────────────────────────

class AuditIssue(BaseModel):
    """A single finding in the audit."""
    id: str = Field(description="Unique identifier, e.g. '1.1.1'")
    title: str = Field(description="Short title of the check")
    description: str = Field(default="", description="Detailed description")
    severity: Severity = Field(default=Severity.INFO)
    status: PassStatus = Field(default=PassStatus.NA)
    recommendation: str = Field(default="", description="How to fix")
    details: Optional[str] = Field(default=None, description="Raw data / explanation")


class SectionResult(BaseModel):
    """Result of a single audit section."""
    section: AuditSection
    issues: list[AuditIssue] = Field(default_factory=list)
    score: float = Field(default=0.0, ge=0.0, le=100.0)
    summary: str = Field(default="", description="Human-readable summary")


# ── Page-level scan models ─────────────────────────────────────────────────

class PageMeta(BaseModel):
    """Extracted meta information from a page."""
    url: str
    title: str = ""
    description: str = ""
    h1: list[str] = Field(default_factory=list)
    h2: list[str] = Field(default_factory=list)
    h3: list[str] = Field(default_factory=list)
    canonical: str = ""
    robots: str = ""
    charset: str = ""
    viewport: str = ""
    language: str = ""
    favicon: str = ""
    og_title: str = ""
    og_description: str = ""
    og_image: str = ""
    twitter_card: str = ""


class PageHeaders(BaseModel):
    """HTTP response headers."""
    status_code: int = 200
    server: str = ""
    content_type: str = ""
    content_length: int = 0
    cache_control: str = ""
    x_frame_options: str = ""
    strict_transport_security: str = ""
    x_xss_protection: str = ""
    x_content_type_options: str = ""
    content_security_policy: str = ""
    page_size_bytes: int = 0
    load_time_ms: int = 0


class RobotsInfo(BaseModel):
    """Parsed robots.txt information."""
    raw: str = ""
    allowed_paths: list[str] = Field(default_factory=list)
    disallowed_paths: list[str] = Field(default_factory=list)
    sitemap: str = ""
    has_sitemap_directive: bool = False
    blocks_css: bool = False
    blocks_js: bool = False
    has_crawl_traps: bool = False


class SitemapInfo(BaseModel):
    """Parsed sitemap.xml information."""
    urls: list[str] = Field(default_factory=list)
    raw: str = ""
    url_count: int = 0
    last_modified: Optional[str] = None
    has_index: bool = False
    sub_sitemaps: list[str] = Field(default_factory=list)


class InternalLink(BaseModel):
    """An internal link found on a page."""
    href: str
    text: str
    is_internal: bool
    has_nofollow: bool


class PageLinks(BaseModel):
    """Link analysis for a page."""
    internal_links: list[InternalLink] = Field(default_factory=list)
    external_links: list[InternalLink] = Field(default_factory=list)
    broken_links: list[str] = Field(default_factory=list)
    total_internal: int = 0
    total_external: int = 0


class SchemaMarkup(BaseModel):
    """Schema.org structured data found on a page."""
    has_schema: bool = False
    types: list[str] = Field(default_factory=list)
    raw_json: str = ""
    errors: list[str] = Field(default_factory=list)


class CoreWebVitals(BaseModel):
    """Core Web Vitals metrics."""
    lcp_ms: Optional[float] = None
    inp_ms: Optional[float] = None
    cls_score: Optional[float] = None
    ttfb_ms: Optional[float] = None
    fcp_ms: Optional[float] = None
    fid_ms: Optional[float] = None
    speed_index_ms: Optional[float] = None
    total_blocking_ms: Optional[float] = None
    source: str = ""  # "lighthouse", "crux", "estimated"
    overall_rating: str = "unknown"  # good, needs_improvement, poor


class MobileInfo(BaseModel):
    """Mobile-friendliness information."""
    is_mobile_friendly: bool = False
    has_viewport_meta: bool = False
    has_font_size_too_small: bool = False
    has_tap_targets_too_close: bool = False
    has_content_wider_than_screen: bool = False
    has_interstitial: bool = False


# ── Scan result ────────────────────────────────────────────────────────────

class ScanResult(BaseModel):
    """Complete scan result for a single URL."""
    url: str
    scanned_at: str = ""
    page_meta: Optional[PageMeta] = None
    headers: Optional[PageHeaders] = None
    robots: Optional[RobotsInfo] = None
    sitemap: Optional[SitemapInfo] = None
    links: Optional[PageLinks] = None
    schema_markup: Optional[SchemaMarkup] = None
    cwv: Optional[CoreWebVitals] = None
    mobile: Optional[MobileInfo] = None
    sections: list[SectionResult] = Field(default_factory=list)
    overall_score: float = 0.0


# ── API request/response models ────────────────────────────────────────────

from pydantic import BaseModel

from pydantic import BaseModel

class ScanRequest(BaseModel):
    url: str
    depth: int = 1
    check_external_links: bool = False
class ScanResponse(BaseModel):
    """Response with scan result."""
    scan_id: str
    url: str
    status: str = "completed"  # pending, running, completed, failed
    result: Optional[ScanResult] = None
    error: Optional[str] = None
    scanned_at: str = ""


class HealthResponse(BaseModel):
    """Health check response."""
    status: str
    version: str
    uptime_seconds: float


class AuditChecklistItem(BaseModel):
    """A checklist item from the knowledge base."""
    id: str
    title: str
    category: str
    severity: Severity


class ChecklistResponse(BaseModel):
    """Available audit checklist items."""
    sections: dict[str, list[AuditChecklistItem]]

# ── Technical Scanner models ───────────────────────────────────────────────

class RobotsInfo(BaseModel):
    """Parsed robots.txt data."""
    raw: str = ""
    sitemap: str = ""
    has_sitemap_directive: bool = False
    disallowed_paths: list[str] = Field(default_factory=list)
    allowed_paths: list[str] = Field(default_factory=list)
    blocks_css: bool = False
    blocks_js: bool = False
    has_crawl_traps: bool = False


class SitemapInfo(BaseModel):
    """Parsed sitemap.xml data."""
    raw: str = ""
    has_index: bool = False
    sub_sitemaps: list[str] = Field(default_factory=list)
    urls: list[str] = Field(default_factory=list)
    url_count: int = 0
    last_modified: str = ""


class CoreWebVitals(BaseModel):
    """Core Web Vitals metrics."""
    lcp_ms: Optional[float] = None
    inp_ms: Optional[float] = None
    cls_score: Optional[float] = None


class MobileInfo(BaseModel):
    """Mobile-friendliness metrics."""
    is_mobile_friendly: bool = True
    has_interstitial: bool = False
    has_font_size_too_small: bool = False
    has_tap_targets_too_close: bool = False
    has_viewport_meta: bool = True