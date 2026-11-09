import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { OptionCard } from "@/components/ui/option-card";
import { RoleTile, type StaffRole } from "@/components/ui/person-icon";
import { Text } from "@/components/ui/text";

const ROLES: { role: StaffRole; hint: string }[] = [
  { role: "doctor", hint: "staff.roleDoctorHint" },
  { role: "staff", hint: "staff.roleStaffHint" },
  { role: "admin", hint: "staff.roleAdminHint" },
  { role: "display", hint: "staff.roleDisplayHint" },
];

// The Role section on 24, 25 and 25b: four radio cards with the role tiles.
export function RoleOptions({
  value,
  onChange,
  disabled = false,
  heading = "section",
}: {
  value: StaffRole | null;
  onChange: (role: StaffRole) => void;
  disabled?: boolean;
  // 24 labels it like a field; 25 and 25b use a section heading.
  heading?: "label" | "section";
}) {
  const { t } = useTranslation();
  return (
    <View className="gap-2" accessibilityRole="radiogroup">
      <Text variant={heading} accessibilityRole="header" nativeID="staff-role">
        {t("staff.role")}
      </Text>
      {ROLES.map(({ role, hint }) => (
        <OptionCard
          key={role}
          title={t(`enums.member_role.${role}`)}
          caption={t(hint)}
          selected={value === role}
          onPress={() => (disabled ? undefined : onChange(role))}
          leading={<RoleTile role={role} />}
          className={disabled ? "opacity-50" : undefined}
        />
      ))}
    </View>
  );
}
