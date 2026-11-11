import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { CalendarClock, IdCard, Monitor, ShieldCheck, Stethoscope, UserCheck, type LucideIcon } from "@/components/icons";
import { Badge, BadgeIcon, BadgeText } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { formatDayMonth } from "@/lib/format-date";

const ROLE_BADGES: Record<string, { variant: "sky" | "mint" | "lilac" | "neutral"; icon: LucideIcon }> = {
  doctor: { variant: "sky", icon: Stethoscope },
  staff: { variant: "mint", icon: IdCard },
  admin: { variant: "lilac", icon: ShieldCheck },
  display: { variant: "neutral", icon: Monitor },
};

type InviteCardProps = {
  caption: string;
  hospitalName: string;
  hospitalCity: string | null;
  role: string;
  invitedBy: string | null;
  // 02d shows when the code stops working; 05b doesn't.
  expiresAt?: string;
};

// The tint invite card on Accept and Join (05b, 05b2) and Rejoin Hospital (02d).
export function InviteCard({ caption, hospitalName, hospitalCity, role, invitedBy, expiresAt }: InviteCardProps) {
  const { t, i18n } = useTranslation();
  const badge = ROLE_BADGES[role] ?? ROLE_BADGES.staff;
  return (
    <Card variant="tint" className="gap-2.5 p-[18px]">
      <Text variant="caption" className="text-muted-foreground">
        {caption}
      </Text>
      <Text variant="inner-title" numberOfLines={3}>
        {hospitalName}
      </Text>
      {hospitalCity ? (
        <Text variant="caption" className="-mt-1.5 text-muted-foreground">
          {hospitalCity}
        </Text>
      ) : null}
      <View className="mt-1 flex-row">
        <Badge variant={badge.variant}>
          <BadgeIcon as={badge.icon} />
          <BadgeText>{t(`enums.member_role.${role}`)}</BadgeText>
        </Badge>
      </View>
      {invitedBy ? (
        <View className="flex-row items-start gap-1.5">
          <Icon as={UserCheck} size="sm" className="mt-0.5 text-strong" />
          <Text variant="caption" className="flex-1 text-muted-foreground">
            {t("join.invitedBy")}{" "}
            <Text variant="badge" className="text-foreground">
              {invitedBy}
            </Text>
          </Text>
        </View>
      ) : null}
      {expiresAt ? (
        <View className="flex-row items-start gap-1.5">
          <Icon as={CalendarClock} size="sm" className="mt-0.5 text-strong" />
          <Text variant="caption" className="flex-1 text-muted-foreground">
            {t("rejoin.expires", { date: formatDayMonth(new Date(expiresAt), i18n.language) })}
          </Text>
        </View>
      ) : null}
    </Card>
  );
}
