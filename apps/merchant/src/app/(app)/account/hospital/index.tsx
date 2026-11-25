import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { HospitalClosure } from "@/components/account/hospital-closure";
import { HospitalProfileSection } from "@/components/account/hospital-profile";
import { Check, X } from "@/components/icons";
import { InnerScreen } from "@/components/staff/inner-screen";
import { PersonCardSkeleton } from "@/components/staff/person-card";
import { Button, ButtonIcon, ButtonSpinner, ButtonText } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Divider } from "@/components/ui/divider";
import { SectionHeading } from "@/components/ui/section-heading";
import { Stepper } from "@/components/ui/stepper";
import { Text } from "@/components/ui/text";
import { updateHospital, useHospitalProfile, type HospitalProfile } from "@/hooks/use-account";
import { useCurrentMember } from "@/hooks/use-current-member";
import { hospitalProfileKey, hospitalScheduleKey, todayBoardKey } from "@/lib/data-keys";
import { useDoneToast } from "@/hooks/use-done-toast";
import { errorMessage } from "@/lib/error-message";

// 27 Hospital Settings (owners and admins) and 27e Hospital Details (staff and doctors,
// read-only), plan 26. 27d is 27 with a closure request open.
export default function HospitalScreen() {
  const { t } = useTranslation();
  const { member } = useCurrentMember();
  const hospital = useHospitalProfile(member?.hospital_id);
  const runsHospital = member?.role === "owner" || member?.role === "admin";
  const title = runsHospital ? t("hospitalSettings.title") : t("hospitalSettings.detailsTitle");

  if (!hospital.data) {
    return (
      <InnerScreen title={title}>
        {hospital.error ? (
          <Card className="items-start gap-3">
            <Text variant="body">{errorMessage(hospital.error, t)}</Text>
            <Button variant="tonal" size="sm" onPress={() => hospital.refetch()}>
              <ButtonText>{t("common.retry")}</ButtonText>
            </Button>
          </Card>
        ) : (
          <PersonCardSkeleton />
        )}
      </InnerScreen>
    );
  }
  if (!runsHospital) return <HospitalDetails hospital={hospital.data} title={title} />;
  return <HospitalSettings hospital={hospital.data} title={title} isOwner={member?.role === "owner"} />;
}

function HospitalSettings({ hospital, title, isOwner }: { hospital: HospitalProfile; title: string; isOwner: boolean }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const toast = useDoneToast();
  const [bookingWindow, setBookingWindow] = useState(hospital.booking_window_days);
  const [gap, setGap] = useState(hospital.late_arrival_gap);
  const [saving, setSaving] = useState(false);
  const changed = bookingWindow !== hospital.booking_window_days || gap !== hospital.late_arrival_gap;

  const save = async () => {
    setSaving(true);
    try {
      await updateHospital(hospital.id, { booking_window_days: bookingWindow, late_arrival_gap: gap });
      await queryClient.invalidateQueries({ queryKey: hospitalProfileKey(hospital.id) });
      // The booking window changes which days New Booking and Today offer.
      await queryClient.invalidateQueries({ queryKey: hospitalScheduleKey(hospital.id) });
      await queryClient.invalidateQueries({ queryKey: todayBoardKey(hospital.id) });
      toast(t("hospitalSettings.saved"));
    } catch (error) {
      toast(errorMessage(error, t), "error");
    } finally {
      setSaving(false);
    }
  };
  const discard = () => {
    setBookingWindow(hospital.booking_window_days);
    setGap(hospital.late_arrival_gap);
  };

  return (
    <InnerScreen title={title}>
      <HospitalProfileSection hospital={hospital} editable />

      <View className="gap-2">
        <SectionHeading section="bookingRules" title={t("hospitalSettings.bookingRules")} />
        <Card className="px-4 py-1">
          <RuleRow title={t("hospitalSettings.bookingWindow")} caption={t("hospitalSettings.bookingWindowHint", { count: bookingWindow })}>
            <Stepper
              value={bookingWindow}
              onChange={setBookingWindow}
              min={1}
              max={90}
              variant="field"
              decrementLabel={t("doctor.lessGap")}
              incrementLabel={t("doctor.moreGap")}
            />
          </RuleRow>
          <Divider />
          <RuleRow title={t("hospitalSettings.lateGap")} caption={t("hospitalSettings.lateGapHint")}>
            <Stepper
              value={gap}
              onChange={setGap}
              min={0}
              max={20}
              variant="field"
              decrementLabel={t("doctor.lessGap")}
              incrementLabel={t("doctor.moreGap")}
            />
          </RuleRow>
        </Card>
      </View>

      <View className="gap-2">
        <Button variant="primary" size="dock" onPress={save} isDisabled={!changed || saving}>
          {saving ? <ButtonSpinner /> : <ButtonIcon as={Check} />}
          <ButtonText>{t("staff.save")}</ButtonText>
        </Button>
        <Button variant="tonal" size="dock" onPress={discard} isDisabled={!changed || saving}>
          <ButtonIcon as={X} />
          <ButtonText>{t("staff.discard")}</ButtonText>
        </Button>
      </View>

      {isOwner ? <HospitalClosure hospital={hospital} /> : null}
    </InnerScreen>
  );
}

function RuleRow({ title, caption, children }: { title: string; caption: string; children: React.ReactNode }) {
  return (
    <View className="min-h-16 flex-row items-center gap-3 py-3">
      <View className="flex-1 gap-0.5">
        <Text variant="row-title">{title}</Text>
        <Text variant="caption" className="text-muted-foreground">
          {caption}
        </Text>
      </View>
      {children}
    </View>
  );
}

// 27e: the same profile and booking rules as values; no buttons.
function HospitalDetails({ hospital, title }: { hospital: HospitalProfile; title: string }) {
  const { t } = useTranslation();
  return (
    <InnerScreen title={title}>
      <HospitalProfileSection hospital={hospital} editable={false} />
      <View className="gap-2">
        <SectionHeading section="bookingRules" title={t("hospitalSettings.bookingRules")} />
        <Card className="px-4 py-1">
          <RuleRow title={t("hospitalSettings.bookingWindow")} caption={t("hospitalSettings.bookingWindowRead")}>
            <Text variant="section">{t("hospitalSettings.windowValue", { count: hospital.booking_window_days })}</Text>
          </RuleRow>
          <Divider />
          <RuleRow title={t("hospitalSettings.lateGap")} caption={t("hospitalSettings.lateGapHint")}>
            <Text variant="section">{t("hospitalSettings.gapValue", { count: hospital.late_arrival_gap })}</Text>
          </RuleRow>
        </Card>
      </View>
      <Text variant="caption" className="text-center text-muted-foreground">
        {t("hospitalSettings.readOnlyNote")}
      </Text>
    </InnerScreen>
  );
}

