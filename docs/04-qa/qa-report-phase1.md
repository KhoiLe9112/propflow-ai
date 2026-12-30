# Báo cáo QA Độc lập — PropFlow AI (Phase 1 MVP)

> **Kết luận Gate 2:** **`FIX NEEDED`**  
> **Đối tượng kiểm thử:** `D:/AntigravityTools/propflow-ai/out/` (nhánh `feat/phase1-mvp`, commit app `f71c7d0`, commit docs `4b77753`)  
> **Môi trường kiểm thử:** Chrome DevTools thực tế (desktop `1440×900`, `1280×800`, mobile `390×844` touch emulation, offline network emulation) trên static HTTP server `http://127.0.0.1:4189/` (đã tắt sau khi test).  
> **Tài liệu đối chiếu:** `propflow-ai-mvp.md` (`v1.3.0`), `02-openapi.yaml` (`v1.1.0`), `00-architecture.md` (`v1.3.0`), `03-ui-spec.md`.  
> **Ngày kiểm thử:** 2026-12-30 · **Người thực hiện:** Đệ QA (READ-ONLY đối với `src/`, `public/`, `package.json`, `realtor-clone-next/`).

---

## 1. Tổng quan Kết quả

| Hạng mục | Số lượng |
|---|---|
| **Tổng Acceptance Criteria đã kiểm (PRD v1.3.0)** | **23** |
| **PASS** | **19** |
| **FAIL** | **4** (`AC-RESP-01`, `AC-CRM-01`, `AC-SRCH-05`, `AC-SRCH-04`) |
| **NOT VERIFIED** | **0** *(Ghi chú: chưa kiểm live BE API do Phase 1 chưa triển khai Phase 2 Spring Boot; chưa cuộn hết mobile `/` để kích hoạt `loading="lazy"` ở ảnh cuối trang)* |
| **Tổng Bug phát hiện** | **10** (`3` P1 · `3` P2 · `4` P3) |

### Static & Hygiene Audit
- **Routes trong `out/`:** Đủ `index.html`, `buy.html`, `crm.html`, `detail.html` (redirect sạch về `/buy`), `404.html`, `favicon.svg`.
- **Ảnh cục bộ:** `31/31` file `.jpg` có mặt ở cả `public/images/listings/` và `out/images/listings/`; `15/15` ảnh trên Home desktop tải `200 OK`, `naturalWidth > 0`.
- **Fonts:** `Lora`, `Plus Jakarta Sans`, `Inter` tải thực tế (`document.fonts` trạng thái `loaded`).
- **Copyright / Hygiene:** `0` vi phạm trong `src/` và `public/` (`galano`, `div-gpt-ad`, `lb1_container`, `realtor.com`, `nar-logo`, `VU-logo`, `house-logic`, `greatschools`, `MobileBanner`, `seoLinks`, `googlesyndication`). *(3 chuỗi `doubleclick` trong `out/_next/static/chunks/` là tên sự kiện DOM chuẩn của React, không phải script quảng cáo.)*
- **`realtor-clone-next` READ-ONLY:** `git diff --stat` trống.
- **Console runtime (online):** `0` lỗi JS/runtime; chỉ có các DevTools `[issue]` về accessibility (`form field missing id/name` và `1` label không liên kết control ở `PropFlowAssist`).

---

## 2. Ma trận Kiểm thử theo Acceptance Criteria (PRD v1.3.0)

