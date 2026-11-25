import { useQueryClient } from "@tanstack/react-query";
import * as Clipboard from "expo-clipboard";
import { router, type Href } from "expo-router";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";

import {
  Check,
  CircleAlert,
  Copy,
  Hospital,
  IdCard,
  Info,
  LayoutGrid,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Stethoscope,
  UserRound,
} from "@/components/icons";
import { AuthScreen } from "@/components/ui/auth-screen";
import { Badge, BadgeText } from "@/components/ui/badge";
import { Button, ButtonIcon, ButtonText } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Heading } from "@/components/ui/heading";
import { Icon } from "@/components/ui/icon";
import { InfoList } from "@/components/ui/info-list";
import { Notice, NoticeBody, NoticeIcon, NoticeTitle } from "@/components/ui/notice";
import { HIT_SLOP } from "@/components/ui/pressable-scale";
import { Skeleton } from "@/components/ui/skeleton";
import { Text } from "@/components/ui/text";
import { useToast } from "@/components/ui/toast";
import { useRegisteredHospital, useRegisteredInvites } from "@/hooks/use-registration";
import { errorMessage } from "@/lib/error-message";
import { formatAddress, formatPhone } from "@/lib/format-hospital";
import { membershipsKey } from "@/lib/data-keys";
import { finishRegisterRequest } from "@/lib/register-request";
import { useAuthStore } from "@/stores/auth-store";
import { useHospitalStore } from "@/stores/hospital-store";

// Role badges: sky and lilac mark roles only (badge rules); staff is mint, as in 04d.
const ROLE_LOOK = {
  doctor: { icon: Stethoscope, badge: "sky", label: "register.roleDoctor" },
  staff: { icon: IdCard, badge: "mint", label: "register.roleStaff" },
  admin: { icon: ShieldCheck, badge: "lilac", label: "register.roleAdmin" },
} as const;

// 04d hero: a mint disc with a pale 12px ring and a deep-mint check.
function SuccessMark() {
  return (
    <View className="h-24 w-24 items-center justify-center">
      <View className="absolute -inset-3 rounded-full bg-mint/45" />
      <View className="h-24 w-24 items-center justify-center rounded-full bg-mint">
        <View className="h-[52px] w-[52px] items-center justify-center rounded-full bg-mint-foreground">
          <Icon as={Check} size="xl" className="text-card" />
        </View>
      </View>
    </View>
  );
}

export default function RegisterDone() {
  const { t } = useTranslation();
  const toast = useToast();
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.session?.user);
  const hospitalId = useHospitalStore((state) => state.hospitalId);
  const hospital = useRegisteredHospital(hospitalId);
  const invites = useRegisteredInvites(hospitalId);
  const data = hospital.data;

  const copyCode = async (code: string) => {
    await Clipboard.setStringAsync(code);
    toast.show({
      placement: "bottom",
      duration: 2000,
      render: ({ id }) => (
        <View
          nativeID={`toast-${id}`}
          className="mb-6 flex-row items-center gap-2 rounded-full bg-inverse px-4 py-3"
        >
          <Icon as={Check} size="sm" className="text-inverse-foreground" />
          <Text variant="button-sm" className="text-inverse-foreground">
            {t("register.copied")}
          </Text>
        </View>
      ),
    });
  };

  const goToDashboard = async () => {
    await finishRegisterRequest();
    await queryClient.invalidateQueries({ queryKey: membershipsKey() });
    router.replace("/" as Href);
  };

  const ownerName = typeof user?.user_metadata?.full_name === "string" ? user.user_metadata.full_name : "";
  const team = invites.data ?? [];

  if (hospital.isError) {
    return (
      <AuthScreen>
        <Notice variant="error">
          <NoticeIcon as={CircleAlert} />
          <NoticeBody>
            <NoticeTitle>{errorMessage(hospital.error, t)}</NoticeTitle>
          </NoticeBody>
          <Button variant="tonal" size="sm" onPress={() => hospital.refetch()}>
            <ButtonText>{t("common.retry")}</ButtonText>
          </Button>
        </Notice>
      </AuthScreen>
    );
  }

  return (
    <AuthScreen>
      <View className="items-center gap-2.5 pt-1">
        <SuccessMark />
        <Heading variant="page-title" className="mt-3.5 text-center">
          {t("register.doneTitle")}
        </Heading>
        {data ? (
          <Text variant="body" className="text-center text-muted-foreground">
            {t("register.doneBody", { name: data.name })}
          </Text>
        ) : null}
      </View>

      {data ? (
        <>
          <Card className="flex-row items-center gap-2.5 py-3 pl-4 pr-3">
            <Icon as={IdCard} size="lg" className="text-strong" />
            <Text variant="caption" className="text-muted-foreground">
              {t("register.hospitalId")}
            </Text>
            <Text variant="section" selectable className="flex-1 tracking-wider text-strong">
              {data.code}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t("register.copyId")}
              hitSlop={HIT_SLOP}
              onPress={() => copyCode(data.code)}
              className="h-10 w-10 items-center justify-center rounded-full bg-tint-2 active:opacity-60"
            >
              <Icon as={Copy} size="lg" className="text-foreground" />
            </Pressable>
          </Card>

          <InfoList
            section="owner"
            title={t("register.owner")}
            rows={[
              ...(ownerName ? [{ key: "name", icon: UserRound, text: ownerName }] : []),
              { key: "email", icon: Mail, text: user?.email ?? "" },
            ]}
          />

          <InfoList
            section="hospital"
            title={t("register.hospital")}
            rows={[
              { key: "name", icon: Hospital, text: data.name },
              { key: "address", icon: MapPin, text: formatAddress(data) },
              { key: "phone", icon: Phone, text: formatPhone(data.phone) },
            ]}
          />
        </>
      ) : (
        <Skeleton className="h-64 rounded-2xl" />
      )}

      {team.length > 0 ? (
        <>
          <InfoList
            section="team"
            title={t("register.team")}
            rows={team.map((invite) => {
              const look = ROLE_LOOK[invite.role as keyof typeof ROLE_LOOK] ?? ROLE_LOOK.staff;
              return {
                key: invite.id,
                icon: look.icon,
                text: invite.full_name,
                caption: invite.email,
                trailing: (
                  <Badge variant={look.badge}>
                    <BadgeText>{t(look.label)}</BadgeText>
                  </Badge>
                ),
              };
            })}
          />
          <View className="-mt-1 flex-row items-start gap-1.5">
            <Icon as={Info} size="sm" className="mt-0.5 text-muted-foreground" />
            <Text variant="caption" className="flex-1 text-muted-foreground">
              {t("register.notSent")}
            </Text>
          </View>
        </>
      ) : null}

      <Button variant="primary" size="auth" onPress={goToDashboard} isDisabled={!data}>
        <ButtonIcon as={LayoutGrid} />
        <ButtonText>{t("register.goToDashboard")}</ButtonText>
      </Button>
    </AuthScreen>
  );
}
