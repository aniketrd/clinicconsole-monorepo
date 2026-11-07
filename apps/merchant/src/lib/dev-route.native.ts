import Storage from "expo-sqlite/kv-store";

const KEY = "arogyasetu-dev-route";

// Expo Go ignores deep links, so simulator checks plant a route here (sqlite)
// and cold start. Development only, and used once.
export function takeDevRoute(): string | null {
  if (!__DEV__) return null;
  const route = Storage.getItemSync(KEY);
  if (route) Storage.removeItemSync(KEY);
  return route;
}
