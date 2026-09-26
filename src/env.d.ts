declare namespace App {
  interface Locals {
    /** User đang đăng nhập, do `src/middleware.ts` gán. `null` nếu chưa đăng nhập. */
    user: import('./lib/types').User | null
  }
}
