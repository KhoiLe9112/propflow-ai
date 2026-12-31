# PropFlow AI — Kiến trúc Tổng thể & Quy ước Kỹ thuật

> **Trạng thái tài liệu:** **Phase 1 Live trên Cloudflare Pages · Phase 2 Spec (`feat/phase2-backend`)** — đã đồng bộ **`v2.0.0`** (31/12/2026): chuyển Hosting Phase 1 sang **Cloudflare Pages** (`https://propflow-ai.pages.dev`, đã xóa project Vercel cũ), chốt chiến lược đóng gói Docker multi-stage & kiến trúc Spring Boot 3 `backend/` cho Phase 2.  
> **Phiên bản:** `v2.0.0` · **Ngày:** 2026-12-31 · **Tác giả:** Đệ PM-BA  
> **Mục tiêu:** Xây dựng sản phẩm portfolio gốc **PropFlow AI** trên **khung layout & component chủ đạo kế thừa từ `realtor-clone-next`**, đảm bảo 100% thương hiệu, font, ảnh và dữ liệu sạch bản quyền khi deploy công khai đi bid job freelance tiếng Anh trên **Upwork, Freelancer và LinkedIn**.

> [!IMPORTANT]
> **Quyết định Gate 1 đã duyệt bởi Garu (30/12/2026):**  
> - **UI v2.0:** Duyệt bản thiết kế warm-editorial bám template **`D:/AntigravityTools/realtor-clone-next`** (Next.js 15 App Router + React 19 + TypeScript/pure React JSX, `output: "export"`).  
> - **Phân quyền (Phương án A):** Phase 1 dùng **Demo Mode 1-click** (`Buyer ↔ Agent CRM`, không login, gắn nhãn `Demo Mode`, lưu `localStorage`), kèm **interface `AuthContext` / `RoleGuard` tách sẵn** để Phase 2 cắm **Spring Security + JWT (`ROLE_BUYER` / `ROLE_AGENT` / `ROLE_ADMIN`)** mà không viết lại UI.  
> - **`PropFlow Assist` (Chatbot tư vấn MVP):** **3 tác vụ rule-based** ($0 phí API, không gọi LLM): (1) tìm nhà tự nhiên → `/buy`, (2) tư vấn nhanh căn đang xem (mortgage, giá/sqft so với trung bình khu vực, tiện ích), (3) thu lead trong chat với source **`AI_CHATBOT`**. Phase 2 mới cắm **LLM API + Function Calling** ở Backend (ẩn API key + rate-limit).  
> - **Bản đồ MVP (Cập nhật `v1.3.1` — 30/12/2026):** **`Leaflet + OpenStreetMap` trực tiếp (`https://tile.openstreetmap.org/{z}/{x}/{y}.png`)** ($0, 0 API key, 0 watermark; dynamic client-only `ssr: false` tương thích Next.js `output: "export"`). Light Mode dùng tile OSM gốc; Dark Mode áp dụng **CSS Dark Mode filter** (`invert` / `hue-rotate` / `brightness` mượt khi `data-theme="dark"`). Attribution bắt buộc **`© OpenStreetMap contributors`** (bố trí thoáng, không bị FAB `PropFlow Assist` che — xem `BUG-08` QA Phase 1). *(Lý do đổi từ CARTO: endpoint công khai của CARTO hiện trả watermark `API KEY REQUIRED carto.com/basemaps/apikey` phát hiện 30/12/2026).* Vẫn giữ lớp trừu tượng **`src/components/map/` (`MapProvider.tsx`, `LeafletMap.tsx`, `PricePin.tsx`)** để cắm **CARTO có API key** hoặc **Google Maps JS API** qua `.env` ở Phase 2 mà không sửa `/buy`.  
> - **Deploy Phase 1 (Cập nhật 31/12/2026):** **Cloudflare Pages** (`https://propflow-ai.pages.dev`, kết nối GitHub auto-deploy từ nhánh `main` và PR preview `https://*.propflow-ai.pages.dev`; thay thế Vercel Hobby vì miễn phí thương mại, không giới hạn băng thông/request static và tốc độ ĐNÁ/VN tốt hơn; đã xóa project Vercel cũ). Toàn bộ ảnh/font/địa chỉ đã sạch bản quyền.  
> - **Backend Phase 2 (`feat/phase2-backend`):** **Spring Boot 3 (Java 21) + PostgreSQL 16 + Flyway + Spring Security JWT + Docker Compose** (chiến lược build qua multi-stage Dockerfile vì máy local không cài Java/Maven).  
> - **Ràng buộc:** Thư mục `realtor-clone-next/` chỉ đọc (**READ-ONLY**). Ở bước spec Phase 2, **`Đệ PM-BA` cập nhật `00-architecture.md`, tạo `01-prd/propflow-ai-phase2.md` và nâng cấp `02-openapi.yaml` lên `v2.0.0`**; không sửa `src/`, `backend/`, `docs/03-*`, `README.md` hay chạy `git commit`.

---

## 1. Tổng quan Hệ thống & Mục tiêu Portfolio

**PropFlow AI** là nền tảng tìm kiếm bất động sản nhà ở (Residential Real Estate) hiện đại kết hợp **AI Natural-Language Search** và **Agent CRM Workspace** gọn nhẹ, tập trung chứng minh 4 năng lực cốt lõi cho khách hàng freelance quốc tế:

