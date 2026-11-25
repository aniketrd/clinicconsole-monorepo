import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { ArrowLeft, Building, Check, CircleStop, Clock, Lock, Undo2 } from "@/components/icons";
import { Badge, BadgeIcon, BadgeText } from "@/components/ui/badge";
import { Button, ButtonIcon, ButtonSpinner, ButtonText } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmSheet } from "@/components/ui/confirm-sheet";
import { Input, InputField, InputIcon } from "@/components/ui/input";
import { SectionHeading } from "@/components/ui/section-heading";
import { Text } from "@/components/ui/text";
import { requestClosure, withdrawClosure, type HospitalProfile } from "@/hooks/use-account";
import { useDoneToast } from "@/hooks/use-done-toast";
import { errorMessage } from "@/lib/error-message";
import { formatDayMonth } from "@/lib/format-date";
import { hospitalProfileKey } from "@/lib/data-keys";

// "Close hospital" on 27, owners only (plan 26). Closing needs a developer's sign-off:
// the owner asks (27c, typing the hospital's name), the hospital keeps working, and
// 27d shows who asked and when, with Withdraw Request.
export function HospitalClosure({ hospital }: { hospital: HospitalProfile }) {
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();
  const toast = useDoneToast();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const refresh = () => queryClient.invalidateQueries({ queryKey: hospitalProfileKey(hospital.id) });

  const request = async () => {
    setBusy(true);
    setError(null);
    try {
      await requestClosure(hospital.id, typed.trim());
      await refresh();
      setOpen(false);
      setTyped("");
      toast(t("hospitalSettings.requestSent"));
    } catch (caught) {
      setError(errorMessage(caught, t));
    } finally {
      setBusy(false);
    }
  };

  const withdraw = async () => {
    setBusy(true);
    try {
      await withdrawClosure(hospital.id);
      await refresh();
      toast(t("hospitalSettings.withdrawn"));
    } catch (caught) {
      toast(errorMessage(caught, t), "error");
    } finally {
      setBusy(false);
    }
  };

  const requested = Boolean(hospital.close_requested_at);
  return (
    <View className="gap-2">
      <SectionHeading section="closeHospital" title={t("hospitalSettings.closeTitle")} />
      <Card className="gap-3">
        {requested ? (
          <>
            <View className="flex-row">
              <Badge variant="butter">
                <BadgeIcon as={Clock} />
                <BadgeText>{t("hospitalSettings.requested")}</BadgeText>
              </Badge>
            </View>
            <Text variant="body" className="text-muted-foreground">
              {t("hospitalSettings.requestedBy", {
                name: hospital.requestedByName ?? "",
                date: formatDayMonth(new Date(hospital.close_requested_at as string), i18n.language),
              })}
            </Text>
            <Button variant="tonal" size="dock" onPress={withdraw} isDisabled={busy}>
              {busy ? <ButtonSpinner /> : <ButtonIcon as={Undo2} />}
              <ButtonText>{t("hospitalSettings.withdraw")}</ButtonText>
            </Button>
          </>
        ) : (
          <>
            <Text variant="body" className="text-muted-foreground">
              {t("hospitalSettings.closeBody")}
            </Text>
            <Button variant="destructive" size="dock" onPress={() => setOpen(true)}>
              <ButtonIcon as={CircleStop} />
              <ButtonText>{t("hospitalSettings.requestClosure")}</ButtonText>
            </Button>
            <Text variant="caption" className="text-muted-foreground">
              {t("hospitalSettings.ownersOnly")}
            </Text>
          </>
        )}
      </Card>

      <ConfirmSheet
        isOpen={open}
        onClose={() => setOpen(false)}
        title={t("hospitalSettings.sheetTitle", { name: hospital.name })}
        sheet="askToClose"
        warning={{ title: t("hospitalSettings.sheetWarnTitle"), body: t("hospitalSettings.sheetWarnBody") }}
        rows={[
          {
            leading: null,
            title: t("hospitalSettings.staffRow", { count: hospital.staffCount }),
            caption: t("hospitalSettings.staffRowCaption"),
            trailing: (
              <Badge variant="neutral">
                <BadgeIcon as={Lock} />
                <BadgeText>{t("hospitalSettings.noAccess")}</BadgeText>
              </Badge>
            ),
          },
          {
            leading: null,
            title: t("hospitalSettings.patientsRow"),
            caption: t("hospitalSettings.patientsCaption"),
            trailing: (
              <Badge variant="mint">
                <BadgeIcon as={Check} />
                <BadgeText>{t("hospitalSettings.kept")}</BadgeText>
              </Badge>
            ),
          },
        ]}
        field={
          <View className="gap-2">
            <Text variant="label" nativeID="close-name">
              {t("hospitalSettings.typeName")}
            </Text>
            <Input variant="field" isDisabled={busy}>
              <InputIcon as={Building} />
              <InputField
                accessibilityLabelledBy="close-name"
                value={typed}
                onChangeText={setTyped}
                placeholder={hospital.name}
                autoCapitalize="words"
                autoCorrect={false}
              />
            </Input>
          </View>
        }
        action={{
          label: t("hospitalSettings.requestClosure"),
          icon: CircleStop,
          variant: "destructive",
          onPress: request,
          busy,
          // The server checks it too (name_mismatch).
          disabled: typed.trim().normalize("NFC") !== hospital.name,
        }}
        cancel={{ label: t("hospitalSettings.keepOpen"), icon: ArrowLeft, onPress: () => setOpen(false) }}
        error={error}
      />
    </View>
  );
}
