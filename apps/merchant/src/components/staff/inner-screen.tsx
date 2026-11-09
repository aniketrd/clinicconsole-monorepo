import { router } from "expo-router";
import { ScrollView, View } from "react-native";

import { AppHeader } from "@/components/ui/app-header";
import { BottomDock } from "@/components/ui/bottom-dock";
import { useCurrentMember } from "@/hooks/use-current-member";

type InnerScreenProps = {
  title: string;
  children: React.ReactNode;
  // The dock's primary button and its optional secondary row.
  primary?: React.ReactNode;
  secondary?: React.ReactNode;
};

// Inner Staff screens (24, 25, 25b): inner header with the hospital name,
// sections with 16px gaps, and the pinned dock above the tab bar.
export function InnerScreen({ title, children, primary, secondary }: InnerScreenProps) {
  const { member } = useCurrentMember();
  // Dock: 52px primary, 52px secondary, gaps and padding.
  const dockSpace = primary ? (secondary ? 150 : 90) : 24;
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
        contentContainerClassName="gap-4 px-4 pt-3"
        contentContainerStyle={{ paddingBottom: dockSpace }}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        {children}
      </ScrollView>
      {primary ? <BottomDock primary={primary} secondary={secondary} /> : null}
    </View>
  );
}
