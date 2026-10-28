# memora-frontend

Frontend cho Memora — ứng dụng flashcard học từ vựng, có AI sinh nội dung và lịch ôn tập thích ứng.

Stack: Astro 7 (SSR, `output: 'server'`) · `@astrojs/cloudflare` trên Cloudflare Workers · React 19 islands · Tailwind CSS v4 · shadcn/ui (style `radix-nova`, icon `lucide-react`) · nanostores · Vitest · Playwright.

## Tài liệu

- [docs/architecture.md](docs/architecture.md) — quyết định kỹ thuật, cấu trúc thư mục.
- [docs/features.md](docs/features.md) — chức năng F0–F18 (phần frontend), tiêu chí hoàn thành, lịch theo tuần.
- [docs/deploy.md](docs/deploy.md) — CI/CD và phát hành.
- `docs/logo.png` — logo gốc, bản đang dùng nằm ở `public/logo.png`.
- Tài liệu Astro: https://docs.astro.build (routing, middleware, framework components, styling).

Endpoint API và schema nằm ở `docs/architecture.md` của repo `memora-api`.

Làm xong một chức năng (code, test, cập nhật tài liệu) thì thêm ✅ vào tiêu đề mục đó trong `docs/features.md` của **cả hai** repo.

## Lệnh

Workspace gốc gọi các script bên dưới theo đúng tên, nên không được đổi tên chúng.

| Lệnh                                              | Việc                                                                      |
| ------------------------------------------------- | ------------------------------------------------------------------------- |
| `npm run dev`                                     | `astro dev` ở cổng **4321**                                               |
| `npm run lint` / `npm run typecheck` / `npm test` | ESLint / `astro check` / Vitest                                           |
| `npm run build` / `npm run preview`               | `astro build` / build rồi chạy thử bằng `wrangler dev`                    |
| `npm run cf-typegen`                              | `wrangler types` — chạy lại sau khi sửa `wrangler.jsonc` hoặc `.dev.vars` |
| `npx shadcn@latest add <component>`               | Thêm component shadcn vào `src/components/ui/`                            |

**E2E (`npm run test:e2e`, Playwright, thư mục `e2e/`):**

- Chỉ chạy trên máy dev, không chạy trong CI vì cần cả repo API:
  1. `npm run db:seed` (tạo tài khoản demo `demo@memora.local` / `demo1234` và thư viện bộ từ mẫu).
  2. `npm run dev` ở workspace gốc.
  3. `npm run test:e2e`.
- Dùng Edge cài sẵn (`channel: 'msedge'`, đổi bằng `E2E_BROWSER_CHANNEL`).
- Helper chung nằm ở `e2e/helpers.ts` (`login`, `open`, `hydrated`). Sau mỗi lần chuyển trang phải gọi `open()` / `hydrated()` để chờ island hydrate xong. Điền form trước lúc đó thì React hydrate sẽ ghi đè giá trị vừa điền.
- Khi bấm link (ClientRouter), URL đổi bất đồng bộ: `await expect(page).toHaveURL(...)` trước khi đọc `page.url()`.
- Test tự tạo và xóa deck riêng, học bằng `?mode=all` để không phụ thuộc giới hạn từ mới mỗi ngày.
- Ảnh chụp màn hình nằm trong `test-results/screens/` (đã gitignore).

Chạy local:

- Chép `.dev.vars.example` thành `.dev.vars`.
- Proxy `/api/*` gửi request tới `API_DEV_URL` (mặc định `http://localhost:8787`), nên cần chạy API song song bằng `npm run dev` ở workspace gốc.
- Trên production không có `API_DEV_URL`, nên `src/lib/server-api.ts` dùng Service Binding `API`.

Deploy:

- Chỉ có production, không có staging. Push vào `main` là deploy; Service Binding `API` trỏ tới Worker `api`.
- Biến runtime (nếu có) đặt trên Cloudflare Dashboard, `keep_vars: true` giữ chúng khi deploy. Secrets của CI để ở mức repository trên GitHub.
- Adapter được cấu hình `session: false` và `imageService: 'passthrough'`, nên không có binding KV `SESSION` hay `IMAGES`. Nếu cần dùng hai tính năng này thì phải thêm binding tương ứng.

