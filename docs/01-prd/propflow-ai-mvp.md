# PRD — PropFlow AI (MVP Portfolio)

> **Trạng thái:** **`Phase 1 Dev APPROVED (30/12/2026)`** — đã cập nhật **`v1.3.1`** đồng bộ tile bản đồ mặc định Phase 1 sang **`OpenStreetMap` trực tiếp (`tile.openstreetmap.org`) + CSS Dark Mode filter** (giữ `MapProvider` pluggable cho CARTO có key / Google Maps Phase 2) để khớp code chạy thực tế & đối chiếu Gate 2.  
> **Phiên bản:** `v1.3.1` · **Ngày:** 2026-12-30 · **Chủ trì:** Đệ PM-BA  
> **Ngôn ngữ tài liệu:** Tiếng Việt (nội bộ).  
> **Ngôn ngữ sản phẩm PropFlow AI:** Tiếng Anh chuẩn (`en-US`) — mọi UI copy, nhãn, placeholder, thông báo trích dẫn trong tài liệu đều dùng tiếng Anh thật để Dev/UI dùng trực tiếp.

---

## 1. Bối cảnh, Định hướng Template & Mục tiêu Sản phẩm

**PropFlow AI** là nền tảng portfolio tìm kiếm bất động sản nhà ở (US residential listings) kết hợp **AI Natural-Language Search** và **Agent CRM** chạy trực tiếp không cần đăng nhập. Mục tiêu là tạo ấn tượng mạnh ("wow in 10 seconds") với khách hàng tuyển freelance trên Upwork / Freelancer / LinkedIn thông qua trải nghiệm mượt, kiến trúc sạch và dữ liệu nhất quán.

