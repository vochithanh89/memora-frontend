declare namespace App {
  interface Locals {
    /** User đang đăng nhập, do `src/middleware.ts` gán. `null` nếu chưa đăng nhập. */
    user: import('./lib/types').User | null
    /** Header Cookie dùng khi SSR gọi API (đã áp cookie mới nếu middleware vừa refresh token). */
    apiCookie: string
    /** Số thẻ đến hạn cho badge trên menu; middleware bắt đầu gọi sớm để chạy song song với trang. */
    dueCount: Promise<number>
  }
}
