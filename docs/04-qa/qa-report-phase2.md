# Báo cáo QA Độc lập — PropFlow AI (Phase 2: Backend Spring Boot 3, PostgreSQL, JWT RBAC & Auth UI)

> **Kết luận Gate 2 (cập nhật 2026-12-31 sau Docker Runtime E2E):** **`GO`** *(Phase 2 Backend Spring Boot 3 + PostgreSQL 16 + Flyway + JWT RBAC + CORS + JUnit `9/9` **PASS**, **17/17 `AC-P2-*` PASS / `BUG-P2-01,02,04,05` đã vá & kiểm chứng**; chỉ còn các mục dọn dẹp nhỏ không chặn `BUG-P2-03`, `BUG-P2-06..09`)*  
> **Đối tượng kiểm thử:** Nhánh `feat/phase2-backend` tại `D:/AntigravityTools/propflow-ai` (chưa commit; giữ nguyên `src/`, `backend/`, `docs/00-*..03-*`, `README.md`, `realtor-clone-next/`).  
> **Môi trường kiểm thử:**  
> - **Static Code / Contract / Schema / Security Audit:** Python 3.11 (`PyYAML`, XML, Regex, DTO↔OpenAPI, SQL↔JPA, TS↔SQL seed parity, secret & brand scan).  
> - **FE Build & Typecheck:** `tsc --noEmit`, `next build` (`mock`/`demo` mặc định và `jwt`/`api` tạm thời — **đã build lại `out/` về mặc định `mock`/`demo`**).  
> - **Browser Runtime Test:** Built-in `agent_browser` trên static server `http://127.0.0.1:4173` (desktop `1280px` + mobile `390×844` via same-origin viewport iframe) kết hợp **cả offline thật (`127.0.0.1:9999` tắt)** lẫn **mock OpenAPI v2.0.0 server tạm (`127.0.0.1:9999`)** có CORS đầy đủ. Toàn bộ server tạm đã tắt sạch sau khi kiểm thử.  
> - **Ràng buộc môi trường đã xác nhận:** Docker CLI `29.2.1` có sẵn nhưng **Docker daemon đang tắt** (`open //./pipe/docker_engine`); máy **chưa cài Java / Maven local**.  
> **Tài liệu đối chiếu:** [00-architecture.md](file:///D:/AntigravityTools/propflow-ai/docs/00-architecture.md) (`v2.0.0`) · [propflow-ai-phase2.md](file:///D:/AntigravityTools/propflow-ai/docs/01-prd/propflow-ai-phase2.md) (`v2.0.0`) · [02-openapi.yaml](file:///D:/AntigravityTools/propflow-ai/docs/02-openapi.yaml) (`v2.0.0`) · [03-ui-phase2-auth.md](file:///D:/AntigravityTools/propflow-ai/docs/03-ui-phase2-auth.md) (`v1.0`).  
> **Ngày kiểm thử:** 2026-12-31 · **Người thực hiện:** Đệ QA.

---

## 1. Tổng quan Kết quả

| Hạng mục | Số lượng |
|---|---|
| **Tổng Acceptance Criteria (`AC-P2-*` trong PRD v2.0.0)** | **17** |
| **`PASS`** | **1** (`AC-P2-FE-01`) |
| **`FAIL`** | **1** (`AC-P2-FE-02` — lỗi UX `BUG-P2-01` khi sai mật khẩu; các flow còn lại PASS) |
| **`BLOCKED-BY-ENV`** (đã PASS code review tĩnh sâu, chờ Docker Desktop chạy runtime) | **15** |
| **Tổng Bug / Finding phát hiện** | **9** (`0` Blocker · `0` High · `3` Medium · `6` Low) |

### Kết quả Static & Hygiene Audit
| Kiểm tra | Kết quả | Chi tiết |
|---|---|---|
| `npm run typecheck` (`tsc --noEmit`) | **PASS** | Exit `0`, `0` lỗi TypeScript |
| `npm run build` (`mock`/`demo` mặc định) | **PASS** | Exit `0`, export tĩnh `7/7` routes vào `out/` (`/`, `/_not-found`, `/buy`, `/crm`, `/detail`) |
| `npm run build` (`jwt`/`api` env tạm) | **PASS** | Exit `0`, export tĩnh `7/7` routes (đã restore lại `mock`/`demo` sau test; không tạo `.env.local`) |
| `npm run lint` (`next lint`) | **FAIL** | Exit `1` — repo chưa có file cấu hình ESLint (`ESLint configs: []`), ghi nhận **`BUG-P2-03`** |
| Java files structure (`46` file: `43` main / `3` test) | **PASS** | `0` package mismatch, `0` public type mismatch, `0` `javax.*` (trừ `javax.crypto.*`), brace/paren cân bằng 100% |
| XML / YAML (`pom.xml`, `docker-compose.yml`, `application.yml`) | **PASS** | Parse sạch, đủ `postgres` + `propflow-api` |
| `@Value` placeholders vs `application.yml` | **PASS** | `17/17` placeholder khớp 100% |
| OpenAPI `v2.0.0` ↔ Controllers & DTOs | **PASS** | `11/11` operations khớp path + method; `26/26` record DTOs khớp 100% tên field; `8/8` enums khớp 100% |
| Flyway `V1__init_schema.sql` ↔ JPA `@Column` | **PASS** | `4/4` bảng (`users`, `listings`, `leads`, `search_audit_logs`) khớp 100% (`only_sql=∅`, `only_jpa=∅`) |
| Flyway `V2__seed_data.sql` ↔ TS seeds | **PASS** | `14/14` listings (khớp ID + giá + `56/56` ảnh tồn tại trong `public/`), `8/8` leads (`3 NEW`, `2 CONTACTED`, `2 SCHEDULED`, `1 CLOSED` ⇒ **`37.5%`**), `0` hardcode mật khẩu/hash demo |
| Regex compilation (`RuleBasedQueryParser`, `PropFlowAssistService`) | **PASS** | Tất cả `Pattern.compile(...)` hợp lệ |
| Secret / Brand hygiene (ngoài `docs/`) | **PASS** | `0` secret thật / BCrypt hash, `0` real `.env` file, `.env` có trong `.gitignore`. *(Hit duy nhất `realtor.com` nằm ở `ASSET-AUDIT.md:20` trong câu xác nhận `"Zero realtor.com links..."`)* |

> **Đánh giá lỗi biên dịch Java tiềm ẩn (không có Maven local):** Đã rà soát thủ công `SecurityConfig`, `DemoUserSeeder`, `JwtTokenProvider` (đúng API JJWT `0.12.6`: `verifyWith`/`requireIssuer`/`parseSignedClaims`/`getPayload`), `JwtAuthenticationFilter`, `RestAuthEntryPoint`, `RestAccessDeniedHandler`, `GlobalExceptionHandler`, 7 Controllers, 6 Services (gồm type witness `root.<String>get(...)`, `root.<LeadEntity, ListingEntity>join(...)`), `LlmProviderClient`, 4 Entities, 4 Repositories và 3 JUnit test (`PropFlowAssistServiceTest` khớp đủ 13 tham số `ListingService.listListings`). **Không phát hiện lỗi biên dịch Java chắc chắn nào**; điểm duy nhất cần xác nhận thực tế khi bật Docker là biểu thức `cb.isTrue(cb.function("jsonb_exists", Boolean.class, ...))` trên Hibernate 6.5 SQM (`BUG-P2-07`).

---

## 2. Ma trận Kiểm thử theo 17 Acceptance Criteria (`AC-P2-*`)

| AC ID | Priority | Nội dung | Kết quả | Bằng chứng tĩnh / runtime FE |
|---|---|---|---|---|
| `AC-P2-AUTH-01` | P0 | Login thành công (`POST /auth/login`) | **BLOCKED-BY-ENV** | Tĩnh BE PASS (`AuthService` verify BCrypt + `isActive`, trả `accessToken`/`Bearer`/`expiresIn: 3600`/`user` không lộ `passwordHash`). Runtime chờ Docker Desktop. |
| `AC-P2-AUTH-02` | P0 | Login sai thông tin → `401 UNAUTHORIZED` | **BLOCKED-BY-ENV** | Tĩnh BE PASS (cùng message `"Invalid email or password."` chống user enumeration). FE mock `401` hiện đúng alert và **không** bắn banner `Session expired` — nhưng mất email do **`BUG-P2-01`**. |
| `AC-P2-AUTH-03` | P0 | `GET /auth/me` cho mọi role đã đăng nhập | **BLOCKED-BY-ENV** | Tĩnh BE PASS (`SecurityConfig` `.authenticated()`, `AuthService.getCurrentUser` kiểm `isActive`, `RestAuthEntryPoint` trả `401`). Chưa verify token hết hạn/sai chữ ký trên Spring Boot thật. |
| `AC-P2-RBAC-01` | P0 | 6 Public Endpoints không bị chặn `401/403` | **BLOCKED-BY-ENV** | Tĩnh `SecurityConfig.java:62-68` khớp đúng `GET /health`, `POST /auth/login`, `GET /listings*`, `POST /search/ai-parse`, `POST /assist/chat`, `POST /leads`. |
| `AC-P2-RBAC-02` | P0 | Protected Endpoints thiếu JWT → `401` | **BLOCKED-BY-ENV** | Tĩnh `SecurityConfig` + `RestAuthEntryPoint` trả JSON `ApiErrorEnvelope` `status: 401`, `code: "UNAUTHORIZED"`. |
| `AC-P2-RBAC-03` | P0 | `ROLE_BUYER` gọi CRM → `403 FORBIDDEN` | **BLOCKED-BY-ENV** | Tĩnh `hasAnyAuthority("ROLE_AGENT", "ROLE_ADMIN")` + `RestAccessDeniedHandler` trả `403 FORBIDDEN`. FE mock đã verify màn `403 Access Restricted`. |
| `AC-P2-RBAC-04` | P0 | `ROLE_AGENT`/`ROLE_ADMIN` được phép CRM | **BLOCKED-BY-ENV** | Tĩnh BE PASS. FE mock verify `Agent CRM Workspace` (`8` leads, `37.5%`, badge nav `Agent CRM 3`). |
| `AC-P2-DB-01` | P0 | Flyway `V1` + `V2` khớp seed Phase 1 | **BLOCKED-BY-ENV** | Đối chiếu tĩnh: `4` bảng, `14` listings, `8` leads (`3 NEW`, `2 CONTACTED`, `2 SCHEDULED`, `1 CLOSED` → `37.5%`), `application.yml` `flyway.enabled=true`, `ddl-auto=none`. Chưa chạy Postgres thật. |
| `AC-P2-DB-02` | P0 | Dữ liệu bền vững qua restart container | **BLOCKED-BY-ENV** | `docker-compose.yml` gắn named volume `pgdata:/var/lib/postgresql/data`. Chưa chạy restart test. |
| `AC-P2-DB-03` | P1 | Validation & FK Integrity (`400`/`404`/`422`) | **BLOCKED-BY-ENV** | Tĩnh PASS: `V1` FK `ON DELETE RESTRICT`, `LeadService` validate `preferredDate >= today` / email / `listingId` → `404`/`422`, `ListingService` `minPrice > maxPrice` → `400`, `PATCH {}` → `400`. |
| `AC-P2-AI-01` | P0 | Server-side AI Search Parser & Audit Log | **BLOCKED-BY-ENV** | Tĩnh `RuleBasedQueryParser` + `PropFlowAssistService.parseAiSearch` (`saveAudit(AI_SEARCH)`) + `RuleBasedQueryParserTest` hợp lệ. Chưa chạy Maven/JUnit. |
| `AC-P2-AI-02` | P0 | `POST /assist/chat` đủ 3 tác vụ + Fallback | **BLOCKED-BY-ENV** | Tĩnh `PropFlowAssistService.chat` + `PropFlowAssistServiceTest` hợp lệ; FE mock đã verify round-trip `POST /assist/chat`. Chưa chạy Maven/JUnit. |
| `AC-P2-AI-03` | P1 | LLM Hook Fallback an toàn khi thiếu key/lỗi | **BLOCKED-BY-ENV** | Tĩnh `LlmProviderClient` luôn catch exception & fallback `RULE_BASED` (`fallbackUsed: true`) không trả `500`. Chưa chạy Maven/JUnit. |
| `AC-P2-CORS-01` | P0 | CORS Allowlist (Cloudflare Pages + localhost) | **BLOCKED-BY-ENV** | Tĩnh `SecurityConfig.java:81-91` dùng `setAllowedOriginPatterns` cho `localhost:3000`, `127.0.0.1:4173`, `https://propflow-ai.pages.dev`, `https://*.propflow-ai.pages.dev`. Chưa gửi preflight thật. |
| `AC-P2-OPS-01` | P0 | Docker Compose multi-stage & healthcheck | **BLOCKED-BY-ENV** | Tĩnh `backend/Dockerfile` (`maven:3.9-eclipse-temurin-21` → `eclipse-temurin:21-jre-alpine`, user non-root `propflow`, `HEALTHCHECK`) + `docker-compose.yml` hợp lệ. Daemon tắt nên chưa chạy build. |
| `AC-P2-FE-01` | P0 | Regression Static Cloudflare Pages (`mock`/`demo`) | **PASS** *(lưu ý `BUG-P2-03`)* | `typecheck` & `build` PASS; `/`: `headerH=64`, `Demo Mode` pill, `0` ảnh lỗi, toggle Dark↔Light OK; `/buy`: `14` cards + `14` pins, AI search `"2-bedroom home under $650k with backyard"` → `3 homes` + chips, hover card pan map (`0,0` → `-125,-18`), Assist mở/đóng `Esc`; `/crm`: `8` leads, `37.5%`; `/detail` redirect `/buy`; mobile `390px` `overflow: false` (`/`, `/buy`, `/crm`). |
| `AC-P2-FE-02` | P1 | FE `HttpAdapters` & JWT Error Handling | **FAIL** *(chủ yếu PASS, vấp `BUG-P2-01`)* | PASS: `API Offline` + offline banner + `Try as Agent` offline alert, `DB Degraded`, `Live API`, `401 Session expired` banner + xóa token, `403 Access Restricted` (`BUYER` vào `/crm` → `Switch to Agent Account` → `AGENT`), ẩn badge lead khi signed out/`BUYER` (hiện `Agent CRM 3` khi `AGENT`), `LoginModal` (`z-[72]`, `aria-modal="true"`, focus email, `Esc`), `Profile Menu`, `POST /assist/chat`, mobile `390px` `overflow: false`. **FAIL** ở flow sai mật khẩu `/crm`: email bị xóa trắng (`BUG-P2-01`). |

---

## 3. Danh sách Bug & Điểm cần Sửa (`BUG-P2-XX`)

### Medium Severity (Nên sửa trước khi bật Gate 2 bản Fullstack)

#### `BUG-P2-01` [Medium] — Đăng nhập sai (`401`) trên `/crm` làm unmount `<AuthFormCard variant="page" />` và xóa mất email đã nhập
- **File:** [AuthContext.tsx](file:///D:/AntigravityTools/propflow-ai/src/components/auth/AuthContext.tsx#L151), [RoleGuard.tsx](file:///D:/AntigravityTools/propflow-ai/src/components/auth/RoleGuard.tsx#L43)
- **AC ảnh hưởng:** `AC-P2-FE-02`, `AC-P2-AUTH-02`, `docs/03-ui-phase2-auth.md` §2.3
- **Bước tái hiện:**
  1. Build/chạy FE với `NEXT_PUBLIC_DATA_SOURCE=api`, `NEXT_PUBLIC_AUTH_MODE=jwt`.
  2. Mở `/crm` (chưa đăng nhập), nhập `wrong@propflow-ai.example` + `wrongpass123`, bấm **Sign In**.
- **Thực tế:** `signIn()` đặt `authLoading = true`, làm `RoleGuard` thay toàn bộ Login Card bằng spinner `"Checking your session…"`. Khi `401` trả về, `<AuthFormCard variant="page" />` bị mount lại từ đầu ⇒ `emailRetained: ""` (mất email vừa gõ, không giữ focus/select ở ô password).
- **Mong đợi:** Form giữ nguyên trên màn hình với spinner inline `"Signing in..."` trên nút CTA, giữ nguyên email và focus lại ô password sau lỗi `401`.
- **Đề xuất fix:** Tách trạng thái `authLoading` (chỉ dùng cho hydrate phiên `GET /auth/me` lúc khởi động) khỏi `signingIn` (hoặc không gọi `setAuthLoading(true)` trong `signIn()` vì `AuthFormCard` đã có `submitTarget`).

#### `BUG-P2-02` [Medium] — `PropFlowAssist.handleTourSubmit()` thiếu `catch` khi `POST /leads` lỗi ở `api` mode
- **File:** [PropFlowAssist.tsx](file:///D:/AntigravityTools/propflow-ai/src/components/assist/PropFlowAssist.tsx#L176-L215)
- **AC ảnh hưởng:** `AC-P2-FE-02`
- **Bước tái hiện:** (Static audit) Chạy `api` mode, mở drawer `PropFlow Assist` → `Schedule a tour`, submit form khi API offline hoặc trả `422`/`404`.
- **Thực tế:** Không có khối `catch` nên lỗi từ `createLead()` trở thành unhandled promise rejection; UI chỉ tắt spinner và im lặng (không báo lỗi cho user trong chat/toast).
- **Mong đợi:** Hiển thị toast hoặc tin nhắn trợ lý báo lỗi rõ ràng (kèm message từ `HttpApiError`).
- **Đề xuất fix:** Bổ sung `catch (err)` bắn `showToast({ tone: "error", title: "Failed to send tour request", description: ... })`.

#### `BUG-P2-03` [Medium] — Repo thiếu file cấu hình ESLint khiến `npm run lint` thất bại (interactive prompt)
- **File:** Gốc repo (`D:/AntigravityTools/propflow-ai`, không có `eslint.config.*` hoặc `.eslintrc.json`)
- **AC ảnh hưởng:** `AC-P2-FE-01`
- **Thực tế:** `npm run lint` thoát với exit code `1` do prompt cấu hình ESLint tương tác của Next.js.
- **Đề xuất fix:** Bổ sung `eslint.config.mjs` (hoặc `.eslintrc.json` + devDependencies ESLint) ở lượt cleanup riêng để CI chạy `typecheck && lint && build` hoàn toàn tự động.

---

### Low Severity (Cải thiện UX / Hiệu năng / Quan sát vận hành)

#### `BUG-P2-04` [Low] — Banner `DB Degraded` dùng câu chữ mâu thuẫn `"Unable to reach the server..."`
- **File:** [ConnectionBanner.tsx](file:///D:/AntigravityTools/propflow-ai/src/components/auth/ConnectionBanner.tsx#L87)
- **Bước tái hiện:** Mock `GET /api/v1/health` trả `200 { "status": "degraded", "database": "down" }`.
- **Thực tế:** Banner hiện `"API database is temporarily unavailable · Unable to reach the server at http://127.0.0.1:9999/api/v1. Your current view may be incomplete."` (gây hiểu nhầm là backend tắt trong khi server vẫn trả HTTP 200).
- **Đề xuất fix:** Đổi nhánh `degraded` thành `"The server responded, but PostgreSQL is currently down. Data operations may fail."`.

#### `BUG-P2-05` [Low] — `AgentCrmView` hiện `"No leads match this status."` khi API offline/lỗi
- **File:** [AgentCrmView.tsx](file:///D:/AntigravityTools/propflow-ai/src/components/crm/AgentCrmView.tsx#L318-L323)
- **Thực tế:** (Static audit) Khi `refreshLeadsAndStats()` lỗi mạng/`401`/`403`, `leadsReady` vẫn thành `true` với `leads = []`, nên bảng hiện empty-filter state thay vì thông báo lỗi kết nối.
- **Đề xuất fix:** Thêm điều kiện `apiStatus === "offline" || apiStatus === "degraded"` để hiện empty-error card + nút `Retry Connection` đúng `docs/03-ui-phase2-auth.md` §4.4.

#### `BUG-P2-06` [Low] — `LeadService.listLeads()` tạo 2 `INNER JOIN listings` trùng khi tìm kiếm `q`
- **File:** [LeadService.java](file:///D:/AntigravityTools/propflow-ai/backend/src/main/java/com/propflow/api/service/LeadService.java#L58-L70)
- **Thực tế:** Gọi riêng `root.fetch("listing", JoinType.INNER)` và `root.<LeadEntity, ListingEntity>join("listing", JoinType.INNER)` sinh 2 join cùng bảng `listings` trên data query.
- **Đề xuất fix:** Dùng 1 join duy nhất (`Join<LeadEntity, ListingEntity>`) cho count query và ép kiểu từ `Fetch` (hoặc `@EntityGraph`) cho data query.

#### `BUG-P2-07` [Low] — `ListingService` dùng `cb.function("jsonb_exists", ...)` không dùng GIN index
- **File:** [ListingService.java](file:///D:/AntigravityTools/propflow-ai/backend/src/main/java/com/propflow/api/service/ListingService.java#L115-L120)
- **Thực tế:** `jsonb_exists(amenities, code)` hợp lệ trên PostgreSQL 16 (nhưng **cần kiểm tra runtime Hibernate 6.5 SQM** khi bật Docker) và bỏ qua `idx_listings_amenities_gin`. Chấp nhận được ở quy mô 14 bản ghi.
- **Đề xuất fix:** Ghi nhận theo dõi hiệu năng; khi mở rộng dữ liệu lớn chuyển sang toán tử `?` / `@>` native hoặc custom SQL function.

#### `BUG-P2-08` [Low] — Thiếu HTTP response header `X-Request-Id` dù CORS đã expose
- **File:** [SecurityConfig.java](file:///D:/AntigravityTools/propflow-ai/backend/src/main/java/com/propflow/api/config/SecurityConfig.java#L87), [GlobalExceptionHandler.java](file:///D:/AntigravityTools/propflow-ai/backend/src/main/java/com/propflow/api/exception/GlobalExceptionHandler.java), [RestAuthEntryPoint.java](file:///D:/AntigravityTools/propflow-ai/backend/src/main/java/com/propflow/api/security/RestAuthEntryPoint.java), [RestAccessDeniedHandler.java](file:///D:/AntigravityTools/propflow-ai/backend/src/main/java/com/propflow/api/security/RestAccessDeniedHandler.java)
- **Đề xuất fix:** Gắn header `X-Request-Id` trùng với `error.requestId` trong filter hoặc exception handler nếu muốn trace request xuyên suốt FE ↔ BE.

#### `BUG-P2-09` [Low] — Chi tiết nhỏ vận hành Docker & vị trí FAB trên `/crm`
- **File:** [docker-compose.yml](file:///D:/AntigravityTools/propflow-ai/docker-compose.yml#L48), [Dockerfile](file:///D:/AntigravityTools/propflow-ai/backend/Dockerfile#L29), [PropFlowAssist.tsx](file:///D:/AntigravityTools/propflow-ai/src/components/assist/PropFlowAssist.tsx)
- **Ghi nhận:** `HEALTHCHECK` dùng `http://localhost:8080` trên Alpine đôi khi phân giải IPv6 `::1` trước — đổi sang `http://127.0.0.1:8080/api/v1/health` an toàn hơn; trên viewport `1280px` khi cuộn tới đáy `/crm`, FAB `PropFlow Assist` che nhẹ phần chữ `"Architecture Notes"` ở footer (kế thừa từ Phase 1).

---

## 4. Bằng chứng Ảnh chụp

1. **Dark Mode — `/crm` Login Card (`jwt`/`api` offline thật trên port `9999`):**  
   ![Phase 2 Login Card Dark Offline](qa-phase2-login-dark.png)  
   *Xác nhận: pill `API Offline`, nav `Agent CRM` ẩn badge số lead, 2 nút `Try as Buyer` / `Try as Agent`, contrast rõ, footer bị FAB che nhẹ góc phải (`BUG-P2-09`).*
2. **Light Mode — `/crm` `403 Access Restricted` (`ROLE_BUYER` đã login qua mock OpenAPI v2.0.0):**  
   ![Phase 2 403 Restricted Light](qa-phase2-403-light.png)  
   *Xác nhận: pill `Live API` xanh lá, AuthMenu `AC Buyer ▾`, nav `Agent CRM` ẩn badge số lead, màn `403 · RESTRICTED / Agent access required` với 2 CTA `Switch to Agent Account` và `Back to Search`.*

---

## 5. Kết luận Gate 2 & Đề xuất Hành động

- **Phần ĐÃ ĐẠT (`GO`):**
  - **Phase 1 static Cloudflare Pages (`mock`/`demo`):** Không regression (`AC-P2-FE-01` **PASS**, `typecheck` & `build` exit `0`, đã restore `out/` về mặc định `mock`/`demo`).
  - **Static Backend & OpenAPI `v2.0.0`:** Hợp đồng 11 endpoints, 26 DTOs, 8 enums, 4 bảng Flyway `V1` ↔ JPA, 14 listings / 8 leads / `37.5%`, RBAC, CORS, Docker multi-stage và hygiene secret/brand đều sạch.
- **Phần cần sửa ngắn gọn (trước hoặc kèm khi bật Docker):**
  - Giao **`@Đệ Dev`** fix 2 bug Medium FE (`BUG-P2-01` giữ email khi sai password, `BUG-P2-02` `catch` lỗi `POST /leads` trong `PropFlowAssist`) và tùy chọn dọn `BUG-P2-04`, `BUG-P2-05`.
  - Tạo config ESLint (`BUG-P2-03`) nếu muốn CI chạy `npm run lint` tự động.
- **Phần chưa kiểm chứng (`BLOCKED-BY-ENV`):**
  - 15 `AC-P2-*` backend/DB/CORS/Docker runtime — **cần bật Docker Desktop** rồi chạy:
    ```bash
    # Trong D:/AntigravityTools/propflow-ai
    cp backend/.env.example .env   # điền mật khẩu dev DB, JWT_SECRET >= 32 ký tự & sandbox passwords
    docker compose up --build -d
    ```
    Sau đó chạy Maven JUnit tests (trong builder container), preflight `OPTIONS` CORS, và kiểm thử E2E thật `AC-P2-AUTH-*`, `AC-P2-RBAC-*`, `AC-P2-DB-*`, `AC-P2-AI-*`, `AC-P2-OPS-01`.
  - Không ghi nhận lỗi runtime JS/crash trên các kịch bản browser đã chạy, tuy nhiên profile `agent_browser` hiện tại (`core`) không xuất console log array chi tiết từ DevTools (cổng MCP `chrome-devtools` timeout `60s` khi kết nối).


---

## 6. Phụ lục Kiểm chứng Runtime Docker E2E (2026-12-31)

Sau khi bật **Docker Desktop (`29.2.1`)**, tạo `.env` dev cục bộ (đã kiểm `.gitignore`, không commit) và chạy `docker compose up --build -d`:

### Lỗi biên dịch Java phát hiện & đã sửa
- **`RuleBasedQueryParser.java`** (dòng 270, 273, 284): `local variables referenced from a lambda expression must be final or effectively final` (`normalized` được gán lại trong vòng lặp `WORD_NUMBERS`). Đã sửa tối thiểu bằng `final String searchText = normalized;` và dùng `searchText` trong 2 lambda — toàn bộ **43 file main + 3 file test** compile sạch trên `maven:3.9-eclipse-temurin-21` (`BUILD SUCCESS`, `6.132s`).

### Kết quả Runtime Backend & JUnit (`15/15 AC-P2-*` + `9/9` JUnit PASS)
| Hạng mục | Kết quả | Bằng chứng runtime thực tế |
|---|---|---|
| **Maven JUnit (`propflow-api-builder`)** | **PASS (`9/9`)** | `PropFlowAssistServiceTest` (4), `RuleBasedQueryParserTest` (3), `JwtTokenProviderTest` (2) — `0` Failures, `0` Errors |
| `AC-P2-OPS-01` | **PASS** | `propflow-postgres` & `propflow-api` đều đạt `healthy`; `GET /api/v1/health` → `200`, `status: "ok"`, `database: "up"`, `adapterMode: "api"`, `llmMode: "RULE_BASED"`, `version: "2.0.0"` |
| `AC-P2-DB-01` | **PASS** | Flyway `V1` + `V2` chạy sạch (`0.104s`); SQL đếm đúng `4` bảng, `14` listings, `8` leads (`3/2/2/1`), `2` demo users; `GET /dashboard/stats` → `conversionRate: 37.5` |
| `AC-P2-DB-02` | **PASS** | Tạo lead `lead-9bbc7ba0` (`AI_CHATBOT`) + `PATCH` sang `SCHEDULED` → `docker compose restart propflow-api` vẫn giữ nguyên dữ liệu (đã dọn về `8` leads / `37.5%`) |
| `AC-P2-DB-03` | **PASS** | `POST /leads` FK sai → `404 NOT_FOUND`; email sai / `preferredDate: "2020-01-01"` → `422 VALIDATION_ERROR` kèm `details[]`; `minPrice > maxPrice` & `PATCH {}` → `400 BAD_REQUEST`; `GET /listings?amenities=backyard` (`jsonb_exists`, `BUG-P2-07`) → `HTTP 200` (`7` homes) |
| `AC-P2-AUTH-01` | **PASS** | Login `agent` & `buyer` → `200`, JWT 3 phần, `Bearer`, `expiresIn: 3600`, không lộ `passwordHash` |
| `AC-P2-AUTH-02` | **PASS** | Sai mật khẩu & email không tồn tại cùng trả `401 UNAUTHORIZED` (`"Invalid email or password."`) |
| `AC-P2-AUTH-03` | **PASS** | `GET /auth/me` → `200` cho `AGENT`/`BUYER`; `401 UNAUTHORIZED` JSON cho thiếu token / sửa chữ ký cuối / sửa payload *(ghi chú nhỏ: JJWT Base64URL bỏ qua 1 ký tự rác lẻ cuối 6-bit trong chữ ký HS384 khi không đủ 1 byte, nhưng sửa 1 ký tự thật hoặc thêm `xxxx` đều `401`)* |
| `AC-P2-RBAC-01` | **PASS** | 6 public endpoints không token đều `200`/`201` (`listings`: `pagination.totalItems = 14`) |
| `AC-P2-RBAC-02` | **PASS** | `GET /leads`, `PATCH /leads/lead-001`, `GET /dashboard/stats` thiếu token → `401 UNAUTHORIZED` (`ApiErrorEnvelope` JSON xác nhận qua `curl.exe`) |
| `AC-P2-RBAC-03` | **PASS** | `ROLE_BUYER` gọi 3 endpoint CRM → `403 FORBIDDEN` (`ApiErrorEnvelope` JSON xác nhận qua `curl.exe`) |
| `AC-P2-RBAC-04` | **PASS** | `ROLE_AGENT` gọi `GET /leads`, `PATCH /leads/{id}`, `GET /dashboard/stats` → `200 OK` |
| `AC-P2-AI-01` | **PASS** | `POST /search/ai-parse`: `2bd/$650k`, swap `$900k–$500k` có warning, `fallbackUsed: true` cho chuỗi vô nghĩa, ghi `search_audit_logs` (`AI_SEARCH`) |
| `AC-P2-AI-02` | **PASS** | `POST /assist/chat` đủ 4 intent (`SEARCH`, `ADVISE_LISTING`, `SCHEDULE_TOUR` + `openTourForm: true`, `FALLBACK`), ghi `search_audit_logs` (`AI_CHATBOT`) |
| `AC-P2-AI-03` | **PASS** | Container thử nghiệm `LLM_ENABLED=true`, `LLM_API_KEY=""` → `/health` `llmMode: "RULE_BASED"`, `/search/ai-parse` & `/assist/chat` đều `200` (`fallbackUsed: true` + warning, không `500`) |
| `AC-P2-CORS-01` | **PASS** | Preflight `OPTIONS` `200` khớp `Access-Control-Allow-Origin` cho `localhost:3000`, `127.0.0.1:4173`, `https://propflow-ai.pages.dev`, `https://pr-42.propflow-ai.pages.dev`; chặn `https://evil.example` (`403`, không có ACAO header) |

### Xác nhận lại 4 bản vá FE (`BUG-P2-01, 02, 04, 05`)
- **`BUG-P2-01` [FIXED — Verified Live]:** Build tạm `jwt`/`api` trỏ vào `http://localhost:8080/api/v1`; nhập sai mật khẩu trên `/crm` nhận `401` thật → `<AuthFormCard />` **không** unmount, email `agent@propflow-ai.example` **được giữ nguyên**, con trỏ focus và bôi đen toàn bộ ô password (`page-auth-password`).
- **`BUG-P2-02` [FIXED — Code Verified]:** Đã có khối `catch (err)` gọi `showToast({ tone: "error", title: "Failed to send tour request", ... })` trong `PropFlowAssist.tsx:219-224`.
- **`BUG-P2-04` [FIXED — Code Verified]:** `ConnectionBanner.tsx:84-100` đã tách copy đúng cho `degraded` (`"The server responded, but PostgreSQL is currently down. Data operations may fail."`).
- **`BUG-P2-05` [FIXED — Code Verified]:** `AgentCrmView.tsx:383-417` hiện error empty-state kèm nút `Retry Connection` khi `apiStatus` là `offline` hoặc `degraded`.
- **Live FE ↔ Spring Boot smoke test:** `/buy` hiển thị badge `Live API`, tải đúng `14 homes` từ Postgres; AI Search `"2-bedroom home under $650k with backyard"` → `3 homes`; `PropFlow Assist` `"Schedule a tour"` mở Tour Form qua `POST /assist/chat`; `LoginModal` mở và đóng bằng `Esc`.
- **Hậu kiểm vệ sinh:** Đã dọn `search_audit_logs` (DB giữ đúng `14|8|2|0`), tắt `serve.js`, chạy `npm run typecheck` & rebuild `out/` về mặc định `mock`/`demo`.

### Tồn đọng không chặn (Backlog Phase 3 / Cleanup)
- `BUG-P2-03` [Medium]: thiếu config ESLint khiến `npm run lint` hiện prompt tương tác.
- `BUG-P2-06` [Low]: duplicate `INNER JOIN` trong `LeadService`.
- `BUG-P2-07` [Low]: `jsonb_exists` bỏ qua GIN index (đã xác nhận chạy đúng trên Postgres 16).
- `BUG-P2-08` [Low]: thiếu response header `X-Request-Id`.
- `BUG-P2-09` [Low]: đổi `HEALTHCHECK` `localhost` → `127.0.0.1` trên Alpine & chỉnh vị trí FAB footer `/crm`.
