import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { Crown } from "@/components/icons";
import { Badge, BadgeIcon, BadgeText } from "@/components/ui/badge";
import { RoleTile, SpecialtyTile, type StaffRole } from "@/components/ui/person-icon";

// The parts of a member or invite that decide its tile and badges (23, 25).
export type StaffLook = {
  role: string;
  doctor_active?: boolean | null;
  specialty_code?: string | null;
};

export const isDoctor = (person: StaffLook) => person.role === "doctor" || Boolean(person.doctor_active);

const BADGES = { staff: "mint", admin: "lilac", display: "neutral" } as const;

// A doctor shows their specialty tile once it is set; an owner without a
// doctor record uses the admin tile, since owners run the hospital.
export function StaffTile({ person, size }: { person: StaffLook; size: "row" | "hero" | "md" }) {
  if (isDoctor(person) && person.specialty_code) {
    return <SpecialtyTile specialty={person.specialty_code} size={size} />;
  }
  if (isDoctor(person)) return <RoleTile role="doctor" size={size} />;
  const role = (person.role === "owner" ? "admin" : person.role) as StaffRole;
  return <RoleTile role={role} size={size} />;
}

// Doctor (sky), then the role (Staff mint, Admin lilac, Display neutral),
// then Owner (peach with a crown). Extra badges, like Invited, come after.
export function StaffBadges({ person, children }: { person: StaffLook; children?: React.ReactNode }) {
  const { t } = useTranslation();
  const roleBadge = BADGES[person.role as keyof typeof BADGES];
  return (
    <View className="flex-row flex-wrap gap-1.5">
      {isDoctor(person) ? (
        <Badge variant="sky">
          <BadgeText>{t("enums.member_role.doctor")}</BadgeText>
        </Badge>
      ) : null}
      {roleBadge ? (
        <Badge variant={roleBadge}>
          <BadgeText>{t(`enums.member_role.${person.role}`)}</BadgeText>
        </Badge>
      ) : null}
      {person.role === "owner" ? (
        <Badge variant="peach">
          <BadgeIcon as={Crown} />
          <BadgeText>{t("enums.member_role.owner")}</BadgeText>
        </Badge>
      ) : null}
      {children}
    </View>
  );
}
