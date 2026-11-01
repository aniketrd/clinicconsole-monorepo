import { useQueryClient, type QueryKey } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { AppState } from "react-native";

import { supabase } from "@/lib/supabase";

// Messages carry ids only, so each one just tells the screen to refetch. Rejoining
// and returning to the foreground refetch too, so a missed message can't linger.
export function useLiveUpdates(topic: string | null, queryKeys: QueryKey[]) {
  const queryClient = useQueryClient();
  const keys = useRef(queryKeys);

  useEffect(() => {
    keys.current = queryKeys;
  });

  useEffect(() => {
    if (!topic) return;

    const refresh = () => {
      for (const queryKey of keys.current) {
        queryClient.invalidateQueries({ queryKey });
      }
    };

    const channel = supabase
      .channel(topic, { config: { private: true } })
      .on("broadcast", { event: "*" }, refresh)
      .subscribe((status) => {
        if (status === "SUBSCRIBED") refresh();
      });

    const foreground = AppState.addEventListener("change", (state) => {
      if (state === "active") refresh();
    });

    return () => {
      foreground.remove();
      supabase.removeChannel(channel);
    };
  }, [queryClient, topic]);
}
