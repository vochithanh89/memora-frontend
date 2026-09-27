// @ts-check
import cloudflare from '@astrojs/cloudflare'
import react from '@astrojs/react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'astro/config'

// https://astro.build/config
export default defineConfig({
  // Phần lớn trang cần đăng nhập nên mặc định render SSR; trang tĩnh thì `export const prerender = true`.
  output: 'server',
  // Không dùng Astro sessions và Cloudflare Images → không cần binding SESSION (KV) và IMAGES.
  session: false,
  adapter: cloudflare({ imageService: 'passthrough' }),
  integrations: [react()],
  server: { port: 4321 },
  // Tải sẵn trang khi rê chuột / chạm vào link để chuyển trang gần như tức thì.
  // Link không được tải sẵn (vd link gây tác dụng phụ) thì thêm `data-astro-prefetch="false"`.
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  // Dev toolbar nằm giữa đáy màn hình, che thanh tab mobile của AppLayout (và E2E bấm nhầm vào nó).
  devToolbar: { enabled: false },
  vite: {
    plugins: [tailwindcss()],
  },
})