| AC ID | Nội dung | Kết quả | Bằng chứng / Ghi chú |
|---|---|---|---|
| `AC-SRCH-01` | Split-Screen Filtering Real-Time | **PASS** | Đếm đúng `3` → `8` → `1` → `14` căn, chia đúng số ít/nhiều (`1 home matches your search` vs `8 homes match your search`). |
| `AC-SRCH-02` | Sort & Empty State | **PASS** | `maxPrice = 100000` → hiện `No homes match your filters.`, bấm `Clear all filters` khôi phục `14` căn. *(Lưu ý `Sort: Featured` bị cắt tại `1280px` → `BUG-05`.)* |
| `AC-SRCH-03` | Bidirectional Hover Sync Card ↔ Map Pin | **PASS** | Hover chuột thật lên card `card-lst-aus-002` làm pin `$485K` đổi `is-active` (`rgb(26,24,22)`); hover chuột thật lên pin `$615K` làm `card-lst-den-003` nổi viền `border-accent` (`rgb(240,113,103)`). *(Lưu ý `setIcon` gây detach DOM khi click nhanh → `BUG-06`.)* |
| `AC-SRCH-04` | Real Map Zoom/Pan, `fitBounds`, Attribution & Light/Dark Tiles | **FAIL** | Zoom/pan, `fitBounds` & Dark Mode CSS filter chạy đẹp (`16/16` tiles load OK). **Tuy nhiên:** (1) tile đang dùng **`tile.openstreetmap.org`** (`© OpenStreetMap contributors`) thay vì CARTO Positron/Dark Matter trong PRD v1.3.0 (do CARTO trả watermark `API KEY REQUIRED`); (2) FAB `PropFlow Assist` che chữ attribution ở `1440×900` (`BUG-07`); (3) pin Raleigh `$540K` & `$645K` chồng nhau 1px ở zoom toàn quốc (`BUG-06`). |
| `AC-SRCH-05` | Offline Tile Fallback & `MapProvider` Abstraction | **FAIL** | Kiến trúc `MapProvider` tách đúng (`ssr: false`), **nhưng** không có `tileerror` listener / UI fallback khi offline (`12/12` tiles lỗi `net::ERR_INTERNET_DISCONNECTED`, `fallbackTextShown: false`, nền tối trống chỉ còn pin lơ lửng) → `BUG-04`. |
| `AC-AI-01` | Parse Multi-Filter English Query | **PASS** | `"2-bedroom home under $650k with backyard"` → tách đủ `2+ Beds`, `Under $650K`, `House`, `Backyard` (`3 homes`). |
| `AC-AI-02` | Remove Single Filter Chip | **PASS** | Xóa chip `House` mở rộng kết quả `3` → `8` ngay lập tức. *(Banner `AI parsed 4 filters...` chưa cập nhật lại → `BUG-09`.)* |
| `AC-AI-03` | Graceful Fallback on Nonsense Input & `> 300` chars | **PASS** | `"asdfghjkl ###"` → fallback `14 homes` + warning (không crash); `305` ký tự → chặn submit + `"Please keep your search under 300 characters."`. *(Trùng câu cảnh báo → `BUG-09`.)* |
| `AC-AI-04` | Inverted Price Range Recovery | **PASS** | `"home between $900k and $500k"` → tự swap `$500,000 – $900,000`, `5 homes`, hiện warning rõ ràng. |
| `AC-ASSIST-01` | Natural-Language Search từ Drawer sang `/buy` | **PASS** | `"3 bed house with pool in Austin"` → bấm `Apply filters in Buy` đóng cả modal lẫn drawer, nhảy `/buy` áp đủ 4 chips (`1 home matches your search`). |
| `AC-ASSIST-02` | Tư vấn nhanh theo căn đang xem | **PASS** | Đang mở Cherry Creek `$615,000` → trả `~$4,003/mo (P&I $3,110)`, `$456/sqft` (`19.7% above the Denver average ($381/sqft)`), amenities, HOA `$465/mo`, tax `$4,200/yr`. |
| `AC-ASSIST-03` | Thu Lead ngay trong Chat → `AI_CHATBOT` | **PASS** | Validation chặn tên trống / email sai / ngày quá khứ; submit hợp lệ tạo lead `source: "AI_CHATBOT"`, `status: "NEW"`, badge header tăng `+1` (`5 → 6`). |
| `AC-CALC-01` | No-Reload Detail Modal & Gallery Navigation | **PASS** | `1 / 4` → `ArrowRight` (`2 / 4`) → `ArrowLeft` (`1 / 4`) → `Escape` đóng modal không reload. |
| `AC-CALC-02` | Real-Time Mortgage Calculation & Donut Chart | **PASS** | `$615K`, 20% down (`$492K` loan), 6.5% APR, 30y → P&I `$3,110`, Tax `$350`, Ins `$78`, HOA `$465`, Total **`$4,003/mo`** khớp công thức chuẩn. |
| `AC-CALC-03` | Calculator Edge Bounds (`0%` APR, `0%–90%` down) | **PASS** | `0%` down / `0%` APR → Loan `$615K`, P&I `$1,708`, Total `$2,602` (`NaN: false`, âm: `false`). `90%` down / `15%` APR → Loan `$61.5K`, P&I `$778`, Total `$1,671` (`NaN: false`). |
| `AC-CRM-01` | End-to-End Buyer Lead → Agent CRM Persistence | **FAIL** | Submit đơn lưu `localStorage` chuẩn (`source: "MAP_PIN"` / `"AI_CHATBOT"`), **nhưng** double-click submit nhanh tạo **2 lead trùng** (`raceLeadCount: 2`) → `BUG-03`. |
| `AC-CRM-02` | Lead Form Inline Validation | **PASS** | Bỏ trống tên, email `"not-an-email"`, ngày hôm qua (`2026-12-29`) → chặn submit, 3 lỗi inline tiếng Anh hiển thị rõ, `0` lead mới. |
| `AC-CRM-03` | Pipeline Status Change & KPI Recalculation | **PASS** | Đổi `QA Bot Buyer` `NEW → SCHEDULED`: `New` `6→5`, `Scheduled` `2→3`, `Conversion` `27.3%→36.4%`, header badge `6→5`. |
| `AC-CRM-04` | Reset Demo Data | **PASS** | Cancel confirm modal giữ nguyên `11` leads; Confirm Reset khôi phục đúng `8` leads (`3 New`, `2 Scheduled`, `37.5%`). |
| `AC-CRM-05` | Demo Mode Badge & `RoleGuard` Interface Ready | **PASS** | Nhãn `Demo Mode` rõ trên Header/Home/CRM; `AgentCrmView` bọc qua `RoleGuard` đọc `AuthContext` (`mode: "demo"`). |
| `AC-RESP-01` | Mobile `390×844` Responsive & Zero Overflow | **FAIL** | Không tràn ngang (`scrollWidth === 390` ở `/`, `/buy`, `/crm`), CRM hiện đúng `8` stacked cards. **Nhưng** bấm **`Map view` trên `390×844` hiện bản đồ TRỐNG** (chỉ 1 lát tile ở mép trái, không thấy pin giá) → `BUG-01`. Ngoài ra nút `List view` / `Map view` xuống 2 dòng → `BUG-10`. |
| `AC-RESP-02` | Light / Dark Mode Persistence | **PASS** | Đổi `dark → light` giữ nguyên sau reload (`localStorage.propflow_theme`). *(Lưu ý icon lịch trên `<input type="date">` tối màu ở Dark Mode → `BUG-10`.)* |
| `AC-RESP-03` | English UI Purity & Console Cleanliness | **PASS** | `0` chữ tiếng Việt trên UI; `0` lỗi JS console runtime khi online. |