1. **Product UX & Interactive Frontend:** Tìm kiếm Split-Screen đồng bộ danh sách ↔ bản đồ tương tác, modal chi tiết không reload trang, bộ tính trả góp (Mortgage Calculator) thời gian thực, Light/Dark mode và responsive chuẩn mobile `390px`.
2. **Applied AI UX (Thực dụng, có kiểm soát):** Thanh tìm kiếm ngôn ngữ tự nhiên tiếng Anh chuyển đổi câu truy vấn thành bộ lọc có cấu trúc (rule-based parser chạy client-side, deterministic, không tốn phí API ở bản demo) và sẵn sàng cắm LLM API thật (OpenAI/Gemini/Claude) ở backend thông qua contract thống nhất.
3. **Fullstack Architecture Mindset:** Tách rõ lớp dữ liệu qua **Adapter Pattern** và hợp đồng **OpenAPI 3.1.0**, cho phép bản demo chạy ngay miễn phí trên nền mock/`localStorage`, nhưng dễ dàng chuyển đổi sang backend thật (**Spring Boot + PostgreSQL + Docker** hoặc Node/Next API) mà **không phải sửa UI components**.
4. **Quy trình Kỹ thuật Chuẩn Production:** Tài liệu PRD/AC kiểm thử được, OpenAPI contract trước khi code, phân nhánh Git rõ ràng, Quality Gates (`Gate 1 → Dev → QA + Code Review → Gate 2`) và kiểm thử tự động/manual có bằng chứng.

### Chính sách Bản quyền & Chiến lược Làm sạch Tài sản (Copyright Cleanliness)
- **Nguyên tắc 2 mốc (Preview vs. Public Portfolio):**
  - **Mốc Gate 1 (Preview nội bộ):** Có thể tham chiếu tạm bố cục, tỷ lệ khoảng cách và một số ảnh mẫu cục bộ từ `realtor-clone-next` để Garu đánh giá nhanh độ giống/đẹp của template.
  - **Mốc Deploy Công khai / Bid Job thật (BẮT BUỘC trước Gate 2 public):** Toàn bộ ảnh, font, logo, dữ liệu và link ngoài phải **100% sạch bản quyền** — tuyệt đối không deploy tài sản Realtor.com / NAR / đối tác lên URL portfolio công khai.
- **Thương hiệu:** `PropFlow AI` (logo SVG hình học tự thiết kế + favicon riêng; gỡ toàn bộ `logo-brand_*`, `logo-realtor-*`, `nar-logo-2020_*`, `VU-logo-v3_*`, `logo-house-logic_*`, `greatschools-logo-*`).
- **Typography:** Gỡ font độc quyền **`galano-grotesque-alt`** (`public/assets/fonts/galano-grotesque-alt-*`). Dùng cặp font mở giấy phép **SIL OFL**: **`Lora`** (serif editorial kế thừa nhịp tiêu đề của template) + **`Inter`** hoặc **`Plus Jakarta Sans`** (sans-serif cho UI/data) qua `next/font/google` hoặc file OFL cục bộ sạch.
- **Hình ảnh BĐS:** **Bắt buộc thay thế toàn bộ** `public/assets/images/` lấy từ template sang ảnh bản quyền mở được phép thương mại (**Unsplash / Pexels** hoặc ảnh AI tự sinh sạch) lưu tại `public/images/listings/` kèm file attribution trước khi public portfolio.
- **Dữ liệu mẫu:** 100% nhà, địa chỉ Mỹ giả lập (Austin, Seattle, Denver, Raleigh), giá, tiện ích và tên môi giới giả lập (`Hannah Brooks`, `Marcus Reed`, `Elena Navarro`); gỡ toàn bộ link ngoài `realtor.com`.

---

## 2. Template Adaptation Matrix (`realtor-clone-next` → `PropFlow AI`)

Bảng đối chiếu dựa trên khảo sát trực tiếp (read-only) cấu trúc `D:/AntigravityTools/realtor-clone-next/src/` và `public/assets/` (`next ^15.3.0`, `react ^19.0.0`, `typescript ^5.8.0`, 215 file trong `public/assets/images/`):

