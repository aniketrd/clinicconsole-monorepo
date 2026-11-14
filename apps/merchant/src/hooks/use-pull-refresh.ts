import { useCallback, useState } from "react";

// Pull to refresh that spins only when the person pulled. Tying `refreshing` to a
// query's background refetch (a new search, a live update) made iOS show the spinner
// and push the list down each time (plan 17).
export function usePullRefresh(refresh: () => Promise<unknown>) {
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = useCallback(() => {
    setRefreshing(true);
    void refresh().finally(() => setRefreshing(false));
  }, [refresh]);
  return { refreshing, onRefresh };
}
