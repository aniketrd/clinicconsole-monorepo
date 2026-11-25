import { useQueryClient } from "@tanstack/react-query";
import Constants from "expo-constants";
import { router, type Href } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { SettingRow, SettingSection } from "@/components/account/setting-row";
import { ChevronRight, LogOut } from "@/components/icons";
import { InnerScreen } from "@/components/staff/inner-screen";
import { PersonCardSkeleton } from "@/components/staff/person-card";
import { RoleBadge } from "@/components/ui/badge";
import { Button, ButtonIcon, ButtonText } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ContactFooter } from "@/components/ui/contact-footer";
import { Icon } from "@/components/ui/icon";
import { RoleTile } from "@/components/ui/person-icon";
import { PressableScale } from "@/components/ui/pressable-scale";
import { SectionHeading } from "@/components/ui/section-heading";
import { Segmented } from "@/components/ui/segmented";
import { Switch } from "@/components/ui/switch";
import { Text } from "@/components/ui/text";
import { setIAmDoctor, useMyProfile } from "@/hooks/use-account";
import { useCurrentMember } from "@/hooks/use-current-member";
import { doctorForMemberKey, todayBoardKey } from "@/lib/data-keys";
import { useDoctorForMember } from "@/hooks/use-doctor";
import { useDoneToast } from "@/hooks/use-done-toast";
import { useSetAppLanguage } from "@/hooks/use-member-language";
import { formatPhone } from "@/lib/format-hospital";
import { errorMessage } from "@/lib/error-message";
import { signOutAndClear } from "@/lib/clear-local-data";
import { useAuthStore } from "@/stores/auth-store";
import { LANGUAGES, LANGUAGE_NAMES, useLanguageStore, type Language } from "@/stores/language-store";

