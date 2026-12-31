# PropFlow AI — Đặc tả UI/UX (Bám sát Template `realtor-clone-next`)

> **Trạng thái tài liệu:** `Gate 1 Review Draft v2.0` — đã thiết kế lại toàn bộ theo phản hồi của **Garu**, sử dụng **`D:/AntigravityTools/realtor-clone-next`** (READ-ONLY) làm template chủ đạo về bố cục, tỷ lệ, nhịp editorial và trải nghiệm ảnh BĐS thật.  
> **Ngày:** 2026-12-30 · **Tác giả:** Đệ UI (UI/UX Designer)  
> **Tài liệu liên quan:** [00-architecture.md](file:///D:/AntigravityTools/propflow-ai/docs/00-architecture.md) · [propflow-ai-mvp.md](file:///D:/AntigravityTools/propflow-ai/docs/01-prd/propflow-ai-mvp.md) · [02-openapi.yaml](file:///D:/AntigravityTools/propflow-ai/docs/02-openapi.yaml) · [03-design-tokens.json](file:///D:/AntigravityTools/propflow-ai/docs/03-design-tokens.json) · [03-ui-preview.html](file:///D:/AntigravityTools/propflow-ai/docs/03-ui-preview.html)  
> **Ngôn ngữ tài liệu:** Tiếng Việt. **Ngôn ngữ hiển thị sản phẩm (`03-ui-preview.html`):** Tiếng Anh chuẩn (`en-US`).

> [!WARNING]
> **Cảnh báo Pháp lý & Bản quyền Hình ảnh (Bắt buộc trước khi Deploy Công khai):**  
> Bản preview nội bộ [03-ui-preview.html](file:///D:/AntigravityTools/propflow-ai/docs/03-ui-preview.html) tạm tham chiếu ảnh thật từ `D:/AntigravityTools/realtor-clone-next/public/assets/images/` (đường dẫn tương đối `../../realtor-clone-next/public/assets/images/...`) **chỉ để Garu duyệt đúng cảm giác thị giác tại Gate 1**. Một số ảnh listing gốc có watermark MLS nhỏ (`THE MLS`, `SFARMLS`, `CRMLS`). **Trước khi deploy công khai đi bid job Upwork / Freelancer / LinkedIn**, bắt buộc thay toàn bộ ảnh nhà sang nguồn thương mại sạch bản quyền (Unsplash/Pexels/ảnh mua hoặc AI render không watermark) và đảm bảo mọi tên môi giới, địa chỉ, brokerage là dữ liệu giả lập sạch.

---

## 1. Template Adaptation Matrix (Từ `realtor-clone-next` → `PropFlow AI`)

Thay vì tự vẽ lại giao diện SaaS phẳng bằng SVG như bản v1.0, `PropFlow AI` **kế thừa trực tiếp DNA warm-editorial real-estate marketplace** của `realtor-clone-next`, chỉ cắt bỏ phần rác/bản quyền và bổ sung các tính năng AI/CRM cốt lõi:

| Nhóm | Thành phần ở `realtor-clone-next` | Quyết định | Lý do & Cách triển khai ở `PropFlow AI` |
|---|---|---|---|
| **GIỮ & TÁI CẤU TRÚC** | Header gọn 1 hàng (`HomeHeader.tsx` / `BuyHeader.tsx`) | **Giữ** | Cao `60px`, sticky, sạch bóng; trái là logo gốc `PropFlow AI`, giữa là 3 view pill gọn (`Home`, `Buy`, `Agent CRM` kèm badge số lead `New`), phải là nút `Saved` + `Skeleton` demo + `Light/Dark` toggle. |
| **GIỮ & TÁI CẤU TRÚC** | Full-bleed Hero + headline + pill tabs + centered pill search bar (`HomeHeader.tsx`, `searchTabs.ts`) | **Giữ** | Dùng ảnh hero `hp-hero-desktop_a84ce06e.webp` có gradient tối nhẹ giúp chữ trắng sắc nét; tabs rút gọn còn `Buy`, `AI Search`, `Agent CRM`; search bar hỗ trợ nhập câu tiếng Anh tự nhiên & nhảy thẳng sang view `Buy` kèm chips đã parse. |
| **GIỮ & TÁI CẤU TRÚC** | `Popular Homes` & `Browse Homes` (`HomeSections.tsx`, `homeData.ts`) | **Giữ** | Giữ đúng tỷ lệ thẻ ảnh `4:3`/`16:10`, nút tim lưu (`clone-heart-saved`), giá `tabular-nums`, địa chỉ gọn; bấm bất kỳ category card nào (`New listings`, `Price reduced`, `Condos`, `Pool homes`…) sẽ nhảy thẳng sang `Buy` và kích hoạt filter tương ứng. |
| **GIỮ & TÁI CẤU TRÚC** | Buy sticky search + rounded filter pills + listing card density (`BuyListingContent.tsx`) | **Giữ** | Thanh search pill bo tròn dính trên cùng + dãy filter pills bo tròn (`City`, `Max Price`, `Beds`, `Baths`, `Home Type`, `Saved`, `Sort`), active pill nền charcoal `#1A1816` đúng chất `.clone-filter-active` của template. |
| **GIỮ & TÁI CẤU TRÚC** | Full-screen LDP Property Detail Modal (`PropertyDetailModal.tsx`) | **Giữ** | Layout **2 cột** đúng chuẩn template: trái là multi-photo gallery (mũi tên Prev/Next, bộ đếm `1 / N`, dãy thumbnails), facts grid, mô tả, amenities & Mortgage Calculator; phải là cột **sticky** chứa form **`Schedule a Tour`** (có chọn ngày dạng date cards + time slot giống template!). |
| **GIỮ & TÁI CẤU TRÚC** | `RealAssist` floating sparkle FAB & drawer (`RealAssistFab.tsx`, `RealAssistWidget.tsx`) | **Giữ** | Đổi tên sạch bản quyền thành **`PropFlow Assist`**, giữ nút tròn gradient góc dưới phải + panel chat mượt, nối trực tiếp với **AI parser thật** để bấm `"Apply Filters →"` nhảy ngay sang `Buy`. |
| **GIỮ & TÁI CẤU TRÚC** | 2 banner editorial lifestyle (`hp-hero-mortgage-desktop-cube`, `hp-local-desktop-cube`) | **Giữ** | Ảnh thật ấm áp, sạch watermark; dùng làm khối promo **"Smart Monthly Affordability"** (mở ngay calculator) và **"Built for Both Buyers & Agents"** (1-click sang CRM) ở cuối trang `Home`. |
| **XÓA BỎ** | Quảng cáo (`div-gpt-ad-*`, `lb1_container`, `ads-hp-*`, `doubleclick`, `googlesyndication`) | **Xóa** | Làm bẩn portfolio demo và giảm cảm giác SaaS cao cấp. |
| **XÓA BỎ** | Banner tải app (`MobileBanner`, `picto-app-promotion-bg`, Android/iOS store badges) | **Xóa** | Không có app native ở MVP. |
| **XÓA BỎ** | SEO link wall spam ở footer (`seoLinks.ts`, hàng chục link thành phố ngoài `realtor.com`) | **Xóa** | Thay bằng footer tối giản 3 cột sạch sẽ cho portfolio demo. |
| **XÓA BỎ** | Thương hiệu & đối tác bên thứ ba (`logo-brand_*.svg`, `logo-realtor-*`, `nar-logo-*`, `VU-logo-*`, `logo-house-logic_*`, `greatschools-*`) | **Xóa** | Tránh xâm phạm bản quyền Realtor.com / NAR / Veterans United. |
| **XÓA BỎ** | Font độc quyền `Galano Grotesque Alt` & route `/news` | **Xóa** | Thay bằng font mở miễn phí (`Lora` + `Plus Jakarta Sans` + `Inter`). Route `/news` đưa ra khỏi phạm vi MVP (có thể thêm ở Phase 2 nếu cần). |
| **THÊM MỚI** | Thương hiệu gốc **`PropFlow AI`** + Logo SVG tối giản | **Thêm** | Dấu ấn nhà cách điệu hình học tối giản + wordmark `PropFlow` + pill `AI`. |
| **THÊM MỚI** | **AI Natural-Language Search** + Quick Prompts + Removable Filter Chips | **Thêm** | Parser JS deterministic tách giá, beds (số/chữ), baths, sqft, loại nhà, thành phố & tiện ích; fallback an toàn khi nhập câu vô nghĩa & tự swap khi `min > max`. |
| **THÊM MỚI** | **Split-Screen Interactive Map** (đồng bộ hover 2 chiều Card ↔ Pin) | **Thêm** | Bản đồ stylized tông warm-editorial (`#F2EFEA` / `#DBE7D8` / `#D5E6F2`), zoom `+`/`-`/`1x`, hover sync 2 chiều, click pin cuộn mượt tới card & ghim preview card nhỏ. |
| **THÊM MỚI** | **Interactive Mortgage Calculator** (slider + SVG Donut breakdown) | **Thêm** | Kéo slider `Down Payment 0%–90%`, `APR 0%–15%`, `Loan Term 10/15/20/30y` cập nhật ngay P&I / Tax / Insurance / HOA (`0%` APR không `NaN`). |
| **THÊM MỚI** | **1-Click `Buyer ↔ Agent CRM`** + Dashboard & Persistence | **Thêm** | Styled cùng DNA warm-editorial: 4 KPI cards, Pipeline bar bấm lọc stage (`New / Contacted / Scheduled / Closed`), biểu đồ Lead Sources, bảng Lead đổi status inline cập nhật ngay Conversion Rate & badge header, nút `Reset Demo Data` có confirm modal. |
| **THÊM MỚI** | **Warm Dark Mode** (`localStorage`) + **Mobile `390px` List/Map Toggle** + **Skeleton Demo** | **Thêm** | Chuyển theme không chớp, đảm bảo WCAG AA ≥ `4.5:1` cả 2 chế độ. |

---

## 2. Hệ thống Màu sắc & Typography (`03-design-tokens.json` v2.0.0)

### 2.1 Rationale điều chỉnh Accent Color
- **Template gốc (`realtor-clone-next`):** nền trắng `#FFFFFF`, bề mặt đá ấm `#F2F0EF` / `#F7F6F4`, chữ/pill charcoal `#1A1816`, đỏ thương hiệu Realtor.com `#D92228`.
- **PropFlow AI (`v2.0`):** giữ nguyên độ sắc nét và tinh thần **warm editorial** (`#FFFFFF` + `#F7F6F4` + `#1A1816`), đồng thời **chuyển sắc đỏ nhấn sang Terracotta-Crimson ấm `#C42B27`** (hover `#A6221F`) chỉ dùng cho nút CTA chính, icon tim lưu và sparkle `PropFlow Assist`. Kết hợp **Forest Green `#1B5E3A`** cho trạng thái tích cực (`New Listing`, `Closed`), **Slate Blue `#1E5C8A`** cho `Contacted`, và **Warm Ochre `#A85F10`** cho `Scheduled` / `Price Reduced` — tránh sao chép nguyên si nhận diện thương hiệu Realtor.com nhưng vẫn giữ đẳng cấp thị giác mà Garu yêu thích.
- **Dark Mode (Warm Obsidian Editorial):** nền `#121110` / `#141210`, card `#1B1917`, elevated `#24211E`, border `#342F2B`, chữ `#F5F2EE` / `#D2CAC1` / `#A89E93`, accent `#F07167`.

### 2.2 Typography (100% Open License)
- **`Lora` (Serif, OFL — giữ từ template):** tạo điểm nhấn editorial ở headline Hero và lời chào/tiêu đề nổi bật (`clamp(2rem, 4.2vw, 3.35rem)`).
- **`Plus Jakarta Sans` (Geometric Sans — thay thế `Galano Grotesque Alt`):** dùng cho tiêu đề section, giá nhà, KPI numbers, badge, button labels.
- **`Inter` (Body / UI / Table):** đảm bảo độ rõ ràng sắc nét ở mọi kích cỡ nhỏ (`12px–16px`).
- **System fallback:** `system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif` (đảm bảo đẹp ngay cả khi offline).
- **`tabular-nums lining-nums`:** bắt buộc cho giá nhà, `bd/ba/sqft`, KPI, số tiền Mortgage Calculator và map pins.

---

## 3. Đặc tả 3 View Chính & Các Component Cốt lõi

### 3.1 Persistent Header (`60px`)
- **Trái:** Logo **PropFlow AI** (click về view `Home`).
- **Giữa:** Điều hướng 3 view chuyển 1-click không reload: **`Home`**, **`Buy`**, **`Agent CRM`** (kèm badge tròn hiển thị số lead trạng thái `NEW` cập nhật real-time).
- **Phải:** Nút lọc nhanh **`Saved (N)`** (nhảy sang `Buy` và bật filter đã lưu), nút **`Skeleton`** (bật hiệu ứng shimmer 1.2s để review trạng thái loading), và nút **`Light / Dark`** toggle (`aria-label`).
- **Mobile `390px`:** Thu gọn nhãn phụ (`Skeleton`, chữ `Saved`), giữ `PropFlow AI` + nav segmented tabs ngang rõ ràng + nút theme.

### 3.2 View 1 — `Home` (Bám sát `/`)
1. **Full-Bleed Hero (`min-height: 460px` desktop / `420px` mobile):**
   - Ảnh nền: `hp-hero-desktop_a84ce06e.webp` kèm overlay scrim tối ấm (`linear-gradient(180deg, rgba(20,18,16,0.52), rgba(20,18,16,0.34) 55%, rgba(20,18,16,0.68))`) để chữ trắng và tabs nổi bật sắc nét.
   - Headline `Lora`: `"Find a home that fits your life, powered by AI."`
   - Pill tabs giống template: `Buy` · `AI Search` · `Agent CRM`.
   - Centered rounded **AI Search Bar** (`border-radius: 9999px`, `shadow-search`) với nút tròn tìm kiếm màu terracotta-crimson `#C42B27` và dòng quick prompt pills mờ tinh tế ngay bên dưới (`2-bedroom home under $650k with backyard`, `modern condo under 500k`, `3 bed house with pool`).
2. **Popular Homes (`Popular Homes across the U.S.`):**
   - Hàng **4 cột desktop / 2 cột tablet / 1 cột mobile** (ảnh thật sắc nét, badge góc trên trái, nút tim lưu góc trên phải, giá `$625,000` đậm + ước tính trả góp `/mo`, beds/baths/sqft, địa chỉ 2 dòng). Bấm thẻ mở ngay **Property Detail Modal** không reload; có nút `"View all 10 homes →"` nhảy sang `Buy`.
3. **Browse by Category (`Browse homes`):**
   - Grid thẻ ảnh kèm overlay label & số lượng đúng chất `homeData.ts`: `New listings`, `Price reduced`, `Condos`, `Pool homes`, `With backyard`, `Townhouses`, `Luxury estates`, `Family homes`. Bấm card nhảy sang `Buy` và lọc đúng nhóm!
4. **2 Editorial Split Banners (theo `hp-hero-mortgage-desktop-cube` & `hp-local-desktop-cube`):**
   - Card 1: **"Know your real monthly payment"** (nút `"Try Mortgage Calculator"` mở ngay Detail Modal tại phần calculator).
   - Card 2: **"Built for both home buyers and agents"** (nút `"Open Agent CRM →"` nhảy 1-click sang Dashboard).
5. **Footer tối giản sạch (3 cột):** Giới thiệu ngắn PropFlow AI, Quick Links, và dòng **Portfolio Disclaimer** tiếng Anh rõ ràng (không có link spam `realtor.com`).

### 3.3 View 2 — `Buy / Search` (Bám sát `/buy` + Split-Screen Map)
1. **Sticky Search & Filter Bar:**
   - Thanh **AI Search** bo tròn gọn 1 dòng + quick prompts + dãy **Active Filter Chips** có nút `×` xóa từng tiêu chí và nút `Clear all`.
   - Hàng **Filter Pills** bo tròn (`City`, `Max Price`, `Beds`, `Baths`, `Home Type`, `Saved`, `Sort by`). Pill đang kích hoạt chuyển nền charcoal `#1A1816` chữ trắng (hoặc sáng `#F5F2EE` ở Dark mode).
   - Banner trạng thái AI (`RULE_BASED` info, amber warning khi swap giá hoặc fallback câu vô nghĩa, rose error khi `> 300` ký tự).
   - Dòng đếm kết quả: **`10 homes match your search`** (tự chuyển số ít **`1 home matches your search`**).
2. **Split-Screen Workspace (`>= 1024px`):**
   - **Cột trái (`54%`):** Grid 2 cột thẻ nhà mật độ vừa mắt, ảnh `16:10` thật, nút tim lưu, giá `tabular-nums`, tiện ích tóm tắt & CTA `View Details`.
   - **Cột phải (`46%`, sticky):** **Interactive Stylized Map** (nền ấm `#F2EFEA`, sông hồ `#D5E6F2`, công viên `#DBE7D8`, lưới đường phố), nút zoom `+` / `−` / `1x`, **Price Pins** (`$625K`, `$445K`, `$1.3M`…).
   - **Đồng bộ Hover 2 chiều:** Hover Card → pin phóng lớn `1.12×`, đổi màu `#1A1816` (light) / `#F07167` (dark) và hiện floating tooltip; hover/click Pin → highlight & cuộn mượt danh sách tới card tương ứng + neo **Map Preview Card** (ảnh thu nhỏ, giá, specs, nút `View Details`).
3. **Mobile `390px`:** Sticky segmented toggle **`List view` / `Map view`** (`40px` height) — không tràn ngang.

### 3.4 Property Detail Modal (Bám sát `/detail` `PropertyDetailModal.tsx`)
- Mở tức thì **không reload trang**, giữ nguyên filter & vị trí cuộn của trang nền. Hỗ trợ đóng bằng nút `×`, click backdrop, hoặc phím `Escape`; điều hướng ảnh bằng `ArrowLeft` / `ArrowRight`.
- **Cột trái (Scrollable Content):**
  - **Hero Multi-Photo Carousel:** Ảnh chính `16:10` độ phân giải cao, nút `Prev` / `Next` tròn nổi kiểu LDP, bộ đếm `1 / 4`, nút `Save` tim, và dãy **thumbnails** bấm chuyển trực tiếp (mỗi căn gồm 4 góc thật: mặt tiền riêng + 3 ảnh nội thất kiến trúc sạch từ `realtor-clone-next`).
  - **Header BĐS:** Badge trạng thái, giá `$625,000`, `Est. $3,574/mo`, địa chỉ đầy đủ, dãy key facts (`3 beds · 2.5 baths · 1,840 sqft · Built 2021 · HOA $120/mo · $340/sqft`).
  - **Mô tả & Property Features Grid:** Lưới tiện ích sạch kèm icon (`Backyard`, `Garage`, `Fireplace`, `Pool`, `Balcony`…).
  - **Interactive Mortgage Calculator:**
    - Số lớn **`Estimated Monthly Payment`** (`tabular-nums`) + `Loan Amount`.
    - **SVG Donut Breakdown** real-time 4 phần (`Principal & Interest`, `Property Tax`, `Home Insurance`, `HOA Fee`) kèm bảng số `$` và `%`.
    - Sliders: `Down Payment` (`0%–90%`, step `1%`), `Interest Rate (APR)` (`0%–15%`, step `0.125%`), segmented buttons `Loan Term` (`10 / 15 / 20 / 30 yrs`), và ô tinh chỉnh `Property Tax / yr`, `Insurance / yr`.
    - Xử lý an toàn biên `0%` APR (chia đều gốc, không bao giờ `NaN` hay `Infinity`).
- **Cột phải (Sticky Column — Form `Schedule a Tour`):**
  - Phong cách LDP đúng template: card trắng viền nhẹ + bóng sạch, thẻ **Listing Agent** giả lập (`Hannah Brooks`, `Marcus Reed`, `Elena Navarro`…), dãy **5 ô chọn ngày ngang** (`.clone-tour-active` viền `#1A1816` 2px) đồng bộ với input date (chặn ngày `< today`), `Time Slot` pills (`Morning`, `Afternoon`, `Evening`), `Full Name *`, `Email *`, `Phone`, `Message`.
  - Submit hợp lệ → chống double-submit → tự gắn nguồn `AI_SEARCH` / `MAP_PIN` / `ORGANIC_SEARCH` → ghi `localStorage` → tăng badge trên nút `Agent CRM` → hiện **Toast** **`View in Agent CRM →`**.

### 3.5 View 3 — `Agent CRM` (Cùng DNA Warm-Editorial)
- **Header:** Tiêu đề `Agent CRM Workspace` + mô tả + nút **`Reset Demo Data`** (mở confirm modal trước khi khôi phục 5 lead gốc).
- **4 KPI Cards:** `Total Leads`, `New Leads`, `Scheduled Tours`, `Conversion Rate` (`(SCHEDULED + CLOSED) / Total * 100`, an toàn `0.0%` khi `0` lead).
- **2-Column Analytics:**
  - **Lead Pipeline Distribution:** Thanh stacked bar + 4 pill stage (`NEW`, `CONTACTED`, `SCHEDULED`, `CLOSED`) có thể **click lọc trực tiếp bảng lead**.
  - **Lead Sources Breakdown:** Biểu đồ cột ngang (`AI_SEARCH`, `ORGANIC_SEARCH`, `MAP_PIN`, `REFERRAL`).
- **Lead Toolbar & Table / Stacked Cards:**
  - Search input + lọc `Status` + lọc `Source`.
  - Desktop `>= 768px`: bảng sạch có scroll ngang an toàn nếu hẹp, đổi trạng thái bằng `<select>` inline cập nhật ngay KPI, Pipeline, Conversion, Badge header & `localStorage`.
  - Mobile `< 768px`: tự chuyển thành **stacked lead cards**.

### 3.6 Floating `PropFlow Assist` FAB & Drawer (Bám sát `RealAssistWidget.tsx`)
- Nút tròn `48×48px` góc dưới phải nền gradient warm terracotta-plum (`#C42B27 → #8B2D5C`), icon sparkle trắng sắc nét.
- Bấm mở drawer `360px` (bo `16px`, animation `clonePanelIn`), có quick-prompt seeds (`"2-bed under $650k with backyard"`, `"Austin condo"`, `"3 bed house with pool"`).
- Gõ bất kỳ câu nào → chạy **cùng bộ AI parser JS thật** → hiển thị danh sách bộ lọc nhận diện được + số căn khớp + nút **`Apply Filters in Buy →`** nhảy thẳng sang view `Buy` kèm chips!

---

## 4. Ma trận Trạng thái (Component State Matrix)

| Component | Default | Hover | Focus | Active | Loading Skeleton | Empty | Error / Validation |
|---|---|---|---|---|---|---|---|
| **AI Search Bar** | Nền trắng pill, viền `strong`, shadow nhẹ | Viền `#1A1816` | Focus ring `3px` | Query chạy + chips row | Spinner nút search | Rỗng giữ nguyên list / gợi ý prompt | `> 300` ký tự chặn; câu vô nghĩa cảnh báo Amber + fallback all |
| **Filter Pills** | Trắng viền `strong` | Nền `#F2F0EF` | Focus ring `3px` | Nền `#1A1816` chữ trắng (dark đảo ngược) | Pill shimmer | N/A | N/A |
| **Property Card** | Ảnh thật `16:10`, viền `subtle` | Zoom ảnh `1.03×` + `cardHover` + sync pin | Focus ring + sync pin | Viền `2px` `#1A1816` (hoặc `#F07167` dark) khi click từ pin | Card ảnh & text shimmer | `"No homes match your filters."` + `Clear all filters` | `onerror` ảnh rơi về warm CSS gradient fallback |
| **Map Price Pin** | Trắng viền nhẹ, `shadow-pin` | `scale(1.12)` + charcoal/coral + tooltip | Focus ring + tooltip | Neo preview card + nút `View Details` | Pin xám shimmer | Overlay `"No homes in current filter"` | N/A |
| **Detail Modal & Calc** | 2 cột, ảnh `1/4`, `20% / 6.5% / 30y` | Nút Prev/Next nổi | `Esc` đóng, mũi tên đổi ảnh | Thumb viền active; date card `2px solid` | Skeleton modal | `HOA: $0/mo (No HOA)` | `0%` APR không `NaN`; down `0%–90%` |
| **Tour Form** | Ngày mai prefill, chọn ngày nhanh | Viền đậm | Focus ring `3px` | Disabled `Submitting...` | Spinner nhỏ | N/A | Inline error dưới Name, Email, Date (`< today`) |
| **Agent CRM** | Lead mới nhất ở trên | Row highlight nhẹ | Ring `<select>` | Stage card active lọc bảng | Shimmer rows & KPI | `"No leads match this filter."` + reset | Fallback bộ nhớ nếu `localStorage` bị chặn |
| **PropFlow Assist Drawer** | FAB góc dưới phải | `scale(1.07)` + shadow | Focus ring | Drawer mở, lịch sử chat | N/A | Quick-prompt seeds | Báo rõ fallback khi câu chưa tách được filter |

---

## 5. Kiểm chứng Độ tương phản WCAG AA (26/26 Pairs PASS)

Đã đo tự động bằng script Python trực tiếp trên bộ màu `03-design-tokens.json` v2.0.0:

| Mode | Cặp màu (Foreground / Background) | Tỉ lệ | Chuẩn AA (`≥ 4.5:1`) |
|---|---|---|---|
| **Light** | `text.primary` `#1A1816` / `card` `#FFFFFF` | **17.70:1** | PASS |
| **Light** | `text.secondary` `#5C5855` / `card` `#FFFFFF` | **7.04:1** | PASS |
| **Light** | `text.muted` `#665E55` / `surface.page` `#F7F6F4` | **5.90:1** | PASS |
| **Light** | `onPrimary` `#FFFFFF` / `brand.primary` `#1A1816` | **17.70:1** | PASS |
| **Light** | `onAccent` `#FFFFFF` / `brand.accent` `#C42B27` | **5.64:1** | PASS |
| **Light** | `onAccent` `#FFFFFF` / `accentHover` `#A6221F` | **7.32:1** | PASS |
| **Light** | `accentText` `#B02521` / `card` `#FFFFFF` | **6.70:1** | PASS |
| **Light** | `NEW` `#1A1816` / `#F2F0EF` · `CONTACTED` `#1E4E79` / `#EEF5FB` | **15.58:1 / 7.88:1** | PASS |
| **Light** | `SCHEDULED` `#8A4B08` / `#FDF5E8` · `CLOSED` `#1B5E3A` / `#EDF7F1` | **6.28:1 / 7.08:1** | PASS |
| **Light** | `error` `#991B1B` / `#FEF2F2` | **7.60:1** | PASS |
| **Dark** | `text.primary` `#F5F2EE` / `card` `#1B1917` | **15.71:1** | PASS |
| **Dark** | `text.secondary` `#D2CAC1` / `card` `#1B1917` | **10.82:1** | PASS |
| **Dark** | `text.muted` `#A89E93` / `card` `#1B1917` | **6.66:1** | PASS |
| **Dark** | `onPrimary` `#141210` / `brand.primary` `#F5F2EE` | **16.75:1** | PASS |
| **Dark** | `onAccent` `#141210` / `brand.accent` `#F07167` | **6.46:1** | PASS |
| **Dark** | `accentText` `#F4847B` / `card` `#1B1917` | **7.04:1** | PASS |
| **Dark** | `NEW` `#F0EBE5` / `#2A2623` · `CONTACTED` `#93C5FD` / `#172536` | **12.66:1 / 8.60:1** | PASS |
| **Dark** | `SCHEDULED` `#FCD34D` / `#2E2312` · `CLOSED` `#6EE7B7` / `#14291F` | **10.67:1 / 10.08:1** | PASS |
| **Dark** | `error` `#FCA5A5` / `#2E1616` | **8.90:1** | PASS |

- Đầy đủ `aria-label`, `aria-pressed`, `role="dialog"`, `aria-modal="true"`, `aria-live="polite"`, focus ring rõ nét, tôn trọng `prefers-reduced-motion: reduce`.

---

## 6. Đối chiếu Acceptance Criteria (Handoff Dev & QA)

| Mã AC | Thành phần tương ứng trong `03-ui-preview.html` | Ghi chú |
|---|---|---|
| `AC-SRCH-01..03` | `Home` → `Buy` Split-Screen, Filter Pills, Empty State, Hover Sync Card ↔ Pin | 10 căn nhà mẫu đa dạng ảnh thật (Austin, Denver, Seattle, Raleigh, Portland, Boston, San Diego, Chicago). |
| `AC-AI-01..04` | AI Search Bar (Home & Buy) + `PropFlow Assist` Drawer + Chips + Fallback | Parser deterministic chung cho cả 3 điểm chạm; nhận diện giá, beds, baths, sqft, loại nhà, city, amenities; swap `min > max`. |
| `AC-CALC-01..03` | Property Detail Modal (4-photo carousel) + Mortgage Calculator + Donut SVG | Slider `0%–90%` down, `0%–15%` APR, `10/15/20/30` yrs; `0%` APR an toàn không `NaN`. |
| `AC-CRM-01..04` | Form `Schedule a Tour` (date picker cards + validation) → `Agent CRM` | Persist `localStorage`, badge header cập nhật real-time, pipeline filter & inline status update, confirm `Reset Demo Data`. |
| `AC-RESP-01..03` | Mobile `390px` List/Map toggle, Stacked CRM cards, Warm Dark Mode | Đúng copy tiếng Anh chuẩn `en-US`, zero ads/SEO spam/Realtor.com trademarks. |