### Định hướng Giao diện Đã Chốt ở Gate 1 (30/12/2026)
- **Template chủ đạo:** Kế thừa trực tiếp bố cục, tỷ lệ khoảng cách, nhịp typography warm-editorial và cấu trúc route/component từ **`D:/AntigravityTools/realtor-clone-next`** (Next.js 15 App Router + React 19 + pure JSX/TSX): `/` (Home editorial), `/buy` (Listings nâng cấp thành Split-Screen Search ↔ Map), `/detail` (`PropertyDetailModal` no-reload) và `RealAssistWidget` → `PropFlow Assist`.
- **Cắt gọn & thay thế sạch bản quyền:** Chi tiết bảng **Keep / Remove / Replace / Add** xem tại [00-architecture.md](file:///D:/AntigravityTools/propflow-ai/docs/00-architecture.md#2-template-adaptation-matrix-realtor-clone-next--propflow-ai). Không giữ quảng cáo, `MobileBanner`, `seoLinks.ts`, route `/news`, font độc quyền `galano-grotesque-alt`, logo Realtor.com/đối tác hoặc link ngoài `realtor.com`.
- **Chiến lược ảnh khi preview vs. public portfolio:** Preview Gate 1 có thể tham chiếu tạm từ `realtor-clone-next`; trước khi deploy công khai đi bid job **bắt buộc thay thế sang ảnh bản quyền mở (Unsplash/Pexels/AI sạch)** kèm ghi nhận nguồn.

### Chỉ số thành công (Portfolio Outcomes)
- Khách xem demo hiểu ngay giá trị sản phẩm trong **≤ 10 giây** trên màn hình đầu tiên.
- Thực hiện trọn vẹn luồng **AI Search → Filter Sync → Detail Modal + Mortgage Calculator → Submit Tour Request → Switch sang Agent CRM thấy Lead mới** trong **≤ 60 giây** không reload trang.
- Chạy mượt trên desktop (`1440px`, `1280px`) và mobile (`390px`), cả Light & Dark mode, **0 console error**.

---

## 2. Phạm vi (In-Scope / Out-of-Scope)

### In-Scope (MVP Gate 1 → Gate 2)
- Kế thừa khung layout chủ đạo từ `realtor-clone-next`: `/` (Home editorial + AI Search Hero), `/buy` (Listings Split-Screen) và no-reload `PropertyDetailModal` (`/detail` fallback).
- Split-Screen Search (Danh sách BĐS ↔ **`Leaflet + OpenStreetMap` trực tiếp (`tile.openstreetmap.org`)** — miễn phí $0, 0 API key, 0 watermark; dynamic client-only `ssr: false` cho Next.js static export; Dark Mode dùng **CSS filter** `brightness/invert/hue-rotate` khi `data-theme="dark"`; attribution **`© OpenStreetMap contributors`**; tách `src/components/map/` (`MapProvider.tsx`, `LeafletMap.tsx`, `PricePin.tsx`)) với lọc & sort thời gian thực. *(Do endpoint công khai của CARTO hiện trả watermark `API KEY REQUIRED` — vẫn giữ `MapProvider` sẵn sàng cắm CARTO có key / Google Maps ở Phase 2).*
- AI Natural-Language Search Bar + **`PropFlow Assist` Chatbot (3 tác vụ rule-based, $0 phí API):** (1) tìm nhà tự nhiên → `/buy`, (2) tư vấn nhanh căn đang xem (mortgage, giá/sqft so với trung bình cùng thành phố/dataset, tiện ích), (3) thu lead ngay trong chat với source **`AI_CHATBOT`**.
- No-reload Listing Detail Modal với gallery ảnh, tiện ích và Interactive Mortgage Calculator + biểu đồ cơ cấu thanh toán.
- 1-Click `Buyer ↔ Agent CRM` Toggle (**Phương án A — `Demo Mode` không cần đăng nhập**, tách sẵn interface **`AuthContext` / `RoleGuard`** chờ Phase 2 JWT): nhận lead từ form đặt lịch xem nhà & `PropFlow Assist`, pipeline `New / Contacted / Scheduled / Closed`, biểu đồ nguồn lead (`AI_SEARCH`, `AI_CHATBOT`, `ORGANIC_SEARCH`, `MAP_PIN`, `REFERRAL`) & tỷ lệ chuyển đổi, lưu `localStorage`, nút Reset Demo Data.
- Light/Dark Mode toggle (lưu preference), responsive chuẩn `390px`, deploy **Vercel Hobby** miễn phí, 12–16 căn nhà mẫu sạch bản quyền & 6–8 leads mẫu.
- Toàn bộ trạng thái empty / loading / error / edge cases và thông báo UI bằng tiếng Anh chuẩn.

### Out-of-Scope (Để Phase 2)
- Route **`/news`** (bài viết/tin tức thị trường BĐS từ template `realtor-clone-next` — loại khỏi MVP, có thể làm Phase 2 nếu cần).
- Quảng cáo (`div-gpt-ad-*`, `lb1_container`), `MobileBanner` ("Open in App"), SEO link wall (`seoLinks.ts`), badge/link đối tác & app store từ template.
- Đăng ký / đăng nhập thật & phân quyền bảo mật phía server (**Phase 2:** Spring Security + JWT với `ROLE_BUYER` / `ROLE_AGENT` / `ROLE_ADMIN`, khóa thật `/leads` và `/dashboard/stats`).
- Gọi LLM API + Function Calling thật cho `PropFlow Assist` (**Phase 2:** ẩn API key & rate-limit ở Backend).
- Thanh toán, ký hợp đồng điện tử, nhắn tin real-time (WebSocket).
- Kết nối MLS / IDX thật hoặc scrape dữ liệu bên thứ ba.
- Triển khai Spring Boot 3 + PostgreSQL + Docker Compose (**Phase 2**) và tùy chọn cắm **Google Maps JS API** trả phí/gắn thẻ qua `.env` vào `MapProvider` (**không cần sửa màn `/buy`** — đã thiết kế sẵn OpenAPI contract, `coordinates.{lat,lng}` & adapter interface ở [00-architecture.md](file:///D:/AntigravityTools/propflow-ai/docs/00-architecture.md) và [02-openapi.yaml](file:///D:/AntigravityTools/propflow-ai/docs/02-openapi.yaml)).
- Đa ngôn ngữ (i18n) — MVP tập trung 100% tiếng Anh `en-US` cho thị trường quốc tế.

---

## 3. Personas

| Persona | Vai trò & Bối cảnh | Mục tiêu chính | Pain point |
|---|---|---|---|
| **Alex (Home Buyer)** | Người mua nhà lần đầu / nâng cấp tại Mỹ, lướt web trên cả laptop & điện thoại. | Nhập nhu cầu bằng tiếng Anh tự nhiên, so sánh nhà theo khu vực trên bản đồ và ước tính khoản trả góp hàng tháng trước khi đặt lịch xem. | Bộ lọc truyền thống rối mắt; phải chuyển nhiều trang để xem ảnh và tự tính tiền mortgage. |
| **Hannah (Listing Agent)** | Môi giới BĐS độc lập quản lý hàng chục yêu cầu xem nhà mỗi tuần. | Nhận lead mới tức thì, theo dõi pipeline từ `New` đến `Closed`, biết nguồn lead nào hiệu quả nhất. | Lead rơi rớt qua email/form rời rạc, khó nắm tổng quan tỷ lệ chuyển đổi nhanh. |

---

## 4. Đặc tả 5 Điểm nhấn Tính năng "Wow"

### F1 — Split-Screen Search (List ↔ Interactive Map `Leaflet + OpenStreetMap` trực tiếp)
- **Layout:** Desktop hiển thị 2 cột song song (Danh sách thẻ nhà bên trái, Bản đồ đường phố thật **`Leaflet + OpenStreetMap`** với các pin giá bên phải). Mobile `390px` có thanh chuyển nhanh `List` / `Map` (`aria-pressed`).
- **Kiến trúc bản đồ & Static Export (`src/components/map/`):**
  - Tách 3 file: **`MapProvider.tsx`** (chọn provider qua `.env`, vd. `NEXT_PUBLIC_MAP_PROVIDER=leaflet|carto|google`, sẵn sàng cắm **CARTO có API key** hoặc **Google Maps JS API** ở Phase 2 mà không sửa `/buy`), **`LeafletMap.tsx`** (nạp dynamic client-only **`ssr: false`** tương thích Next.js `output: "export"`), **`PricePin.tsx`** (pin giá custom hỗ trợ active/hover/focus).
  - **Tiles & Attribution bắt buộc (`v1.3.1`):** Dùng **`OpenStreetMap` trực tiếp (`https://tile.openstreetmap.org/{z}/{x}/{y}.png`)** ($0, 0 API key, 0 watermark). Light Mode hiển thị tile OSM gốc; Dark Mode áp dụng **CSS Dark Mode filter** (`brightness` / `invert` / `hue-rotate` mượt khi `data-theme="dark"`). *(Lý do đổi từ CARTO: endpoint công khai của CARTO hiện trả watermark `API KEY REQUIRED carto.com/basemaps/apikey`, phát hiện ngày 30/12/2026).* Hiển thị rõ attribution **`© OpenStreetMap contributors`** ở vị trí thoáng, **không bị FAB `PropFlow Assist` che** (`BUG-08`).
  - **Hành vi bản đồ thật & Fallback Offline (`BUG-04`):** Zoom/pan mượt, tự động **`fitBounds`** bao gọn các kết quả đang lọc (giới hạn `maxZoom` hợp lý khi chỉ còn 1 căn), bắt sự kiện `tileerror` để hiện **banner fallback offline gọn** khi tile không tải được (vẫn giữ tương tác pin giá).
- **Bộ lọc thời gian thực (client-side phản hồi < 150ms ở mock mode):**
  - Khoảng giá (`minPrice`, `maxPrice`): presets + input/select.
  - Phòng ngủ tối thiểu (`minBeds`: Any, 1+, 2+, 3+, 4+, 5+).
  - Phòng tắm tối thiểu (`minBaths`: Any, 1+, 1.5+, 2+, 3+, 4+).
  - Loại nhà (`propertyType`: `SINGLE_FAMILY`, `CONDO`, `TOWNHOUSE`, `MULTI_FAMILY`).
  - Thành phố / khu vực / từ khóa (`city`, `q`).
  - Sắp xếp (`sortBy`): `featured`, `price_asc`, `price_desc`, `newest`, `beds_desc`, `sqft_desc`.
- **Đồng bộ Hover / Focus 2 chiều:**
  - Hover hoặc keyboard-focus lên **Listing Card** → **Map Pin** tương ứng phóng nhẹ (`scale`), đổi màu nhấn (active accent) và hiển thị tooltip tóm tắt (`"$625K · 3 bd · 2 ba"`).
  - Hover lên **Map Pin** → **Listing Card** tương ứng highlight viền accent; click Map Pin → mở luôn Listing Detail Modal (hoặc cuộn tới card ở mobile).
- **UI Copy mẫu (English):**
  - Heading đếm kết quả: `14 homes match your search` / `1 home matches your search` / `No homes found`
  - Nút chuyển mobile: `List view` · `Map view`
  - Sort options: `Featured`, `Price: Low to High`, `Price: High to Low`, `Newest Listings`, `Most Bedrooms`, `Largest Living Area`
  - Nút xóa lọc: `Clear all filters`

### F2 — AI Natural-Language Search Bar
- **Mục tiêu:** Cho phép người dùng gõ câu tiếng Anh tự nhiên như:
  - `"2-bedroom home under $650k with backyard"`
  - `"modern condo in Austin over 1200 sqft between 400k and 800k"`
  - `"3+ bed townhouse 2 bath with pool and garage in Seattle"`
- **UI Copy mẫu (English):**
  - Label/badge: `AI Search`
  - Placeholder: `Try: "2-bedroom home under $650k with backyard"`
  - Action button: `Search with AI`
  - Gợi ý nhanh (quick prompt chips):
    - `2-bed under $650k with backyard`
    - `Austin condo with pool`
    - `3+ bed family home in Denver`
    - `Townhouse with garage under $750k`
  - Banner kết quả: `AI parsed 3 filters from your query`
  - Fallback warning: `We couldn't detect structured filters from that phrase. Showing all listings — try adding beds, city, or budget.`

#### Quy tắc Rule-Based Parser (Deterministic, Phase 1)
Parser chuẩn hóa chuỗi (`lowercase`, bỏ ký tự thừa, giữ dấu `$`, `,`, `.`, `+`, `-`), trích xuất theo thứ tự ưu tiên và trả về cấu trúc `AIParseResult`:

| Thành phần | Quy tắc nhận diện (Pattern / Synonym) | Ví dụ câu vào | Output trường `parsedFilters` |
|---|---|---|---|
| **Giá (`minPrice` / `maxPrice`)** | `under/below/max/up to/< $650k` hoặc `$1.2m`; `over/above/min/> $400k`; `between $400k and $650k` hoặc `400k-650k` | `under $650k` · `between $500k and $850k` | `maxPrice: 650000` · `minPrice: 500000, maxPrice: 850000` |
| **Phòng ngủ (`minBeds`)** | `(\d+)\+?\s*(bed|beds|br|bedroom|bedrooms|-bed|-bedroom)` (hỗ trợ từ chữ `one`..`five`) | `2-bedroom`, `3+ beds`, `four bedroom` | `minBeds: 2` / `3` / `4` |
| **Phòng tắm (`minBaths`)** | `(\d+(?:\.\d+)?)\+?\s*(bath|baths|ba|bathroom|bathrooms)` | `2.5 bath`, `2+ bathrooms` | `minBaths: 2.5` / `2` |
| **Diện tích (`minSqft`)** | `(over|min|at least|>)?\s*(\d{3,5})\s*(sqft|sq ft|square feet)` | `over 1800 sqft` | `minSqft: 1800` |
| **Loại nhà (`propertyTypes`)** | `house/home/single family` → `SINGLE_FAMILY`; `condo/apartment` → `CONDO`; `townhouse/townhome` → `TOWNHOUSE`; `duplex/multi-family` → `MULTI_FAMILY` | `modern condo`, `home` | `["CONDO"]` / `["SINGLE_FAMILY"]` |
| **Thành phố (`city`)** | Khớp danh mục thành phố/tiểu bang hỗ trợ trong seed (`Austin`, `Seattle`, `Denver`, `Raleigh`) | `in Austin`, `Seattle` | `city: "Austin"` |
| **Tiện ích (`amenities`)** | Từ điển đồng nghĩa: `backyard/yard/garden` → `backyard`; `pool/swimming` → `pool`; `garage/parking` → `garage`; `home office/office` → `home_office`; `patio/deck` → `patio`; `solar` → `solar_panels`; `ev charger` → `ev_charger`; `fireplace` → `fireplace` | `with backyard and pool` | `["backyard", "pool"]` |

- **Quy tắc Confidence & Fallback:**
  - Nếu nhận diện ≥ 1 filter: `confidence` tính theo tỷ lệ token khớp (chuẩn hóa khoảng `0.55–0.98`), `parserMode: "RULE_BASED"`, `fallbackUsed: false`.
  - Nếu không có filter có cấu trúc nhưng còn keyword hợp lệ: giữ `q` để tìm kiếm tự do theo tiêu đề/địa chỉ (`fallbackUsed: true`, `confidence: 0.3`).
  - Nếu câu nhập quá ngắn, chỉ có ký tự đặc biệt, hoặc vô nghĩa (vd. `"asdfghjkl 123"`): `parsedFilters: {}`, `fallbackUsed: true`, `confidence: 0`, kèm `warnings` tiếng Anh hướng dẫn người dùng.
  - Nếu `minPrice > maxPrice` (vd. `"between $900k and $500k"`): tự động hoán đổi 2 biên (`500000`, `900000`) và gắn `warnings`: `"We swapped your min and max price range to $500,000 – $900,000."`
- **Filter Chips có thể xóa từng chip:**
  - Mỗi filter đã parse hiển thị thành 1 chip có nút `×` (vd. `2+ Beds`, `Under $650K`, `Backyard`, `Austin`).
  - Xóa 1 chip → cập nhật danh sách nhà + bản đồ + URL query params ngay lập tức.
  - Có hook/interface `AiSearchService.parseQuery()` sẵn sàng chuyển từ `RULE_BASED` sang `LLM_API` ở Phase 2.

#### `PropFlow Assist` — Chatbot Tư vấn MVP (3 Tác vụ Rule-Based, $0 phí API)
Nâng cấp trực tiếp trên drawer `PropFlow Assist` (kế thừa `RealAssistWidget`), chạy hoàn toàn client-side qua `src/services/assist/` (Phase 2 thay bằng **LLM API + Function Calling** phía Backend):
1. **Tìm nhà bằng ngôn ngữ tự nhiên (`SEARCH`):** Dùng chung `RuleBasedAiParser`; gõ yêu cầu tiếng Anh → hiển thị tóm tắt filter + nút `Apply filters in Buy` áp thẳng sang `/buy` kèm removable chips.
2. **Tư vấn nhanh căn đang xem (`ADVISE_LISTING`):** Khi người dùng đang mở `PropertyDetailModal` (hoặc chọn 1 căn), trả lời nhanh bằng công thức & dữ liệu thật trong seed: ước tính trả góp hàng tháng (mặc định 20% down / 6.5% APR / 30 năm), **giá/sqft so với trung bình cùng thành phố** (hoặc toàn dataset nếu thành phố chỉ có 1 căn), và tóm tắt tiện ích nổi bật + HOA/thuế. Nếu chưa chọn căn, gợi ý mở 1 căn trước.
3. **Thu lead ngay trong chat (`SCHEDULE_TOUR`):** Khi người dùng muốn đặt lịch xem nhà (vd. *"book a tour"*, *"schedule viewing"*), hiện mini-form/luồng gọn thu thập **Full Name, Email, Preferred Date** (`>= today`, validate inline giống form Modal) → đẩy thẳng sang **`Agent CRM`** qua `LeadService.create` với **`source: "AI_CHATBOT"`** và `aiQueryUsed`.
- **UI Copy mẫu (English):** Quick actions `Find homes by description`, `Analyze this home`, `Schedule a tour`; nhãn badge `Rule-based Assistant (Demo)` / `Lead sent to Agent CRM (Source: AI Chatbot)`.

### F3 — No-reload Detail Modal + Interactive Mortgage Calculator
- **Hành vi Modal:** Mở ngay trên trang hiện tại (không reload / không mất vị trí cuộn hoặc bộ lọc), hỗ trợ đóng bằng nút `×`, click backdrop hoặc phím `Escape`, trap focus truy cập bàn phím (a11y).
- **Nội dung:**
  - Gallery ảnh (tối thiểu 3 ảnh/căn) với nút `Previous` / `Next` và thumbnail strip; hỗ trợ phím mũi tên trái/phải.
  - Badges trạng thái (`For Sale`, `New Listing`, `Price Reduced`), giá, beds/baths/sqft, năm xây, HOA, thuế tài sản ước tính/năm, mô tả tiếng Anh và danh sách amenities.
  - Thông tin môi giới phụ trách giả lập (`Hannah Brooks`, `Marcus Reed`, `Elena Navarro`).
- **Interactive Mortgage Calculator:**
  - Điều khiển (slider + ô số đồng bộ):
    - **Down Payment (%):** `0%` → `90%` (mặc định `20%`, step `1%`), hiển thị đồng thời số tiền `$`.
    - **Interest Rate (APR %):** `0%` → `15%` (mặc định `6.50%`, step `0.125%`).
    - **Loan Term (years):** `10`, `15`, `20`, `30` (mặc định `30`).
    - **Property Tax / yr** & **Home Insurance / yr** (ước tính từ dữ liệu nhà, có thể chỉnh hoặc xem breakdown).
    - **HOA Fee / month** (lấy từ `listing.hoaFeeMonthly`, mặc định `0` nếu không có).
  - **Công thức chuẩn (P&I):**
    - `loanAmount = price * (1 - downPaymentPercent / 100)`
    - `n = loanTermYears * 12`
    - Nếu `annualRate === 0`: `principalAndInterest = loanAmount / n`
    - Ngược lại (`r = annualRate / 100 / 12`): `principalAndInterest = loanAmount * (r * (1 + r)^n) / ((1 + r)^n - 1)`
    - `monthlyTax = annualPropertyTax / 12`
    - `monthlyInsurance = annualInsurance / 12`
    - `totalMonthly = principalAndInterest + monthlyTax + monthlyInsurance + hoaFeeMonthly`
  - **Biểu đồ cơ cấu thanh toán real-time:** Donut/stacked bar hiển thị `Principal & Interest`, `Property Tax`, `Home Insurance`, `HOA Fee` với định dạng `Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })`.
  - **UI Copy mẫu:** `Estimated Monthly Payment`, `Down Payment`, `Interest Rate`, `Loan Term`, `Principal & Interest`, `Property Tax`, `Home Insurance`, `HOA Fee`, `Request a Tour`.
- **Form Đặt lịch xem nhà (`Request a Tour`) tích hợp trong Modal:**
  - Trường: `Full Name`, `Email`, `Phone` (tùy chọn nhưng validate nếu nhập), `Preferred Tour Date` (`>= today`), `Time Slot` (`Morning 9–12`, `Afternoon 12–4`, `Evening 4–7`), `Message` (tùy chọn).
  - Nguồn lead tự gắn: `AI_SEARCH` (nếu người dùng đang có active AI query), `MAP_PIN` (nếu mở từ pin bản đồ), hoặc `ORGANIC_SEARCH`.
  - Khi gửi thành công → ghi lead vào `localStorage` → hiện toast xác nhận có nút **`View in Agent CRM →`**.

### F4 — 1-Click `Buyer ↔ Agent CRM` Toggle (`Demo Mode` — Phương án A)
- **Header Switcher & Nhãn Minh bạch:** Segmented pill nổi bật ở thanh điều hướng trên cùng: `Buyer View` | `Agent CRM (badge đếm New leads)` kèm nhãn nhỏ **`Demo Mode`** (tooltip: *"No login required. Switch views with sample localStorage data — RBAC/JWT ready for Phase 2."*).
- **Kiến trúc chờ phân quyền thật (`AuthContext` / `RoleGuard`):** Không chặn truy cập ở Phase 1 nhưng mọi view CRM đi qua `RoleGuard` (`allowed={["AGENT", "ADMIN"]}`) đọc từ `AuthContext` (`mode: "demo"`), giúp Phase 2 bật **Spring Security + JWT (`ROLE_BUYER` / `ROLE_AGENT` / `ROLE_ADMIN`)** mà không phải sửa lại cấu trúc UI.
- **Không yêu cầu login:** Bấm 1 click đổi ngay workspace, giữ nguyên trạng thái bộ lọc ở Buyer View và giữ toàn bộ lead trong `localStorage` (bền qua F5/refresh).
- **Agent CRM Dashboard bao gồm:**
  - **4 KPI Tiles:** `Total Leads`, `New Leads`, `Scheduled Tours`, `Conversion Rate (%)` (tỷ lệ `(SCHEDULED + CLOSED) / Total Leads * 100`, `0%` nếu chưa có lead).
  - **Pipeline trạng thái:** `NEW` (`New`) → `CONTACTED` (`Contacted`) → `SCHEDULED` (`Scheduled`) → `CLOSED` (`Closed`). Cho phép đổi trạng thái trực tiếp trên từng dòng/card lead (cập nhật ngay KPI + biểu đồ + `localStorage`).
  - **Biểu đồ nguồn Lead (Lead Sources Breakdown):** Bar chart/stacked view thể hiện số lượng & tỷ trọng theo `AI_SEARCH`, **`AI_CHATBOT`**, `ORGANIC_SEARCH`, `MAP_PIN`, `REFERRAL`.
  - **Filter & Search Lead:** Lọc theo trạng thái, nguồn lead hoặc tên/email/địa chỉ nhà.
  - **Nút `Reset Demo Data`:** Có modal/confirm nhẹ (`"Reset demo leads back to default sample data?"`), khôi phục 6–8 leads gốc sạch sẽ để người dùng hoặc khách hàng test lại nhiều lần.
- **UI Copy mẫu:** `Buyer View`, `Agent CRM`, `Lead Pipeline`, `Lead Sources`, `Conversion Rate`, `Reset Demo Data`, `No leads match this status.`, `Status updated to Scheduled`.

### F5 — Light/Dark Mode + Mobile `390px` Responsive + Design Tokens Warm-Editorial (Kế thừa Template)
- **Định hướng Design Tokens (cần `Đệ UI` đồng bộ sang `03-design-tokens.json`, `03-ui-spec.md`, `03-ui-preview.html`):**
  - **Nhịp thị giác:** Giữ chất **warm-editorial** của `realtor-clone-next` thay cho bộ Indigo/Slate tự thiết kế trước đó — bề mặt sáng ấm (`#FFFFFF`, `#F9F8F7`, `#F2F0EF`), mực đậm trung tính (`#1A1816`), viền mềm (`#E6E4E1` / `#D3CFCA`), bo góc/spacing card & header theo nhịp template.
  - **Màu nhấn (Accent):** Chọn màu nhấn **gốc của `PropFlow AI`** sạch bản quyền (không dùng đỏ thương hiệu/logo Realtor.com); đồng bộ bộ biến màu **Dark Mode** tương ứng (độ tương phản text đạt tối thiểu WCAG `4.5:1`).
  - **Typography sạch giấy phép (OFL):** Gỡ `galano-grotesque-alt` (độc quyền). Dùng **`Lora` (SIL OFL)** cho tiêu đề editorial + **`Inter`** hoặc **`Plus Jakarta Sans` (SIL OFL)** cho UI, số liệu (`tabular-nums`), card và bảng CRM.
  - **Tài sản hình ảnh:** Preview nội bộ Gate 1 có thể tham chiếu tạm ảnh mẫu template; **bắt buộc thay sang Unsplash/Pexels/AI sạch bản quyền** trước khi deploy công khai.
- **Light/Dark Mode:** Toggle trên header (`Sun`/`Moon`), tự đọc `prefers-color-scheme` lần đầu và lưu lựa chọn vào `localStorage` (`propflow_theme`). Không chớp trắng sai theme (no FOUC).
- **Mobile `390px` Responsive:**
  - Không tràn ngang (`document.documentElement.scrollWidth <= window.innerWidth`).
  - Header gọn: logo + `Buyer/Agent` toggle + theme toggle; bộ lọc thu gọn vào drawer/sheet (`Filters`).
  - Chuyển đổi `List` ↔ `Map` dạng tab cố định dễ bấm (target touch ≥ `40px`).
  - Modal chi tiết mở full-height sheet, slider calculator thao tác dễ bằng ngón tay.
  - Bảng CRM tự chuyển thành dạng **stacked lead cards** ở viewport `< 768px`.

---

## 5. Ma trận Trạng thái: Happy / Empty / Loading / Error / Edge Cases

| Tính năng | Happy State | Empty State | Loading State | Error / Validation State | Edge Cases |
|---|---|---|---|---|---|
| **Search & Map** | Hiển thị danh sách + bản đồ **`Leaflet + OpenStreetMap`** (`fitBounds`, zoom/pan thật, đồng bộ hover 2 chiều Card ↔ Pin giá, CSS Dark Mode filter khi `data-theme="dark"`) | `No homes match your filters.` + nút `Clear all filters` (giữ bản đồ ổn định) | Skeleton cards + trạng thái chờ tải bản đồ/tile (`ssr: false` hydration placeholder) | Tile offline/lỗi mạng (`tileerror` — `BUG-04`): hiển thị **banner fallback gọn** kèm thông báo nhẹ (`Map tiles unavailable offline — pins remain interactive`) vẫn giữ click/hover pin giá; lỗi API (Phase 2): `Unable to load listings. Try again.` + nút `Retry` | Chỉ còn 1 kết quả (`1 home`, không viết `1 homes`, `fitBounds` giới hạn `maxZoom` hợp lý); 2 căn gần tọa độ nhau vẫn thao tác được cả hai pin |
| **AI Search Bar** | Tách filter thành chips + lọc tức thì | Input rỗng: giữ kết quả hiện tại & focus quick prompts | Spinner nhẹ ở nút `Search with AI` | Câu vô nghĩa (`"asdf???"`): cảnh báo nhẹ + hiển thị all listings (không crash) | Nhập `min > max` → tự swap & cảnh báo; ký tự XSS `<script>` chỉ render text an toàn; câu quá dài > 300 ký tự bị validate |
| **Detail Modal & Calculator** | Gallery mượt, số tiền & chart cập nhật tức thì | Nhà không có HOA → hiển thị `No HOA ($0/mo)` | Ảnh có placeholder skeleton + fallback nếu ảnh lỗi | Ảnh lỗi URL → hiện clean architectural placeholder SVG | `downPayment = 0%` hoặc `90%`; `interestRate = 0%` (không chia cho 0 / `NaN`); `price = $10,000,000` không vỡ layout số |
| **Lead Form** | Tạo lead, lưu `localStorage`, toast + jump tới Agent CRM | Form mở mới sạch sẽ, prefill `tourDate` = ngày mai | Nút chuyển `Submitting...` + disable tránh double submit | Email sai định dạng, tên trống, ngày xem trong quá khứ (`< today`) → hiện lỗi inline từng field | Click submit liên tục 2 lần không tạo 2 lead trùng; `localStorage` bị khóa/full → fallback in-memory + thông báo nhẹ |
| **Agent CRM** | KPI, pipeline, chart nguồn lead khớp 100% với leads | Lọc trạng thái 0 lead → `No leads in this stage yet.` | Skeleton KPI + table rows khi chuyển từ API mode | `PATCH` lỗi (Phase 2) → rollback trạng thái cũ & hiện toast lỗi | `0 total leads` → Conversion Rate = `0.0%` (không `NaN%`); đổi trạng thái qua lại `New → Closed → Contacted` cập nhật lại số đếm chính xác |
| **Theme & Responsive** | Đổi theme mượt, mobile `390px` 1 cột gọn gàng | N/A | N/A | N/A | Tên địa chỉ dài/tên khách dài truncate hoặc wrap hợp lý, không tràn card; modal đóng bằng `Esc` |

---

## 6. Data Model (Stack-Agnostic)

Các thực thể được đồng bộ 1-1 với [02-openapi.yaml](file:///D:/AntigravityTools/propflow-ai/docs/02-openapi.yaml).

### 6.1 `Listing`
| Field | Type | Bắt buộc | Mô tả |
|---|---|---|---|
| `id` | `string` | Có | Mã duy nhất (vd. `lst-aus-001`) |
| `title` | `string` | Có | Tiêu đề ngắn tiếng Anh |
| `address` | `string` | Có | Địa chỉ đường phố giả lập |
| `city` | `string` | Có | Thành phố (`Austin`, `Seattle`, `Denver`, `Raleigh`) |
| `state` | `string` | Có | Mã bang 2 ký tự (`TX`, `WA`, `CO`, `NC`) |
| `zipCode` | `string` | Có | Mã bưu chính 5 chữ số |
| `price` | `number` | Có | Giá niêm yết USD (> 0) |
| `beds` | `integer` | Có | Số phòng ngủ (≥ 0) |
| `baths` | `number` | Có | Số phòng tắm (bội số `0.5`) |
| `sqft` | `integer` | Có | Diện tích sử dụng (sq ft) |
| `lotSizeSqft` | `integer \| null` | Không | Diện tích đất |
| `yearBuilt` | `integer` | Có | Năm xây dựng |
| `propertyType` | `enum` | Có | `SINGLE_FAMILY` \| `CONDO` \| `TOWNHOUSE` \| `MULTI_FAMILY` |
| `status` | `enum` | Có | `FOR_SALE` \| `PENDING` \| `PRICE_REDUCED` \| `NEW_LISTING` |
| `hoaFeeMonthly` | `number` | Có | Phí HOA/tháng USD (`0` nếu không có) |
| `annualPropertyTax` | `number` | Có | Thuế tài sản ước tính/năm USD |
| `annualInsuranceEstimate` | `number` | Có | Bảo hiểm nhà ước tính/năm USD |
| `description` | `string` | Có | Mô tả chi tiết bằng tiếng Anh |
| `amenities` | `string[]` | Có | Danh sách mã tiện ích chuẩn (`backyard`, `pool`, `garage`, …) |
| `images` | `string[]` | Có | Tối thiểu 3 ảnh sạch bản quyền |
| `coordinates` | `{ lat: number, lng: number }` | Có | Tọa độ địa lý chính phục vụ **`Leaflet + OpenStreetMap`** (và CARTO có key / Google Maps JS API trong tương lai) |
| `mapPosition` | `{ xPercent: number, yPercent: number }` | Không (legacy) | Trường tương thích ngược trong `02-openapi.yaml` (dùng cho prototype SVG cũ; MVP app dùng `coordinates`) |
| `agent` | `{ name, title, email, phone }` | Có | Thông tin môi giới giả lập |
| `listedAt` | `ISO 8601 date-time` | Có | Thời điểm đăng bán |

### 6.2 `AIParseResult`
| Field | Type | Bắt buộc | Mô tả |
|---|---|---|---|
| `originalQuery` | `string` | Có | Câu truy vấn gốc người dùng nhập |
| `parsedFilters` | `object` | Có | `{ q?, minPrice?, maxPrice?, minBeds?, minBaths?, minSqft?, propertyTypes?, city?, amenities? }` |
| `chips` | `FilterChip[]` | Có | Danh sách `{ key, label, value }` sẵn sàng render UI và cho phép xóa từng chip |
| `confidence` | `number` | Có | Điểm tự tin `0.0` → `1.0` |
| `parserMode` | `enum` | Có | `RULE_BASED` \| `LLM_API` |
| `fallbackUsed` | `boolean` | Có | `true` nếu không tách được filter cấu trúc hoặc phải fallback |
| `summary` | `string` | Có | Câu tóm tắt tiếng Anh ngắn gọn hiển thị dưới search bar |
| `warnings` | `string[]` | Có | Danh sách cảnh báo tiếng Anh (vd. hoán đổi min/max price, câu không rõ nghĩa) |

### 6.3 `Lead`
| Field | Type | Bắt buộc | Mô tả |
|---|---|---|---|
| `id` | `string` | Có | Mã duy nhất (vd. `lead-001`) |
| `listingId` | `string` | Có | Tham chiếu tới `Listing.id` |
| `listingTitle` | `string` | Có | Snapshot tiêu đề nhà để hiển thị nhanh trên CRM |
| `buyerName` | `string` | Có | Họ tên người mua |
| `buyerEmail` | `string` | Có | Email hợp lệ |
| `buyerPhone` | `string \| null` | Không | Số điện thoại (tùy chọn) |
| `preferredDate` | `string (YYYY-MM-DD)` | Có | Ngày muốn xem nhà (`>= today`) |
| `preferredTimeSlot` | `enum` | Có | `MORNING` \| `AFTERNOON` \| `EVENING` |
| `message` | `string \| null` | Không | Ghi chú thêm từ buyer |
| `status` | `enum` | Có | `NEW` \| `CONTACTED` \| `SCHEDULED` \| `CLOSED` |
| `source` | `enum` | Có | `AI_SEARCH` \| `AI_CHATBOT` \| `ORGANIC_SEARCH` \| `MAP_PIN` \| `REFERRAL` |
| `aiQueryUsed` | `string \| null` | Không | Câu AI query đã dẫn tới lead (nếu có) |
| `createdAt` | `ISO 8601 date-time` | Có | Thời điểm tạo lead |
| `updatedAt` | `ISO 8601 date-time` | Có | Thời điểm cập nhật trạng thái gần nhất |

### 6.4 `DashboardStats`
| Field | Type | Bắt buộc | Mô tả |
|---|---|---|---|
| `totalLeads` | `integer` | Có | Tổng số lead hiện tại |
| `newLeads` | `integer` | Có | Số lead ở trạng thái `NEW` |
| `contactedLeads` | `integer` | Có | Số lead ở trạng thái `CONTACTED` |
| `scheduledLeads` | `integer` | Có | Số lead ở trạng thái `SCHEDULED` |
| `closedLeads` | `integer` | Có | Số lead ở trạng thái `CLOSED` |
| `conversionRate` | `number` | Có | `(scheduledLeads + closedLeads) / totalLeads * 100`, làm tròn 1 chữ số thập phân (`0` khi `totalLeads === 0`) |
| `pipelineBreakdown` | `Array<{ status, count, percentage }>` | Có | Phân bổ theo pipeline |
| `sourceBreakdown` | `Array<{ source, count, percentage }>` | Có | Phân bổ theo nguồn lead |
| `generatedAt` | `ISO 8601 date-time` | Có | Thời điểm tính toán số liệu |

---

## 7. Acceptance Criteria (Kiểm thử được — Given / When / Then)

### Nhóm Tìm kiếm & Bản đồ (`AC-SRCH`)
- **`AC-SRCH-01` (Split-Screen Filtering Real-Time)**
  - **Given** người dùng đang ở `Buyer View` trên desktop (`≥ 1024px`) với 12–16 căn nhà mẫu.
  - **When** người dùng chọn `minPrice = 400000`, `maxPrice = 800000`, `minBeds = 3`, `propertyType = SINGLE_FAMILY`.
  - **Then** danh sách bên trái và các pin giá trên bản đồ bên phải chỉ còn đúng các căn thỏa mãn đồng thời mọi điều kiện, bộ đếm kết quả cập nhật đúng số lượng và số ít/nhiều (`1 home` vs `N homes`).
- **`AC-SRCH-02` (Sort & Empty State)**
  - **Given** người dùng đang áp dụng bộ lọc quá hẹp không có nhà nào khớp (`maxPrice = 100000`).
  - **When** hệ thống cập nhật kết quả.
  - **Then** hiển thị empty state tiếng Anh (`No homes match your filters.`) cùng nút `Clear all filters`; bấm nút này khôi phục toàn bộ danh sách gốc và sort mặc định (`Featured`).
- **`AC-SRCH-03` (Bidirectional Hover Sync Card ↔ Map Pin)**
  - **Given** màn hình desktop đang hiển thị ít nhất 2 căn nhà ở cả danh sách và bản đồ `Leaflet + OpenStreetMap`.
  - **When** người dùng hover vào một `ListingCard` (hoặc hover vào một `PricePin`).
  - **Then** phần tử tương ứng bên còn lại được highlight trực quan (active accent state, pin phóng nhẹ & nổi `z-index`), và tắt highlight ngay khi bỏ hover.
- **`AC-SRCH-04` (Real Map Zoom/Pan, `fitBounds`, Attribution & Dark Mode CSS Filter)**
  - **Given** người dùng mở màn `/buy` trên trình duyệt có kết nối mạng.
  - **When** người dùng zoom/pan bản đồ, thay đổi bộ lọc (vd. lọc còn các căn tại `Austin`), và chuyển đổi **Light Mode ↔ Dark Mode**.
  - **Then** bản đồ Leaflet nạp tile trực tiếp từ **`https://tile.openstreetmap.org/{z}/{x}/{y}.png`** ($0, 0 API key, 0 watermark), zoom/pan mượt, tự `fitBounds` bao gọn các kết quả mới (không zoom quá mức khi chỉ có `1 home`), áp **CSS Dark Mode filter** (`brightness/invert/hue-rotate`) mượt khi `data-theme="dark"`, và luôn hiển thị rõ attribution **`© OpenStreetMap contributors`** ở vị trí không bị FAB `PropFlow Assist` che (`BUG-08`).
- **`AC-SRCH-05` (Offline Tile Fallback & `MapProvider` Abstraction)**
  - **Given** tile bản đồ `tile.openstreetmap.org` bị chặn hoặc thiết bị offline (`tileerror`).
  - **When** người dùng mở màn `/buy` (hoặc zoom tải tile mới khi mất mạng).
  - **Then** ứng dụng không crash hay để khung trống thiếu ngữ cảnh; bắt sự kiện `tileerror` để hiển thị banner fallback gọn (`BUG-04`) kèm thông báo nhẹ và người dùng vẫn tương tác/chọn được pin giá; về kiến trúc, `/buy` chỉ render qua `MapProvider` (`src/components/map/`), sẵn sàng cắm **CARTO có key** hoặc **Google Maps JS API** qua `.env` mà không sửa `/buy`.

### Nhóm AI Natural-Language Search (`AC-AI`)
- **`AC-AI-01` (Parse Multi-Filter English Query)**
  - **Given** người dùng nhập `"2-bedroom home under $650k with backyard"` vào thanh `AI Search`.
  - **When** người dùng bấm `Search with AI` hoặc nhấn `Enter`.
  - **Then** parser trả về `minBeds: 2`, `maxPrice: 650000`, `propertyTypes: ["SINGLE_FAMILY"]`, `amenities: ["backyard"]`, hiển thị đủ các filter chips tương ứng, `fallbackUsed: false`, và danh sách/bản đồ lọc theo đúng bộ tiêu chí này.
- **`AC-AI-02` (Remove Single Filter Chip)**
  - **Given** có ít nhất 2 AI filter chips đang hiển thị (vd. `2+ Beds`, `Under $650K`, `Backyard`).
  - **When** người dùng bấm nút `×` trên chip `Backyard`.
  - **Then** chỉ chip `Backyard` bị xóa, các chip còn lại giữ nguyên và kết quả tìm kiếm + map pins tự động mở rộng khớp bộ lọc mới.
- **`AC-AI-03` (Graceful Fallback on Nonsense Input)**
  - **Given** người dùng nhập câu vô nghĩa như `"asdfghjkl ###"` hoặc câu quá dài `> 300` ký tự.
  - **When** người dùng submit.
  - **Then** ứng dụng không lỗi JS/crash; trường hợp vô nghĩa hiển thị cảnh báo tiếng Anh gợi ý cách nhập và fallback về toàn bộ danh sách (`fallbackUsed: true`); trường hợp quá dài chặn submit kèm validation error rõ ràng.
- **`AC-AI-04` (Inverted Price Range Recovery)**
  - **Given** người dùng nhập `"home between $900k and $500k"`.
  - **When** parser xử lý câu truy vấn.
  - **Then** tự động hoán đổi thành `minPrice: 500000`, `maxPrice: 900000` và hiển thị cảnh báo thân thiện trong `warnings`.

### Nhóm `PropFlow Assist` — Chatbot Rule-Based (`AC-ASSIST`)
- **`AC-ASSIST-01` (Natural-Language Search từ Drawer sang `/buy`)**
  - **Given** người dùng mở floating drawer `PropFlow Assist` ở bất kỳ view nào.
  - **When** nhập `"3 bed house with pool in Austin"` và bấm `Apply filters in Buy`.
  - **Then** điều hướng tới `/buy` không reload, áp dụng đúng bộ lọc + hiển thị filter chips tương ứng (`3+ Beds`, `House`, `Pool`, `Austin`), không gọi API LLM bên ngoài.
- **`AC-ASSIST-02` (Tư vấn nhanh theo căn đang xem)**
  - **Given** người dùng đang mở `PropertyDetailModal` của 1 căn nhà có giá, diện tích `sqft`, tiện ích và `hoaFeeMonthly` (thuộc thành phố có dữ liệu mẫu).
  - **When** mở `PropFlow Assist` và bấm `Analyze this home` (hoặc hỏi *"monthly payment and price per sqft?"*).
  - **Then** assistant trả về ước tính trả góp hàng tháng khớp công thức chuẩn, giá/sqft của căn nhà kèm so sánh với trung bình cùng thành phố (hoặc dataset), và tóm tắt tiện ích/HOA; trường hợp chưa mở căn nào thì nhắc người dùng chọn một căn nhà trước (không crash/`NaN`).
- **`AC-ASSIST-03` (Thu Lead ngay trong Chat → Agent CRM source `AI_CHATBOT`)**
  - **Given** người dùng mở `PropFlow Assist` và chọn `Schedule a tour` (đã có `listingId` đang xem hoặc chọn nhanh 1 căn).
  - **When** nhập tên, email hợp lệ và ngày xem nhà (`>= today`) rồi gửi.
  - **Then** validate chặn input sai/ngày quá khứ; khi hợp lệ thì tạo lead mới trong `localStorage` với `status: "NEW"` và `source: "AI_CHATBOT"`, tăng badge `New leads` trên header `+1`, và hiển thị ngay trong `Agent CRM` lẫn biểu đồ `Lead Sources`.

### Nhóm Detail Modal & Mortgage Calculator (`AC-CALC`)
- **`AC-CALC-01` (No-Reload Detail Modal & Gallery Navigation)**
  - **Given** người dùng đang áp dụng bộ lọc tìm kiếm và cuộn danh sách xuống giữa trang.
  - **When** người dùng click mở một căn nhà → đổi sang ảnh thứ 2 bằng nút `Next` → nhấn `Escape`.
  - **Then** modal mở/đóng mượt không reload trang, ảnh gallery đổi đúng thứ tự, và khi đóng vẫn giữ nguyên bộ lọc lẫn vị trí cuộn cũ.
- **`AC-CALC-02` (Real-Time Mortgage Calculation & Breakdown Chart)**
  - **Given** modal chi tiết của một căn nhà có giá `$600,000`, `hoaFeeMonthly = 250`, thuế và bảo hiểm có sẵn.
  - **When** người dùng kéo `Down Payment = 20%`, `Interest Rate = 6.5%`, `Loan Term = 30 years`.
  - **Then** số tiền `loanAmount` hiển thị `$480,000`, `Principal & Interest` xấp xỉ `$3,034/mo` (sai số làm tròn `≤ $2`), `totalMonthly` bằng tổng `P&I + Tax/12 + Insurance/12 + HOA`, và biểu đồ cơ cấu thanh toán cập nhật ngay khi kéo slider.
- **`AC-CALC-03` (Calculator Edge Bounds — 0% Interest & 0%–90% Down Payment)**
  - **Given** người dùng đang mở Mortgage Calculator.
  - **When** đặt `Down Payment = 0%` và `Interest Rate = 0%`, sau đó đổi sang `Down Payment = 90%` và `Interest Rate = 15%`.
  - **Then** hệ thống không hiển thị `NaN`, `Infinity` hay số âm; khi `0%` interest thì `P&I = loanAmount / (loanTermYears * 12)` chính xác.

### Nhóm Agent CRM & Lead Flow (`AC-CRM`)
- **`AC-CRM-01` (End-to-End Buyer Lead → Agent CRM Persistence)**
  - **Given** người dùng đang ở modal chi tiết của căn nhà X và đã bật AI Search.
  - **When** người dùng điền form `Request a Tour` hợp lệ (ngày xem ≥ hôm nay), submit, bấm toggle `Agent CRM`, rồi nhấn F5 reload trang.
  - **Then** lead mới xuất hiện đầu danh sách CRM với trạng thái `NEW`, nguồn `AI_SEARCH`, giữ nguyên sau khi reload (`localStorage`), và `Total Leads` + `New Leads` đều tăng `+1`.
- **`AC-CRM-02` (Lead Form Inline Validation)**
  - **Given** người dùng mở form `Request a Tour`.
  - **When** bỏ trống `Full Name`, nhập email `"not-an-email"` và chọn `Preferred Tour Date` là ngày hôm qua.
  - **Then** form chặn submit, không tạo lead mới, hiển thị lỗi inline tiếng Anh dưới từng trường không hợp lệ.
- **`AC-CRM-03` (Pipeline Status Change & KPI Recalculation)**
  - **Given** đang ở `Agent CRM` với ít nhất 1 lead ở trạng thái `NEW`.
  - **When** người dùng đổi trạng thái lead đó sang `SCHEDULED`.
  - **Then** trạng thái cập nhật ngay, `New Leads` giảm `1`, `Scheduled Tours` tăng `1`, `Conversion Rate` tính lại đúng công thức `(SCHEDULED + CLOSED) / Total Leads * 100`, và persist qua F5.
- **`AC-CRM-04` (Reset Demo Data)**
  - **Given** người dùng đã tạo thêm lead và đổi trạng thái nhiều lead trong `Agent CRM`.
  - **When** người dùng bấm `Reset Demo Data` và xác nhận.
  - **Then** danh sách lead quay đúng về bộ seed mặc định, KPI & biểu đồ nguồn lead tính lại tương ứng.
- **`AC-CRM-05` (Demo Mode Badge & `RoleGuard` Interface Ready)**
  - **Given** người dùng chuyển từ `Buyer View` sang `Agent CRM` ở Phase 1.
  - **When** mở trang và kiểm tra giao diện/cấu trúc code.
  - **Then** header hiển thị rõ nhãn `Demo Mode` (không đánh lừa rằng đã xác thực bảo mật thật), chuyển vai mượt không yêu cầu login, và component CRM được bọc qua `RoleGuard` đọc từ `AuthContext` sẵn sàng chuyển sang JWT ở Phase 2.

### Nhóm Theme, Responsive & Accessibility (`AC-RESP`)
- **`AC-RESP-01` (Mobile 390px Responsive & Zero Horizontal Overflow)**
  - **Given** viewport trình duyệt đặt `390 × 844`.
  - **When** người dùng duyệt `Buyer View` (cả tab `List view` và `Map view`), mở `Detail Modal` + `Mortgage Calculator`, và chuyển sang `Agent CRM`.
  - **Then** không có thanh cuộn ngang (`scrollWidth <= innerWidth`), mọi nút bấm chính có chiều cao thao tác ≥ `36px–40px`, bảng CRM hiển thị dạng stacked cards gọn gàng.
- **`AC-RESP-02` (Light / Dark Mode Persistence)**
  - **Given** người dùng đang ở giao diện `Light Mode`.
  - **When** người dùng bấm toggle sang `Dark Mode` và reload trang.
  - **Then** toàn bộ surface, border, chart và text chuyển đúng bảng màu tối có độ tương phản rõ ràng (không có chữ đen trên nền tối hoặc chữ trắng trên nền sáng), và giữ nguyên `Dark Mode` sau reload.
- **`AC-RESP-03` (English UI Purity & Console Cleanliness)**
  - **Given** toàn bộ luồng nghiệp vụ được mở trên trình duyệt.
  - **When** QA kiểm tra copy hiển thị và DevTools Console.
  - **Then** 100% nhãn/placeholder/thông báo trên UI là tiếng Anh chuẩn (không lẫn tiếng Việt), và không có runtime console error hay ảnh vỡ (`naturalWidth > 0`).

---

## 8. Trạng thái Quyết định — Đã Chốt & Mở Phase 1 Dev (30/12/2026)

| Hạng mục | Quyết định của Garu | Trạng thái |
|---|---|---|
| **UI v2.0 & Template Base** | Bám sát **`D:/AntigravityTools/realtor-clone-next`** (read-only), đã duyệt bộ `03-design-tokens.json`, `03-ui-spec.md`, `03-ui-preview.html` v2.0 (warm-editorial, bỏ ads/`MobileBanner`/`seoLinks.ts`/`/news`/font độc quyền/trademark). | **Đã chốt (30/12/2026)** |
| **Phân quyền (Phương án A)** | Phase 1 dùng **Demo Mode 1-click** (nhãn `Demo Mode`, `localStorage`, không login) kèm interface **`AuthContext` / `RoleGuard`** tách sẵn; Phase 2 nâng cấp **Spring Security + JWT** (`ROLE_BUYER` / `ROLE_AGENT` / `ROLE_ADMIN`). | **Đã chốt (30/12/2026)** |
| **`PropFlow Assist` (Chatbot MVP)** | Mở rộng **3 tác vụ rule-based** ($0 phí API): tìm nhà tự nhiên → `/buy`, tư vấn nhanh căn đang xem (mortgage, giá/sqft vs avg, tiện ích), thu lead trong chat với source **`AI_CHATBOT`**. Phase 2 cắm **LLM API + Function Calling** ở Backend (ẩn API key + rate-limit). | **Đã chốt (30/12/2026)** |
| **Bản đồ Tương tác (MVP `v1.3.1`)** | **`Leaflet + OpenStreetMap` trực tiếp** (`tile.openstreetmap.org`, $0, 0 API key, 0 watermark; dynamic client-only `ssr: false`; Dark Mode dùng **CSS filter** `brightness/invert/hue-rotate`; attribution `© OpenStreetMap contributors` không bị FAB che; banner fallback offline khi `tileerror` — `BUG-04`/`BUG-08`). *(Lý do: CARTO public hiện trả watermark `API KEY REQUIRED`)* · Giữ tách **`src/components/map/` (`MapProvider.tsx`, `LeafletMap.tsx`, `PricePin.tsx`)** sẵn sàng cắm **CARTO có key / Google Maps JS API** qua `.env`. | **Đã chốt & đồng bộ (`v1.3.1` — 30/12/2026)** |
| **Deploy Phase 1 & Bộ ảnh Sạch** | Deploy miễn phí trên **Vercel Hobby** (0 login); **bắt buộc thay ảnh/font/địa chỉ sang tài sản sạch bản quyền** trước khi public đi bid job. | **Đã chốt (30/12/2026)** |
| **Backend Phase 2** | **Spring Boot 3 + PostgreSQL + Docker Compose** (tích hợp đúng hợp đồng `docs/02-openapi.yaml`). | **Đã chốt (30/12/2026)** |

> **Bước tiếp theo:** **Phase 1 Dev APPROVED (30/12/2026) · Đồng bộ `v1.3.1` cho Gate 2** — `Đệ Dev` fix các lỗi QA Phase 1 (bao gồm `BUG-04` offline fallback `tileerror` và `BUG-08` attribution không bị FAB `PropFlow Assist` che) trên branch `feat/phase1-mvp` dựa theo `00-architecture.md` `v1.3.1`, `01-prd/propflow-ai-mvp.md` `v1.3.1` và `02-openapi.yaml` (không sửa ở lần cập nhật này). `03-ui-preview.html` giữ nguyên như bản duyệt Gate 1 v2.0.
