import { View } from "react-native";

import { Button, ButtonText } from "@/components/ui/button";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";

type StatusScreenProps = {
  title: string;
  body: string;
  actionLabel?: string;
  onAction?: () => void;
};

export function StatusScreen({ title, body, actionLabel, onAction }: StatusScreenProps) {
  return (
    <View className="flex-1 items-center justify-center gap-4 bg-background px-5">
      <Heading size="xl" className="text-center">
        {title}
      </Heading>
      <Text variant="body" className="text-center text-muted-foreground">
        {body}
      </Text>
      {actionLabel && onAction ? (
        <Button variant="primary" size="auth" onPress={onAction}>
          <ButtonText>{actionLabel}</ButtonText>
        </Button>
      ) : null}
    </View>
  );
}
