export type PropertyType = "SINGLE_FAMILY" | "CONDO" | "TOWNHOUSE" | "MULTI_FAMILY";

export type ListingStatus = "FOR_SALE" | "PENDING" | "PRICE_REDUCED" | "NEW_LISTING";

export type ListingSortBy =
  | "featured"
  | "price_asc"
  | "price_desc"
  | "newest"
  | "beds_desc"
  | "sqft_desc";

export type ParserMode = "RULE_BASED" | "LLM_API";

export type LeadStatus = "NEW" | "CONTACTED" | "SCHEDULED" | "CLOSED";

export type LeadSource =
  | "AI_SEARCH"
  | "AI_CHATBOT"
  | "ORGANIC_SEARCH"
  | "MAP_PIN"
  | "REFERRAL";

export type TourTimeSlot = "MORNING" | "AFTERNOON" | "EVENING";

export type AppRole = "BUYER" | "AGENT" | "ADMIN";

export type BackendRole = "ROLE_BUYER" | "ROLE_AGENT" | "ROLE_ADMIN";

export type AssistIntent = "SEARCH" | "ADVISE_LISTING" | "SCHEDULE_TOUR" | "FALLBACK";

export type ApiConnectionStatus = "mock" | "checking" | "live" | "degraded" | "offline";

export interface HealthResponse {
  status: "ok" | "degraded";
  version: string;
  adapterMode: "mock" | "api";
  database?: "up" | "down" | "not_configured" | null;
  llmMode?: ParserMode | null;
  timestamp: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  role: BackendRole;
  isActive: boolean;
}

export interface AuthLoginResponse {
  accessToken: string;
  tokenType: "Bearer";
  expiresIn: number;
  user: UserProfile;
}

export interface AssistChatRequest {
  message: string;
  activeListingId?: string | null;
}

export interface AssistChatResponse {
  intent: AssistIntent;
  reply: string;
  parsed?: AIParseResult | null;
  openTourForm?: boolean;
  suggestedListingId?: string | null;
  parserMode: ParserMode;
}

export interface PaginationMeta {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
}

export interface PaginatedResponse<T> {
  items: T[];
  pagination: PaginationMeta;
}

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface MapPosition {
  xPercent: number;
  yPercent: number;
}

export interface AgentSummary {
  name: string;
  title: string;
  email: string;
  phone: string;
}

export interface Listing {
  id: string;
  title: string;
  address: string;
  city: string;
  state: string;
  zipCode: string;
  price: number;
  beds: number;
  baths: number;
  sqft: number;
  lotSizeSqft: number | null;
  yearBuilt: number;
  propertyType: PropertyType;
  status: ListingStatus;
  hoaFeeMonthly: number;
  annualPropertyTax: number;
  annualInsuranceEstimate: number;
  description: string;
  amenities: string[];
  images: string[];
  coordinates: Coordinates;
  mapPosition: MapPosition;
  agent: AgentSummary;
  listedAt: string;
}

export interface ListingQueryParams {
  q?: string;
  city?: string;
  minPrice?: number;
  maxPrice?: number;
  minBeds?: number;
  minBaths?: number;
  minSqft?: number;
  propertyType?: PropertyType[];
  status?: ListingStatus;
  amenities?: string[];
  sortBy?: ListingSortBy;
  savedIds?: string[];
  savedOnly?: boolean;
  page?: number;
  pageSize?: number;
}

export interface ParsedFilters {
  q?: string;
  city?: string;
  minPrice?: number;
  maxPrice?: number;
  minBeds?: number;
  minBaths?: number;
  minSqft?: number;
  propertyTypes?: PropertyType[];
  amenities?: string[];
}

export interface FilterChip {
  key: string;
  label: string;
  value: string;
}

export interface AIParseRequest {
  query: string;
  context?: Record<string, unknown>;
}

export interface AIParseResult {
  originalQuery: string;
  parsedFilters: ParsedFilters;
  chips: FilterChip[];
  confidence: number;
  parserMode: ParserMode;
  fallbackUsed: boolean;
  summary: string;
  warnings: string[];
}

export interface Lead {
  id: string;
  listingId: string;
  listingTitle: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string | null;
  preferredDate: string;
  preferredTimeSlot: TourTimeSlot;
  message: string | null;
  status: LeadStatus;
  source: LeadSource;
  aiQueryUsed: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface LeadQueryParams {
  status?: LeadStatus;
  source?: LeadSource;
  q?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateLeadRequest {
  listingId: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone?: string | null;
  preferredDate: string;
  preferredTimeSlot: TourTimeSlot;
  message?: string | null;
  source: LeadSource;
  aiQueryUsed?: string | null;
}

export interface UpdateLeadRequest {
  status?: LeadStatus;
  preferredDate?: string;
  preferredTimeSlot?: TourTimeSlot;
  message?: string | null;
}

export interface PipelineBreakdownItem {
  status: LeadStatus;
  count: number;
  percentage: number;
}

export interface SourceBreakdownItem {
  source: LeadSource;
  count: number;
  percentage: number;
}

export interface DashboardStats {
  totalLeads: number;
  newLeads: number;
  contactedLeads: number;
  scheduledLeads: number;
  closedLeads: number;
  conversionRate: number;
  pipelineBreakdown: PipelineBreakdownItem[];
  sourceBreakdown: SourceBreakdownItem[];
  generatedAt: string;
}

export interface ApiErrorDetail {
  field: string;
  issue: string;
}

export interface ApiErrorPayload {
  code:
    | "BAD_REQUEST"
    | "UNAUTHORIZED"
    | "FORBIDDEN"
    | "NOT_FOUND"
    | "VALIDATION_ERROR"
    | "INTERNAL_ERROR";
  message: string;
  status: 400 | 401 | 403 | 404 | 422 | 500;
  details: ApiErrorDetail[];
  requestId: string;
  timestamp: string;
}

export interface ApiErrorEnvelope {
  error: ApiErrorPayload;
}
