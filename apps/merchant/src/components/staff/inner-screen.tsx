import { router } from "expo-router";
import { ScrollView, View } from "react-native";

import { AppHeader } from "@/components/ui/app-header";
import { useCurrentMember } from "@/hooks/use-current-member";

type InnerScreenProps = {
  title: string;
  children: React.ReactNode;
  // The primary button and its optional secondary, shown after the content.
  primary?: React.ReactNode;
  secondary?: React.ReactNode;
};

// Inner Staff screens (24, 25, 25b): inner header with the hospital name, sections
// with 16px gaps, then the action buttons at the end of the content. No pinned dock:
// it made the screen look like it ended there (user, 10 Nov 2026; DESIGN.md).
export function InnerScreen({ title, children, primary, secondary }: InnerScreenProps) {
  const { member } = useCurrentMember();
  return (
    <View className="flex-1 bg-background">
      <AppHeader
        variant="inner"
        hospitalName={member?.hospital_name}
        title={title}
        onBack={() => router.back()}
        userName={member?.hospital_name}
      />
      <ScrollView
        className="flex-1"
        contentContainerClassName="gap-4 px-4 pb-6 pt-3"
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        {children}
        {primary ? (
          <View className="mt-2 gap-2">
            {primary}
            {secondary ? <View className="flex-row gap-2">{secondary}</View> : null}
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}
