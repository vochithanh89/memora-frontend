import { useSyncExternalStore } from 'react'

const subscribe = () => () => {}

/** `false` khi render trên server và lúc hydrate, `true` sau khi island đã chạy trên trình duyệt. */
export function useHydrated() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  )
}
