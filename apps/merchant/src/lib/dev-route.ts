import { savedStorage } from "@/lib/saved-storage";

const KEY = "clinicconsole-dev-route";

// Expo Go ignores deep links, so simulator checks plant a route under this key
// and cold start. Development only, and used once. Read asynchronously: a
// synchronous read at start-up blocks the stores' own loading.
export async function takeDevRoute(): Promise<string | null> {
  if (!__DEV__) return null;
  const route = await savedStorage.getItem(KEY);
  if (route) await savedStorage.removeItem(KEY);
  return route;
}
