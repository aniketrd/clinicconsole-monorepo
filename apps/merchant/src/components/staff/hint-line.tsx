import { View } from "react-native";

import { Info } from "@/components/icons";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";

// The grey ⓘ hint line (02b, 04b, 25).
export function HintLine({ children, center = false }: { children: string; center?: boolean }) {
  return (
    <View className={`flex-row items-start gap-2 ${center ? "justify-center" : ""}`}>
      <Icon as={Info} size="sm" className="mt-0.5 text-muted-foreground" />
      <Text variant="caption" className={`text-muted-foreground ${center ? "" : "flex-1"}`}>
        {children}
      </Text>
    </View>
  );
}
