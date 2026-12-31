# PropFlow AI — Đặc tả UI/UX Phase 2: Auth (JWT) & API Status Layer

> **Trạng thái tài liệu:** `Phase 2 Design Spec v1.0` — ready for `Đệ PM-BA` alignment & `Đệ Dev` implementation  
> **Ngày:** 2026-12-31 · **Tác giả:** Đệ UI (UI/UX Designer)  
> **Tài liệu tham chiếu:** [03-design-tokens.json](file:///D:/AntigravityTools/propflow-ai/docs/03-design-tokens.json) (`v2.0.0`) · [03-ui-spec.md](file:///D:/AntigravityTools/propflow-ai/docs/03-ui-spec.md) (`v2.0`) · [02-openapi.yaml](file:///D:/AntigravityTools/propflow-ai/docs/02-openapi.yaml) · [00-architecture.md](file:///D:/AntigravityTools/propflow-ai/docs/00-architecture.md)  
> **Ngôn ngữ tài liệu:** Tiếng Việt. **Ngôn ngữ hiển thị sản phẩm (UI copy):** Tiếng Anh chuẩn (`en-US`).  
> **Nguyên tắc Phase 2:** Giữ nguyên **100% bố cục, thẩm mỹ warm-editorial và luồng UI gốc Phase 1** (đã live tại `https://propflow-ai.pages.dev`). Chỉ bổ sung **lớp UI mỏng** phục vụ `NEXT_PUBLIC_AUTH_MODE=jwt` và `NEXT_PUBLIC_DATA_SOURCE=api` (Spring Boot 3 + PostgreSQL + JWT).

> [!IMPORTANT]
> Tài liệu này **đặc tả UI/UX & contract trạng thái** — **không chứa mật khẩu thật**, **không gắn cứng secret**. Tài khoản sandbox dev (`Try as Buyer` / `Try as Agent`) phải đọc từ cấu hình dev/env công khai hoặc tài khoản seed chỉ dùng local/sandbox do `Đệ PM-BA` & Backend quy định. Không thay đổi `src/`, `backend/`, `docs/00-*`, `docs/01-*`, `docs/02-*` hay `docs/03-design-tokens.json` trong lượt thiết kế này.

---

## 1. Ma trận Chế độ Vận hành (Env Mode Matrix)

Lớp UI mới phản ứng hoàn toàn theo 2 cờ môi trường sẵn có trong [AuthContext.tsx](file:///D:/AntigravityTools/propflow-ai/src/components/auth/AuthContext.tsx) và [services/index.ts](file:///D:/AntigravityTools/propflow-ai/src/services/index.ts):

| Chế độ | `NEXT_PUBLIC_AUTH_MODE` | `NEXT_PUBLIC_DATA_SOURCE` | Header Badge / Auth | Route `/crm` | Connection Indicator |
|---|---|---|---|---|---|
| **Phase 1 Static (Mặc định / Cloudflare Pages)** | `demo` | `mock` | Giữ nguyên `Demo Mode` pill + 1-click `Buyer ↔ Agent CRM` toggle | Mở ngay (non-blocking, kèm notice `Demo Mode` hiện tại) | `Demo Data` (hoặc ẩn badge phụ để giữ nguyên header gốc Phase 1) |
| **Phase 2 Hybrid Dev (API chưa bật JWT)** | `demo` | `api` | `Demo Mode` pill + 1-click toggle | Mở ngay nếu backend cho phép; nếu trả `401`/`403` hiển thị đúng banner lỗi | `Live API` / `Checking API` / `API Offline` |
| **Phase 2 Full Backend (Mục tiêu chính)** | `jwt` | `api` | Ẩn `Demo Mode` & 1-click role toggle; hiện **Auth Pill** (`Sign In` hoặc Avatar/Role Menu) | Chưa login → **Login Card** (`RoleGuard`); `ROLE_BUYER` → **403 Access Restricted**; `ROLE_AGENT`/`ROLE_ADMIN` → CRM bình thường | `Live API` / `Checking API` / `API Offline` + `401 Session Expired` prompt |
| **UI Preview Auth cục bộ** | `jwt` | `mock` | Hiện **Auth Pill** (`Sign In` / Profile Menu) | Cho phép test flow Login Card & 2 nút sandbox trên mock nếu Dev cần | `Demo Data` (kèm chú thích sandbox) |

> **Ghi chú chiều cao Header hiện tại:** `03-design-tokens.json` ghi `layout.headerHeight: "60px"`, còn [AppHeader.tsx](file:///D:/AntigravityTools/propflow-ai/src/components/layout/AppHeader.tsx) đang render `h-16` (`64px`) và `--header-h: 64px` trong [globals.css](file:///D:/AntigravityTools/propflow-ai/src/app/globals.css). Ở Phase 2, **giữ nguyên `64px` (`h-16`)** để không gây lệch `sticky` offset trên trang `/buy` và `/crm`.

---

## 2. Login Card (`/crm` Guard) & Login Modal (`Sign In`)

Dùng **1 component lõi duy nhất** (`<AuthFormCard />`) với 2 kiểu hiển thị (`variant`):
- **`variant="page"` (Login Card):** Render bên trong [RoleGuard.tsx](file:///D:/AntigravityTools/propflow-ai/src/components/auth/RoleGuard.tsx) tại `/crm` khi `mode === "jwt"` và `!isAuthenticated`, **thay thế fallback `<Lock />` đơn giản hiện tại**.
- **`variant="modal"` (Login Modal):** Mở dạng overlay khi người dùng bấm nút **`Sign In`** trên Header, bấm **`Sign In Again`** từ banner `401`, hoặc bấm **`Switch to Agent Account`** từ màn `403`.

### 2.1 Wireframe ASCII — Desktop (`1440px` / `1920px`)

#### A. Login Card trên `/crm` (`variant="page"`)
```text
┌────────────────────────────────────────────────────────────────────────────┐
│ [Header 64px — PropFlow AI · (Live API) | Home  Buy |  [Sign In] [♡] [◐]] │
├────────────────────────────────────────────────────────────────────────────┤
│                     (surface.page #F7F6F4 / #141210)                       │
│                                                                            │
│                 ┌──────────────────────────────────────┐                   │
│                 │  [🔒]   [● Live API]                 │                   │
│                 │                                      │                   │
│                 │  Sign in to Agent CRM                │ ← Lora 28px/600   │
│                 │  Manage buyer leads, tour schedules, │ ← Inter 14px      │
│                 │  and pipeline conversion metrics.    │   text.secondary  │
│                 │                                      │                   │
│                 │  ┌────────────────────────────────┐  │                   │
│                 │  │ ⚠ Invalid email or password.   │  │ ← Error Alert     │
│                 │  └────────────────────────────────┘  │   (role="alert")  │
│                 │                                      │                   │
│                 │  Email address                       │ ← Inter 13px/600  │
│                 │  [ name@propflow-ai.example       ]  │ ← h-11 rounded-xl │
│                 │                                      │                   │
│                 │  Password                            │                   │
│                 │  [ ••••••••••••             [Eye] ]  │ ← h-11 rounded-xl │
│                 │  (inline validation error if any)    │                   │
│                 │                                      │                   │
│                 │  [            Sign In             ]  │ ← Pill h-11       │
│                 │     (bg-primary / on-primary)        │   full-width      │
│                 │                                      │                   │
│                 │  ───────── Quick sandbox ─────────   │                   │
│                 │                                      │                   │
│                 │  [ Try as Buyer ]  [ Try as Agent ]  │ ← 2 cols, h-10    │
│                 │                                      │   pill outlined   │
│                 │  Sandbox accounts — pre-fills dev    │ ← text.muted 12px │
│                 │  demo credentials for local review.  │                   │
│                 │  Never use real passwords here.      │                   │
│                 │                                      │                   │
│                 │  ← Back to Home Search               │ ← Link /buy       │
│                 └──────────────────────────────────────┘                   │
│                     max-w-[440px], p-8, rounded-2xl                        │
│                     bg-card, border-line, shadow-card                      │
└────────────────────────────────────────────────────────────────────────────┘
```

#### B. Login Modal Overlay (`variant="modal"`)
- Nền overlay: `surface.overlay` (`rgba(26,24,22,0.62)` light / `rgba(8,7,6,0.78)` dark) + `backdrop-blur-[2px]`.
- `z-index`: `z-[72]` (nằm **trên** `PropertyDetailModal` `z-[70]` nếu user bị `401` khi đang mở chi tiết nhà, **dưới** `ConfirmModal` `z-[75]` và `Toast` `z-[85]`).
- Container: `max-w-[440px] w-full rounded-2xl border border-line bg-elevated p-6 sm:p-8 shadow-modal pf-panel-in`.
- Header modal có thêm nút đóng **`×`** (`aria-label="Close sign-in dialog"`) góc trên phải; đóng được bằng `Esc` hoặc click backdrop (trừ khi đang `submitting`).
- Khi mở từ ngữ cảnh `401 Session Expired`: hiện sẵn info/warning alert nhỏ phía trên form: *"Your session has expired. Please sign in again to continue."*
- Khi mở từ `403` (`Switch to Agent Account`): highlight nhẹ nút **`Try as Agent`** (viền `border-line-focus` + icon nhỏ) và hiện subtitle: *"Sign in with an Agent account to access the CRM workspace."*

### 2.2 Wireframe ASCII — Mobile (`390px`)
```text
┌──────────────────────────────────┐
│ [PropFlow AI]   [Sign In] [♡][◐] │ ← Header 64px, zero horizontal overflow
├──────────────────────────────────┤
│   (padding-x: 16px, py-6)        │
│ ┌──────────────────────────────┐ │
│ │ [🔒] [● Live API]       [×]  │ │ ← [×] chỉ hiện ở variant="modal"
│ │                              │ │
│ │ Sign in to PropFlow AI       │ │ ← Lora 24px/600
│ │ Access Agent CRM & saved     │ │
│ │ tours with your account.     │ │
│ │                              │ │
│ │ Email address                │ │
│ │ [ name@propflow-ai.example ] │ │ ← h-11 (44px touch target)
│ │                              │ │
│ │ Password                     │ │
│ │ [ ••••••••••••••••   [Eye] ] │ │ ← h-11, icon button 40×40px
│ │                              │ │
│ │ [         Sign In          ] │ │ ← h-11 rounded-full full-width
│ │                              │ │
│ │ ────── Quick sandbox ─────── │ │
│ │                              │ │
│ │ [       Try as Buyer       ] │ │ ← Stack 1 cột trên <420px
│ │ [       Try as Agent       ] │ │   gap-2.5, h-10 (>=40px)
│ │                              │ │
│ │ Sandbox accounts for local   │ │
│ │ preview only.                │ │
│ │                              │ │
│ │ ← Back to Home Search        │ │
│ └──────────────────────────────┘ │
└──────────────────────────────────┘
```

### 2.3 Quy tắc Chi tiết Form & 2 Nút Sandbox
- **Typography & Style:**
  - Tiêu đề: `font-editorial` (`Lora`), `28px` (`text-[1.75rem]`) desktop / `24px` (`text-2xl`) mobile, `font-semibold`, `tracking-[-0.02em]`, `leading-[1.2]`.
  - Label field: `font-display` (`Plus Jakarta Sans`) hoặc `Inter`, `13px`, `font-semibold`, `text-ink-primary`.
  - Input: `h-11` (`44px`), `rounded-xl`, `bg-card` (trong modal dùng `bg-sunken/50` hoặc `bg-canvas` để phân lớp rõ), `text-sm` (`14px` — hoặc `16px` trên `<640px` để tránh iOS auto-zoom), `border border-line-strong`, focus chuyển `border-[var(--border-focus)]` + `shadow-[var(--shadow-focusRing)]`.
  - Show/Hide password: nút icon `Eye` / `EyeOff` (`40×40px`, `aria-label="Show password"` / `"Hide password"`, `aria-pressed`).
- **Validation Inline (Client-side trước khi gọi API):**
  - `email`: trim whitespace; bắt buộc nhập; kiểm tra format email cơ bản. Lỗi: `"Please enter a valid email address."`
  - `password`: bắt buộc nhập; tối thiểu `6` ký tự (khớp rule BE khi PM-BA chốt). Lỗi: `"Password must be at least 6 characters."`
  - Khi field có lỗi: `aria-invalid="true"`, `aria-describedby="{field}-error"`, viền input đổi sang `border-[var(--error)]` (`#991B1B` / `#FCA5A5`), thông báo lỗi `12px` `text-danger` xuất hiện ngay dưới input kèm icon `AlertCircle` `14px`.
  - **Không** xóa email khi đăng nhập sai password; focus chuyển lại ô `password` và select text để nhập lại nhanh.
- **Loading / Disabled State:**
  - Khi submit: toàn bộ input, nút `Sign In`, `Try as Buyer`, `Try as Agent` và nút đóng modal (`[×]`, `Esc`) đều `disabled` (chống double-submit).
  - Nút submit hiện `Loader2` (`animate-spin`, tôn trọng `prefers-reduced-motion`) + copy **`Signing in...`**.
  - Nếu user bấm `Try as Buyer` / `Try as Agent`: spinner hiển thị ngay trên nút đó (`Signing in as Buyer...` / `Signing in as Agent...`).
- **Hành vi 2 Nút Sandbox 1-click (`Try as Buyer` / `Try as Agent`):**
  - Đặt trong khối **`Quick sandbox`** tách bằng divider mảnh `border-line-subtle`.
  - Desktop (`>= 420px`): `grid grid-cols-2 gap-2.5`. Mobile (`390px`): `flex flex-col gap-2.5` (đảm bảo text không bị cắt & touch target `>= 40px`).
  - Styling nút:
    - **`Try as Buyer`:** `rounded-full h-10 border border-line-strong bg-card text-ink-primary hover:bg-sunken` + icon `User` (`15px`).
    - **`Try as Agent`:** `rounded-full h-10 border border-info-border bg-info-bg text-info hover:brightness-95 dark:hover:brightness-110` (nhấn nhẹ vai trò Agent khi mở từ `/crm`, giữ độ tương phản `7.88:1` light / `8.60:1` dark) + icon `BriefcaseBusiness` (`15px`).
  - Khi click:
    1. Tự điền `email` & `password` tương ứng từ biến cấu hình sandbox dev (ví dụ: `buyer-sandbox@propflow-ai.example` / `agent-sandbox@propflow-ai.example` — **không hardcode mật khẩu production trong doc/UI**; nếu chạy môi trường production không cấp sandbox password thì ẩn 2 nút hoặc disabled kèm tooltip `"Sandbox disabled in production"`).
    2. Thực hiện `submit` đăng nhập 1-click và hiển thị trạng thái loading.
  - Ghi chú bắt buộc ngay bên dưới (`12px`, `text-ink-muted`, icon `FlaskConical` `13px`):
    - Copy: **`Sandbox accounts — pre-fills dev demo credentials for local review. Never use real passwords here.`**
    - Kèm pill/chú thích nhỏ nếu chưa chạy BE: nếu API không kết nối được, báo lỗi **`API unreachable — try Demo Mode`** với link **`Open Static Demo`**.

### 2.4 Bảng UI Copy Chuẩn (`en-US`) — Login & Errors

| Ngữ cảnh | Heading / Label | Copy chính xác (`en-US`) | Tone Semantic |
|---|---|---|---|
| Title (`variant="page"` `/crm`) | Heading | `Sign in to Agent CRM` | Neutral |
| Subtitle (`variant="page"` `/crm`) | Subtitle | `Manage buyer leads, tour schedules, and pipeline conversion metrics.` | Neutral |
| Title (`variant="modal"`) | Heading | `Sign in to PropFlow AI` | Neutral |
| Subtitle (`variant="modal"`) | Subtitle | `Sign in to manage tour requests or access the Agent CRM workspace.` | Neutral |
| Subtitle từ `403` | Subtitle | `Sign in with an Agent account to access the CRM workspace.` | Info |
| Primary CTA | Button | `Sign In` / Loading: `Signing in...` | `brand.primary` |
| Sandbox Divider | Label | `Quick sandbox` | Neutral |
| Sandbox 1 | Button | `Try as Buyer` / Loading: `Signing in as Buyer...` | Neutral outline |
| Sandbox 2 | Button | `Try as Agent` / Loading: `Signing in as Agent...` | Info soft |
| Sandbox Notice | Helper | `Sandbox accounts — pre-fills dev demo credentials for local review. Never use real passwords here.` | Muted |
| Back Link | Link | `Back to Home Search` | Link |
| Email trống/sai format | Inline error | `Please enter a valid email address.` | `error` |
| Password ngắn | Inline error | `Password must be at least 6 characters.` | `error` |
| `401` sai email/mật khẩu | Form alert | `Invalid email or password` | `error` (`role="alert"`) |
| Network error / timeout / `503` | Form alert | `API unreachable — try Demo Mode` + action link `Open Demo Mode` | `warning` (`role="alert"`) |
| `429` Too Many Requests | Form alert | `Too many sign-in attempts. Please wait a moment and try again.` | `warning` (`role="alert"`) |
| `500` Internal Error | Form alert | `Something went wrong while signing in. Please try again.` | `error` (`role="alert"`) |
| `401` phiên hết hạn (trước đó đã login) | Modal alert | `Your session has expired. Please sign in again.` | `warning` (`role="status"`) |

---

## 3. Header Auth Pill & Profile Menu (`AppHeader.tsx`)

### 3.1 So sánh Desktop (`1440px` / `1920px`) giữa 2 Mode

#### A. `AUTH_MODE=demo` (Cloudflare Pages static — GIỮ NGUYÊN Phase 1)
```text
┌────────────────────────────────────────────────────────────────────────────┐
│ [PropFlow AI] [🧪 Demo Mode]      Home   Buy      [Buyer | Agent CRM 3] [♡0][◐] │
└────────────────────────────────────────────────────────────────────────────┘
```
- **Không thay đổi** bất kỳ layout, label hay tương tác nào ở chế độ `demo` để đảm bảo bản deploy Cloudflare Pages (`https://propflow-ai.pages.dev`) ổn định tuyệt đối.

#### B. `AUTH_MODE=jwt` — Chưa đăng nhập (Signed Out)
```text
┌────────────────────────────────────────────────────────────────────────────┐
│ [PropFlow AI] [● Live API]        Home   Buy   Agent CRM    [Sign In] [♡0][◐] │
└────────────────────────────────────────────────────────────────────────────┘
```
- **Left:** `Logo` + **Connection Status Badge** gọn (`● Live API` / `● Demo Data` / `● API Offline` — ẩn trên `<1024px` để header thoáng, xem mục 4.1).
- **Center (`md:flex`):** `Home`, `Buy`, **`Agent CRM`** (link `/crm` kèm chấm nhỏ hoặc badge số nếu API cho phép xem public; **không** hiện số lead thật khi chưa login để tránh lộ dữ liệu CRM).
- **Right:** Nút pill **`Sign In`** (`h-9 px-4 rounded-full bg-primary text-[var(--on-primary)] text-xs font-semibold hover:bg-primary-hover`) + `Saved (N)` + `Theme Toggle`.

#### C. `AUTH_MODE=jwt` — Đã đăng nhập (Signed In) + Profile Popover Menu
```text
┌────────────────────────────────────────────────────────────────────────────┐
│ [PropFlow AI] [● Live API]   Home  Buy  Agent CRM [3]  [HB Agent ▾] [♡0][◐] │
└────────────────────────────────────────────────────────────────────────────┘
                                                   ┌─────────────────────────┐
                                                   │ Hannah Brooks           │
                                                   │ hannah@...example       │
                                                   │ [Agent]  [● Live API]   │
                                                   ├─────────────────────────┤
                                                   │ Open Agent CRM →        │ ← Chỉ AGENT/ADMIN
                                                   │ Saved Homes (3)         │
                                                   ├─────────────────────────┤
                                                   │ [↪] Sign Out            │ ← text-danger
                                                   └─────────────────────────┘
```
- **Header Auth Pill (trigger):**
  - Hình viên thuốc `h-9`, `rounded-full`, `border border-line bg-card hover:bg-sunken`, `px-1.5 pr-2.5 gap-2`.
  - Gồm:
    - Avatar chữ cái đầu (Initials circle `24×24px`):
      - `BUYER`: nền `bg-sunken` chữ `text-ink-primary` (`AC`).
      - `AGENT` / `ADMIN`: nền `bg-info-bg` viền `border-info-border` chữ `text-info` (`HB`).
    - Role label ngắn gọn: **`Buyer`** / **`Agent`** / **`Admin`** (`12px font-semibold text-ink-primary`).
    - Chevron `ChevronDown` `14px` xoay `180deg` khi mở (`aria-expanded`).
  - Không hiển thị email dài trên Header bar (chỉ nằm trong Profile Menu).
- **Profile Popover Menu:**
  - `zIndex.dropdown` (`z-50`), `w-64`, `rounded-2xl border border-line bg-elevated p-2 shadow-popover pf-panel-in`, căn phải dưới trigger (`mt-2`).
  - Khối thông tin user: `font-display text-sm font-bold`, email `text-xs text-ink-muted truncate`, 2 mini badge ngang hàng: **Role Badge** (`Buyer` / `Agent` / `Admin`) và **Connection Badge** (`● Live API` / `● Demo Data` / `● API Offline`).
  - Action items (`min-h-[40px] px-3 rounded-xl text-sm flex items-center gap-2.5`):
    - `Open Agent CRM` (hiển thị khi `role === "AGENT" || role === "ADMIN"`).
    - `Saved Homes (N)`.
    - Divider `border-line-subtle my-1`.
    - **`Sign Out`** (màu `text-danger`, hover `bg-danger-bg`): xóa JWT token (in-memory/cookie/storage theo PM-BA), gọi logout endpoint nếu có, toast `"Signed out"`, nếu đang đứng tại `/crm` thì tự về Login Card.

### 3.2 Responsive Mobile (`390px`) — `AppHeader.tsx`
```text
AUTH_MODE=jwt (Signed Out):
┌──────────────────────────────────┐
│ [PropFlow AI]  [Buy] [Sign In][◐]│ ← h-16, compact gap-1.5
└──────────────────────────────────┘

AUTH_MODE=jwt (Signed In):
┌──────────────────────────────────┐
│ [PropFlow AI] [Buy][HB ▾][♡0][◐] │ ← Avatar initials + chevron (ẩn chữ role)
└──────────────────────────────────┘
```
- Dưới `640px` (`sm`): ẩn chữ role trên Auth Pill, chỉ hiển thị vòng tròn avatar initials (`28×28px`) + chevron; bấm vào mở menu **đầy đủ**: Họ tên, Email, Role badge, Connection status (`Live API` / `Demo Data` / `API Offline`), `Home`, `Buy`, `Agent CRM`, `Saved Homes (N)`, `Sign Out`.
- Nút `Saved` trên mobile ở trạng thái **Signed Out** có thể thu gọn vào menu hoặc ẩn nhãn (chỉ icon tim + số `0`) để không vượt `390px`. Bắt buộc kiểm tra `scrollWidth <= 390` (0 horizontal overflow).
- Tất cả touch targets `>= 40×40px` (hoặc `h-9` + hit padding hợp lệ đạt `>= 40px` ở mobile auth menu).

---

## 4. API Mode, Connection Status Indicator & Error Banners

### 4.1 Badge Gọn (`Demo Data` vs `Live API`)

Component mới đề xuất: `<ApiStatusBadge compact? />` (hoặc mở rộng `DemoModeBadge.tsx` mà giữ nguyên UI của `DemoModeBadge` ở `AUTH_MODE=demo`).

| Trạng thái | Label (`en-US`) | Compact Mobile | Dot Indicator | Token màu (Light / Dark) | Tooltip (`title` / `aria-label`) |
|---|---|---|---|---|---|
| `mock` (`DATA_SOURCE=mock`) | `Demo Data` | `Demo` | Dot `6px` `#8A4B08` / `#FCD34D` | `semantic.warning` (`#FDF5E8`/`#8A4B08` · `#2E2312`/`#FCD34D`) | `"Demo Data: Using local browser sample data (mock adapter)."` |
| `checking` (health request đang chạy) | `Connecting…` | `Sync` | Dot `6px` pulse nhẹ (tắt khi reduced-motion) | `surface.sunken` / `text.secondary` | `"Checking connection to PropFlow backend API…"` |
| `live` (`DATA_SOURCE=api` + `/health` `200 OK`) | `Live API` | `Live` | Dot `6px` `#1B5E3A` / `#6EE7B7` | `semantic.success` (`#EDF7F1`/`#1B5E3A` · `#14291F`/`#6EE7B7`) | `"Live API: Connected to Spring Boot backend (/api/v1)."` |
| `offline` (`DATA_SOURCE=api` + `/health` fail/timeout) | `API Offline` | `Offline` | Dot `6px` `#991B1B` / `#FCA5A5` | `semantic.error` (`#FEF2F2`/`#991B1B` · `#2E1616`/`#FCA5A5`) | `"Backend API is unreachable. Check your server or switch to Demo Mode."` |

- Kích thước pill: `inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap`.
- **Không dùng duy nhất màu sắc để phân biệt trạng thái:** luôn có **dot + icon/label chữ tiếng Anh** rõ ràng.
- Vị trí:
  - Desktop (`>= 1024px`): hiển thị ngay cạnh Logo trong `AppHeader` (giống vị trí `DemoModeBadge` hiện tại).
  - Tablet / Mobile (`< 1024px`): hiển thị trong **Profile Menu**, **Login Card**, và trong **Backend Offline Banner** nếu mất kết nối (tránh làm chật header `390px`).
  - Trong **CRM Workspace Header** (cạnh tiêu đề `Agent CRM Workspace`): hiển thị 1 badge nhỏ để Agent biết ngay dữ liệu lead đang từ `Live API` hay `Demo Data`.

### 4.2 Banner Trạng thái `401 Session Expired`

Xảy ra khi người dùng **đã đăng nhập** (`AUTH_MODE=jwt`) nhưng access token hết hạn/bị từ chối (`401 Unauthorized`) khi gọi API được bảo vệ (ví dụ `/leads`, `/dashboard/stats`, `PATCH /leads/{id}`).

- **Kiểu hiển thị:** Banner cảnh báo ngang đặt ngay trên đầu content container (`max-w-[1440px] mx-auto px-4 pt-3`), **normal flow** (không `fixed` che Header/Map/Table). Đồng thời nếu user đang ở `/crm` và không thể hiển thị data nữa, mở Login Modal (`variant="modal"`) ở trạng thái session expired.
- **Wireframe ASCII:**
```text
Desktop:
┌────────────────────────────────────────────────────────────────────────────┐
│ [⚠]  Session expired · Your login session has ended. Sign in again to keep │
│      managing leads without losing your filters.                           │
│                                           [ Sign In Again ]  [ Dismiss × ] │
└────────────────────────────────────────────────────────────────────────────┘
Mobile 390px:
┌──────────────────────────────────┐
│ [⚠] Session expired              │
│ Your login session has ended.    │
│ Please sign in again to continue.│
│ [ Sign In Again ]  [ Dismiss ]   │
└──────────────────────────────────┘
```
- **Styling:** `rounded-xl border border-warning-border bg-warning-bg px-4 py-3 text-warning`, `role="status"`, `aria-live="polite"`.
- **CTA chính:** **`Sign In Again`** (`h-9 rounded-full bg-primary px-4 text-xs font-semibold text-[var(--on-primary)]`) → mở Login Modal kèm alert `"Your session has expired. Please sign in again."` và giữ nguyên route/filter sau khi login thành công.
- **CTA phụ:** **`Dismiss`** (ẩn banner nếu user đang quay về `/buy` duyệt công khai).
- **Bảo toàn ngữ cảnh:** Không xóa bộ lọc tìm kiếm (`/buy`), `savedIds` hay `theme` khi token hết hạn.

### 4.3 Màn `403 Access Restricted` (`ROLE_BUYER` vào `/crm`)

Thay thế fallback `<Lock />` trong [RoleGuard.tsx](file:///D:/AntigravityTools/propflow-ai/src/components/auth/RoleGuard.tsx) khi `mode === "jwt"`, `isAuthenticated === true`, nhưng `!hasRole(["AGENT", "ADMIN"])`.

- **Wireframe ASCII — Desktop & Mobile:**
```text
Desktop (max-w-lg, centered in /crm):
┌──────────────────────────────────────────────────────────┐
│                          [🛡️]                            │ ← 56×56px circle
│                      403 · RESTRICTED                    │   bg-danger-bg text-danger
│                                                          │
│                 Agent access required                    │ ← Lora 26px/600
│                                                          │
│  Your account (alex.chen@propflow-ai.example) is signed  │ ← Inter 14px
│  in as [Buyer]. Only Agent or Admin accounts can access  │   text-ink-secondary
│  the CRM workspace and buyer lead records.               │
│                                                          │
│  [ Switch to Agent Account ]     [ Back to Search ]      │ ← 2 buttons (h-10)
│     (bg-primary pill)              (outlined pill)       │
│                                                          │
│  Need to test the CRM quickly? Choose "Try as Agent"     │ ← text-ink-muted 12px
│  in the sign-in dialog for a local sandbox session.      │
└──────────────────────────────────────────────────────────┘

Mobile 390px:
┌──────────────────────────────────┐
│              [🛡️]                │
│         403 · RESTRICTED         │
│      Agent access required       │
│  Your account is signed in as    │
│  [Buyer]. Only Agent or Admin    │
│  accounts can open Agent CRM.    │
│                                  │
│  [   Switch to Agent Account  ]  │ ← Stack 1 cột, h-11 full-width
│  [       Back to Search       ]  │   gap-2.5
└──────────────────────────────────┘
```
- **Exact copy (`en-US`):**
  - Eyebrow badge: `403 · Restricted` (`semantic.error` soft pill).
  - Heading: `Agent access required`
  - Body: `Your account ({email}) is signed in as {roleLabel}. Only Agent or Admin accounts can access the CRM workspace and buyer lead records.`
  - Primary CTA: **`Switch to Agent Account`** → đăng xuất session hiện tại (hoặc giữ option hủy nếu đóng modal) và mở Login Modal với highlight gợi ý **`Try as Agent`**.
  - Secondary CTA: **`Back to Search`** → điều hướng về `/buy`.
- **Accessibility:** `role="alert"`, focus tự chuyển về heading khi route `/crm` chặn quyền.

### 4.4 Banner `Backend Offline` (API Unreachable / Timeout)

Xảy ra khi `NEXT_PUBLIC_DATA_SOURCE=api` nhưng `/health` hoặc request dữ liệu chính gặp `TypeError: Failed to fetch`, `AbortError` (timeout `10_000ms` trong [httpClient.ts](file:///D:/AntigravityTools/propflow-ai/src/services/adapters/http/httpClient.ts)), hoặc `502`/`503`/`504`.

- **Nguyên tắc layout:** Normal flow strip ngay dưới `AppHeader` (trong wrapper `max-w-[1440px] mx-auto px-3 sm:px-5 pt-3`), **không dùng `fixed`**, **không đè Leaflet Map**, **không phá chiều cao split-screen** trên `/buy`. Khi ẩn/hiện dùng `transition` mượt hoặc tắt animation khi `prefers-reduced-motion`.
- **Wireframe ASCII:**
```text
Desktop:
┌────────────────────────────────────────────────────────────────────────────┐
│ [⚡]  Backend API is offline · Unable to reach the server at              │
│       localhost:8080/api/v1. Your current view may be incomplete.         │
│                         [ Retry Connection ]  [ Use Demo Mode ↗ ]  [ × ]  │
└────────────────────────────────────────────────────────────────────────────┘
Mobile 390px:
┌──────────────────────────────────┐
│ [⚡] Backend API is offline [×]  │
│ Unable to reach the server.      │
│ Start the backend or switch to   │
│ Demo Mode to browse sample data. │
│ [ Retry ]   [ Use Demo Mode ↗ ]  │
└──────────────────────────────────┘
```
- **Styling:** `rounded-xl border border-[var(--error-border)] bg-danger-bg px-4 py-3 text-danger` (hoặc `border-warning-border bg-warning-bg text-warning` khi ở trạng thái `degraded` — giữ `danger` cho **offline hoàn toàn** để phân biệt rõ với `401 Session Expired` màu `warning`).
- **Tương tác:**
  - **`Retry Connection`:** gọi lại `system.getHealth()` + refetch dữ liệu trang hiện tại; nút đổi thành `Checking…` (`disabled`). Khi nối lại thành công → đóng banner, badge chuyển `● Live API`, bắn toast `"Back online — connected to Live API"`.
  - **`Use Demo Mode ↗`:**
    - Nếu cấu hình static demo URL (mặc định `https://propflow-ai.pages.dev`): mở link demo tĩnh công khai (không làm hỏng dữ liệu backend).
    - **Hoặc** nếu Dev cung cấp cơ chế runtime fallback `mock` ở dev local: ghi chú rõ hướng dẫn cho reviewer (`"Start the backend with docker compose up, or switch NEXT_PUBLIC_DATA_SOURCE=mock."`).
  - **`×` (Dismiss):** ẩn banner tạm thời cho trang hiện tại (badge `● API Offline` trên header/menu vẫn hiển thị liên tục để tránh hiểu lầm dữ liệu).
  - **Empty/Fallback state bên dưới banner:** Nếu `/buy` hoặc `/crm` chưa tải được dữ liệu lần đầu khi offline, hiện empty-error card sạch (icon `WifiOff`, copy `"Couldn't load listings right now"`, nút `Retry Connection` + `Open Demo Mode`) thay vì màn trắng hoặc skeleton xoay vô hạn.

---

## 5. Responsive `390px`, Light/Dark Mode & Token Mapping

### 5.1 Token Mapping Chính xác (`03-design-tokens.json` v2.0.0 → CSS/Tailwind)

| UI Element | Token Path (`03-design-tokens.json`) | Light Hex | Dark Hex | Tailwind / CSS Variable (`globals.css`) |
|---|---|---|---|---|
| Page backdrop (`/crm` guard) | `color.modes.{m}.surface.page` | `#F7F6F4` | `#141210` | `bg-page` / `--bg-page` |
| Login Card background | `color.modes.{m}.surface.card` | `#FFFFFF` | `#1B1917` | `bg-card` / `--bg-card` |
| Login Modal / Profile Menu | `color.modes.{m}.surface.elevated` | `#FFFFFF` | `#24211E` | `bg-elevated` / `--bg-elevated` |
| Overlay backdrop | `color.modes.{m}.surface.overlay` | `rgba(26,24,22,0.62)` | `rgba(8,7,6,0.78)` | `bg-[var(--bg-overlay)]` |
| Input / Auth Pill subtle bg | `color.modes.{m}.surface.sunken` | `#F2F0EF` | `#282421` | `bg-sunken` / `--bg-sunken` |
| Card / Menu divider | `color.modes.{m}.border.subtle` | `#EBE8E4` | `#292522` | `border-line-subtle` |
| Card / Popover border | `color.modes.{m}.border.default` | `#E5E2DF` | `#342F2B` | `border-line` |
| Input / Outline button border | `color.modes.{m}.border.strong` | `#D3CFCA` | `#4A433E` | `border-line-strong` |
| Focus outline border | `color.modes.{m}.border.focus` | `#1A1816` | `#F5F2EE` | `border-line-focus` |
| Focus ring shadow | `shadow.{m}.focusRing` | `0 0 0 3px rgba(26,24,22,0.22)` | `0 0 0 3px rgba(245,242,238,0.28)` | `focus-visible:ring-2 focus-visible:ring-line-focus` |
| Heading / Primary label | `color.modes.{m}.text.primary` | `#1A1816` | `#F5F2EE` | `text-ink-primary` |
| Subtitle / Description | `color.modes.{m}.text.secondary` | `#5C5855` | `#D2CAC1` | `text-ink-secondary` |
| Sandbox note / Email meta | `color.modes.{m}.text.muted` | `#665E55` | `#A89E93` | `text-ink-muted` |
| Primary Button (`Sign In`, `Retry`) | `brand.primary` / `text.onPrimary` | `#1A1816` / `#FFFFFF` | `#F5F2EE` / `#141210` | `bg-primary text-[var(--on-primary)]` |
| Hover Primary Button | `brand.primaryHover` | `#332F2B` | `#E5E0D9` | `hover:bg-primary-hover` |
| Destructive/Accent link | `brand.accent` / `text.onAccent` | `#C42B27` / `#FFFFFF` | `#F07167` / `#141210` | `bg-accent text-[var(--on-accent)]` |
| `Live API` Badge | `semantic.success` | `#EDF7F1` / `#1B5E3A` / `#BFE0CC` | `#14291F` / `#6EE7B7` / `#264D3B` | `bg-positive-bg text-positive border-positive-border` |
| `Demo Data` & `401` Banner | `semantic.warning` | `#FDF5E8` / `#8A4B08` / `#F2D4A0` | `#2E2312` / `#FCD34D` / `#57401E` | `bg-warning-bg text-warning border-warning-border` |
| `Offline` / `403` / Login Error | `semantic.error` | `#FEF2F2` / `#991B1B` / `#FECACA` | `#2E1616` / `#FCA5A5` / `#5B2626` | `bg-danger-bg text-danger border-[var(--error-border)]` |
| `Agent` Role Badge / `Try as Agent` | `semantic.info` | `#EEF5FB` / `#1E4E79` / `#C2DAEE` | `#172536` / `#93C5FD` / `#2A425E` | `bg-info-bg text-info border-info-border` |
| Modal shadow | `shadow.{m}.modal` | `0 24px 64px rgba(26,24,22,0.24)` | `0 28px 72px rgba(0,0,0,0.72)` | `shadow-modal` |
| Popover shadow | `shadow.{m}.popover` | `0 12px 32px rgba(26,24,22,0.16)` | `0 16px 40px rgba(0,0,0,0.62)` | `shadow-popover` |
| Editorial Title Font | `typography.fontFamily.editorial` | `Lora` | `Lora` | `font-editorial` |
| Button / Badge / Name Font | `typography.fontFamily.display` | `Plus Jakarta Sans` | `Plus Jakarta Sans` | `font-display` |
| Input / Body / Banner Font | `typography.fontFamily.body` | `Inter` | `Inter` | `font-body` |
| Transition & Easing | `transition.normal` / `easing` | `220ms cubic-bezier(0.22,1,0.36,1)` | Same | `pf-panel-in` |

> [!WARNING]
> **Dark Mode Accent Contrast:** Nếu Dev dùng `brand.accent` (`#F07167`) trong Dark Mode, **bắt buộc dùng chữ tối `text-[var(--on-accent)]` (`#141210`)**, không dùng `text-white` (trắng trên `#F07167` không đạt WCAG AA). Tương tự, `brand.primary` ở Dark Mode là `#F5F2EE`, bắt buộc đi với `text-[var(--on-primary)]` (`#141210`).

### 5.2 Kiểm chứng Độ tương phản WCAG AA (`>= 4.5:1`) — Đã đo thực tế

| Mode | Cặp màu (Foreground / Background) | Tỉ lệ đo được | Trạng thái |
|---|---|---|---|
| **Light** | `text.primary` `#1A1816` / `surface.card` `#FFFFFF` | **17.70:1** | PASS |
| **Light** | `text.secondary` `#5C5855` / `surface.card` `#FFFFFF` | **7.04:1** | PASS |
| **Light** | `text.muted` `#665E55` / `surface.card` `#FFFFFF` | **6.37:1** | PASS |
| **Light** | `text.muted` `#665E55` / `surface.sunken` `#F2F0EF` | **5.61:1** | PASS |
| **Light** | `text.onPrimary` `#FFFFFF` / `brand.primary` `#1A1816` | **17.70:1** | PASS |
| **Light** | `text.onPrimary` `#FFFFFF` / `brand.primaryHover` `#332F2B` | **13.27:1** | PASS |
| **Light** | `text.onAccent` `#FFFFFF` / `brand.accent` `#C42B27` | **5.64:1** | PASS |
| **Light** | `brand.accentText` `#B02521` / `surface.card` `#FFFFFF` | **6.70:1** | PASS |
| **Light** | `semantic.success` (`Live API`) `#1B5E3A` / `#EDF7F1` | **7.08:1** | PASS |
| **Light** | `semantic.warning` (`Demo Data` / `401`) `#8A4B08` / `#FDF5E8` | **6.28:1** | PASS |
| **Light** | `semantic.error` (`Offline` / `403` / Alert) `#991B1B` / `#FEF2F2` | **7.60:1** | PASS |
| **Light** | `semantic.info` (`Agent` / `Try as Agent`) `#1E4E79` / `#EEF5FB` | **7.88:1** | PASS |
| **Light** | `Buyer` role badge `#1A1816` / `#F2F0EF` | **15.58:1** | PASS |
| **Dark** | `text.primary` `#F5F2EE` / `surface.card` `#1B1917` | **15.71:1** | PASS |
| **Dark** | `text.primary` `#F5F2EE` / `surface.elevated` `#24211E` | **14.35:1** | PASS |
| **Dark** | `text.secondary` `#D2CAC1` / `surface.elevated` `#24211E` | **9.88:1** | PASS |
| **Dark** | `text.muted` `#A89E93` / `surface.card` `#1B1917` | **6.66:1** | PASS |
| **Dark** | `text.muted` `#A89E93` / `surface.sunken` `#282421` | **5.85:1** | PASS |
| **Dark** | `text.muted` `#A89E93` / `surface.elevated` `#24211E` | **6.08:1** | PASS |
| **Dark** | `text.onPrimary` `#141210` / `brand.primary` `#F5F2EE` | **16.75:1** | PASS |
| **Dark** | `text.onAccent` `#141210` / `brand.accent` `#F07167` | **6.46:1** | PASS |
| **Dark** | `brand.accentText` `#F4847B` / `surface.elevated` `#24211E` | **6.43:1** | PASS |
| **Dark** | `semantic.success` (`Live API`) `#6EE7B7` / `#14291F` | **10.08:1** | PASS |
| **Dark** | `semantic.warning` (`Demo Data` / `401`) `#FCD34D` / `#2E2312` | **10.67:1** | PASS |
| **Dark** | `semantic.error` (`Offline` / `403` / Alert) `#FCA5A5` / `#2E1616` | **8.90:1** | PASS |
| **Dark** | `semantic.info` (`Agent` / `Try as Agent`) `#93C5FD` / `#172536` | **8.60:1** | PASS |
| **Dark** | `Buyer` role badge `#F5F2EE` / `#282421` | **13.79:1** | PASS |

> **Lưu ý viền Input (`WCAG 1.4.11`):** `border.strong` (`#D3CFCA`) trên nền `#FFFFFF` chỉ đạt `1.55:1` (phù hợp làm đường viền trang trí nhẹ kiểu warm-editorial). Vì vậy **khi input được focus hoặc lỗi**, bắt buộc dùng viền dày/đậm `border-line-focus` (`#1A1816` / `#F5F2EE`) kèm `focus-visible:ring-2` (`shadow.focusRing`) hoặc viền `border-[var(--error)]` (`#991B1B` / `#FCA5A5`) + icon cảnh báo & text lỗi để nhận diện tức thì.

### 5.3 Accessibility & Keyboard Checklist
- **Modal Dialog (`LoginModal`):**
  - `role="dialog"`, `aria-modal="true"`, `aria-labelledby="auth-modal-title"`, `aria-describedby="auth-modal-desc"`.
  - Mở modal → focus tự động vào ô **Email** (`input[type="email"]`); khóa cuộn body (`overflow-hidden`).
  - **Focus trap:** `Tab` / `Shift+Tab` xoay vòng bên trong modal.
  - Phím **`Escape`** đóng modal (trừ khi `isSubmitting === true`) và **trả focus** về nút trigger (`Sign In`, `Sign In Again` hoặc `Switch to Agent Account`).
- **Form & Live Regions:**
  - `autocomplete="email"` và `autocomplete="current-password"`, `noValidate` trên `<form>` để hiển thị inline validation nhất quán thay vì tooltip trình duyệt.
  - Thông báo lỗi form/401/403/Offline dùng **`role="alert"`** (`aria-live="assertive"`).
  - Trạng thái `Connecting…`, `Live API`, `Demo Data` dùng **`aria-live="polite"`** (chỉ đọc khi trạng thái đổi, không spam).
- **Profile Menu:**
  - Trigger có `aria-haspopup="menu"`, `aria-expanded={open}`, `aria-controls="auth-profile-menu"`.
  - Menu items dùng `role="menuitem"`, đóng bằng `Escape` hoặc click outside.
- **Reduced Motion:** Tôn trọng `@media (prefers-reduced-motion: reduce)` — tắt `pf-panel-in`, `animate-spin` hoặc `animate-pulse` dot.
- **Touch Target:** Tất cả nút ở mobile `390px` tối thiểu `40px` (`h-10` / `h-11`), riêng icon password toggle `40×40px`.

---

## 6. Handoff Map cho `Đệ PM-BA` & `Đệ Dev`

### 6.1 Gợi ý Danh sách Component khi Triển khai (`src/`)
*(Không sửa code trong lượt UI spec này — liệt kê để Dev bám sát cấu trúc sẵn có)*

| File dự kiến | Loại | Trách nhiệm UI |
|---|---|---|
| `src/components/auth/AuthContext.tsx` | Mở rộng | Bổ sung `signIn(email, password)`, `signOut()`, `authError`, `sessionExpired`, `openLoginModal(reason?)`, `closeLoginModal()`, `userEmail` (giữ tương thích ngược `mode: "demo" \| "jwt"`). |
| `src/components/auth/AuthFormCard.tsx` | Mới | Form Email/Password warm-editorial + inline validation + Show/Hide password + 2 nút Sandbox (`Try as Buyer` / `Try as Agent`) + Error Alert area. |
| `src/components/auth/LoginModal.tsx` | Mới | Overlay `z-[72]` bọc `<AuthFormCard variant="modal" />` kèm focus trap, `Esc` dismiss, context `401` / `403`. |
| `src/components/auth/RoleGuard.tsx` | Cập nhật | Khi `mode === "jwt"`: chưa login → `<AuthFormCard variant="page" />`; sai role (`ROLE_BUYER` vào `/crm`) → **403 Access Restricted Card** với 2 nút `Switch to Agent Account` & `Back to Search`. |
| `src/components/auth/AuthMenu.tsx` | Mới | Header Auth Pill (`Sign In` hoặc Initials + Role + Profile Popover Menu) chỉ render khi `mode === "jwt"`. |
| `src/components/auth/ApiStatusBadge.tsx` | Mới | Badge gọn `Demo Data` / `Connecting…` / `Live API` / `API Offline`. Giữ nguyên `DemoModeBadge.tsx` cho Phase 1 `demo`. |
| `src/components/layout/ConnectionBanner.tsx` | Mới | Global normal-flow banner dưới Header cho **`401 Session Expired`** và **`Backend Offline`** kèm `Retry Connection` / `Use Demo Mode`. |
| `src/components/layout/AppHeader.tsx` | Cập nhật nhỏ | Giữ nguyên 100% nhánh `mode === "demo"`; nhánh `mode === "jwt"` gắn `ApiStatusBadge` + `AuthMenu`. |
| `src/components/layout/AppProviders.tsx` | Cập nhật nhỏ | Gọi `getHealth()` khởi tạo connection status (khi `DATA_SOURCE=api`), lưu `apiStatus`, render `<ConnectionBanner />` và `<LoginModal />`. |

### 6.2 Open Points Cần `Đệ PM-BA` Chốt Trước Khi Dev Nối API Thật
1. **Auth Endpoints Contract (`02-openapi.yaml`):** Đường dẫn chính xác (`POST /auth/login`, `POST /auth/logout`, `GET /auth/me`), tên field request/response (`accessToken`, `expiresIn`, `user.role`, `user.email`, `user.fullName`), và cơ chế lưu token (httpOnly cookie vs in-memory/sessionStorage).
2. **Sandbox Dev Accounts:** Xác nhận 2 tài khoản seed sandbox (Buyer & Agent) và cách truyền qua biến env công khai dev (`NEXT_PUBLIC_SANDBOX_BUYER_EMAIL`, v.v.) cùng cờ bật/tắt `NEXT_PUBLIC_ENABLE_SANDBOX_LOGIN` khi deploy production.
3. **Public Lead Badge khi Signed Out (`JWT`):** Khi `AUTH_MODE=jwt` và chưa login, `/dashboard/stats` bị khóa → **ẩn badge số lead** trên nav item `Agent CRM` (không hiển thị `0` giả).
4. **URL Demo Fallback:** Xác nhận mặc định nút `Use Demo Mode` trong banner `Backend Offline` trỏ về `https://propflow-ai.pages.dev` (có thể cấu hình qua `NEXT_PUBLIC_DEMO_URL`).
