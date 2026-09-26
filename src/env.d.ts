declare namespace App {
  interface Locals {
    /** User đang đăng nhập, do `src/middleware.ts` gán. `null` nếu chưa đăng nhập. */
    user: import('./lib/types').User | null
    /** Header Cookie dùng khi SSR gọi API (đã áp cookie mới nếu middleware vừa refresh token). */
    apiCookie: string
  }
}
