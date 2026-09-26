# Deploy memora-frontend

Pipeline: [.github/workflows/ci-cd.yml](../.github/workflows/ci-cd.yml)

| Sự kiện                     | Việc                                                                          |
| --------------------------- | ----------------------------------------------------------------------------- |
| Pull request                | lint, `astro check`, test, build                                              |
| Push vào `main`             | check → build với `CLOUDFLARE_ENV=staging` → deploy `memora-frontend-staging` |
| Push tag `v*` (vd `v0.1.0`) | check → build production → deploy `memora-frontend`                           |

Cloudflare Vite plugin chọn môi trường wrangler **lúc build** qua biến `CLOUDFLARE_ENV`. Vì vậy, muốn deploy staging bằng tay thì chạy:

```bash
CLOUDFLARE_ENV=staging npm run build && npx wrangler deploy
```

Không dùng `wrangler deploy --env staging`.

## Thiết lập một lần

1. **Deploy `memora-api` trước.** Frontend gọi API qua Service Binding `API`, trỏ tới `memora-api-staging` hoặc `memora-api`, nên Worker API phải tồn tại trước.
2. **Repository secrets trên GitHub** (Settings → Secrets and variables → Actions): `CLOUDFLARE_API_TOKEN` và `CLOUDFLARE_ACCOUNT_ID`. Có thể dùng chung token với repo API (template **Edit Cloudflare Workers**).
3. **Environments trên GitHub:** tạo `staging` và `production`. Hiện chưa cần secret riêng; có thể bật **Required reviewers** cho `production`.

## Phát hành production

```bash
git tag v0.1.0 && git push origin v0.1.0
```

Hãy tag repo API trước, sau đó mới tag repo frontend.
