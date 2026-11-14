import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { Plus } from "@/components/icons";
import { ageOf, patientGroup, patientLine } from "@/components/patient/patient-format";
import { ChipRow } from "@/components/ui/chip";
import { Icon } from "@/components/ui/icon";
import { PatientIcon } from "@/components/ui/person-icon";
import { HIT_SLOP, PressableScale } from "@/components/ui/pressable-scale";
import { Text } from "@/components/ui/text";
import type { Patient } from "@/hooks/use-patients";

type FamilyRowProps = {
  others: Patient[];
  // New Booking (12) switches the chosen patient; Patient (19) opens their page.
  onPick: (patient: Patient) => void;
  onAdd: () => void;
};

// The others on a phone number, the same on New Booking (12) and Patient (19): figure
// tiles with first name and age, then a + Add tile, which stays when no one else is on
// the number. One row that scrolls sideways.
export function FamilyRow({ others, onPick, onAdd }: FamilyRowProps) {
  const { t } = useTranslation();
  return (
    <ChipRow>
      {others.map((patient) => (
        <Tile
          key={patient.id}
          label={patient.full_name.split(" ")[0]}
          sub={String(ageOf(patient) ?? "")}
          accessibilityLabel={`${patient.full_name}, ${patientLine(t, patient)}`}
          onPress={() => onPick(patient)}
        >
          <PatientIcon group={patientGroup(patient.gender, ageOf(patient))} />
        </Tile>
      ))}
      <Tile label={t("booking.add")} strong accessibilityLabel={t("patients.addOnNumber")} onPress={onAdd}>
        <View className="h-12 w-12 items-center justify-center rounded-full border-[1.5px] border-strong bg-card">
          <Icon as={Plus} size="lg" className="text-strong" />
        </View>
      </Tile>
    </ChipRow>
  );
}

function Tile({
  children,
  label,
  sub,
  strong = false,
  accessibilityLabel,
  onPress,
}: {
  children: React.ReactNode;
  label: string;
  sub?: string;
  strong?: boolean;
  accessibilityLabel: string;
  onPress: () => void;
}) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      hitSlop={HIT_SLOP}
      className="w-[72px] items-center gap-1"
    >
      {children}
      <Text variant="label" numberOfLines={1} className={strong ? "text-strong" : undefined}>
        {label}
      </Text>
      {sub ? (
        <Text variant="caption" className="text-muted-foreground">
          {sub}
        </Text>
      ) : null}
    </PressableScale>
  );
}