---

## 3. Danh sách Bug theo Severity

### P1 — Blocker / Critical (Phải sửa trước Gate 2)

#### `BUG-01` [P1] — Mobile `390×844`: Bản đồ `/buy` trắng/trống hoàn toàn khi bấm tab `Map view`
- **File:** `src/components/buy/BuyView.tsx`, `src/components/map/LeafletMap.tsx`
- **AC ảnh hưởng:** `AC-RESP-01`
- **Bước tái hiện:**
  1. Mở `http://127.0.0.1:4189/buy` ở viewport mobile `390×844` (mặc định đang ở `List view`).
  2. Bấm nút `Map view`.
- **Thực tế:** Chỉ tải `1` tile bị cắt mép trái (~30px), vùng bản đồ còn lại màu tối trống trơn, **không thấy 14 pin giá**. Do wrapper dùng `hidden lg:block`, Leaflet khởi tạo trong container `0×0` và không gọi `map.invalidateSize()` khi container đổi từ ẩn sang hiện.
- **Mong đợi:** Toàn bộ tiles và pin giá hiện đầy đủ và `fitBounds` căn giữa ngay khi chuyển sang `Map view`.
- **Gợi ý fix:** Gắn `ResizeObserver` vào `containerRef.current` trong `LeafletMap.tsx` (hoặc prop `isVisible`) để gọi `map.invalidateSize()` + `fitBounds` khi width/height chuyển từ `0` sang `> 0`.
- **Bằng chứng:** `qa-mobile-buy-map-390.png` (trong workspace QA).

#### `BUG-02` [P1] — `position: sticky` bị hỏng hoàn toàn trên toàn app do `overflow-x: hidden` trên `html` và `body`
- **File:** `src/app/globals.css` (dòng 199, 206)
- **AC ảnh hưởng:** Layout `/`, `/buy`, `/crm` (sticky header, sticky search/filter bar, sticky map)
- **Bước tái hiện:**
  1. Mở `http://127.0.0.1:4189/buy` trên desktop (`1280×800` hoặc `1440×900`).
  2. Cuộn xuống `scrollY = 1172px`.
- **Thực tế:** `header` (`top: -1172px`), sticky search/filter bar (`top: -1108px`) và sticky map (`top: -931px`) **bị cuộn biến mất khỏi màn hình**, để lại khoảng trống trắng lớn ở cột phải.
- **Mong đợi:** Header, thanh filter và bản đồ bám cố định đúng vị trí khi cuộn danh sách nhà.
- **Gợi ý fix:** Đổi `overflow-x: hidden` sang **`overflow-x: clip`** trên `html` và `body` (hoặc bỏ khỏi `html`/`body` và chỉ đặt `overflow-x: clip` ở wrapper cần thiết).
- **Bằng chứng:** `qa-buy-scrolled-transparent-bar.png`.

