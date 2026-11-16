import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { formatFee } from "@/components/booking/booking-format";
import { Check, IndianRupee } from "@/components/icons";
import { Badge, BadgeIcon, BadgeText } from "@/components/ui/badge";
import { Button, ButtonSpinner, ButtonText } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Chip } from "@/components/ui/chip";
import { Icon } from "@/components/ui/icon";
import { Input, InputIcon, InputField } from "@/components/ui/input";
import { HIT_SLOP } from "@/components/ui/pressable-scale";
import { SectionHeading } from "@/components/ui/section-heading";
import { Text } from "@/components/ui/text";
import { toLatinDigits } from "@/lib/format-date";

type FeeCardProps = {
  // The visit's fee (null = no fee).
  fee: number | null;
  // The doctor's fee, the default (20b), for the hint, the chip and Reset.
  doctorFee: number | null;
  doctorName: string;
  // Every role changes it (owner, admin, staff, doctor; the server allows them all).
  // False only once the visit's fee can no longer change.
  editable: boolean;
  // form: the value travels with the screen's own button (12 Book, 17 Checkout).
  // save: the card has its own Save and Cancel (10, which has no save button).
  mode: "form" | "save";
  onChange?: (fee: number | null) => void;
  onSave?: (fee: number | null) => Promise<void>;
  // Due (butter) while unpaid, ✓ Paid (mint) once a payment is recorded (plan 31).
  badge?: "due" | "paid";
  // Plan 31: the fee's name ("Cancellation fee") and its line under it ("Dr. X's fee",
  // "Cash · 10:45 · Priya Nair"); the defaults are "OPD Consultation" and "Collect at the desk".
  title?: string;
  caption?: string;
  // Under the amount, inside the card: Record Payment, Undo payment, or Paid in cash.
  footer?: React.ReactNode;
  // A booking that never became a visit, or moved (plan 31): a neutral card with its reason,
  // and Add fee when the fee can be set.
  none?: { title: string; caption: string };
};

const parse = (text: string) => {
  const digits = toLatinDigits(text).replace(/[^0-9]/g, "");
  return digits === "" ? null : Math.min(Number(digits), 100000);
};