## Quy tắc code

- **Gọi API:**
  - Từ trình duyệt: `api()` trong `src/lib/api.ts`, luôn đi qua `/api/...`. Không gọi thẳng domain của API.
  - Từ server (frontmatter `.astro`, middleware): `callApi()` trong `src/lib/server-api.ts`.
  - Trang `.astro` lấy dữ liệu bằng `serverApi<T>(Astro, path)` (`src/lib/server-fetch.ts`):
    - Hàm này dùng `Astro.locals.apiCookie`, tức cookie đã được middleware cập nhật nếu vừa refresh token. Không đọc thẳng header Cookie của request.
    - API trả 404 thì hàm ném `NotFoundError`; trang bắt lỗi rồi `return Astro.rewrite('/404')`.
  - `src/pages/api/[...path].ts` là proxy trong suốt: giữ nguyên status, header và `Set-Cookie`.
- **UI:**
  - Dùng component shadcn trong `src/components/ui/`, không tự viết lại button / input / dialog.
  - Giữ nguyên kích thước theo preset (radix-nova); tùy biến bằng `className` ở chỗ dùng thay vì sửa file trong `ui/`.
  - **Kích thước:** cỡ chữ gốc là 16px trên desktop (`html { font-size: 100% }` trong `global.css`, mặc định trình duyệt) và 14px trên mobile dưới `md` (`87.5%`); mọi kích thước rem đổi theo. Muốn to / nhỏ toàn bộ UI thì chỉnh hai con số này. Trên mobile, chữ trong `input` / `textarea` / `select` được giữ 16px để iOS Safari không tự phóng to khi focus.
  - Link dạng nút trong `.astro` dùng `buttonVariants()`.
  - Ô chọn dùng `SelectField` (`src/components/form/select-field.tsx`, bọc Select của shadcn), không dùng `<select>` / `NativeSelect`. Gắn với `useForm` bằng `field={form.field('…')}`; lựa chọn rỗng khai báo qua `emptyLabel` (Radix không cho item có value `""`). Danh sách dài cần tìm kiếm thì dùng combobox Popover + Command như `TimezoneCombobox`.
  - Component shadcn nhiều phần dùng context (Avatar, Tooltip…) không ghép được trong `.astro`, vì mỗi component React render riêng. Dùng chúng bên trong island, hoặc viết HTML thường.
  - Nút phát âm trong trang SSR: `SpeakButton.astro`, không cần island. Mọi chỗ phát âm đều gọi `speak()` (`src/lib/tts.ts`): hàm này tự đọc giọng và tốc độ người dùng đã chọn (localStorage, theo thiết bị). Giọng chọn khác vùng với bộ từ (`en-GB` / `en-US`) thì bộ từ được ưu tiên. Loại từ chọn từ `PARTS_OF_SPEECH` (`src/lib/part-of-speech.ts`).
  - Toast dùng `sonner` (`toast()`); `<Toaster>` đã có sẵn trong `BaseLayout`. Lỗi API báo bằng toast thì gọi `notifyError(err)` (`src/lib/errors.ts`), không gọi `toast.error(errorMessage(err))`: lỗi 402 Premium sẽ có thêm nút "Xem gói Premium".
  - `SelectField` dùng làm bộ lọc (không có `<label>`) thì truyền `aria-label`.