#### `BUG-03` [P1] — Double-click submit form `Schedule a Tour` tạo **2 lead trùng lặp** trong `Agent CRM`
- **File:** `src/components/detail/PropertyDetailModal.tsx` (dòng 129–145) — nên kiểm tra đồng thời `PropFlowAssist.tsx`
- **AC ảnh hưởng:** `AC-CRM-01`
- **Bước tái hiện:**
  1. Mở `PropertyDetailModal` của một căn nhà bất kỳ.
  2. Nhập tên/email/ngày tương lai hợp lệ.
  3. Bấm nút `Request a Tour` 2 lần liên tiếp nhanh (`submitBtn.click(); submitBtn.click();`).
- **Thực tế:** `localStorage.propflow_leads_v1` tăng từ `8` → **`10`** (**`raceLeadCount: 2`** cho cùng email `qa.race@example.com`). Do `setSubmitting(true)` bất đồng bộ của React chưa kịp khóa `if (submitting) return;` hay `disabled` nút trong cùng frame.
- **Mong đợi:** Chặn triệt để, chỉ tạo duy nhất `1` lead.
- **Gợi ý fix:** Dùng `const submittingRef = useRef(false)` khóa đồng bộ trước `await createLead(...)` và mở khóa trong `finally`.

---

### P2 — Major

#### `BUG-04` [P2] — Không có Offline Tile Fallback khi `tile.openstreetmap.org` lỗi/mất mạng
- **File:** `src/components/map/LeafletMap.tsx`
- **AC ảnh hưởng:** `AC-SRCH-05`
- **Bước tái hiện:**
  1. Mở `/buy`, ngắt mạng (`Offline` trong DevTools) rồi zoom in để tải các tile mới chưa cache.
- **Thực tế:** `12/12` tiles lỗi (`16` console error `net::ERR_INTERNET_DISCONNECTED`), `fallbackTextShown: false`, bản đồ chỉ còn nền tối trơn với pin lơ lửng, không có thông báo nhẹ hướng dẫn người dùng.
- **Mong đợi:** Bắt sự kiện `tile.on("tileerror", ...)` (và `tileload` để reset), hiển thị banner nhỏ gọn `"Map tiles unavailable offline — pins remain interactive"`.
- **Bằng chứng:** `qa-buy-offline-no-fallback.png`.

#### `BUG-05` [P2] — Các lớp Tailwind v3 opacity với CSS variable (`bg-card/95`, `bg-page/55`, `ring-*/20`) **không được compile**, làm pill và overlay trong suốt hoàn toàn
- **File:**
  - `src/components/buy/BuyView.tsx:174` (`bg-card/95` → `rgba(0,0,0,0)`)
  - `src/components/map/LeafletMap.tsx:186, 196` (`bg-card/95` → `rgba(0,0,0,0)`)
  - `src/components/map/LeafletMap.tsx:205` (`bg-page/55` → `rgba(0,0,0,0)`)
  - `src/components/crm/AgentCrmView.tsx:377, 417` (`bg-page/60`, `ring-ink-primary/20`)
  - `src/components/search/AiSearchBar.tsx:68` (`ring-ink-primary/15`)
  - `src/components/search/FilterBar.tsx:57` (`ring-ink-primary/20`)
  - `src/components/ui/ListingCard.tsx:46` (`ring-accent/20`)
- **Bước tái hiện:** Mở `/buy` Light/Dark mode, nhìn trực tiếp nút `3 homes` và `Fit bounds` trên bản đồ (chữ `South Dakota` / đường bản đồ xuyên thẳng qua nền nút); kiểm computed style trả `rgba(0, 0, 0, 0)`.
- **Gợi ý fix:** Chuyển các màu token trong `tailwind.config.ts` sang dạng RGB channel (`rgb(var(--bg-card-rgb) / <alpha-value>)`) hoặc dùng nền đặc (`bg-card`, `bg-page`).
- **Bằng chứng:** `qa-buy-light-1440.png`, `qa-buy-dark-1280.png`.

#### `BUG-06` [P2] — `1280×800`: Thanh filter ngang `/buy` cắt mất nửa nút **`Sort: Featured`** và giấu hẳn nút **`Reset`**
- **File:** `src/components/search/FilterBar.tsx` / `BuyView.tsx`
- **Bước tái hiện:** Mở `/buy` ở `1280×800` có ít nhất 1 filter đang chọn.
- **Thực tế:** `filterClientWidth = 775px`, `filterScrollWidth = 915px` (overflow `140px`), `.no-scrollbar` giấu thanh cuộn nên **`Sort: Featu`** bị cắt đôi và `Reset` trôi hẳn khỏi màn hình (`right: 1385px > 1280px`).
- **Gợi ý fix:** Cho `FilterBar` xuống dòng gọn (`xl:flex-wrap`) hoặc tách `AiSearchBar` thành hàng riêng ở `≤ 1360px` để mọi nút lọc + `Sort` + `Reset` hiển thị 100%.
- **Bằng chứng:** `qa-buy-light-1280.png`, `qa-buy-dark-1280.png`.

