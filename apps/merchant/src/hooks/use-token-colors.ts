import { useCSSVariable } from "uniwind";

import { useHydrated } from "@/hooks/use-hydrated";

// Web renders on the server first, where tokens can't be read, and hydration
// keeps those attributes. Returning undefined until hydrated lets the real
// colors apply as an update. Native has no server step.
export function useTokenColors(names: string[]): (string | undefined)[] {
  const values = useCSSVariable(names);
  const hydrated = useHydrated();

  return names.map((_, index) => {
    const value = values[index];
    return hydrated && typeof value === "string" ? value : undefined;
  });
}