// 26 Account (owners and admins) and 26d (staff and doctors), plan 26. One section order
// for every role: My profile, App preferences, Clinical role, Hospital, Security and
// login; a section with nothing to show is left out. Opens above the tabs.
export default function Account() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const toast = useDoneToast();
  const { member } = useCurrentMember();
  const email = useAuthStore((state) => state.session?.user.email) ?? "";
  const profile = useMyProfile(member?.member_id);
  const doctor = useDoctorForMember(member?.member_id);
  const language = useLanguageStore((state) => state.language);
  const setLanguage = useSetAppLanguage();
  const [switching, setSwitching] = useState(false);

  const role = member?.role;
  const runsHospital = role === "owner" || role === "admin";
  const isDoctor = role === "doctor" || Boolean(doctor.data?.is_active);

  // "I am also a doctor here" (owners and admins). Off with future bookings is refused
  // by the server with doctor_has_bookings.
  const toggleDoctor = async (on: boolean) => {
    if (!member) return;
    setSwitching(true);
    try {
      await setIAmDoctor(member.hospital_id, on);
      await queryClient.invalidateQueries({ queryKey: doctorForMemberKey(member.member_id) });
      await queryClient.invalidateQueries({ queryKey: todayBoardKey(member.hospital_id) });
    } catch (error) {
      toast(errorMessage(error, t), "error");
    } finally {
      setSwitching(false);
    }
  };

  // My doctor profile opens the existing screens: a doctor's own Schedule tab, or the
  // Staff → Doctor screen for owners and admins.
  const openDoctorProfile = () => {
    if (role === "doctor") router.navigate("/schedule" as Href);
    else if (doctor.data) router.navigate(`/staff/doctor/${doctor.data.id}` as Href);
  };

  const name = profile.data?.full_name ?? member?.full_name ?? "";
  const tile = isDoctor ? "doctor" : role === "staff" ? "staff" : "admin";
  const version = Constants.expoConfig?.version ?? "";

  return (
    <InnerScreen title={t("account.title")}>
      <View className="gap-2">
        <SectionHeading section="myProfile" title={t("account.myProfile")} />
        {profile.isLoading ? (
          <PersonCardSkeleton />
        ) : (
          <PressableScale
            pressedScale={0.98}
            accessibilityRole="button"
            accessibilityLabel={t("account.editProfile")}
            onPress={() => router.push("/account/profile" as Href)}
          >
            <Card variant="focus" className="flex-row gap-3.5">
              <RoleTile role={tile} size="hero" />
              <View className="flex-1 gap-1">
                <Text variant="inner-title" numberOfLines={2}>
                  {name}
                </Text>
                <Text variant="caption" numberOfLines={1} className="text-muted-foreground">
                  {email}
                </Text>
                {profile.data?.phone ? (
                  <Text variant="caption" className="text-muted-foreground">
                    {formatPhone(profile.data.phone)}
                  </Text>
                ) : null}
                <View className="mt-1.5 flex-row flex-wrap gap-1.5">
                  {isDoctor && role !== "doctor" ? <RoleBadge role="doctor" label={t("enums.member_role.doctor")} /> : null}
                  {role ? <RoleBadge role={role} label={t(`enums.member_role.${role}`)} /> : null}
                </View>
              </View>
              <View className="justify-center">
                <Icon as={ChevronRight} size="lg" className="text-muted-foreground" />
              </View>
            </Card>
          </PressableScale>
        )}
        {profile.isError ? (
          <Text variant="caption" className="text-rose-foreground">
            {errorMessage(profile.error, t)}
          </Text>
        ) : null}
      </View>

      <SettingSection section="appPreferences" title={t("account.appPreferences")}>
        <SettingRow
          setting="language"
          title={t("account.language")}
          caption={t("account.languageSaved")}
          below={
            <Segmented<Language>
              options={LANGUAGES.map((code) => ({ value: code, label: LANGUAGE_NAMES[code] }))}
              value={language}
              onChange={setLanguage}
            />
          }
        />
        <SettingRow
          setting="appearance"
          title={t("account.appearance")}
          caption={t("account.forThisPhone")}
          below={
            // Light only until the dark theme is designed (plan 26): Dark says so.
            <Segmented<"light" | "dark">
              options={[
                { value: "light", label: t("account.light") },
                { value: "dark", label: t("account.dark") },
              ]}
              value="light"
              onChange={(value) => {
                if (value === "dark") toast(t("account.darkLater"), "done", "dark-later");
              }}
            />
          }
        />
      </SettingSection>

      {runsHospital || role === "doctor" ? (
        <SettingSection section="clinicalRole" title={t("account.clinicalRole")}>
          {runsHospital ? (
            <SettingRow
              setting="alsoDoctor"
              title={t("account.alsoDoctor")}
              caption={t("account.alsoDoctorCaption")}
              right={
                <Switch
                  value={Boolean(doctor.data?.is_active)}
                  onValueChange={toggleDoctor}
                  disabled={switching || doctor.isLoading}
                  accessibilityLabel={t("account.alsoDoctor")}
                />
              }
            />
          ) : null}
          {isDoctor ? (
            <SettingRow
              setting="doctorProfile"
              title={t("account.myDoctorProfile")}
              caption={t("account.myDoctorProfileCaption")}
              onPress={openDoctorProfile}
            />
          ) : null}
        </SettingSection>
      ) : null}

      <SettingSection section="hospital" title={t("account.hospital")}>
        <SettingRow
          setting={runsHospital ? "hospitalSettings" : "hospitalDetails"}
          title={runsHospital ? t("account.hospitalSettings") : t("account.hospitalDetails")}
          caption={runsHospital ? t("account.hospitalSettingsCaption") : t("account.hospitalDetailsCaption")}
          onPress={() => router.push("/account/hospital" as Href)}
        />
      </SettingSection>

      <SettingSection section="security" title={t("account.security")}>
        <SettingRow
          setting="password"
          title={t("account.changePassword")}
          caption={t("account.changePasswordCaption")}
          onPress={() => router.push("/account/password" as Href)}
        />
      </SettingSection>

      <Button variant="destructive" size="dock" onPress={signOutAndClear}>
        <ButtonIcon as={LogOut} />
        <ButtonText>{t("common.signOut")}</ButtonText>
      </Button>
      <ContactFooter onPress={() => router.push("/account/contact" as Href)} />
      {version ? (
        <Text variant="caption" className="-mt-2 text-center text-muted-foreground">
          {t("account.version", { version })}
        </Text>
      ) : null}
    </InnerScreen>
  );
}