---

### P3 — Minor / Polish & A11y

#### `BUG-07` [P3] — Map pins Raleigh chồng nhau & `marker.setIcon` gây detach DOM khi click nhanh / nested `<button>` a11y
- **File:** `src/components/map/LeafletMap.tsx` (dòng 148–165), `src/components/map/PricePin.tsx`
- **Chi tiết:**
  - Ở zoom toàn quốc (`z=5`), `$540K` và `$645K` (Raleigh) nằm cách nhau `1px` nên che khuất nhau hoàn toàn (`qa-buy-light-1440.png`).
  - `marker.setIcon(...)` tái tạo `<button>` DOM trên mỗi sự kiện hover, làm tool automation/click nhanh bị mất node giữa lúc bấm. Nên đổi sang `marker.getElement()?.querySelector('.pf-price-pin')?.classList.toggle(...)`.
  - Leaflet bọc `role="button"` quanh `divIcon` có sẵn `<button>` bên trong → nested interactive buttons trong Accessibility Tree.

#### `BUG-08` [P3] — Floating `PropFlow Assist` FAB che `© OpenStreetMap contributors` (`1440×900`) và bị toast đè lên (`/crm`)
- **File:** `src/components/assist/PropFlowAssist.tsx`, `src/components/ui/ToastProvider.tsx`
- **Chi tiết:**
  - Ở `/buy` `1440×900`, nút FAB góc dưới phải che phần attribution OSM (`qa-buy-offline-no-fallback.png`). Có thể đặt attribution ở `bottomleft` hoặc đẩy toast/FAB gọn lại.
  - Ở `/crm`, toast `"Status updated to Scheduled"` xuất hiện đè thẳng lên FAB `PropFlow Assist` (`qa-crm-dark-1280.png`).

#### `BUG-09` [P3] — Đồng bộ copy nhỏ: Banner AI stale sau khi xóa chip & lặp câu warning nonsense & ghi chú footer CARTO
- **File:** `src/components/buy/BuyView.tsx`, `src/services/adapters/mock/ruleBasedAiParser.ts`, `src/components/layout/AppFooter.tsx`
- **Chi tiết:**
  - Xóa chip `House` / `Backyard` xong banner vẫn giữ nguyên `"AI parsed 4 filters from your query."`.
  - Query `"asdfghjkl ###"` lặp gần nguyên văn 2 câu `"We couldn't detect structured filters from that phrase. Showing all listings."` ở `summary` và `warnings[0]`.
  - `AppFooter` ghi `"Leaflet + OpenStreetMap / CARTO basemaps"`, trong khi `LeafletMap.tsx` hiện chỉ dùng `tile.openstreetmap.org` (cần đồng bộ giữa PRD v1.3.0, Footer và code).

#### `BUG-10` [P3] — Polish nhỏ giao diện Mobile/Dark Mode & Header trùng nút `Agent CRM`
- **Chi tiết:**
  - Mobile `390px`: nút `List view` / `Map view` xuống 2 dòng (`whitespace-nowrap` bị thiếu — `qa-mobile-buy-list-390.png`).
  - Dark Mode `PropertyDetailModal`: icon lịch của `<input type="date">` màu đen trên nền tối do thiếu `color-scheme: dark` trong `[data-theme="dark"]` (`qa-detail-modal-dark.png`).
  - Desktop Header (`1440px`/`1280px`): hiện trùng **`Agent CRM [3]`** ở cả nav giữa lẫn segmented toggle bên phải (`qa-home-dark-1440.png`).
  - DevTools `[issue]`: `<input>`/`<select>` thiếu `id`/`name`, và `1` `<label>` không có `htmlFor` trong form tour `PropFlowAssist`.

---

