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
  vite: {
    plugins: [tailwindcss()],
  },
})
