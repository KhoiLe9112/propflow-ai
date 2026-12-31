import type {
  AIParseRequest,
  AIParseResult,
  AppRole,
  AssistChatRequest,
  AssistChatResponse,
  AssistIntent,
  AuthLoginResponse,
  CreateLeadRequest,
  DashboardStats,
  HealthResponse,
  Lead,
  LeadQueryParams,
  Listing,
  ListingQueryParams,
  LoginRequest,
  PaginatedResponse,
  ParserMode,
  UpdateLeadRequest,
  UserProfile,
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

export interface AuthService {
  login(input: LoginRequest): Promise<AuthLoginResponse>;
  me(): Promise<UserProfile>;
}

export interface AssistApiService {
  chat(input: AssistChatRequest): Promise<AssistChatResponse>;
}

export type LoginModalReason = "default" | "session_expired" | "switch_agent";

export interface AuthContextValue {
  mode: "demo" | "jwt";
  role: AppRole;
  userLabel: string;
  user: UserProfile | null;
  isAuthenticated: boolean;
  authLoading: boolean;
  authError: string | null;
  sessionExpired: boolean;
  loginModalOpen: boolean;
  loginModalReason: LoginModalReason;
  switchDemoRole(role: Exclude<AppRole, "ADMIN">): void;
  hasRole(allowed: AppRole[]): boolean;
  signIn(email: string, password: string): Promise<UserProfile>;
  signOut(options?: { silent?: boolean }): void;
  openLoginModal(reason?: LoginModalReason): void;
  closeLoginModal(): void;
  clearAuthError(): void;
  dismissSessionExpired(): void;
}

export interface AssistReply {
  intent: AssistIntent;
  reply: string;
  parsed?: AIParseResult;
  openTourForm?: boolean;
  suggestedListingId?: string;
  parserMode?: ParserMode;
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
  auth: AuthService;
  listings: ListingService;
  aiSearch: AiSearchService;
  assist?: AssistApiService;
  leads: LeadService;
  stats: StatsService;
}