## 4. Phần chưa kiểm chứng & Lưu ý phạm vi
- **Backend / API HTTP (`02-openapi.yaml`):** Chưa kiểm thử status code HTTP thật (`400`/`401`/`403`/`404`) vì Phase 1 dùng mock adapter client-side (sẽ test ở Phase 2 Spring Boot 3 + PostgreSQL).
- **Mobile `/` ảnh lazy:** Tại `390×844` `/` chưa cuộn tới cuối trang nên có `1` ảnh chưa load (do `loading="lazy"`); trên desktop `1440×900` cả `15/15` ảnh đều `200 OK`.
- **Ảnh chụp bằng chứng (lưu trong workspace QA):** `qa-home-dark-1440.png`, `qa-buy-light-1440.png`, `qa-buy-light-1280.png`, `qa-buy-dark-1280.png`, `qa-buy-scrolled-transparent-bar.png`, `qa-buy-offline-no-fallback.png`, `qa-detail-modal-dark.png`, `qa-crm-dark-1280.png`, `qa-mobile-buy-list-390.png`, `qa-mobile-buy-map-390.png`, `qa-mobile-crm-390.png`.

---

## 5. Đề xuất bàn giao cho `@Đệ Dev`
Ưu tiên sửa gọn **6 lỗi P1 + P2** (`BUG-01` → `BUG-06`), cân nhắc dọn luôn `BUG-07` → `BUG-10`, rebuild `out/`, sau đó báo `@Đệ QA` re-verify để chốt **`GO`** cho Gate 2. Đồng thời đề nghị `@Đệ PM-BA` xác nhận cập nhật text tile provider trong PRD v1.3.0 (`OpenStreetMap direct` thay vì `CARTO` do watermark API key).


---

## 6. Re-verify Gate 2 (2026-12-30)

> **Kết luận Gate 2 (sau re-verify):** **`GO`**  
> **Đối tượng kiểm thử:** `D:/AntigravityTools/propflow-ai/out/` (nhánh `feat/phase1-mvp`, commit fix **`3632aaf`**, commit sync docs **`d117d85`**)  
> **Môi trường kiểm thử:** Chrome DevTools thực tế (isolated context `qa-reverify-gate2`, desktop `1440×900`, `1280×800`, mobile `390×844` touch emulation, offline network emulation) trên static HTTP server `http://127.0.0.1:4193/` (đã đóng tab và tắt server sau khi test).  
> **Tài liệu đối chiếu:** `propflow-ai-mvp.md` (`v1.3.1`), `00-architecture.md` (`v1.3.1`), `02-openapi.yaml` (`v1.1.0`), `03-ui-spec.md`.  
> **Ràng buộc:** READ-ONLY đối với `src/`, `public/`, `package.json`, `D:/AntigravityTools/realtor-clone-next/` (`git diff --stat` trống).

### 6.1 Tổng quan Re-verify

| Hạng mục | Lần 1 (`f71c7d0`) | Re-verify (`3632aaf` / `d117d85`) |
|---|---|---|
| **Tổng AC (PRD v1.3.1)** | 23 | **23** |
| **PASS** | 19 | **23** |
| **FAIL** | 4 (`AC-RESP-01`, `AC-CRM-01`, `AC-SRCH-05`, `AC-SRCH-04`) | **0** |
| **NOT VERIFIED** | 0 | **0** *(ngoài phạm vi Phase 1: chưa có live BE API Phase 2)* |
| **Bug P1 / P2 / P3 còn mở** | 3 P1 · 3 P2 · 4 P3 | **0 P1 · 0 P2 · 0 P3** |
| **Copyright audit (`src/` & `public/`)** | 0 hits | **0 hits** · `CARTO refs in src: 0` · `31/31` ảnh cục bộ khớp `public/` ↔ `out/` |
| **Console runtime (online)** | 0 lỗi JS (+ DevTools a11y issues) | **0 lỗi JS & 0 DevTools `[issue]`** trên `/`, `/buy`, `/crm` (desktop & mobile) |

### 6.2 Trạng thái từng Bug (`BUG-01..10`)

