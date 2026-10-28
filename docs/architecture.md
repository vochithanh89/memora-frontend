# Memora Frontend — Kiến trúc

Stack: **Astro** (SSR, `output: 'server'`) + adapter **@astrojs/cloudflare**, deploy **Cloudflare Workers**. Phần tương tác dùng **React islands**, style bằng **Tailwind CSS v4** + **shadcn/ui**, state chia sẻ giữa các island bằng **nanostores**.

Lộ trình chức năng: [features.md](features.md). Endpoint API: xem `docs/architecture.md` trong repo `memora-api`.

---

## 1. Quyết định kỹ thuật

| Vấn đề           | Chọn                                                                                                                          | Lý do                                                                                                                         |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Routing          | File-based routing của Astro (`src/pages`)                                                                                    | Thay cho React Router.                                                                                                        |
| Chuyển trang     | `<ClientRouter />` (View Transitions) + `prefetch` khi rê chuột                                                               | Chuyển trang không reload, sidebar đứng yên; server vẫn render từng trang nên phân quyền và dữ liệu không đổi cách làm.       |
| Tương tác        | React island (`client:load` / `client:visible`) chỉ ở chỗ cần: màn học, bảng thẻ, form AI, biểu đồ                            | Trang danh sách / hồ sơ render SSR, ít JS.                                                                                    |
| State            | nanostores (`@nanostores/react`)                                                                                              | Cách Astro khuyến nghị để chia sẻ state giữa island; Redux Toolkit là thừa.                                                   |
| Gọi API          | `fetch` wrapper trong `src/lib/api.ts` (thay Axios)                                                                           | Chạy được cả server (SSR) lẫn browser.                                                                                        |
| Kết nối API      | Route `src/pages/api/[...path].ts` proxy sang API worker qua **Service Binding**                                              | Cùng origin → cookie `httpOnly` hoạt động, không cần CORS, không lộ token ra JS. Dev local proxy tới `http://localhost:8787`. |
| Phiên đăng nhập  | Cookie `httpOnly` do API đặt; `src/middleware.ts` gọi `/v1/me`, gán `Astro.locals.user`, redirect `/login` nếu chưa đăng nhập | "Lưu token & auto refresh": wrapper gặp 401 → gọi `/auth/refresh` 1 lần rồi retry.                                            |
| Type API         | Sinh từ OpenAPI của API bằng `openapi-typescript` (nếu API dùng `@hono/zod-openapi`)                                          | Hai repo tách riêng.                                                                                                          |
| Form             | React + zod (dùng lại schema dạng giống API)                                                                                  | Validate client trước khi gửi.                                                                                                |
| Hiệu ứng lật thẻ | CSS 3D (`perspective`, `rotateY`, `backface-visibility`)                                                                      | Không cần thư viện animation.                                                                                                 |
| Phát âm          | Web Speech API (`speechSynthesis`)                                                                                            | Miễn phí, không cần backend.                                                                                                  |
| Biểu đồ          | Chart.js (`react-chartjs-2`) hoặc Recharts, load `client:visible`                                                             |                                                                                                                               |

## 2. Cấu trúc thư mục

```
memora-frontend/
├─ src/
│  ├─ middleware.ts          # auth guard, Astro.locals.user
│  ├─ layouts/               # AppLayout.astro (sidebar + header), AuthLayout.astro
│  ├─ pages/
│  │  ├─ index.astro         # landing / redirect
│  │  ├─ login.astro, register.astro
│  │  ├─ profile.astro
│  │  ├─ decks/index.astro           # grid + search
│  │  ├─ decks/new.astro
│  │  ├─ decks/from-text.astro       # AI tạo deck từ văn bản
│  │  ├─ decks/[id]/index.astro      # chi tiết + bảng thẻ
│  │  ├─ decks/[id]/edit.astro
│  │  ├─ decks/[id]/import.astro
│  │  ├─ decks/[id]/study.astro
│  │  ├─ decks/[id]/quiz.astro       # F11 trắc nghiệm
│  │  ├─ review.astro                # Review today
│  │  ├─ dashboard.astro
│  │  ├─ library/index.astro, library/[id].astro   # F12, lọc ?level&age (F15)
│  │  ├─ onboarding.astro            # F13 khảo sát (nhúng bài kiểm tra trình độ)
│  │  ├─ placement-test.astro        # F14 kiểm tra trình độ
│  │  ├─ pricing.astro               # F16 gói Premium, nút thanh toán VNPay
│  │  ├─ admin/                      # F18 quản trị (AdminLayout): index, users/, revenue, library/, words, ai-cache, settings, ai-logs, system, audit
│  │  ├─ billing/return.astro        # F16 VNPay đưa người dùng quay về
│  │  └─ api/[...path].ts            # proxy → API worker
│  ├─ components/            # component .astro tĩnh; components/ui/ = shadcn (React)
│  ├─ islands/               # React: LoginForm, DeckForm, CardTable, CardImport,
│  │                         #        AiAutofill, TextToDeck, FlashcardSession, QuizSession, ProgressCharts,
│  │                         #        PlacementTest, TrialBanner, CheckoutButton
│  ├─ stores/                # nanostores: session, dueCount, studySession
│  ├─ lib/                   # api.ts, tts.ts, errors.ts (notifyError), plan.ts (gói Premium), settings.ts (cấu hình công khai), admin*.ts, onboarding.ts
│  └─ styles/global.css      # Tailwind + design tokens từ Figma
├─ astro.config.mjs
└─ wrangler.jsonc            # services: [{ binding: "API", service: "memora-api" }]
```
