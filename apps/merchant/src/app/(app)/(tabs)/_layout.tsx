import { Tabs } from "expo-router/js-tabs";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  CalendarClock,
  CalendarDays,
  IdCard,
  LayoutGrid,
  ListOrdered,
  UsersRound,
  type LucideIcon,
} from "@/components/icons";
import { SystemBanners } from "@/components/system/system-banners";
import { AppHeader } from "@/components/ui/app-header";
import { Text } from "@/components/ui/text";
import { useCurrentMember } from "@/hooks/use-current-member";
import { useTokenColors } from "@/hooks/use-token-colors";
import { formatDate } from "@/lib/format-date";
import { useTabResets } from "@/stores/tab-resets";

const TABS_BY_ROLE: Record<string, string[]> = {
  staff: ["today", "bookings", "patients"],
  doctor: ["queue", "schedule", "patients"],
  owner: ["today", "bookings", "staff", "patients"],
  admin: ["today", "bookings", "staff", "patients"],
};

// Icons from screens 06 (Today, Bookings, Staff, Patients) and 08 (My queue,
// Schedule).
const TAB_ICONS: Record<string, LucideIcon> = {
  today: LayoutGrid,
  bookings: CalendarDays,
  queue: ListOrdered,
  schedule: CalendarClock,
  staff: IdCard,
  patients: UsersRound,
};

// tabbar-h in tokens.json; docks and the + button sit above it.
const TAB_BAR_HEIGHT = 80;

export default function TabsLayout() {
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const { member } = useCurrentMember();
  const [active, inactive, background, border] = useTokenColors([
    "--color-strong",
    "--color-muted-foreground",
    "--color-background",
    "--color-border",
  ]);

  const visible = TABS_BY_ROLE[member?.role ?? "staff"];
  const today = formatDate(new Date(), i18n.language);

  return (
    <View className="flex-1 bg-background">
      <Tabs
        screenOptions={{
          // Tab switches never animate: they happen dozens of times a day.
          animation: "none",
          header: ({ options }) => (
            <AppHeader
              variant="tab"
              hospitalName={member?.hospital_name}
              title={options.title ?? ""}
              aside={today}
              userName={member?.hospital_name}
            />
          ),
          tabBarActiveTintColor: active,
          tabBarInactiveTintColor: inactive,
          tabBarStyle: {
            height: TAB_BAR_HEIGHT + insets.bottom,
            paddingTop: 6,
            backgroundColor: background,
            borderTopColor: border,
            borderTopWidth: 1.5,
          },
          tabBarLabel: ({ focused, children }) => (
            <Text
              variant="badge"
              maxFontSizeMultiplier={1.3}
              numberOfLines={1}
              className={focused ? "text-strong" : "text-muted-foreground"}
            >
              {children}
            </Text>
          ),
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
            // Pressing Today always shows today's sessions (plan 24), from anywhere.
            // Pressing a tab shows today again (Today, Bookings, Schedule), from anywhere.
            listeners={{ tabPress: () => useTabResets.getState().reset(name) }}
            options={{
              href: visible.includes(name) ? undefined : null,
              title: t(`tabs.${name}`),
              // Staff, Schedule, Patients, Bookings, Today and My queue draw their own headers: the tab header on the
              // list, inner ones on the screens on top.
              headerShown: !["staff", "schedule", "patients", "bookings", "today", "queue"].includes(name),
              tabBarIcon: ({ focused, color }) => (
                <View
                  className={`h-[30px] w-16 items-center justify-center rounded-full ${
                    focused ? "bg-tint" : ""
                  }`}
                >
                  <TabIcon color={color} size={24} strokeWidth={2} />
                </View>
              ),
            }}
          />
        ))}
      </Tabs>
    </View>
  );
}
