import { Tabs } from "expo-router/js-tabs";
import {
  CalendarDays,
  House,
  ListOrdered,
  ClipboardList,
  UserRound,
  Users,
  type LucideIcon,
} from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { SystemBanners } from "@/components/system/system-banners";
import { Avatar, AvatarFallbackText } from "@/components/ui/avatar";
import { useCurrentMember } from "@/hooks/use-current-member";
import { useTokenColors } from "@/hooks/use-token-colors";

const TABS_BY_ROLE: Record<string, string[]> = {
  staff: ["today", "bookings", "patients"],
  doctor: ["queue", "schedule", "patients"],
  owner: ["today", "bookings", "staff", "patients"],
  admin: ["today", "bookings", "staff", "patients"],
};

const TAB_ICONS: Record<string, LucideIcon> = {
  today: House,
  bookings: ClipboardList,
  queue: ListOrdered,
  schedule: CalendarDays,
  staff: UserRound,
  patients: Users,
};

const TAB_BAR_HEIGHT = 74;

export default function TabsLayout() {
  const { t } = useTranslation();
  const { member } = useCurrentMember();
  const [active, inactive, card, border] = useTokenColors([
    "--color-strong",
    "--color-muted-foreground",
    "--color-card",
    "--color-border",
  ]);

  const visible = TABS_BY_ROLE[member?.role ?? "staff"];

  return (
    <View className="flex-1 bg-background">
      <Tabs
        screenOptions={{
          headerTitle: member?.hospital_name,
          headerRight: () => (
            <Avatar className="mr-4">
              <AvatarFallbackText>{member?.hospital_name}</AvatarFallbackText>
            </Avatar>
          ),
          tabBarActiveTintColor: active,
          tabBarInactiveTintColor: inactive,
          tabBarStyle: {
            height: TAB_BAR_HEIGHT,
            backgroundColor: card,
            borderTopColor: border,
          },
        }}
        screenLayout={({ children }) => (
          <View className="flex-1">
            <SystemBanners suspended={member?.hospital_status === "suspended"} />
            {children}
          </View>
        )}
      >
        {Object.entries(TAB_ICONS).map(([name, TabIcon]) => (
          <Tabs.Screen
            key={name}
            name={name}
            options={{
              href: visible.includes(name) ? undefined : null,
              title: t(`tabs.${name}`),
              tabBarIcon: ({ color, size }) => <TabIcon color={color} size={size} />,
            }}
          />
        ))}
      </Tabs>
    </View>
  );
}