- **Layout:**
  - `BaseLayout` (html / head) → `AppLayout` (cho trang cần đăng nhập) / `AuthLayout`.
  - `AppLayout`: desktop (từ `md`) có sidebar bên trái; mobile có thanh trên chỉ có logo và thanh tab cố định dưới đáy (5 mục, nhãn ngắn `short`). `main` có `pb-24` để nội dung không bị thanh tab che. Thêm mục menu thì sửa mảng `nav`, cả hai chỗ cùng dùng.
  - Dev toolbar của Astro bị tắt (`devToolbar` trong `astro.config.mjs`) vì che thanh tab mobile.
  - `AppLayout` nhận các props:
    - `title`, `description`
    - `back` (link quay lại)
    - `hideTitle`
    - slot `actions` (nút bên phải tiêu đề)
  - Badge số thẻ đến hạn trên menu: middleware gọi API sớm (`Astro.locals.dueCount`, là một Promise) để chạy song song với dữ liệu của trang; `AppLayout` chỉ `await`. Dữ liệu riêng của trang nên lấy song song bằng `Promise.all`.
  - Trạng thái học của từ (chưa học / chưa nhớ / đã nhớ): nhãn và màu lấy từ `STATUS_META` (`src/lib/status.ts`), dùng chung cho badge, thanh tiến độ và chú thích.
  - Trình độ CEFR: tên hiển thị và màu badge lấy từ `LEVEL_NAMES` / `LEVEL_BADGE` (`src/lib/levels.ts`), dùng ở Hồ sơ và Thư viện.
  - `AuthLayout` chia hai cột: panel thương hiệu (chỉ hiện từ `lg`) và cột form.
  - Form auth không bọc Card: dùng `AuthHeader` (tiêu đề) hoặc `AuthStatus` (màn trạng thái có icon) trong `src/components/form/auth-parts.tsx`.
- **Token:**
  - Token nằm trong cookie `httpOnly` do API đặt. JS không đọc, không lưu token vào `localStorage`.
  - Gặp 401 thì `lib/api.ts` refresh token rồi thử lại **1 lần**.
- **Phiên đăng nhập (SSR):**
  - `src/middleware.ts` gọi `resolveSession()` (`src/lib/session.ts`) rồi gán `Astro.locals.user`.
  - Access token hết hạn thì server tự refresh và chuyển `Set-Cookie` mới về trình duyệt.
  - Trang public khai báo trong `PUBLIC_PATHS`; mọi trang khác chưa đăng nhập sẽ bị redirect `/login?next=…` và có `Cache-Control: no-store`.
  - Tham số `next` luôn đi qua `safeNextPath()` để chống open redirect.
  - Sau khi login / logout dùng `window.location.assign/replace` (điều hướng thật), không điều hướng phía client.
- **Khảo sát ban đầu:** `user.needsOnboarding` thì middleware chuyển mọi trang cần đăng nhập về `/onboarding?next=…`, trừ chính trang đó và `/placement-test`. Tài khoản demo đã làm sẵn (db:seed). Mã mục tiêu / chủ đề / nhóm tuổi và nhãn tiếng Việt ở `src/lib/onboarding.ts`, phải khớp `src/lib/schemas.ts` của API. Bài kiểm tra trình độ (`PlacementTest`, F14) được nhúng trong khảo sát để không mất câu trả lời; trang `/placement-test` dùng cho lúc làm lại từ Hồ sơ.
- **Luồng auth qua email và Google:**
  - Đăng ký xong **chưa đăng nhập**: `RegisterForm` chuyển sang màn "Kiểm tra hộp thư".
  - `/verify-email?token=` gọi API bằng POST sau khi hydrate (không xác thực ngay khi GET trang), để trình quét link của hộp thư không dùng mất token.
  - `/forgot-password` và `/reset-password?token=` luôn public. Đặt lại mật khẩu xong thì chuyển về `/login?reset=1`.
  - Đăng nhập Google là link thật tới `/api/v1/auth/google/start?next=…&tz=…` (`GoogleButton`). API redirect về `/login?error=<code>`; trang login hiển thị lỗi qua `messageForCode()`.
  - `callApi()` luôn dùng `redirect: 'manual'`, để 302 + `Set-Cookie` từ API tới được trình duyệt.
  - `user.hasPassword = false` (tài khoản Google): trang Hồ sơ hiện form "Đặt mật khẩu", không cần mật khẩu cũ.
- **Form:**
  - Dùng `useForm(schema, initial)` (`src/lib/use-form.ts`) cùng các component trong `src/components/form/form-parts.tsx`:
    - `TextField` (prop `labelAside`, `trailing`)
    - `PasswordField` (có nút ẩn / hiện — luôn dùng cho ô mật khẩu)
    - `FormAlert` / `FormNotice`, `SubmitButton`
  - Schema tiếng Việt nằm ở `src/lib/validation.ts`, giữ cùng quy tắc với API.
  - Lỗi API được hiển thị theo `code` qua `errorMessage()` (`src/lib/errors.ts`).
  - Form luôn có `method="post"`; `SubmitButton` khóa cho tới khi hydrate để không submit form HTML thật.
