import { useCallback } from "react";
import { View } from "react-native";

import { Check } from "@/components/icons";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { useToast } from "@/components/ui/toast";

// The short dark "done" pill used after copy and save (04d, 25, 25b).
export function useDoneToast() {
  const toast = useToast();
  return useCallback(
    (message: string) =>
      toast.show({
        placement: "bottom",
        duration: 2000,
        render: ({ id }) => (
          <View nativeID={`toast-${id}`} className="mb-24 flex-row items-center gap-2 rounded-full bg-inverse px-4 py-3">
            <Icon as={Check} size="sm" className="text-inverse-foreground" />
            <Text variant="button-sm" className="text-inverse-foreground">
              {message}
            </Text>
          </View>
        ),
      }),
    [toast],
  );
}