| Mã Bug | Severity | Trạng thái | Bằng chứng kiểm chứng trực tiếp |
|---|---|---|---|
| `BUG-01` | P1 | **FIXED** | Mobile `390×844` bấm `Map view` ở `/buy` → map `356×602`, `6/6` OSM tiles load sạch, **`14/14` pin hiển thị** trong viewport, `scrollW === 390` (`reverify-mobile-buy-map-390.png`). |
| `BUG-02` | P1 | **FIXED** | `html`/`body` dùng `overflow-x: clip`. Cuộn `/buy` (`1440×900`) tới `scrollY=575` → `headerTop=0`, `stickyBarTop=64`, `mapStickyTop=201`. |
| `BUG-03` | P1 | **FIXED** | Double-click đồng bộ nút submit trên **cả 2 form**: `PropertyDetailModal` (`8 → 9`, `dupCount: 1`) và `PropFlowAssist` (`9 → 10`, `dupCount: 1`, `source: "AI_CHATBOT"`). |
| `BUG-04` | P2 | **FIXED** | Ngắt mạng (`Offline`) + zoom tới `z=11` (`8/8` tiles lỗi `net::ERR_INTERNET_DISCONNECTED`) → hiện banner `"Map tiles unavailable offline — pins remain interactive"`, click pin vẫn mở preview card (`reverify-buy-offline-dark.png`). Khi online lại: `8/8` tiles vẽ lại, banner tự ẩn. |
| `BUG-05` | P2 | **FIXED** | `bg-card/95` trên sticky bar, pill `14 homes`, nút `Fit bounds` trả `rgba(255, 255, 255, 0.95)` (Light); overlay empty map `bg-page/55` trả `rgba(247, 246, 244, 0.55)`. Không còn nền `rgba(0,0,0,0)`. |
| `BUG-06` | P2 | **FIXED** | `1280×800` `/buy`: `filterBar` `clientW=1225 === scrollW=1225` (`overflowX: false`), `Sort: Featured` (`right=874 <= 1280`) và `Reset` (`right=935 <= 1280`) hiển thị đầy đủ (`reverify-buy-light-1280.png`). |
| `BUG-07` | P3 | **FIXED** | `nestedBtns: 0` (a11y tree sạch, 1 button/marker); hover & click giữ nguyên DOM node (`sameNode: true`, `cardHasAccentClass: true`); Raleigh pins tách offset `(-30px, -19px)` & `(30px, 0px)`, nhãn giá đọc rõ (`reverify-buy-light-1440.png`). |
| `BUG-08` | P3 | **FIXED** | `/buy` `1440×900`: attribution `© OpenStreetMap contributors` ở `bottomleft` (`x:789..948`), FAB ở `bottomright` (`x:1235..1405`), `fabOverlapsAttr: false`. `/crm` `1280×800`: toast (`bottom: 720`) trên FAB (`top: 732`, cách `12px`), `toastOverlapsFab: false`. |
| `BUG-09` | P3 | **FIXED** | Xóa chip `House` cập nhật banner `"AI parsed 4 filters from your query."` → `"AI parsed 3 active filters from your query."`; `"asdfghjkl ###"` hiển thị 2 câu riêng không lặp; footer ghi `"Leaflet + OpenStreetMap basemaps"` (`0` tham chiếu CARTO trong `src/`). |
| `BUG-10` | P3 | **FIXED** | Toggle mobile `List view`/`Map view` cao `36px` (`whitespace: nowrap`, 1 dòng); `colorScheme: "dark"` áp cho `<input type="date">` ở cả `PropertyDetailModal` (`reverify-detail-modal-dark.png`) lẫn `PropFlowAssist`; header desktop chỉ còn `1` nút `Agent CRM [N]`; `0` field thiếu `id`/`name`, `0` label hỏng trên `/`, `/buy`, modal, `PropFlowAssist`, `/crm`. |

### 6.3 Kết quả 23/23 Acceptance Criteria (PRD `v1.3.1`)