- **CSRF:** Astro `checkOrigin` chặn POST khác origin (kể cả POST tới proxy `/api/*`). Test bằng curl thì phải gửi header `Origin`.
- **Mặc định dùng `.astro` render SSR.** Chỉ dùng React island (`src/islands/`) khi thật sự cần tương tác. Ưu tiên `client:visible` / `client:idle` hơn `client:load`.
- **State:** state dùng chung giữa các island để trong `src/stores/` (nanostores). Không dùng Redux hay React Context xuyên island.
- **Routing:** theo file trong `src/pages/`. Search và phân trang lưu trên query string để SSR được.
- **Chuyển trang kiểu SPA:** `<ClientRouter />` trong `BaseLayout`, kèm `prefetch` (tải sẵn khi rê chuột).
  - Bấm link thì tải HTML trang mới rồi thay DOM, không reload. Server vẫn render từng trang, middleware vẫn chạy.
  - Link phải là điều hướng thật (tới `/api/...`, vd `GoogleButton`) cần có `data-astro-reload`.
  - Link không được tải sẵn (gọi là có tác dụng phụ) cần có `data-astro-prefetch="false"`.
  - Island bị gỡ và hydrate lại sau mỗi lần chuyển trang, nên listener toàn cục (vd `keydown`) phải dọn trong cleanup của `useEffect`.
  - Phần tử cần giữ qua các trang dùng `transition:persist` (vd `<Toaster>`). Sidebar dùng `transition:animate="none"` để đứng yên.
  - CSS mà thư viện chèn vào `<head>` lúc chạy sẽ mất khi đổi trang (ClientRouter thay `<head>`). `BaseLayout` chép lại `<style>` của sonner ở sự kiện `astro:before-swap`; thư viện khác gặp lỗi tương tự thì xử lý cùng chỗ đó.
  - Cần cập nhật phần SSR sau khi island đổi dữ liệu thì gọi `navigate(location.pathname + location.search, { history: 'replace' })`.
  - `NavigationProgress` (trong `BaseLayout`) hiện thanh tiến trình ở mép trên và con trỏ `progress` khi chuyển trang mất hơn 120ms (sự kiện `astro:before-preparation` → `astro:after-swap`).
- **Style:**
  - Màu lấy từ CSS variables trong `src/styles/global.css` (`bg-primary`, `text-muted-foreground`…). Không hard-code mã màu.
  - `--primary` là màu xanh của logo; `highlight` là màu vàng ngôi sao (điểm nhấn); `warning` là màu cam (ngọn lửa streak, nhãn C1). Chữ / icon trên nền nhạt dùng đúng màu đó (`bg-warning/15 text-warning`), không dùng `text-foreground`.
  - Toast luôn `theme="light"` (app chưa có chế độ tối).
- **AI (F6):** gọi `/v1/ai/autofill` (nút "Điền bằng AI" trong `CardFormDialog`) và `/v1/ai/text-to-deck` (`TextToDeck`). AI chỉ điền / gợi ý, người dùng xem lại rồi mới lưu. Hiện số lượt còn lại từ `quota` trong phản hồi.
- **Trắc nghiệm (F11):** `QuizSession` gửi mỗi câu qua `POST /reviews` với `source: 'quiz'`; `responseMs` đo từ lúc hiện câu hỏi.
- **Premium (F16):**
  - Tính năng Premium (AI, trắc nghiệm, thêm bộ thư viện, biểu đồ) kiểm tra ở SSR bằng `hasPremiumAccess(user)`: không đủ quyền thì render `PremiumGate.astro` thay cho nội dung. Gói hiện tại dùng `planState()` và các hàm định dạng trong `src/lib/plan.ts`.
  - Giá, số ngày, thời gian dùng thử, giới hạn bộ từ, quota AI là cấu hình do admin chỉnh (F18): ở server đọc bằng `getPublicSettings()` (`src/lib/settings.ts`, cache 60 giây), **không viết cứng** con số trong giao diện hay thông báo lỗi. Hiển thị giá dùng `priceLabel(settings)`.
  - API vẫn là nơi quyết định (402 `premium_required` / `free_deck_limit`), vì dùng thử có thể hết giữa chừng; phía client chỉ cần `notifyError()`.
  - Dùng thử: `TrialBanner` trong `AppLayout` gửi heartbeat 30 giây / lần khi tab đang hiện. Không thêm chỗ tính giờ khác.
  - Thanh toán là điều hướng thật sang VNPay (`window.location.assign`), quay về `/billing/return`. Trang đó cập nhật `Astro.locals.user` sau khi API xác nhận đơn.
