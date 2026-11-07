import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

// False while web renders on the server and during hydration, true after.
// Native has no server step, so it is true from the first render. Use it for
// output that depends on the device (saved language, tokens, screen size).
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
