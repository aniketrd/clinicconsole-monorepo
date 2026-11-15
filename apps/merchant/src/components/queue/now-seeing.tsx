import { useTranslation } from "react-i18next";
import { View } from "react-native";
import type { ComponentRef } from "react";

import { LogOut, Stethoscope, UserX } from "@/components/icons";
import { ageGender, ageOf, formatPatientId } from "@/components/patient/patient-format";
import { Button, ButtonIcon, ButtonSpinner, ButtonText } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { Textarea, TextareaInput } from "@/components/ui/textarea";
import { TokenStub } from "@/components/ui/token-stub";
import { usePastVisits, type BoardRow } from "@/hooks/use-today";

export type NoteInput = ComponentRef<typeof TextareaInput>;
// TextareaInput forwards React Native's TextInput.
export const focusNote = (input: NoteInput | null) => (input as unknown as { focus?: () => void } | null)?.focus?.();

type NowSeeingProps = {
  row: BoardRow;
  note: string;
  onNote: (text: string) => void;
  inputRef: React.RefObject<NoteInput | null>;
  today: string | undefined;
  busy: string | null;
  doneKey: string;
  notHereKey: string;
  onDone: () => void;
  onNotHere: () => void;
};

// 08: who is with the doctor, why they came, the doctor's note, Checkout (plan 23: opens the
// Checkout sheet, which carries the note) and Not Here.
export function NowSeeing({ row, note, onNote, inputRef, today, busy, doneKey, notHereKey, onDone, onNotHere }: NowSeeingProps) {
  const { t } = useTranslation();
  const past = usePastVisits(row.patient.id, today);
  const meta = [
    ageGender(t, row.patient.gender, ageOf(row.patient)),
    `${t("patients.idShort")} ${formatPatientId(row.patient.patient_code)}`,
    past.data ? t("myQueue.pastVisits", { count: past.data }) : null,
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <View className="gap-3 rounded-xl bg-tint p-3.5 shadow-card">
      <View className="flex-row items-start gap-3.5">
        <TokenStub value={row.token} now notchClassName="bg-tint" />
        <View className="flex-1 gap-0.5">
          <Text variant="caption" className="text-muted-foreground">
            {t("token.nowServing")}
          </Text>
          <Text variant="row-title" numberOfLines={2}>
            {row.patient.full_name}
          </Text>
          <Text variant="caption" className="text-muted-foreground">
            {meta}
          </Text>
        </View>
      </View>
      {row.visit_reason ? (
        <View className="flex-row items-start gap-2">
          <Icon as={Stethoscope} size="sm" className="mt-0.5 text-strong" />
          <Text variant="body" className="flex-1">
            <Text variant="caption" className="text-muted-foreground">
              {t("myQueue.visitReason")}{" "}
            </Text>
            {row.visit_reason}
          </Text>
        </View>
      ) : null}
      <Textarea variant="note">
        <TextareaInput
          ref={inputRef}
          value={note}
          onChangeText={onNote}
          maxLength={4000}
          placeholder={t("myQueue.notePlaceholder")}
          accessibilityLabel={t("myQueue.note")}
        />
      </Textarea>
      <View className="flex-row gap-2">
        <Button variant="tonal" size="card" className="flex-1" isDisabled={busy !== null} onPress={onDone}>
          {busy === doneKey ? <ButtonSpinner /> : <ButtonIcon as={LogOut} />}
          <ButtonText numberOfLines={1}>{t("today.checkout")}</ButtonText>
        </Button>
        <Button variant="tonal" size="card" className="flex-1" isDisabled={busy !== null} onPress={onNotHere}>
          {busy === notHereKey ? <ButtonSpinner /> : <ButtonIcon as={UserX} />}
          <ButtonText numberOfLines={1}>{t("myQueue.notHere")}</ButtonText>
        </Button>
      </View>
    </View>
  );
}
