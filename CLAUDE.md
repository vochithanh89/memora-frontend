# memora-frontend

Frontend cho Memora — ứng dụng flashcard học từ vựng, có AI sinh nội dung và lịch ôn tập thích ứng.

Stack: Astro 7 (SSR, `output: 'server'`) · `@astrojs/cloudflare` trên Cloudflare Workers · React 19 islands · Tailwind CSS v4 · shadcn/ui (style `radix-nova`, icon `lucide-react`) · nanostores · Vitest · Playwright.

## Tài liệu

- [docs/architecture.md](docs/architecture.md) — quyết định kỹ thuật, cấu trúc thư mục.
- [docs/features.md](docs/features.md) — chức năng F0–F10 (phần frontend), tiêu chí hoàn thành, lịch theo tuần.
- [docs/deploy.md](docs/deploy.md) — CI/CD và phát hành.
- `docs/logo.png` — logo gốc, bản đang dùng nằm ở `public/logo.png`.
- Tài liệu Astro: https://docs.astro.build (routing, middleware, framework components, styling).

Endpoint API và schema nằm ở `docs/architecture.md` của repo `memora-api`.

## Lệnh

Workspace gốc gọi các script bên dưới theo đúng tên, nên không được đổi tên chúng.

| Lệnh                                              | Việc                                                                      |
| ------------------------------------------------- | ------------------------------------------------------------------------- |
| `npm run dev`                                     | `astro dev` ở cổng **4321**                                               |
| `npm run lint` / `npm run typecheck` / `npm test` | ESLint / `astro check` / Vitest                                           |
| `npm run build` / `npm run preview`               | `astro build` / build rồi chạy thử bằng `wrangler dev`                    |
| `npm run cf-typegen`                              | `wrangler types` — chạy lại sau khi sửa `wrangler.jsonc` hoặc `.dev.vars` |
| `npx shadcn@latest add <component>`               | Thêm component shadcn vào `src/components/ui/`                            |

Playwright (`npm run test:e2e`) sẽ được thêm ở F5.

Chạy local:

- Chép `.dev.vars.example` thành `.dev.vars`.
- Proxy `/api/*` gửi request tới `API_DEV_URL` (mặc định `http://localhost:8787`), nên cần chạy API song song bằng `npm run dev` ở workspace gốc.
- Trên production không có `API_DEV_URL`, nên `src/lib/server-api.ts` dùng Service Binding `API`.

Deploy:

- Môi trường wrangler được chọn **lúc build** qua `CLOUDFLARE_ENV=staging`, không dùng `wrangler deploy --env`.
- Adapter được cấu hình `session: false` và `imageService: 'passthrough'`, nên không có binding KV `SESSION` hay `IMAGES`. Nếu cần dùng hai tính năng này thì phải thêm binding tương ứng.

## Quy tắc code

- **Gọi API:**
  - Từ trình duyệt: `api()` trong `src/lib/api.ts`, luôn đi qua `/api/...`. Không gọi thẳng domain của API.
  - Từ server (frontmatter `.astro`, middleware): `callApi()` trong `src/lib/server-api.ts`.
  - `src/pages/api/[...path].ts` là proxy trong suốt: giữ nguyên status, header và `Set-Cookie`.
- **UI:**
  - Dùng component shadcn trong `src/components/ui/`, không tự viết lại button / input / dialog.
  - Được sửa file trong `ui/` nếu cần, vì đây là code của dự án.
  - Link dạng nút trong `.astro` dùng `buttonVariants()`.
  - Toast dùng `sonner` (`toast()`); `<Toaster>` đã có sẵn trong `BaseLayout`.
- **Layout:** `BaseLayout` (html / head) → `AppLayout` (sidebar, cho trang cần đăng nhập) / `AuthLayout` (trang login / register).
- **Token:**
  - Token nằm trong cookie `httpOnly` do API đặt. JS không đọc, không lưu token vào `localStorage`.
  - Gặp 401 thì `lib/api.ts` refresh token rồi thử lại **1 lần**.
- **Phân quyền route:** do `src/middleware.ts` xử lý (`Astro.locals.user`).
- **Mặc định dùng `.astro` render SSR.** Chỉ dùng React island (`src/islands/`) khi thật sự cần tương tác. Ưu tiên `client:visible` / `client:idle` hơn `client:load`.
- **State:** state dùng chung giữa các island để trong `src/stores/` (nanostores). Không dùng Redux hay React Context xuyên island.
- **Routing:** theo file trong `src/pages/`. Search và phân trang lưu trên query string để SSR được.
- **Style:**
  - Màu lấy từ CSS variables trong `src/styles/global.css` (`bg-primary`, `text-muted-foreground`…). Không hard-code mã màu.
  - `--primary` là màu xanh của logo; `highlight` là màu vàng ngôi sao, dùng cho streak / điểm nhấn.
- **Màn học:**
  - Đo `responseMs` từ lúc lật thẻ đến lúc bấm nút.
  - Gửi kèm `clientReviewId`.
  - Khóa nút trong lúc đang gửi.

## Git

- Commit theo Conventional Commits (`feat(study): …`).
- Branch đặt tên `feat/F<số>-<mô-tả>`.
- Không commit `.dev.vars`, `.env*`, `.wrangler/`, `dist/`. Commit `worker-configuration.d.ts`.
- CI/CD:
  - PR chạy check.
  - Merge vào `main` deploy staging.
  - Tag `v*` deploy production. Chi tiết xem [docs/deploy.md](docs/deploy.md).
