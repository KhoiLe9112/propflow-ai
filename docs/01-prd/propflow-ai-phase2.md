# PRD — PropFlow AI Phase 2 (Spring Boot 3 Backend, PostgreSQL, JWT RBAC & Assist API)

> **Trạng thái:** **Spec Ready (`feat/phase2-backend`)** — chờ `@Đệ UI` hoàn tất đặc tả Login/Sandbox & chuyển giao `@Đệ Dev`  
> **Phiên bản:** `v2.0.0` · **Ngày:** 2026-12-31 · **Chủ trì:** Đệ PM-BA  
> **Tài liệu liên quan:** [00-architecture.md](file:///D:/AntigravityTools/propflow-ai/docs/00-architecture.md) (`v2.0.0`) · [02-openapi.yaml](file:///D:/AntigravityTools/propflow-ai/docs/02-openapi.yaml) (`v2.0.0`) · [propflow-ai-mvp.md](file:///D:/AntigravityTools/propflow-ai/docs/01-prd/propflow-ai-mvp.md) (Phase 1 — ĐÃ PASS Gate 2)  
> **Ngôn ngữ tài liệu:** Tiếng Việt (nội bộ). **UI copy / API error messages:** Tiếng Anh chuẩn (`en-US`).

---

## 1. Bối cảnh & Mục tiêu Phase 2

Phase 1 của **PropFlow AI** đã đạt Gate 2 **`GO`** (23/23 AC, `BUG-01..12` fixed), merge lên `main` (`6c889ce`) và đang chạy live miễn phí trên **Cloudflare Pages** ([propflow-ai.pages.dev](https://propflow-ai.pages.dev), HTTP `200`).

**Phase 2** bổ sung Backend thật chuẩn production để chứng minh năng lực **Fullstack Java + Spring Boot 3 + PostgreSQL + Docker + Spring Security JWT** mà vẫn giữ **100% tương thích ngược** cho bản demo static trên Cloudflare Pages:

1. Dựng REST API **`backend/`** bằng **Spring Boot 3 (Java 21)** + **PostgreSQL 16** + **Flyway migration**, đóng gói qua **multi-stage Dockerfile** + **`docker-compose.yml`**.
2. Áp dụng **Spring Security + JWT (`BearerAuth`)** bảo vệ thật các endpoint Agent CRM (`GET /leads`, `PATCH /leads/{id}`, `GET /dashboard/stats`) và `GET /auth/me`.
3. Chuyển xử lý **AI Search (`POST /search/ai-parse`)** và **PropFlow Assist (`POST /assist/chat`)** lên Backend với **rule-based fallback ($0 phí API)**, lưu `search_audit_logs` và mở sẵn hook **LLM Function Calling** qua biến môi trường `LLM_API_KEY`.
4. Nối FE `HttpAdapters` & `AuthContext` mode `jwt` theo đúng hợp đồng `docs/02-openapi.yaml v2.0.0`, **không phá vỡ** `NEXT_PUBLIC_DATA_SOURCE=mock` / `NEXT_PUBLIC_AUTH_MODE=demo`.

---

## 2. Phạm vi (In-Scope / Out-of-Scope)

### In-Scope (Phase 2)
- Backend `backend/` Spring Boot 3 (Java 21, Maven, Spring Web, Data JPA, Validation, Security, Flyway, PostgreSQL Driver, JJWT).
- Multi-stage **`backend/Dockerfile`** (`maven:3.9-eclipse-temurin-21` → `eclipse-temurin:21-jre-alpine`) và **`docker-compose.yml`** (`postgres:16-alpine` + `propflow-api` kèm healthcheck).
- Flyway migrations: **`V1__init_schema.sql`** (`users`, `listings`, `leads`, `search_audit_logs`, FK, CHECK, indexes) và **`V2__seed_data.sql`** (14 listings + 8 leads khớp seed Phase 1 + 2 demo users).
- Đủ **11 endpoints** khớp 1-1 [02-openapi.yaml](file:///D:/AntigravityTools/propflow-ai/docs/02-openapi.yaml) **`v2.0.0`**, gồm Auth (`POST /auth/login`, `GET /auth/me`) và Assist (`POST /assist/chat`).
- RBAC thật bằng Spring Security + JWT (`ROLE_BUYER`, `ROLE_AGENT`, `ROLE_ADMIN`), lỗi chuẩn `ApiErrorEnvelope` (`400`, `401`, `403`, `404`, `422`, `500`).
- Rule-based parser & PropFlow Assist 3 tác vụ (`SEARCH`, `ADVISE_LISTING`, `SCHEDULE_TOUR` + `FALLBACK`) phía server + hook gọi LLM Function Calling khi cấu hình `LLM_API_KEY`.
- CORS cấu hình cho `http://localhost:3000`, `http://127.0.0.1:4173`, `https://propflow-ai.pages.dev`, `https://*.propflow-ai.pages.dev`.
- Cập nhật FE `src/services/adapters/http/httpAdapters.ts`, `AuthContext` (`jwt` mode) và tích hợp UI Login/Sandbox + badge API + màn `401`/`403`/offline (theo spec của `@Đệ UI`).
- Giữ nguyên tương thích ngược **`NEXT_PUBLIC_DATA_SOURCE=mock`** và **`NEXT_PUBLIC_AUTH_MODE=demo`** cho bản static Cloudflare Pages.

### Out-of-Scope (Để Phase 3 / sau này)
- Tự đăng ký tài khoản công khai (`/auth/register`), quên mật khẩu, xác thực email, OAuth2/Social Login.
- Refresh token rotation / Redis session blacklist (Phase 2 dùng stateless JWT có `expiresIn` cấu hình qua env, logout xóa token ở client).
- Yêu cầu bắt buộc API key LLM trả phí (mặc định luôn chạy `RULE_BASED` $0).
- CRUD Admin quản lý listings (`POST/PATCH/DELETE /listings`), upload ảnh S3/R2.
- Deploy BE/DB lên cloud trả phí (VPS/Render/Railway/Fly.io — thực hiện ở bước release riêng khi người dùng chốt host).
- WebSocket real-time notification, thanh toán, e-signature, kết nối MLS/IDX thật.
- Thay đổi route, design tokens hoặc bản đồ `Leaflet + OpenStreetMap` đã duyệt ở Phase 1.

---

## 3. Chiến lược Build & Ràng buộc Môi trường

- **Thực trạng máy local (31/12/2026):** Đã có **Docker CLI `29.2.1`** (daemon chưa bật), **chưa cài Java / Maven local**.
- **Hệ quả thiết kế bắt buộc:**
  - Mọi bước biên dịch, đóng gói và chạy backend thực hiện qua **Docker multi-stage build**:
    - Builder stage: `maven:3.9-eclipse-temurin-21`
    - Runtime stage: `eclipse-temurin:21-jre-alpine` (non-root user, expose `8080`, `HEALTHCHECK` gọi `/api/v1/health`)
  - Không phụ thuộc JDK/Maven trên host khi review hoặc chạy `docker compose up --build`.
  - Khi Docker daemon chưa bật, `@Đệ Dev` / `@Đệ QA` vẫn kiểm tra tĩnh cấu trúc YAML/SQL/Java/Pom/Dockerfile và FE `typecheck`/`lint`/`build`, đồng thời **ghi rõ phần runtime Docker chưa kiểm chứng** nếu daemon chưa được bật.

---

## 4. User Stories

- **US-P2-01 (Buyer / Reviewer — Public Search & Assist):** Là người mua nhà hoặc nhà tuyển dụng xem demo, tôi muốn duyệt listings, tìm kiếm bằng ngôn ngữ tự nhiên (`POST /search/ai-parse`), trò chuyện với `PropFlow Assist` (`POST /assist/chat`) và đặt lịch xem nhà (`POST /leads`) **mà không cần đăng nhập**.
- **US-P2-02 (Buyer — Auth & Access Boundary):** Là `ROLE_BUYER`, tôi có thể đăng nhập bằng tài khoản sandbox `buyer@propflow-ai.example`, xem thông tin cá nhân qua `GET /auth/me`, và nếu cố truy cập màn/API Agent CRM tôi sẽ nhận phản hồi `403 Forbidden` rõ ràng thay vì thấy dữ liệu lead của khách hàng khác.
- **US-P2-03 (Agent — Protected CRM & Persistence):** Là `ROLE_AGENT`, tôi đăng nhập bằng `agent@propflow-ai.example`, xem danh sách leads (`GET /leads`), cập nhật trạng thái pipeline (`PATCH /leads/{id}`), xem thống kê chuyển đổi (`GET /dashboard/stats`), và mọi thay đổi được lưu bền vững trong PostgreSQL kể cả sau khi restart server.
- **US-P2-04 (Platform Engineer — Zero-Key AI & Clean Operations):** Là người vận hành demo, tôi muốn chạy toàn bộ BE + DB chỉ bằng `docker compose up`, không cần cung cấp `LLM_API_KEY` (tự fallback `RULE_BASED`), và kiểm tra sức khỏe DB + chế độ AI ngay trên `GET /api/v1/health`.

---

## 5. Thiết kế Database Schema (PostgreSQL 16 + Flyway)

Migration đặt tại `backend/src/main/resources/db/migration/`.

### 5.1 `V1__init_schema.sql`

| Bảng | Cột chính & Kiểu dữ liệu | Ràng buộc / FK / CHECK | Index |
|---|---|---|---|
| **`users`** | `id VARCHAR(64) PK`, `email VARCHAR(160) NOT NULL`, `password_hash VARCHAR(100) NOT NULL` (BCrypt), `full_name VARCHAR(100) NOT NULL`, `role VARCHAR(20) NOT NULL`, `is_active BOOLEAN NOT NULL DEFAULT TRUE`, `created_at TIMESTAMPTZ NOT NULL`, `updated_at TIMESTAMPTZ NOT NULL` | `UNIQUE (email)` (lưu lowercase), `CHECK (role IN ('ROLE_BUYER', 'ROLE_AGENT', 'ROLE_ADMIN'))` | `idx_users_email` (unique), `idx_users_role` |
| **`listings`** | `id VARCHAR(64) PK`, `title VARCHAR(180) NOT NULL`, `address VARCHAR(200) NOT NULL`, `city VARCHAR(80) NOT NULL`, `state CHAR(2) NOT NULL`, `zip_code CHAR(5) NOT NULL`, `price NUMERIC(12,2) NOT NULL`, `beds INTEGER NOT NULL`, `baths NUMERIC(4,1) NOT NULL`, `sqft INTEGER NOT NULL`, `lot_size_sqft INTEGER NULL`, `year_built INTEGER NOT NULL`, `property_type VARCHAR(24) NOT NULL`, `status VARCHAR(24) NOT NULL`, `hoa_fee_monthly NUMERIC(10,2) NOT NULL DEFAULT 0`, `annual_property_tax NUMERIC(10,2) NOT NULL DEFAULT 0`, `annual_insurance_estimate NUMERIC(10,2) NOT NULL DEFAULT 0`, `description TEXT NOT NULL`, `amenities JSONB NOT NULL DEFAULT '[]'::jsonb`, `images JSONB NOT NULL DEFAULT '[]'::jsonb`, `lat DOUBLE PRECISION NOT NULL`, `lng DOUBLE PRECISION NOT NULL`, `map_x_percent DOUBLE PRECISION NOT NULL`, `map_y_percent DOUBLE PRECISION NOT NULL`, `agent_name VARCHAR(100) NOT NULL`, `agent_title VARCHAR(120) NOT NULL`, `agent_email VARCHAR(160) NOT NULL`, `agent_phone VARCHAR(40) NOT NULL`, `listed_at TIMESTAMPTZ NOT NULL`, `created_at TIMESTAMPTZ NOT NULL`, `updated_at TIMESTAMPTZ NOT NULL` | `CHECK (price >= 0)`, `CHECK (beds >= 0)`, `CHECK (baths >= 0)`, `CHECK (sqft >= 0)`, `CHECK (year_built BETWEEN 1800 AND 2100)`, `CHECK (property_type IN ('SINGLE_FAMILY','CONDO','TOWNHOUSE','MULTI_FAMILY'))`, `CHECK (status IN ('FOR_SALE','PENDING','PRICE_REDUCED','NEW_LISTING'))`, `CHECK (lat BETWEEN -90 AND 90)`, `CHECK (lng BETWEEN -180 AND 180)` | `idx_listings_city`, `idx_listings_price`, `idx_listings_beds_baths`, `idx_listings_type_status`, `idx_listings_listed_at`, `idx_listings_amenities_gin` (`GIN (amenities)`) |
| **`leads`** | `id VARCHAR(64) PK`, `listing_id VARCHAR(64) NOT NULL`, `buyer_name VARCHAR(100) NOT NULL`, `buyer_email VARCHAR(160) NOT NULL`, `buyer_phone VARCHAR(30) NULL`, `preferred_date DATE NOT NULL`, `preferred_time_slot VARCHAR(16) NOT NULL`, `message TEXT NULL`, `status VARCHAR(16) NOT NULL DEFAULT 'NEW'`, `source VARCHAR(24) NOT NULL`, `ai_query_used VARCHAR(300) NULL`, `created_at TIMESTAMPTZ NOT NULL`, `updated_at TIMESTAMPTZ NOT NULL` | `FK (listing_id) REFERENCES listings(id) ON DELETE RESTRICT`, `CHECK (preferred_time_slot IN ('MORNING','AFTERNOON','EVENING'))`, `CHECK (status IN ('NEW','CONTACTED','SCHEDULED','CLOSED'))`, `CHECK (source IN ('AI_SEARCH','AI_CHATBOT','ORGANIC_SEARCH','MAP_PIN','REFERRAL'))` | `idx_leads_listing_id`, `idx_leads_status`, `idx_leads_source`, `idx_leads_created_at DESC` |
| **`search_audit_logs`** | `id BIGSERIAL PK`, `endpoint VARCHAR(24) NOT NULL`, `raw_query VARCHAR(300) NOT NULL`, `intent VARCHAR(24) NULL`, `parser_mode VARCHAR(20) NOT NULL`, `fallback_used BOOLEAN NOT NULL DEFAULT FALSE`, `confidence NUMERIC(4,3) NULL`, `result_count INTEGER NULL`, `user_id VARCHAR(64) NULL`, `latency_ms INTEGER NOT NULL DEFAULT 0`, `created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()` | `FK (user_id) REFERENCES users(id) ON DELETE SET NULL`, `CHECK (endpoint IN ('AI_SEARCH','AI_CHATBOT'))`, `CHECK (parser_mode IN ('RULE_BASED','LLM_API'))`, `CHECK (intent IS NULL OR intent IN ('SEARCH','ADVISE_LISTING','SCHEDULE_TOUR','FALLBACK'))` | `idx_audit_endpoint_created` (`endpoint, created_at DESC`), `idx_audit_parser_mode` |

> **Lưu ý:** Trường `listingTitle` trong response `Lead` được lấy qua join/projection từ `listings.title` (không lưu trùng cột để tránh lệch dữ liệu). `updated_at` cập nhật tự động qua JPA `@PreUpdate`.

### 5.2 `V2__seed_data.sql` (Dữ liệu mẫu)
1. **14 Listings** — đồng bộ 100% ID, tọa độ, giá, ảnh Unsplash sạch (`/images/listings/...`) và tiện ích từ [seedListings.ts](file:///D:/AntigravityTools/propflow-ai/src/data/seedListings.ts):
   - Austin (`lst-aus-001`..`004`), Seattle (`lst-sea-001`..`004`), Denver (`lst-den-001`..`003`), Raleigh (`lst-ral-001`..`003`).
2. **8 Leads** — đồng bộ 100% từ [seedLeads.ts](file:///D:/AntigravityTools/propflow-ai/src/data/seedLeads.ts):
   - Status: `3 NEW`, `2 CONTACTED`, `2 SCHEDULED`, `1 CLOSED` ⇒ **`conversionRate = 37.5%`** (công thức `(SCHEDULED + CLOSED) / totalLeads * 100`).
   - Source: `3 AI_SEARCH`, `1 AI_CHATBOT`, `2 ORGANIC_SEARCH`, `1 MAP_PIN`, `1 REFERRAL`.
3. **2 Demo Sandbox Users:**
   - `buyer@propflow-ai.example` — `full_name: "Alex Chen"`, `role: "ROLE_BUYER"`, `is_active: true`.
   - `agent@propflow-ai.example` — `full_name: "Hannah Brooks"`, `role: "ROLE_AGENT"`, `is_active: true`.

> [!WARNING]
> **Cảnh báo bảo mật về mật khẩu Demo Users:**
> - **Mật khẩu dev chỉ dùng cho môi trường local / sandbox** — đọc từ biến môi trường `SEED_DEMO_BUYER_PASSWORD` và `SEED_DEMO_AGENT_PASSWORD` (hoặc tạo hash BCrypt tại bootstrap `DemoUserSeeder` chạy khi profile `local`/`sandbox` bật; không hardcode mật khẩu production trong Git hay tài liệu public).
> - Khi deploy công khai, **bắt buộc** ghi đè `JWT_SECRET` (ngẫu nhiên ≥ 256-bit) và tắt/đổi mật khẩu seed mặc định. Không bao giờ trả `password_hash` trong bất kỳ API response nào.

---

## 6. Ma trận Phân quyền RBAC (Spring Security + JWT)

Toàn bộ API dùng base path **`/api/v1`**, stateless session (`SessionCreationPolicy.STATELESS`), xác thực bằng header **`Authorization: Bearer <jwt>`**.

| Method & Path | Quyền truy cập | Thiếu / sai JWT | Sai Role (`ROLE_BUYER`) | Ghi chú |
|---|---|---|---|---|
| `GET /health` | **Public** | `200 OK` | `200 OK` | Bổ sung `database` (`up`/`down`) và `llmMode` (`RULE_BASED`/`LLM_API`) tùy chọn |
| `POST /auth/login` | **Public** | `200 OK` / `401` nếu sai credentials | `200 OK` | Kiểm tra BCrypt + `is_active`, trả JWT + `user` |
| `GET /auth/me` | **Authenticated** (mọi role: `BUYER`, `AGENT`, `ADMIN`) | **`401 UNAUTHORIZED`** | `200 OK` | Đọc user từ `SecurityContext` JWT |
| `GET /listings` | **Public** | `200 OK` | `200 OK` | Filter/sort/paginate trong PostgreSQL |
| `GET /listings/{id}` | **Public** | `200 OK` / `404` | `200 OK` / `404` | Trả full listing detail |
| `POST /search/ai-parse` | **Public** | `200 OK` | `200 OK` | Rule-based mặc định (hook LLM), ghi `search_audit_logs` |
| `POST /assist/chat` | **Public** | `200 OK` | `200 OK` | 3 tác vụ + fallback, ghi `search_audit_logs` |
| `POST /leads` | **Public** | `201 Created` | `201 Created` | Buyer gửi yêu cầu xem nhà không cần đăng nhập; validate `preferredDate >= today`, FK `listingId` |
| `GET /leads` | **`ROLE_AGENT`, `ROLE_ADMIN`** | **`401 UNAUTHORIZED`** | **`403 FORBIDDEN`** | Danh sách leads CRM (phân trang, lọc `status`/`source`/`q`) |
| `PATCH /leads/{id}` | **`ROLE_AGENT`, `ROLE_ADMIN`** | **`401 UNAUTHORIZED`** | **`403 FORBIDDEN`** | Cập nhật `status`, `preferredDate`, `preferredTimeSlot`, `message` |
| `GET /dashboard/stats` | **`ROLE_AGENT`, `ROLE_ADMIN`** | **`401 UNAUTHORIZED`** | **`403 FORBIDDEN`** | Aggregate KPI từ PostgreSQL |

- `RestAuthEntryPoint` trả JSON **`ApiErrorEnvelope`** (`status: 401`, `code: "UNAUTHORIZED"`, message tiếng Anh `"Authentication is required to access this resource."` hoặc `"Invalid email or password."` cho `/auth/login`).
- `RestAccessDeniedHandler` trả JSON **`ApiErrorEnvelope`** (`status: 403`, `code: "FORBIDDEN"`, message `"You do not have permission to access this resource."`).

---

## 7. AI Search & PropFlow Assist (Rule-Based Fallback + LLM Hook)

### 7.1 Contract `POST /api/v1/assist/chat`
- **Request:** `{ "message": string (1..500), "activeListingId"?: string | null }`
- **Response (`200`):**
  ```json
  {
    "intent": "SEARCH | ADVISE_LISTING | SCHEDULE_TOUR | FALLBACK",
    "reply": "Human-readable English reply",
    "parsed": null,
    "openTourForm": false,
    "suggestedListingId": null,
    "parserMode": "RULE_BASED"
  }
  ```
- Quy tắc intent backend giữ tương đương `src/services/assist/index.ts` ở Phase 1:
  1. **`SCHEDULE_TOUR`**: nhận diện từ khóa `tour|visit|viewing|schedule|book|walkthrough|appointment` → `openTourForm: true`, `suggestedListingId` = `activeListingId` (nếu có) hoặc gợi ý đầu tiên.
  2. **`ADVISE_LISTING`**: nhận diện từ khóa `advise|analyze|mortgage|payment|monthly|afford|sqft|worth|value|compare|hoa|tax` → nếu có `activeListingId` hợp lệ, tính monthly payment (mặc định 20% down, 6.5% APR, 30y), so sánh `price/sqft` với trung bình cùng thành phố trong PostgreSQL, tóm tắt tiện ích.
  3. **`SEARCH`**: chạy `RuleBasedQueryParser` + truy vấn đếm số nhà khớp trong PostgreSQL → trả `parsed` (`AIParseResult`) và số kết quả thực tế.
  4. **`FALLBACK`**: chuỗi rỗng/không nhận diện được filter → hướng dẫn câu mẫu tiếng Anh.

### 7.2 Kiến trúc Hook LLM Function Calling (Không bắt buộc API key)
- Thiết kế interface `AiParserPort` / `LlmProviderClient` trong `backend/.../service/llm/`:
  - Mặc định `LLM_ENABLED=false` hoặc `LLM_API_KEY` rỗng → luôn chạy **`RULE_BASED`** (`parserMode: "RULE_BASED"`, `llmMode: "RULE_BASED"` trên `/health`).
  - Khi bật `LLM_ENABLED=true` và có `LLM_API_KEY`: gọi provider cấu hình qua `LLM_PROVIDER` / `LLM_MODEL` với timeout ngắn (vd. `4s`), map tool calls (`searchListings`, `adviseOnListing`, `createTourLead`). Nếu timeout, lỗi HTTP `429/5xx` hoặc output JSON không hợp lệ → **tự động fallback về `RULE_BASED`**, đặt `fallbackUsed: true` và ghi `warnings`, tuyệt đối không trả lỗi `500` cho người dùng.

---

## 8. CORS, Biến Môi trường & Tương thích Ngược

### 8.1 Backend Environment Variables (`backend/` + `docker-compose.yml`)
| Biến | Mặc định local (dev/compose) | Ghi chú |
|---|---|---|
| `SPRING_DATASOURCE_URL` | `jdbc:postgresql://postgres:5432/propflow` | Dùng service name trong Compose |
| `SPRING_DATASOURCE_USERNAME` | `propflow` | Override trên server thật |
| `SPRING_DATASOURCE_PASSWORD` | *(dev-only via `.env`)* | Bắt buộc đổi ngoài local |
| `JWT_SECRET` | *(dev-only placeholder ≥ 32 bytes)* | Bắt buộc secret ngẫu nhiên ≥ 256-bit ở prod |
| `JWT_EXPIRATION_SECONDS` | `3600` (1 giờ) | Stateless access token TTL |
| `CORS_ALLOWED_ORIGIN_PATTERNS` | `http://localhost:3000,http://127.0.0.1:4173,https://propflow-ai.pages.dev,https://*.propflow-ai.pages.dev` | Khớp pattern preview Cloudflare Pages |
| `SEED_DEMO_USERS_ENABLED` | `true` (chỉ profile `local`/`sandbox`) | Tạo 2 demo users nếu chưa có |
| `SEED_DEMO_BUYER_PASSWORD` | *(đọc từ `.env`, không hardcode prod)* | Password dev cho `buyer@propflow-ai.example` |
| `SEED_DEMO_AGENT_PASSWORD` | *(đọc từ `.env`, không hardcode prod)* | Password dev cho `agent@propflow-ai.example` |
| `LLM_ENABLED` | `false` | `false` = `$0` rule-based |
| `LLM_API_KEY` | *(trống)* | Không commit vào Git |
| `LLM_PROVIDER` / `LLM_MODEL` | *(trống)* | Hook sẵn cho OpenAI / Gemini / Anthropic |

### 8.2 Frontend Environment Variables (`.env.example` / Cloudflare Pages)
- Bản static **Cloudflare Pages** giữ nguyên mặc định:
  - `NEXT_PUBLIC_DATA_SOURCE=mock`
  - `NEXT_PUBLIC_AUTH_MODE=demo`
  - `NEXT_PUBLIC_MAP_PROVIDER=leaflet`
  - `NEXT_PUBLIC_AI_PARSER_MODE=rule_based`
- Khi chạy kết nối Backend Phase 2:
  - `NEXT_PUBLIC_DATA_SOURCE=api`
  - `NEXT_PUBLIC_AUTH_MODE=jwt`
  - `NEXT_PUBLIC_API_BASE_URL=http://localhost:8080/api/v1`

---

## 9. Trạng thái Happy / Empty / Loading / Error / Edge Cases

| Kịch bản | Hành vi mong đợi |
|---|---|
| **Happy** | Login thành công lưu token `propflow_jwt_token`, gọi `GET /auth/me` hiển thị đúng tên + role; `ROLE_AGENT` xem & cập nhật pipeline leads lưu DB; `ROLE_BUYER` dùng Search/Assist/Tour Form bình thường. |
| **Empty** | Tìm kiếm không khớp nhà → `items: []`, `totalItems: 0`, `totalPages: 0`, `hasNextPage: false`. CRM khi lọc không có lead → danh sách rỗng + `conversionRate: 0` (tránh chia `0`). |
| **Loading** | Nút Sign In, gửi Assist chat, cập nhật trạng thái lead hiển thị trạng thái pending/spinner và chống double-submit. |
| **401 Unauthorized** | Token thiếu/hết hạn/chữ ký sai → API trả `401 ApiErrorEnvelope`; FE xóa token cũ và mở màn/thông báo đăng nhập tiếng Anh (`"Your session has expired. Please sign in again."`). |
| **403 Forbidden** | `ROLE_BUYER` truy cập `/crm` hoặc gọi `/leads`, `/dashboard/stats` → API trả `403 ApiErrorEnvelope`; FE hiển thị màn Access Denied rõ ràng (không lộ dữ liệu CRM, có nút chuyển sang Sandbox Agent login hoặc quay về `/buy`). |
| **Backend / DB Offline** | Mất kết nối API hoặc `postgres` down → `/health` trả `503` hoặc `200` với `status: "degraded", database: "down"` (tùy cấu hình probe, chốt trả `200 degraded` nếu Spring Boot còn sống để FE hiển thị banner `"API database is temporarily unavailable"`). |
| **Validation / Edge** | `minPrice > maxPrice` ở `GET /listings` → `400 BAD_REQUEST`; ở `POST /search/ai-parse` → tự swap biên + cảnh báo. `preferredDate < today` hoặc email sai ở `POST /leads` → `422 VALIDATION_ERROR`. `listingId` không tồn tại ở `POST /leads` → `404 NOT_FOUND`. `activeListingId` không tồn tại ở `POST /assist/chat` → bỏ qua gracefully kèm cảnh báo ngắn hoặc `404` (chốt xử lý graceful trả `FALLBACK` note để tránh vỡ chat UX nếu listing vừa đổi; nếu cần strict check ghi rõ trong test). `PATCH /leads/{id}` với JSON rỗng `{}` → `400 BAD_REQUEST`. |

---

## 10. Acceptance Criteria (`AC-P2-*`)

### Auth & JWT
- **`AC-P2-AUTH-01` (P0 — Login thành công):**
  - **Given** DB đã seed tài khoản `agent@propflow-ai.example` (`ROLE_AGENT`),
  - **When** client gọi `POST /api/v1/auth/login` với email và password hợp lệ,
  - **Then** trả `200 OK` kèm `accessToken` (JWT 3 phần hợp lệ), `tokenType: "Bearer"`, `expiresIn > 0` và `user: { id, email, fullName, role: "ROLE_AGENT", isActive: true }` (không chứa `passwordHash`).
- **`AC-P2-AUTH-02` (P0 — Login sai thông tin):**
  - **Given** backend đang hoạt động,
  - **When** client gọi `POST /api/v1/auth/login` với sai mật khẩu hoặc email không tồn tại,
  - **Then** trả `401 Unauthorized` theo chuẩn `ApiErrorEnvelope` với `error.code = "UNAUTHORIZED"` và không lộ email đó có tồn tại hay không.
- **`AC-P2-AUTH-03` (P0 — `GET /auth/me`):**
  - **Given** người dùng đã đăng nhập với JWT hợp lệ (cả `ROLE_BUYER` hoặc `ROLE_AGENT`),
  - **When** gọi `GET /api/v1/auth/me` với header `Authorization: Bearer <token>`,
  - **Then** trả `200 OK` đúng profile của token; khi không gửi token, token sai chữ ký hoặc hết hạn thì trả `401 UNAUTHORIZED`.

### RBAC (Spring Security)
- **`AC-P2-RBAC-01` (P0 — Public Endpoints):**
  - **Given** request không có header `Authorization`,
  - **When** gọi `GET /health`, `GET /listings`, `GET /listings/lst-aus-001`, `POST /search/ai-parse`, `POST /assist/chat`, `POST /leads` (payload hợp lệ),
  - **Then** tất cả đều không bị chặn `401/403` (`200 OK` hoặc `201 Created`).
- **`AC-P2-RBAC-02` (P0 — Protected Endpoints thiếu token):**
  - **Given** request không có `Authorization`,
  - **When** gọi `GET /leads`, `PATCH /leads/lead-001`, `GET /dashboard/stats`,
  - **Then** đều trả `401 Unauthorized` với `error.code = "UNAUTHORIZED"`.
- **`AC-P2-RBAC-03` (P0 — `ROLE_BUYER` bị chặn CRM):**
  - **Given** JWT hợp lệ của `buyer@propflow-ai.example` (`ROLE_BUYER`),
  - **When** gọi `GET /leads`, `PATCH /leads/lead-001`, `GET /dashboard/stats`,
  - **Then** đều trả `403 Forbidden` với `error.code = "FORBIDDEN"`.
- **`AC-P2-RBAC-04` (P0 — `ROLE_AGENT` / `ROLE_ADMIN` được phép):**
  - **Given** JWT hợp lệ của `agent@propflow-ai.example` (`ROLE_AGENT`),
  - **When** gọi `GET /leads`, `PATCH /leads/lead-001` (`{ "status": "CONTACTED" }`), `GET /dashboard/stats`,
  - **Then** đều trả `200 OK` với dữ liệu cập nhật khớp DB.

### PostgreSQL Persistence & Flyway
- **`AC-P2-DB-01` (P0 — Flyway Schema & Seed khớp Phase 1):**
  - **Given** database PostgreSQL trống mới khởi tạo,
  - **When** `propflow-api` khởi động và chạy Flyway `V1` + `V2`,
  - **Then** tồn tại đủ 4 bảng (`users`, `listings`, `leads`, `search_audit_logs`), đúng `14` listings, `8` leads (`3 NEW`, `2 CONTACTED`, `2 SCHEDULED`, `1 CLOSED`), `2` demo users; `GET /dashboard/stats` trả `conversionRate = 37.5`.
- **`AC-P2-DB-02` (P0 — Dữ liệu bền vững qua restart):**
  - **Given** `POST /leads` tạo lead mới (`source: "AI_CHATBOT"`) và `PATCH /leads/{id}` đổi trạng thái sang `SCHEDULED`,
  - **When** restart container `propflow-api`,
  - **Then** `GET /leads` và `GET /dashboard/stats` vẫn trả đúng lead mới và trạng thái `SCHEDULED`.
- **`AC-P2-DB-03` (P1 — Validation & FK Integrity):**
  - **Given** backend đang chạy với PostgreSQL,
  - **When** gửi `POST /leads` với `listingId` không tồn tại / email sai / `preferredDate` trong quá khứ, hoặc `GET /listings?minPrice=900000&maxPrice=400000`,
  - **Then** trả lần lượt `404 NOT_FOUND`, `422 VALIDATION_ERROR` (có `details[]`), `400 BAD_REQUEST` theo đúng `ApiErrorEnvelope`.

### AI Search & PropFlow Assist
- **`AC-P2-AI-01` (P0 — Server-side AI Search Parser & Audit Log):**
  - **Given** `LLM_ENABLED=false` (không có `LLM_API_KEY`),
  - **When** gọi `POST /search/ai-parse` với `"2-bedroom home under $650k with backyard"` hoặc `"between $900k and $500k"` hoặc `"asdfghjkl 123"`,
  - **Then** trả `200 OK` đúng filters/chips (`parserMode: "RULE_BASED"`), tự swap biên giá kèm warning, trả `fallbackUsed: true` cho chuỗi vô nghĩa, và ghi 1 dòng vào `search_audit_logs` (`endpoint = 'AI_SEARCH'`).
- **`AC-P2-AI-02` (P0 — `POST /assist/chat` đủ 3 tác vụ + Fallback):**
  - **Given** `LLM_ENABLED=false`,
  - **When** gọi `POST /assist/chat` lần lượt với câu tìm nhà, `"Analyze this home"` (kèm `activeListingId: "lst-aus-001"`), `"Schedule a tour"` và câu vô nghĩa,
  - **Then** trả đúng `intent` (`SEARCH`, `ADVISE_LISTING`, `SCHEDULE_TOUR`, `FALLBACK`), `parserMode: "RULE_BASED"`, `openTourForm: true` cho `SCHEDULE_TOUR`, `parsed` hợp lệ cho `SEARCH`, và ghi log vào `search_audit_logs` (`endpoint = 'AI_CHATBOT'`).
- **`AC-P2-AI-03` (P1 — LLM Hook Fallback An Toàn):**
  - **Given** `LLM_ENABLED=true` nhưng `LLM_API_KEY` trống hoặc LLM provider lỗi/timeout,
  - **When** gọi `POST /search/ai-parse` hoặc `POST /assist/chat`,
  - **Then** không trả `500`, tự động fallback về `RULE_BASED` (`fallbackUsed: true` đối với `/search/ai-parse`) và log warning.

### CORS, Docker Multi-Stage & FE Integration
- **`AC-P2-CORS-01` (P0 — CORS Allowlist):**
  - **Given** backend cấu hình `CORS_ALLOWED_ORIGIN_PATTERNS` mặc định,
  - **When** gửi preflight `OPTIONS` từ `http://localhost:3000`, `http://127.0.0.1:4173`, `https://propflow-ai.pages.dev` và `https://pr-42.propflow-ai.pages.dev`,
  - **Then** response chứa header `Access-Control-Allow-Origin` khớp origin; origin không nằm trong danh sách (vd. `https://evil.example`) không được cấp header cho phép.
- **`AC-P2-OPS-01` (P0 — Docker Compose Multi-Stage & Healthcheck):**
  - **Given** máy host không cài Java/Maven (chỉ có Docker),
  - **When** chạy `docker compose up --build -d`,
  - **Then** image build thành công qua multi-stage (`maven:3.9-eclipse-temurin-21` → `eclipse-temurin:21-jre-alpine`), cả `postgres` và `propflow-api` đạt trạng thái `healthy`, và `GET http://localhost:8080/api/v1/health` trả `status: "ok"`, `adapterMode: "api"`, `database: "up"`, `llmMode: "RULE_BASED"`.
- **`AC-P2-FE-01` (P0 — Regression Static Cloudflare Pages):**
  - **Given** `NEXT_PUBLIC_DATA_SOURCE=mock` và `NEXT_PUBLIC_AUTH_MODE=demo`,
  - **When** build static (`npm run build`) và chạy `/`, `/buy`, `/crm`, `/detail`,
  - **Then** mọi tính năng Phase 1 (AI Search, Leaflet OSM map, Mortgage Calculator, PropFlow Assist, Demo Mode toggle, `localStorage`) hoạt động 100% không cần backend, `typecheck` + `lint` + `build` = `0` lỗi.
- **`AC-P2-FE-02` (P1 — FE `HttpAdapters` & JWT Error Handling):**
  - **Given** `NEXT_PUBLIC_DATA_SOURCE=api` và `NEXT_PUBLIC_AUTH_MODE=jwt`,
  - **When** đăng nhập, truy cập CRM hoặc giả lập `401` / `403` / API offline,
  - **Then** `HttpAdapters` gửi đúng header `Authorization: Bearer <token>`, gọi `POST /auth/login`, `GET /auth/me`, `POST /assist/chat`, và hiển thị đúng trạng thái yêu cầu đăng nhập (`401`), Access Denied (`403`) hoặc banner offline mà không crash ứng dụng.

---

## 11. Câu hỏi mở & Rủi ro cần theo dõi
1. **Docker daemon trên máy dev:** Hiện chưa bật (`Docker CLI 29.2.1`) — cần bật trước khi QA chạy kiểm thử tích hợp thực tế cho `AC-P2-OPS-01` & `AC-P2-DB-*`.
2. **Hosting BE/DB public sau Phase 2:** Chưa chốt nhà cung cấp (Render / Railway / Fly.io / VPS Docker). Trong Phase 2 chỉ cần chạy mượt local qua `docker-compose.yml` và verify contract/CORS sẵn sàng trỏ từ `https://propflow-ai.pages.dev`.
3. **Rate-limit khi bật LLM thật:** Trước khi bật `LLM_ENABLED=true` ở môi trường công khai, cần bổ sung rate-limiter theo IP (Bucket4j / reverse proxy) cho `POST /search/ai-parse` và `POST /assist/chat`.
4. **Cơ chế seed mật khẩu demo:** Đề xuất dùng Spring `ApplicationRunner` (`DemoUserSeeder`) đọc env `SEED_DEMO_BUYER_PASSWORD` / `SEED_DEMO_AGENT_PASSWORD` (thay vì lưu hash của mật khẩu plaintext dễ đoán trong `V2__seed_data.sql`), hoặc giữ `V2__seed_data.sql` chỉ seed `listings` + `leads` và cảnh báo rõ cho môi trường dev. Chốt để `@Đệ Dev` chọn cách sạch bảo mật nhất khi triển khai.