// Fee per visit (plan 24, DESIGN.md "Fee card"): one card on 12, 10 and 17. At rest the
// visit's amount and an explicit Edit; editing swaps in the ₹ field with Free, the
// doctor's fee and Reset. No motion: it's an everyday edit.
export function FeeCard({ fee, doctorFee, doctorName, editable, mode, onChange, onSave, badge, title, caption, footer, none }: FeeCardProps) {
  const { t } = useTranslation();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<number | null>(fee);
  const [busy, setBusy] = useState(false);
  const value = mode === "form" ? fee : draft;
  const set = (next: number | null) => (mode === "form" ? onChange?.(next) : setDraft(next));

  const startAdding = () => {
    setDraft(doctorFee);
    if (mode === "form") onChange?.(doctorFee ?? 0);
    setEditing(true);
  };

  if (none && !editing && (fee == null || !editable)) {
    return (
      <View className="gap-2">
        <SectionHeading section="consultationFee" title={t("booking.consultationFee")} />
        <Card className="gap-3">
          <View className="flex-row items-center gap-3">
            <View className="h-12 w-12 items-center justify-center rounded-full bg-neutral">
              <Icon as={IndianRupee} size="lg" className="text-neutral-foreground" />
            </View>
            <View className="flex-1 gap-0.5">
              <Text variant="label">{none.title}</Text>
              <Text variant="caption" className="text-muted-foreground">
                {none.caption}
              </Text>
            </View>
          </View>
          {editable && fee == null ? (
            <Button variant="tonal" size="sm" className="self-start" hitSlop={HIT_SLOP} onPress={startAdding}>
              <ButtonText>{t("fee.add")}</ButtonText>
            </Button>
          ) : null}
        </Card>
      </View>
    );
  }

  if (fee == null && !editing) {
    if (!editable) return null;
    return (
      <Button
        variant="tonal"
        size="sm"
        className="self-start"
        hitSlop={HIT_SLOP}
        onPress={startAdding}
      >
        <ButtonText>{t("fee.add")}</ButtonText>
      </Button>
    );
  }

  return (
    <View className="gap-2">
      <SectionHeading section="consultationFee" title={t("booking.consultationFee")} />
      <Card className="gap-3">
        <View className="flex-row items-center gap-3">
          <View className="h-12 w-12 items-center justify-center rounded-full bg-butter">
            <Icon as={IndianRupee} size="lg" className="text-butter-foreground" />
          </View>
          <View className="flex-1 gap-0.5">
            <Text variant="label">{title ?? t("checkout.opd")}</Text>
            <Text variant="caption" className="text-muted-foreground">
              {editing && doctorFee != null
                ? t("fee.doctorFee", { name: doctorName, fee: formatFee(doctorFee) })
                : (caption ?? t("checkout.collect"))}
            </Text>
          </View>
          <View className="items-end gap-1">
            {badge === "due" ? (
              <Badge variant="butter">
                <BadgeText>{t("checkout.due")}</BadgeText>
              </Badge>
            ) : badge === "paid" ? (
              <Badge variant="mint">
                <BadgeIcon as={Check} />
                <BadgeText>{t("fee.paid")}</BadgeText>
              </Badge>
            ) : null}
            {!editing ? (
              <Text variant="section" className="text-strong">{`₹${formatFee(value ?? 0)}`}</Text>
            ) : null}
            {!editing && editable ? (
              <Button
                variant="ghost"
                size="sm"
                hitSlop={HIT_SLOP}
                onPress={() => {
                  setDraft(fee);
                  setEditing(true);
                }}
                accessibilityLabel={t("fee.editLabel")}
              >
                <ButtonText>{t("fee.edit")}</ButtonText>
              </Button>
            ) : null}
          </View>
        </View>

        {editing ? (
          <>
            <Input>
              <InputIcon as={IndianRupee} />
              <InputField
                value={value == null ? "" : String(value)}
                onChangeText={(text) => set(parse(text))}
                keyboardType="number-pad"
                returnKeyType="done"
                accessibilityLabel={t("booking.consultationFee")}
                autoFocus={mode === "save"}
              />
            </Input>
            <View className="flex-row flex-wrap items-center gap-2">
              <Chip label={t("fee.free")} selected={value === 0} onPress={() => set(0)} hitSlop={HIT_SLOP} />
              {doctorFee != null && doctorFee !== 0 ? (
                <Chip
                  label={`₹${formatFee(doctorFee)}`}
                  selected={value === doctorFee}
                  onPress={() => set(doctorFee)}
                  hitSlop={HIT_SLOP}
                />
              ) : null}
              {doctorFee != null && value !== doctorFee ? (
                <Button variant="ghost" size="sm" className="ml-auto" hitSlop={HIT_SLOP} onPress={() => set(doctorFee)}>
                  <ButtonText>{t("fee.reset", { fee: formatFee(doctorFee) })}</ButtonText>
                </Button>
              ) : null}
            </View>
            {mode === "save" ? (
              <View className="flex-row gap-2">
                <Button
                  variant="tonal"
                  size="sm"
                  className="flex-1"
                  isDisabled={busy}
                  onPress={() => {
                    setDraft(fee);
                    setEditing(false);
                  }}
                >
                  <ButtonText>{t("fee.cancel")}</ButtonText>
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  className="flex-1"
                  isDisabled={busy || draft === fee}
                  onPress={async () => {
                    setBusy(true);
                    try {
                      await onSave?.(draft);
                      setEditing(false);
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  {busy ? <ButtonSpinner /> : null}
                  <ButtonText>{t("fee.save")}</ButtonText>
                </Button>
              </View>
            ) : null}
          </>
        ) : null}
        {!editing && footer ? footer : null}
      </Card>
    </View>
  );
}
