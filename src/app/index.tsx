import { useState } from "react";
import { Text, View } from "react-native";

import { Button, ButtonText } from "@/components/ui/button";

export default function Index() {
  const [presses, setPresses] = useState(0);

  return (
    <View className="flex-1 items-center justify-center gap-4 bg-background">
      <Text className="text-foreground">Button pressed {presses} times</Text>
      <Button onPress={() => setPresses(presses + 1)}>
        <ButtonText>Press me</ButtonText>
      </Button>
    </View>
  );
}
