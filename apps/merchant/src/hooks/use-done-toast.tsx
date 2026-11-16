import { useCallback } from "react";
import { View } from "react-native";

import { Check, CircleAlert } from "@/components/icons";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { useToast } from "@/components/ui/toast";

// The short dark "done" pill used after copy and save (04d, 25, 25b). "error" keeps the
// same pill with an alert icon and the message, for one-tap queue actions (plan 18):
// errors always carry a word and an icon. A key (plan 31) shows that toast once: another
// call with the same key while it's showing is skipped (Dark tapped five times).
export function useDoneToast() {
  const toast = useToast();
  return useCallback(
    (message: string, tone: "done" | "error" = "done", key?: string) => {
      if (key && toast.isActive(key)) return;
      toast.show({
        id: key,
        placement: "bottom",
        duration: tone === "error" ? 4000 : 2000,
        render: ({ id }) => (
          <View nativeID={`toast-${id}`} className="mx-4 mb-24 flex-row items-center gap-2 rounded-full bg-inverse px-4 py-3">
            <Icon as={tone === "error" ? CircleAlert : Check} size="sm" className="text-inverse-foreground" />
            <Text variant="button-sm" className="shrink text-inverse-foreground">
              {message}
            </Text>
          </View>
        ),
      });
    },
    [toast],
  );
}
