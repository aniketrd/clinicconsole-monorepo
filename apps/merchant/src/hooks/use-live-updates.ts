import { useQueryClient, type QueryKey } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { AppState } from "react-native";

import { supabase } from "@/lib/supabase";
import { keysForTopic } from "@/lib/data-keys";

// Reference counting map: topic -> { count, channel }
const liveUpdateChannels = new Map<
  string,
  { count: number; channel: ReturnType<typeof supabase.channel> }
>();

// Messages carry ids only, so each one just tells the screen to refetch. Rejoining
// and returning to the foreground refetch too, so a missed message can't linger.
// Keys are derived from the topic using keysForTopic.
export function useLiveUpdates(topic: string | null) {
  const queryClient = useQueryClient();
  const keys = useRef<QueryKey[]>([]);

  useEffect(() => {
    if (!topic) {
      keys.current = [];
      return;
    }
    keys.current = keysForTopic(topic);
  }, [topic]);

  useEffect(() => {
    if (!topic) return;

    const refresh = () => {
      for (const queryKey of keys.current) {
        queryClient.invalidateQueries({ queryKey });
      }
    };

    // Get or create channel with reference counting
    const existing = liveUpdateChannels.get(topic);
    let channel: ReturnType<typeof supabase.channel>;

    if (existing) {
      existing.count += 1;
      channel = existing.channel;
    } else {
      channel = supabase
        .channel(topic, { config: { private: true, broadcast: { self: false }, presence: { enabled: false } } })
        .on("broadcast", { event: "*" }, refresh)
        .subscribe((status) => {
          if (status === "SUBSCRIBED") refresh();
        });
      liveUpdateChannels.set(topic, { count: 1, channel });
    }

    const foreground = AppState.addEventListener("change", (state) => {
      if (state === "active") refresh();
    });

    return () => {
      foreground.remove();

      // Decrement reference count, only remove channel when 0
      const current = liveUpdateChannels.get(topic);
      if (current) {
        current.count -= 1;
        if (current.count <= 0) {
          supabase.removeChannel(channel);
          liveUpdateChannels.delete(topic);
        }
      }
    };
  }, [queryClient, topic]);
}