- **Độ khó của từ (F17):** nhãn trình độ + độ khó dùng `DifficultyBadge`; thẻ chưa được AI chấm (`difficulty = null`) thì không hiện gì.
- **Quản trị (F18):**
  - Trang trong `src/pages/admin/` dùng `AdminLayout` (không dùng `AppLayout`). Middleware đã chặn người không phải admin (404); không kiểm tra quyền lại trong trang, nhưng mọi dữ liệu đều lấy qua API `/v1/admin/*` (API mới là nơi quyết định).
  - Kiểu dữ liệu ở `src/lib/admin-types.ts`; nhãn / màu (gói, trạng thái giao dịch, tên thao tác trong nhật ký) và `hrefWith()` ở `src/lib/admin.ts`. Thêm thao tác admin mới thì thêm nhãn vào `AUDIT_ACTIONS`.
  - Trang quản trị chủ yếu SSR; lọc / phân trang trên query string. Thao tác ghi dữ liệu đặt trong island (`AdminUserActions`), xong thì `navigate(location.pathname, { history: 'replace' })`.
  - Biểu đồ một chuỗi theo ngày dùng `components/admin/BarChart.astro`, ô số liệu dùng `StatTile.astro`, phân trang dùng `Pagination.astro`. Mỗi chỉ số một biểu đồ, không gộp hai trục.
  - Thao tác "bấm → xác nhận → gọi API → tải lại" dùng island `AdminConfirmAction`. Thêm / sửa thẻ (cả thẻ thư viện) dùng lại `CardFormDialog` với prop `saveCard`.
  - Thêm trang quản trị thì thêm mục vào `groups` trong `AdminLayout` (sidebar và menu mobile dùng chung).
  - Đăng nhập admin khi dev / E2E: `ct03dev@gmail.com` hoặc `ctchannel89@gmail.com` / `admin1234` (db:seed); trong E2E dùng `login(page, ADMIN)`.
- **Biểu đồ (F9):** `ProgressCharts` vẽ bằng SVG thuần theo skill dataviz (cột ≤ 24px bo 4px ở đầu, khe 2px, đường 2px, lưới 1px nét liền, tooltip + bảng số liệu). Đổi màu biểu đồ thì chạy lại script kiểm tra màu của skill. Khả năng nhớ hiển thị bằng `RecallMeter`.
- **Cảm ứng:** gợi ý phím tắt (`Kbd`, "bấm Space"…) chỉ hiện với `pointer-fine:`; màn hình cảm ứng dùng `pointer-coarse:` để hiện lời hướng dẫn chạm / vuốt.
- **Màn học:**
  - Vuốt thẻ (chỉ pointer touch / pen, sau khi lật): phải = đã nhớ, trái = chưa nhớ, ngưỡng 90px. Click trong 400ms sau cú vuốt bị bỏ qua.
  - Đo `responseMs` **từ lúc thẻ hiện ra đến lúc lật**, tức thời gian nhớ lại nghĩa. API dùng giá trị này để chấm điểm SM-2 (< 3s → 5, < 8s → 4) và làm feature cho mô hình HLR.
  - Gửi kèm `clientReviewId`.
  - Khóa nút trong lúc đang gửi.

## Git

- Commit theo Conventional Commits (`feat(study): …`).
- Branch đặt tên `feat/F<số>-<mô-tả>`.
- Không commit `.dev.vars`, `.env*`, `.wrangler/`, `dist/`. Commit `worker-configuration.d.ts`.
- CI/CD:
  - PR chạy check.
  - Push vào `main` deploy thẳng production (không có staging). Chi tiết xem [docs/deploy.md](docs/deploy.md).