| Nhóm hành động | Thành phần trong `realtor-clone-next` | Quyết định cho `PropFlow AI` | Ghi chú kỹ thuật & lý do |
|---|---|---|---|
| **KEEP & REFACTOR** | Khung Next.js 15 App Router (`src/app/layout.tsx`, `globals.css`, `next.config.ts` với `output: "export"`) | Giữ làm khung dự án gốc | Refactor sang pure React JSX/TSX sạch, bỏ CSS inline thừa của bản clone (`ads-hp-*`, `.grecaptcha-badge`, `#credential_picker_container`). |
| **KEEP & REFACTOR** | Route `/` (`src/app/page.tsx`, `HomeHeader`, `HomeSections`, `HomeFooter`, `HomeInteractive`) | Giữ bố cục Trang chủ & nhịp editorial | Hero search bar, card carousels, khối khám phá khu vực/hướng dẫn; tinh gọn nav phù hợp PropFlow AI (Buyer / Agent CRM / Buy). |
| **KEEP & REFACTOR** | Route `/buy` (`src/app/buy/page.tsx`, `BuyHeader`, `BuyListingContent`, `BuyFooter`, `BuyInteractive`) | Giữ làm màn hình Listings chính | Nâng cấp thành **Split-Screen Search** (danh sách trái ↔ bản đồ tương tác phải) + filter bar hiện đại. |
| **KEEP & REFACTOR** | Route `/detail` & modal (`PropertyDetailModal.tsx`, `DetailBackdrop.tsx`, `DetailInteractive.tsx`) | Giữ cơ chế **no-reload Detail Modal** | Mở mượt trên `/buy` giữ nguyên scroll & bộ lọc; có thể giữ `/detail` làm direct-link fallback nếu cần. |
| **KEEP & REFACTOR** | `PageShell.tsx`, `ToastProvider.tsx`, `domHelpers.ts`, nhịp warm-editorial (spacing/radius/typography rhythm) | Giữ & chuẩn hóa bằng Design Tokens | Chuyển dần CSS cứng từ `public/assets/css/*.css` sang CSS variables hỗ trợ Light/Dark mode. |
| **KEEP & REFACTOR** | `RealAssistWidget.tsx` + `RealAssistFab.tsx` | Refactor → **`PropFlow Assist`** | Giữ FAB + chat drawer góc phải dưới; nâng cấp **3 tác vụ rule-based** qua `services/assist/` (tìm nhà, tư vấn nhanh căn đang xem, thu lead `AI_CHATBOT`); Phase 2 cắm LLM Function Calling. |
| **REMOVE** | Ads slots: `div-gpt-ad-*`, `lb1_container` (`BuyHeader`, `BuyListingContent`, `DetailBackdrop`, `PropertyDetailModal`, `HomeSections`, `NewsHeader`, `NewsMainContent`), `.ads-hp-banner`, `.ads-hp-inline_native1`, `doubleclick`/`googlesyndication` | **Xóa hoàn toàn** | Không có quảng cáo rác trong sản phẩm portfolio. |
| **REMOVE** | `MobileBanner` ("Open in App") trong `domHelpers.ts`, `HomeSections.tsx`, `NewsHeader.tsx` + app store badges (`picto-*-app-download-badge*`) | **Xóa hoàn toàn** | PropFlow AI là web app demo, không ép tải ứng dụng native. |
| **REMOVE** | SEO link wall (`src/data/seoLinks.ts` và logic collapse trong `HomeInteractive.tsx`) | **Xóa hoàn toàn** | Giữ footer tối giản, chuyên nghiệp cho portfolio. |
| **REMOVE** | Logo/trademark Realtor.com & logo đối tác (`logo-brand_6819264c.svg`, `logo-realtor-real-estate-2_*`, `logo-realtor-relief-foundation_*`, `nar-logo-2020_*`, `VU-logo-v3_*`, `logo-house-logic_*`, `greatschools-logo-*`) | **Xóa hoàn toàn** | Tránh vi phạm bản quyền & nhãn hiệu khi public portfolio. |
| **REMOVE** | Mọi link ngoài `realtor.com` (trong `HomeHeader`, `HomeSections`, `HomeFooter`, `BuyHeader`, `BuyListingContent`, `BuyFooter`, `DetailBackdrop`, `PropertyDetailModal`, `homeData.ts`, `newsData.ts`) | **Xóa / thay link nội bộ** | Không điều hướng người xem rời khỏi demo portfolio. |
| **REMOVE** | Font độc quyền `galano-grotesque-alt-*` (`public/assets/fonts/`) | **Xóa hoàn toàn** | Thay bằng font SIL OFL sạch bản quyền. |
| **REMOVE** | Route `/news` (`src/app/news/page.tsx`, `src/components/news/*`, `src/data/newsData.ts`, `public/assets/css/news.css`) | **Loại khỏi MVP** | Ngoài phạm vi demo lõi; đưa vào roadmap Phase 2 (Market Insights / Blog) nếu cần mở rộng sau. |
| **REPLACE** | Thương hiệu & metadata (`Realtor.com®`, favicon, title, touch-icon) | → **`PropFlow AI`** | Logo SVG gốc, metadata `en-US`, favicon mới. |
| **REPLACE** | Hệ thống font (`Galano Grotesque Alt` + `Lora`) | → **`Lora` (OFL)** + **`Inter` / `Plus Jakarta Sans` (OFL)** | Giữ chất warm-editorial tinh tế của template mà sạch 100% giấy phép. |
| **REPLACE** | Dữ liệu tĩnh (`buyListings.ts`, `buyFilters.ts`, `detailProperty.ts`, `detailGallery.ts`, `homeData.ts`, `searchTabs.ts`) | → `src/data/seedListings.ts` & `seedLeads.ts` | 12–16 căn nhà Mỹ giả lập + 6–8 leads sạch, tách khỏi UI qua `services/adapters/`. |
| **REPLACE** | Ảnh trong `public/assets/images/` (215 files từ template) | → **Ảnh bản quyền mở** (`public/images/listings/`) | Preview Gate 1 có thể tham chiếu tạm; **bắt buộc swap sang Unsplash/Pexels/AI sạch trước khi deploy công khai đi bid job**. |
| **ADD** | **AI Natural-Language Search Bar + Removable Chips** | Thêm mới trên Hero `/` và thanh lọc `/buy` | Rule-based deterministic parser (swap price, fallback cảnh báo, chips xóa từng mục) + hook cắm LLM API Phase 2. |
| **ADD** | **Interactive Map Split-Screen (`Leaflet + OpenStreetMap` trực tiếp)** đồng bộ hover 2 chiều | Thêm mới trong `/buy` qua lớp `src/components/map/` | Dynamic client-only (`ssr: false`), `tile.openstreetmap.org` ($0, 0 API key, 0 watermark) + CSS Dark Mode filter (`data-theme="dark"`), `fitBounds`, hover/focus `ListingCard` ↔ `PricePin`, banner fallback offline khi `tileerror` (`BUG-04`) và attribution không bị FAB che (`BUG-08`); tách `MapProvider` sẵn sàng cắm CARTO (có key) / Google Maps JS API qua `.env`. Mobile `390px` chuyển `List view` / `Map view`. |
| **ADD** | **Mortgage Calculator** (slider + chart real-time) | Thêm mới trong `PropertyDetailModal` | `Down Payment` 0–90%, `APR` 0–15%, `Loan Term`, `HOA`, `Tax`, `Insurance` + form `Request a Tour`. |
| **ADD** | **1-Click `Buyer ↔ Agent CRM` Toggle (`Demo Mode`) + `AuthContext`/`RoleGuard` stub** | Thêm mới trên Header + view/route CRM | Không yêu cầu đăng nhập (gắn nhãn `Demo Mode`); tách sẵn `AuthContext` / `RoleGuard` chờ Phase 2 JWT RBAC. 4 KPI tiles, pipeline `New/Contacted/Scheduled/Closed`, biểu đồ nguồn lead (có `AI_CHATBOT`), `localStorage` adapter & `Reset Demo Data`. |
| **ADD** | **Light / Dark Mode Toggle** | Thêm mới trên Header (mọi route) | Lưu `propflow_theme` vào `localStorage`, tuân theo `prefers-color-scheme`, contrast ≥ `4.5:1`. |
| **ADD** | **Service & Adapter Layer** khớp [02-openapi.yaml](file:///D:/AntigravityTools/propflow-ai/docs/02-openapi.yaml) | Thêm mới tại `src/services/adapters/` | Tách `MockAdapters` (`localStorage` + rule-based AI) và `HttpAdapters` (stub REST `/api/v1/*`). |

---

## 3. Kiến trúc Đã Chốt ở Gate 1 (Lộ trình 2 Pha)

> [!IMPORTANT]
> **Đã chốt bởi Garu (30/12/2026, cập nhật hosting 31/12/2026):** Triển khai theo **lộ trình 2 pha** — Phase 1 deploy demo miễn phí nhanh trên **Cloudflare Pages** (`https://propflow-ai.pages.dev`, mock/`localStorage`, Demo Mode, rule-based `PropFlow Assist`, bản đồ **`Leaflet + OpenStreetMap` trực tiếp + CSS Dark Mode filter**), Phase 2 nâng cấp **Spring Boot 3 (Java 21) + PostgreSQL 16 + Flyway + Docker Compose + Spring Security/JWT + rule-based fallback / LLM Function Calling** mà không sửa UI components.

| Tầng | Phase 1 — Demo Portfolio (ĐÃ CHỐT) | Phase 2 — Production / Java Job Showcase (ĐÃ CHỐT LỘ TRÌNH) |
|---|---|---|
| **Frontend & Routing** | Next.js 15 (App Router) + React 19 + TypeScript (strict) | Giữ nguyên 100% |
| **Styling & Theme** | Tailwind CSS + CSS Variables (Light/Dark warm-editorial) | Giữ nguyên 100% |
| **Auth & Phân quyền (Phương án A)** | **Demo Mode** 1-click (`Buyer ↔ Agent CRM`, không login, gắn nhãn `Demo Mode`), tách sẵn interface **`AuthContext` / `RoleGuard`** | **Spring Security + JWT** (`ROLE_BUYER` / `ROLE_AGENT` / `ROLE_ADMIN`), khóa thật `/leads` & `/dashboard/stats`, giữ 2 nút `Try as Buyer` / `Try as Agent` sandbox trên màn Login |
| **State & Persistence** | React state / URL query params (bộ lọc) + `localStorage` (Leads, Theme, Saved Demo State) | Backend API + JWT (HttpOnly cookie / Bearer token) |
| **Data Access Layer** | `MockListingAdapter`, `MockLeadAdapter`, `RuleBasedAiSearchAdapter`, `RuleBasedAssistService` | `HttpListingAdapter`, `HttpLeadAdapter`, `HttpAiSearchAdapter` gọi REST API theo `02-openapi.yaml` |
| **Backend & DB** | Không bắt buộc (zero-cost deploy trên Cloudflare Pages) | **Spring Boot 3 (Java 21) + PostgreSQL 16 + Flyway + Docker Compose** |
| **AI Search & `PropFlow Assist`** | Client-side **3 tác vụ rule-based** ($0 phí API, zero latency): (1) tìm nhà tự nhiên → `/buy`, (2) tư vấn nhanh căn đang xem, (3) thu lead **`AI_CHATBOT`** trong chat | Endpoint `POST /api/v1/search/ai-parse` & `POST /api/v1/assist/chat` chạy **rule-based fallback** ($0 phí API), gắn sẵn hook **LLM API + Function Calling** qua env `LLM_API_KEY` (ẩn key, rate-limit, audit log) |
| **Interactive Map** | **`Leaflet + OpenStreetMap` trực tiếp** (`https://tile.openstreetmap.org/{z}/{x}/{y}.png`, $0, 0 API key, 0 watermark; dynamic `ssr: false` cho static export; Dark Mode dùng **CSS filter** `brightness/invert/hue-rotate` khi `data-theme="dark"`; attribution `© OpenStreetMap contributors`; banner fallback khi `tileerror` (`BUG-04`)). *(CARTO public hiện trả watermark `API KEY REQUIRED`)* | Giữ lớp trừu tượng **`MapProvider`** (`src/components/map/`) để cắm **CARTO có API key** hoặc **Google Maps JS API** qua `.env` (vd. `NEXT_PUBLIC_MAP_PROVIDER=carto|google`) mà không sửa màn `/buy` |
| **Hosting Demo** | **Cloudflare Pages** (`https://propflow-ai.pages.dev`, auto-deploy từ `main`, PR preview `*.propflow-ai.pages.dev`, live HTTP 200) | FE (Cloudflare Pages, giữ tương thích `mock`/`demo`) + BE/DB (`docker-compose.yml` multi-stage, hoặc deploy VPS/Render/Railway sau) |

### Chiến lược Build & Đóng gói Phase 2 (Docker Multi-Stage)
- **Thực trạng môi trường local (kiểm tra 31/12/2026):** Máy có **Docker CLI `29.2.1`** (daemon chưa bật), **không cài Java/Maven local**.
- **Quyết định đóng gói bắt buộc:** Toàn bộ `backend/` build và chạy qua **multi-stage Dockerfile** — tuyệt đối không yêu cầu `java`/`mvn` trên máy host:
  - Stage 1 (Build): **`maven:3.9-eclipse-temurin-21`** — tải dependencies theo cache `pom.xml` trước rồi build JAR (`mvn -B -DskipTests package`, hỗ trợ chạy test trong stage/profile riêng).
  - Stage 2 (Runtime): **`eclipse-temurin:21-jre-alpine`** — copy JAR, chạy bằng non-root user, cấu hình `HEALTHCHECK` tới `http://localhost:8080/api/v1/health`.
- **`docker-compose.yml`** tại thư mục gốc `propflow-ai/`:
  - `postgres` (`postgres:16-alpine`): volume persistent `pgdata`, healthcheck `pg_isready`, port `${POSTGRES_PORT:-5432}:5432`.
  - `propflow-api`: build từ `./backend`, `depends_on: postgres (condition: service_healthy)`, port `${API_PORT:-8080}:8080`, cấu hình env DB/JWT/CORS/LLM/seed password.
- **CORS Allowlist chuẩn (Spring Security `CorsConfiguration`):**
  - `http://localhost:3000` (Next.js dev)
  - `http://127.0.0.1:4173` (static preview local)
  - `https://propflow-ai.pages.dev` (production Cloudflare Pages)
  - `https://*.propflow-ai.pages.dev` (PR preview Cloudflare Pages, cấu hình qua `allowedOriginPatterns`)
  - Cho phép methods `GET, POST, PUT, PATCH, DELETE, OPTIONS`, headers `Authorization, Content-Type, X-Request-Id`, credentials `true` (hoặc `false` khi chỉ dùng Bearer token; chốt an toàn không dùng wildcard `*` kèm credentials).

### Sơ đồ Kiến trúc Hướng Adapter (Adapter-Ready)

```mermaid
flowchart LR
  subgraph UI["UI Layer (Next.js 15 App Router)"]
    Auth["AuthContext / RoleGuard\n(Phase 1: Demo Mode Stub)"]
    Buyer["Buyer Workspace\n(Search, Leaflet Map, Detail Modal, Calculator)"]
    Assist["PropFlow Assist Drawer\n(3 Rule-Based Tasks)"]
    Agent["Agent CRM Workspace\n(Pipeline, Stats, Reset Demo)"]
  end

  subgraph Svc["Service & Adapter Layer (Contract-Driven)"]
    Ports["TypeScript Ports / Interfaces\nListingService · AiSearchService · LeadService · StatsService"]
    AssistSvc["services/assist/\n(search · advise · capture AI_CHATBOT lead)"]
    Mock["Phase 1: Mock / localStorage Adapters\n+ RuleBasedAiParser"]
    Http["Phase 2: HttpApiClient Adapter\n(Matches docs/02-openapi.yaml)"]
  end

  subgraph BE["Phase 2 Backend (Spring Boot 3 + Docker)"]
    API["Spring Boot 3 REST API\n+ Spring Security JWT (/api/v1/*)"]
    DB[("PostgreSQL\n(Docker Compose)")]
    LLM["LLM Provider + Function Calling\n(Hidden API Key + Rate Limit)"]
  end

  Auth --> Buyer
  Auth --> Agent
  Buyer --> Ports
  Agent --> Ports
  Assist --> AssistSvc
  AssistSvc --> Ports
  Ports --> Mock
  Ports -. "NEXT_PUBLIC_DATA_SOURCE=api" .-> Http
  Http -. "HTTPS JSON + JWT" .-> API
  API -.-> DB
  API -.-> LLM
```

---

## 4. Cấu trúc Thư mục Dự kiến (Refactor từ `realtor-clone-next`)

> Ghi chú: `src/components/map/` là thiết kế trừu tượng hóa bắt buộc cho bản đồ MVP **`Leaflet + OpenStreetMap` trực tiếp** (`tile.openstreetmap.org` + CSS Dark Mode filter, do CARTO public trả watermark `API KEY REQUIRED`), đảm bảo đổi sang **CARTO (có key)** hoặc **Google Maps JS API** chỉ cần cập nhật biến `.env` và adapter provider, không chạm tới `/buy`. Thư mục `realtor-clone-next/` luôn giữ **READ-ONLY**.

```text
propflow-ai/
├── docs/
│   ├── 00-architecture.md          # Tài liệu kiến trúc, Template Adaptation Matrix & quy ước (file này)
│   ├── 01-prd/
│   │   ├── propflow-ai-mvp.md      # PRD Phase 1 MVP (ĐÃ PASS Gate 2)
│   │   └── propflow-ai-phase2.md   # PRD Phase 2 (Backend Spring Boot 3, DB Flyway, JWT RBAC, AC-P2-*)
│   ├── 02-openapi.yaml             # Hợp đồng REST API OpenAPI 3.1.0 (v2.0.0)
│   ├── 03-design-tokens.json       # Design tokens v2.0 (warm-editorial, ĐÃ DUYỆT Gate 1)
│   ├── 03-ui-spec.md               # UI spec v2.0 bám realtor-clone-next (ĐÃ DUYỆT Gate 1)
│   ├── 03-ui-preview.html          # Preview v2.0 (ĐÃ DUYỆT Gate 1)
│   └── 04-qa/                      # Test Plan / Test Report (qa-report-phase1.md = GO)
├── docker-compose.yml              # (Phase 2) Orchestrate postgres:16-alpine + propflow-api
├── backend/                        # (Phase 2) Spring Boot 3 (Java 21) REST API
│   ├── Dockerfile                  # Multi-stage: maven:3.9-eclipse-temurin-21 → eclipse-temurin:21-jre-alpine
│   ├── .dockerignore
│   ├── pom.xml                     # Spring Web, Data JPA, Security, Validation, Flyway, PostgreSQL, JJWT, springdoc
│   └── src/
│       ├── main/
│       │   ├── java/com/propflow/api/
│       │   │   ├── PropFlowApiApplication.java
│       │   │   ├── config/         # SecurityConfig, CorsConfig, ClockConfig, OpenApiConfig
│       │   │   ├── security/       # JwtTokenProvider, JwtAuthenticationFilter, RestAuthEntryPoint, RestAccessDeniedHandler
│       │   │   ├── controller/     # Health, Auth, Listing, AiSearch, Assist, Lead, Dashboard
│       │   │   ├── service/        # Auth, Listing, AiSearch, Assist, Lead, DashboardStats, RuleBasedQueryParser, LlmHook
│       │   │   ├── repository/     # Spring Data JPA repositories (User, Listing, Lead, SearchAuditLog)
│       │   │   ├── entity/         # JPA Entities ánh xạ schema Flyway
│       │   │   ├── dto/            # Java records khớp 1-1 docs/02-openapi.yaml v2.0.0
│       │   │   └── exception/      # GlobalExceptionHandler (chuẩn ApiErrorEnvelope 400/401/403/404/422/500)
│       │   └── resources/
│       │       ├── application.yml
│       │       └── db/migration/
│       │           ├── V1__init_schema.sql   # users, listings, leads, search_audit_logs + indexes + FK + checks
│       │           └── V2__seed_data.sql     # 14 listings + 8 leads + 2 demo users (BCrypt, cảnh báo env dev)
│       └── test/
│           └── java/com/propflow/api/        # Unit & WebMvc/Security integration tests (AC-P2-*)
├── public/
│   ├── images/
│   │   ├── listings/               # Ảnh BĐS sạch bản quyền (Unsplash/Pexels/AI, bắt buộc trước public)
│   │   └── attribution.md          # Nguồn & giấy phép ảnh/font mở
│   └── favicon.svg                 # Favicon hình học gốc của PropFlow AI
├── src/
│   ├── app/
│   │   ├── layout.tsx              # Kế thừa template: Root layout, Lora + Inter/PJS OFL, ThemeProvider, PropFlowAssist
│   │   ├── globals.css             # Tokens Light/Dark (warm-editorial) + bỏ CSS quảng cáo/inline rác từ template
│   │   ├── page.tsx                # (Từ template /) Trang chủ editorial + AI Hero Search Bar + Featured Carousels
│   │   ├── buy/
│   │   │   └── page.tsx            # (Từ template /buy) Split-Screen Search (List ↔ Interactive Map) + Filters
│   │   ├── detail/
│   │   │   └── page.tsx            # (Từ template /detail) Direct-link fallback mở PropertyDetailModal
│   │   └── api/                    # (Tùy chọn) Next.js Route Handlers mirror OpenAPI v1
│   ├── components/
│   │   ├── auth/                   # (Add - Phương án A) AuthContext provider, RoleGuard stub, DemoModeBadge
│   │   ├── layout/                 # PageShell (từ template), ModeToggle (Buyer ↔ Agent CRM), ThemeToggle
│   │   ├── home/                   # (Refactor từ template) HomeHeader, HomeSections, HomeFooter (bỏ ads/MobileBanner/seoLinks)
│   │   ├── buy/                    # (Refactor từ template) BuyHeader, BuyListingContent, BuyFooter
│   │   ├── map/                    # (Add - Map Abstraction) Leaflet + OpenStreetMap direct (`ssr: false`)
│   │   │   ├── MapProvider.tsx     # Chọn provider theo env (`leaflet` OSM mặc định | `carto` có key | `google` Phase 2)
│   │   │   ├── LeafletMap.tsx      # Dynamic client-only map, tile.openstreetmap.org + CSS Dark Mode filter, fitBounds, attribution thoáng (BUG-08), offline fallback `tileerror` (BUG-04)
│   │   │   └── PricePin.tsx        # Pin giá đồng bộ hover/focus/click 2 chiều với ListingCard
│   │   ├── detail/                 # (Refactor từ template) PropertyDetailModal (no-reload), DetailGallery, RequestTourForm
│   │   ├── search/                 # (Add) AiSearchBar, FilterChips, FilterBar
│   │   ├── calculator/             # (Add) MortgageCalculator, PaymentBreakdownChart
│   │   ├── crm/                    # (Add) AgentDashboard, LeadTable/Cards, LeadPipelineBoard, LeadSourceChart
│   │   └── ui/                     # (Refactor + Add) PropFlowAssistWidget/Fab (3 tác vụ rule-based), ToastProvider, Button, Modal, Skeleton
│   ├── services/
│   │   ├── index.ts                # Factory chọn adapter theo env (`mock` | `api`)
│   │   ├── contracts.ts            # Interfaces: ListingService, AiSearchService, LeadService, StatsService, AuthService
│   │   ├── assist/                 # (Add) Module PropFlow Assist (Phase 1: rule-based; Phase 2: LLM Function Calling)
│   │   │   ├── index.ts            # Điều phối intent: search | advise | schedule_tour
│   │   │   ├── listingAdvisor.ts   # Tính mortgage nhanh, so sánh giá/sqft vs trung bình city/dataset, tóm tắt tiện ích
│   │   │   └── tourLeadFlow.ts     # Thu thập tên + email + ngày xem & gọi LeadService.create (source: AI_CHATBOT)
│   │   └── adapters/
│   │       ├── mock/
│   │       │   ├── mockListingAdapter.ts
│   │       │   ├── mockLeadAdapter.ts       # CRUD + persist localStorage + resetDemoData()
│   │       │   ├── mockStatsAdapter.ts      # Tính DashboardStats từ tập leads hiện tại
│   │       │   └── ruleBasedAiParser.ts     # Parser tiếng Anh deterministic + fallback
│   │       └── http/
│   │           ├── httpClient.ts            # Fetch wrapper, timeout, chuẩn hóa ApiErrorEnvelope
│   │           └── httpAdapters.ts          # Stub sẵn khớp 100% docs/02-openapi.yaml
│   ├── domain/
│   │   ├── types.ts                # Entities: Listing, AIParseResult, Lead, DashboardStats, ApiError
│   │   ├── mortgage.ts             # Hàm thuần tính P&I, tax, insurance, HOA, biên 0%–90%
│   │   └── validators.ts           # Validate form Lead (email, phone, preferredDate >= today)
│   ├── data/
│   │   ├── seedListings.ts         # Thay buyListings/detailProperty: 12–16 căn nhà Mỹ giả lập
│   │   └── seedLeads.ts            # 6–8 leads mẫu cho Agent CRM ban đầu
│   ├── hooks/                      # useListings, useAiSearch, useLeads, useTheme, useUrlFilters
│   └── lib/                        # domHelpers (đã bỏ MobileBanner), formatters (USD, sqft, date), cn(), constants
├── next.config.ts                  # Kế thừa `output: "export"`, `images: { unoptimized: true }`
├── tsconfig.json
├── package.json
└── .env.example                    # NEXT_PUBLIC_DATA_SOURCE=mock, NEXT_PUBLIC_API_BASE_URL=, NEXT_PUBLIC_MAP_PROVIDER=leaflet, NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=
```

> **Đã loại bỏ khỏi cấu trúc template:** `src/app/news/`, `src/components/news/`, `src/data/newsData.ts`, `src/data/seoLinks.ts`, `public/assets/fonts/galano-grotesque-alt-*`, `public/assets/css/news.css`, toàn bộ file logo đối tác/ads trong `public/assets/images/`.

---

## 5. Hợp đồng Service Layer (Cắm Spring Boot + PostgreSQL Không Đổi UI)

Mọi component React chỉ gọi qua `services` factory — tuyệt đối không import trực tiếp `seedListings.ts` hoặc gọi `localStorage` rải rác trong UI.

```ts
// Hợp đồng mục tiêu trong src/services/contracts.ts (tham khảo cho Gate 2 / Dev)
export interface ListingService {
  list(params: ListingQueryParams): Promise<PaginatedResponse<Listing>>;
  getById(id: string): Promise<Listing>;
}

export interface AiSearchService {
  parseQuery(input: { query: string; context?: Record<string, unknown> }): Promise<AIParseResult>;
}

export interface LeadService {
  list(params?: LeadQueryParams): Promise<PaginatedResponse<Lead>>;
  create(payload: CreateLeadRequest): Promise<Lead>;
  updateStatus(id: string, payload: UpdateLeadRequest): Promise<Lead>;
  resetDemoData?(): Promise<void>; // Chỉ có ở MockAdapter để reset demo portfolio
}

export interface StatsService {
  getDashboardStats(): Promise<DashboardStats>;
}

// Stub phân quyền Phương án A (src/components/auth/ + src/services/contracts.ts)
export type AppRole = "BUYER" | "AGENT" | "ADMIN";
export interface AuthContextValue {
  mode: "demo" | "jwt";
  role: AppRole;
  isAuthenticated: boolean; // Phase 1 demo mode = true (non-blocking), Phase 2 JWT thật
  switchDemoRole(role: Exclude<AppRole, "ADMIN">): void;
  hasRole(allowed: AppRole[]): boolean;
}

// Hợp đồng module PropFlow Assist (src/services/assist/)
export type AssistIntent = "SEARCH" | "ADVISE_LISTING" | "SCHEDULE_TOUR" | "FALLBACK";
export interface AssistService {
  handleMessage(input: {
    message: string;
    activeListing?: Listing | null;
  }): Promise<{ intent: AssistIntent; reply: string; parsed?: AIParseResult }>;
}
```

### Quy ước Chuyển đổi sang Backend Thật (Spring Boot 3 + PostgreSQL + Docker Compose)
1. Thiết lập `NEXT_PUBLIC_DATA_SOURCE=api`, `NEXT_PUBLIC_AUTH_MODE=jwt` và `NEXT_PUBLIC_API_BASE_URL=http://localhost:8080/api/v1` (production đặt URL BE tương ứng). Giữ nguyên `mock`/`demo` cho bản static **Cloudflare Pages** (`https://propflow-ai.pages.dev`).
2. Backend implement đúng **11 endpoints** và cấu trúc lỗi chuẩn (`400/401/403/404/422/500`) trong [02-openapi.yaml](file:///D:/AntigravityTools/propflow-ai/docs/02-openapi.yaml) (`v2.0.0`), bảo mật bằng **Spring Security + JWT** (`BearerAuth`):
   - Public: `GET /health`, `GET /listings`, `GET /listings/{id}`, `POST /search/ai-parse`, `POST /assist/chat`, `POST /leads`, `POST /auth/login`.
   - Mọi role đã đăng nhập: `GET /auth/me`.
   - Yêu cầu `ROLE_AGENT` / `ROLE_ADMIN`: `GET /leads`, `PATCH /leads/{id}`, `GET /dashboard/stats`.
3. AI/Assist ở Phase 2 mặc định chạy **rule-based fallback** ($0 phí API, deterministic) và gắn sẵn hook gọi **LLM API + Function Calling** phía Backend qua env `LLM_API_KEY` (ẩn API key, timeout/fallback về rule-based, ghi audit log).
4. Bảng PostgreSQL quản lý bằng **Flyway** (`V1__init_schema.sql`, `V2__seed_data.sql` — chi tiết tại [propflow-ai-phase2.md](file:///D:/AntigravityTools/propflow-ai/docs/01-prd/propflow-ai-phase2.md)):
   - `users` (unique `email`, `password_hash` BCrypt, `role` check `ROLE_BUYER|ROLE_AGENT|ROLE_ADMIN`)
   - `listings` (`amenities` & `images` dạng `JSONB`, index `city`, `price`, `beds`, `baths`, `property_type`, `status`)
   - `leads` (FK `listing_id → listings.id`, check `status` & `source` gồm `AI_CHATBOT`, index `status`, `source`, `created_at`)
   - `search_audit_logs` (theo dõi `AI_SEARCH` / `AI_CHATBOT`, `parser_mode`, `fallback_used`, `latency_ms`)
5. Đóng gói `docker-compose.yml` gồm `postgres:16-alpine` + `propflow-api` (multi-stage Dockerfile: `maven:3.9-eclipse-temurin-21` → `eclipse-temurin:21-jre-alpine`, healthcheck tự động).

---

## 6. Quy ước Git, Branch, PR & Quality Gates

### Branching Strategy
- **`main`**: Nhánh ổn định, sẵn sàng deploy demo. **Cấm push thẳng vào `main`**.
- **Nhánh làm việc theo vai trò:**
  - `docs/ba-<slug>` — Tài liệu PM/BA (`00-architecture.md`, PRD, OpenAPI).
  - `docs/ui-<slug>` — Wireframe, design system, tokens (`Đệ UI`).
  - `feat/dev-<slug>` — Tính năng ứng dụng (`Đệ Dev`).
  - `fix/dev-<slug>` — Sửa lỗi sau review/QA (`Đệ Dev`).
  - `test/qa-<slug>` — Kế hoạch/bằng chứng test, e2e script (`Đệ QA`).

### Conventional Commits
Định dạng: `<type>(<scope>): <short description>`
- Ví dụ:
  - `docs(ba): add Gate 1 architecture, PRD and OpenAPI 3.1 contract`
  - `feat(search): implement split-screen listing grid and interactive map sync`
  - `feat(ai): add rule-based natural language search parser with chips`
  - `feat(crm): persist buyer tour leads to localStorage and render pipeline stats`
  - `test(qa): add verification report for AC-SRCH and AC-CRM`

### Quality Gates (Kế thừa chuẩn team `Realtor-Dev`)

```mermaid
flowchart LR
  G1["Gate 1: Spec & Design\n(PM-BA + UI)"] --> UR["User Review\n(Garu duyệt)"]
  UR --> DEV["Dev Implementation\n(feat/dev-*)"]
  DEV --> QA["QA + Code Review\n(Đệ QA test AC + typecheck/build)"]
  QA --> G2["Gate 2: Release Sign-off\n(PM-BA duyệt merge main)"]
  G2 --> DEP["Deploy Demo\n& Portfolio Showcase"]
```

- **Phase 1 — Gate 1 → Gate 2 (HOÀN TẤT & LIVE 31/12/2026):** Đã merge `feat/phase1-mvp` → `main` (`6c889ce`, `Signed-off-by: Khoi Le`), QA Phase 1 đạt **`GO`** (23/23 AC, `BUG-01..12` fixed) tại [qa-report-phase1.md](file:///D:/AntigravityTools/propflow-ai/docs/04-qa/qa-report-phase1.md). Đã deploy **Cloudflare Pages** live HTTP `200` tại `https://propflow-ai.pages.dev` (cập nhật README `c0ad016`) và xóa hẳn project Vercel cũ.
- **Phase 2 — Spec & Design (ĐANG TRIỂN KHAI trên `feat/phase2-backend`):** `Đệ PM-BA` khóa `00-architecture.md` (`v2.0.0`), `01-prd/propflow-ai-phase2.md` và `02-openapi.yaml` (`v2.0.0`); `Đệ UI` đặc tả màn Login/Sandbox (`Try as Buyer` / `Try as Agent`), badge kết nối API & màn lỗi `401`/`403`/offline.
- **Dev (Phase 2 tiếp theo):** Dựng `backend/` Spring Boot 3 (Java 21) + `docker-compose.yml` multi-stage + Flyway + Spring Security JWT + Assist rule-based fallback & hook LLM, sau đó nối `HttpAdapters` phía FE (giữ nguyên tương thích ngược `mock`/`demo`).
- **QA + Code Review:** `Đệ QA` chạy kiểm tra toàn bộ `AC-P2-*` (Auth/JWT, RBAC 401/403, persistence, AI/Assist fallback, CORS, FE mock regression), responsive `390px`, Light/Dark mode kèm bằng chứng log/screenshot.
- **Gate 2:** `Đệ PM-BA` chỉ duyệt merge vào `main` khi đủ:
  - Toàn bộ AC P0/P1 ở trạng thái **PASS** bởi `Đệ QA`.
  - `npm run lint`, `npx tsc --noEmit`, `npm run build` đạt **0 lỗi**.
  - Không còn cảnh báo bản quyền, console error nghiêm trọng hoặc lỗi vỡ layout mobile `390px`.

### Definition of Done (DoD)
Một feature chỉ được đánh dấu **Done** khi:
1. Code khớp PRD & OpenAPI contract (không tự bịa field hoặc phá schema).
2. Có đầy đủ trạng thái **Happy / Empty / Loading / Error / Edge** (xem PRD mục 5).
3. Hỗ trợ tốt cả **Light & Dark mode**, desktop (`1280px–1440px`) và mobile (`390px`).
4. English UI copy tự nhiên, không còn typo hay tiếng Việt lẫn trong giao diện sản phẩm.
5. Có kết quả kiểm tra `typecheck` + `build` = 0 lỗi và báo cáo **PASS** từ `Đệ QA`.
6. PR mô tả rõ phạm vi, AC liên quan và link/ảnh minh chứng.