| AC ID | Kết quả | Ghi chú ngắn re-verify |
|---|---|---|
| `AC-SRCH-01` | **PASS** | `14` → `3` → `1` → `5` căn, chia đúng `home` / `homes`. |
| `AC-SRCH-02` | **PASS** | `maxPrice=100000` hiện empty state + overlay `bg-page/55` (`rgba(247,246,244,0.55)`), `Clear all filters` khôi phục `14` căn. |
| `AC-SRCH-03` | **PASS** | Hover card `Skyline Condo` bật pin `$485K` `.is-active`; mouseover pin `$615K` highlight card `Cherry Creek` (`border-accent` `rgb(198,51,47)`), `sameNode: true`. |
| `AC-SRCH-04` | **PASS** | `12/12` tiles nạp trực tiếp từ `tile.openstreetmap.org`, `fitBounds` chuẩn, Dark Mode CSS filter mượt, attribution `© OpenStreetMap contributors` không bị FAB che (`v1.3.1`). |
| `AC-SRCH-05` | **PASS** | Offline banner `"Map tiles unavailable offline — pins remain interactive"`, pin vẫn bấm mở preview; online lại tự ẩn & vẽ lại tiles; `/buy` đi qua `MapProvider`. |
| `AC-AI-01` | **PASS** | `"2-bedroom home under $650k with backyard"` → `3 homes`, 4 chips. |
| `AC-AI-02` | **PASS** | Xóa chip `House` → banner cập nhật `3 active filters`. |
| `AC-AI-03` | **PASS** | `"asdfghjkl ###"` → `14 homes`, 2 dòng cảnh báo không lặp; `305` ký tự → chặn & báo `"Please keep your search under 300 characters."`. |
| `AC-AI-04` | **PASS** | `"home between $900k and $500k"` → tự swap `$500,000 – $900,000`, `5 homes`, kèm warning rõ ràng. |
| `AC-ASSIST-01` | **PASS** | `"3 bed house with pool in Austin"` → `Apply filters in Buy` đóng modal & drawer, lọc còn `1 home matches your search`. |
| `AC-ASSIST-02` | **PASS** | `Analyze this home` trên Cherry Creek trả đúng `$4,003`, `$456/sqft`, `Denver average`. |
| `AC-ASSIST-03` | **PASS** | Inline validation chặn input sai/ngày quá khứ (`9 → 9`); submit hợp lệ (kể cả double-click) tạo đúng `1` lead `AI_CHATBOT` (`9 → 10`), badge header tăng `+1`. |
| `AC-CALC-01` | **PASS** | Gallery `1 / 4` → `ArrowRight` (`2 / 4`) → `ArrowLeft` (`1 / 4`), không reload. |
| `AC-CALC-02` | **PASS** | Cherry Creek mặc định 20%/6.5%/30y → `$4,003/mo`. |
| `AC-CALC-03` | **PASS** | `0%` down / `0%` APR → Loan `$615,000`, P&I `$1,708`, `NaN/Infinity: false`. |
| `AC-CRM-01` | **PASS** | Submit đơn và double-click đồng bộ trong modal chỉ tạo `1` lead (`8 → 9`), persist sang `/crm`. |
| `AC-CRM-02` | **PASS** | Inline validation chặn tên trống, email sai, ngày quá khứ (`2026-12-29`), hiện đủ 3 lỗi, `0` lead mới. |
| `AC-CRM-03` | **PASS** | Đổi `NEW → SCHEDULED` cập nhật `New 5→4`, `Scheduled 2→3`, `Conversion Rate 30.0%→40.0%`, badge `5→4`, toast không đè FAB. |
| `AC-CRM-04` | **PASS** | `Reset Demo Data`: Cancel giữ nguyên `10` leads; Confirm khôi phục đúng `8` leads, `37.5%`, badge `3`. |
| `AC-CRM-05` | **PASS** | Nhãn `Demo Mode` rõ trên header/hero/CRM; bọc qua `RoleGuard`. |
| `AC-RESP-01` | **PASS** | Mobile `390×844`: `/buy` List & Map (`6/6` tiles, `14/14` pins, toggle 1 dòng `36px`) và `/crm` (stacked cards, `tableVisible: false`) đều `overflowX: false`. |
| `AC-RESP-02` | **PASS** | Light/Dark persist qua reload (`localStorage.propflow_theme`), `colorScheme` đồng bộ `light`/`dark`, icon lịch date input trắng sáng trên nền tối. |
| `AC-RESP-03` | **PASS** | `0` chữ tiếng Việt trên UI; `15/15` ảnh Home desktop load OK; `0` lỗi JS console & `0` DevTools `[issue]` khi online. |

### 6.4 Ghi chú nhỏ hậu-MVP (Không chặn Gate 2) & Phần chưa kiểm chứng
- **Ghi chú UX/A11y nhỏ cho Phase 2 (non-blocking):**
  - `.leaflet-marker-icon` đang có kích thước wrapper `0×0` (nội dung `.pf-price-pin` dịch bằng CSS transform) nên chuột thật hover/click trúng `14/14` pin, nhưng công cụ automation hover theo wrapper báo không có bounding box; cân nhắc đặt `iconSize` thật hoặc `cluster` ở zoom thấp.
  - Trên mobile `390×844` ở mức zoom toàn quốc (`z=3`), 14 pin của 4 thành phố gom khá sát nhau cho tới khi zoom in hoặc chọn `City` (hành vi bình thường khi chưa bật marker clustering).
  - *Chưa kiểm chứng trong lượt này:* Live BE API HTTP status codes (`400`/`401`/`403`/`404` theo `02-openapi.yaml`) sẽ kiểm ở Phase 2 khi triển khai Spring Boot 3 + PostgreSQL; kiểm tra cuộn hết `/` ở mobile `390×844` cho ảnh lazy cuối trang (desktop `15/15` OK).
- **Ảnh chụp bằng chứng re-verify (lưu trong workspace QA):** `reverify-home-dark-1440.png`, `reverify-buy-light-1440.png`, `reverify-buy-light-1280.png`, `reverify-buy-dark-1280.png`, `reverify-buy-offline-dark.png`, `reverify-detail-modal-dark.png`, `reverify-crm-dark-1280.png`, `reverify-mobile-buy-list-390.png`, `reverify-mobile-buy-map-390.png`.
