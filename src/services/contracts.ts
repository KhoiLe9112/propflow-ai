import type {
  AIParseRequest,
  AIParseResult,
  AppRole,
  AssistIntent,
  CreateLeadRequest,
  DashboardStats,
  HealthResponse,
  Lead,
  LeadQueryParams,
  Listing,
  ListingQueryParams,
  PaginatedResponse,
  UpdateLeadRequest,
} from "@/domain/types";

export interface ListingService {
  list(params?: ListingQueryParams): Promise<PaginatedResponse<Listing>>;
  getById(id: string): Promise<Listing>;
}

export interface AiSearchService {
  parseQuery(input: AIParseRequest): Promise<AIParseResult>;
}

export interface LeadService {
  list(params?: LeadQueryParams): Promise<PaginatedResponse<Lead>>;
  create(payload: CreateLeadRequest): Promise<Lead>;
  updateStatus(id: string, payload: UpdateLeadRequest): Promise<Lead>;
  resetDemoData?(): Promise<void>;
}

export interface StatsService {
  getDashboardStats(): Promise<DashboardStats>;
}

export interface SystemService {
  getHealth(): Promise<HealthResponse>;
}

export interface AuthContextValue {
  mode: "demo" | "jwt";
  role: AppRole;
  userLabel: string;
  isAuthenticated: boolean;
  switchDemoRole(role: Exclude<AppRole, "ADMIN">): void;
  hasRole(allowed: AppRole[]): boolean;
}

export interface AssistReply {
  intent: AssistIntent;
  reply: string;
  parsed?: AIParseResult;
  openTourForm?: boolean;
  suggestedListingId?: string;
}

export interface AssistService {
  handleMessage(input: {
    message: string;
    activeListing?: Listing | null;
    allListings?: Listing[];
  }): Promise<AssistReply>;
}

export interface ServiceRegistry {
  mode: "mock" | "api";
  system: SystemService;
  listings: ListingService;
  aiSearch: AiSearchService;
  leads: LeadService;
  stats: StatsService;
}
