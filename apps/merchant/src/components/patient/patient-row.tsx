import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { CalendarPlus } from "@/components/icons";
import { ageOf, patientGroup, patientLine } from "@/components/patient/patient-format";
import { Button, ButtonIcon, ButtonText } from "@/components/ui/button";
import { PatientIcon } from "@/components/ui/person-icon";
import { HIT_SLOP, PressableScale } from "@/components/ui/pressable-scale";
import { Text } from "@/components/ui/text";

type RowPatient = {
  full_name: string;
  gender: "male" | "female" | "other";
  patient_code: string;
  dob: string | null;
  age_years: number | null;
  age_recorded_on: string | null;
};

type PatientRowProps = {
  patient: RowPatient;
  // The third line: the phone on 11, the last visit on 11b; none on 19.
  caption?: string;
  onPress: () => void;
  // Book on list rows (11, 11b); none on 19's other patients on the number.
  onBook?: () => void;
};

// One patient on Patients (11, 11b) and in 19's Others on this number: figure tile,
// name, "54 M · ID K7M2-X9QA", an optional line, and Book. The row opens 19.
export function PatientRow({ patient, caption, onPress, onBook }: PatientRowProps) {
  const { t } = useTranslation();
  const line = patientLine(t, patient);
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={[patient.full_name, line, caption].filter(Boolean).join(", ")}
      onPress={onPress}
      pressedScale={0.98}
      className="w-full flex-row items-center gap-3 rounded-2xl bg-card py-3 pl-3.5 pr-3 shadow-rest"
    >
      <PatientIcon group={patientGroup(patient.gender, ageOf(patient))} />
      <View className="flex-1 gap-0.5">
        <Text variant="row-title" numberOfLines={2}>
          {patient.full_name}
        </Text>
        {/* The Patient ID is never cut: the line wraps when the Book label is wide (Hindi). */}
        <Text variant="caption" className="text-muted-foreground">
          {line}
        </Text>
        {caption ? (
          <Text variant="caption" numberOfLines={1} className="text-muted-foreground">
            {caption}
          </Text>
        ) : null}
      </View>
      {onBook ? (
        <Button variant="add" size="sm" onPress={onBook} hitSlop={HIT_SLOP} accessibilityLabel={`${t("patients.book")}, ${patient.full_name}`}>
          <ButtonIcon as={CalendarPlus} />
          <ButtonText maxFontSizeMultiplier={1.3}>{t("patients.book")}</ButtonText>
        </Button>
      ) : null}
    </PressableScale>
  );
}
