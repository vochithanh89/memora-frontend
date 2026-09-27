# Deploy memora-frontend

Chỉ có một môi trường là **production**, không có staging.

Pipeline: [.github/workflows/ci-cd.yml](../.github/workflows/ci-cd.yml)

| Sự kiện         | Việc                                            |
| --------------- | ----------------------------------------------- |
| Pull request    | lint, `astro check`, test, build                |
| Push vào `main` | check → build → deploy Worker `memora-frontend` |

Deploy bằng tay: `npm run build && npx wrangler deploy`.

## Thiết lập một lần

1. **Deploy `memora-api` trước.** Frontend gọi API qua Service Binding `API` tới Worker `api` (https://api.memora-2ba.workers.dev), nên Worker API phải tồn tại trước.
2. **Repository secrets trên GitHub** (Settings → Secrets and variables → Actions): `CLOUDFLARE_API_TOKEN` và `CLOUDFLARE_ACCOUNT_ID`. Có thể dùng chung token với repo API (template **Edit Cloudflare Workers**). Không dùng Environments.
3. **Biến runtime:** hiện frontend không cần secret nào. Nếu sau này cần thì đặt trên Cloudflare Dashboard (Worker → Settings → Variables and Secrets), không đặt trên GitHub; `"keep_vars": true` trong `wrangler.jsonc` giữ chúng khi deploy.
4. **Cập nhật API:** URL của frontend sau khi deploy chính là `APP_URL` cần đặt cho Worker `api` và là origin của redirect URI Google (xem `docs/deploy.md` của repo API).

## Phát hành

Merge / push vào `main` là lên production. Nếu thay đổi cả API lẫn frontend, push repo API trước.
