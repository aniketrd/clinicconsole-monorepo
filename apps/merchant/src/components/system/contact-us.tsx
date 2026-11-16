import * as Clipboard from "expo-clipboard";
import Constants from "expo-constants";
import { router, type Href } from "expo-router";
import { useTranslation } from "react-i18next";
import { Linking, View } from "react-native";

import { ArrowUpRight, Info, Mail, MessageCircle, Phone, type LucideIcon } from "@/components/icons";
import { InnerScreen } from "@/components/staff/inner-screen";
import { AuthScreen } from "@/components/ui/auth-screen";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { PressableScale } from "@/components/ui/pressable-scale";
import { SectionHeading } from "@/components/ui/section-heading";
import { Text } from "@/components/ui/text";
import { useCurrentMember } from "@/hooks/use-current-member";
import { useDoneToast } from "@/hooks/use-done-toast";
import { useHospitalCode } from "@/hooks/use-staff";
import { SUPPORT, formatSupportPhone, supportLinks } from "@/lib/support";

// 02f Contact us (plan 32): the same content before sign-in (auth frame, from every auth
// screen's footer) and after (Account's Contact us, inner header, no language pill).
export function ContactUs({ variant }: { variant: "auth" | "inner" }) {
  const { t } = useTranslation();
  const content = <ContactContent signedIn={variant === "inner"} />;
  if (variant === "inner") return <InnerScreen title={t("contact.title")}>{content}</InnerScreen>;
  return (
    <AuthScreen
      title={t("contact.title")}
      subtitle={t("contact.intro")}
      onBack={() => (router.canGoBack() ? router.back() : router.replace("/sign-in" as Href))}
      footer={false}
    >
      {content}
    </AuthScreen>
  );
}

function ContactContent({ signedIn }: { signedIn: boolean }) {
  const { t } = useTranslation();
  const { member } = useCurrentMember();
  // Signed in, the tip names their Hospital ID instead of asking for it.
  const code = useHospitalCode(signedIn ? member?.hospital_id : undefined).data;
  const toast = useDoneToast();
  const links = supportLinks();
  const version = Constants.expoConfig?.version ?? "";

  // Opens the mail app, the dialer or WhatsApp; where that can't open (no mail app, a
  // simulator), the value is copied instead.
  const open = async (url: string, value: string) => {
    try {
      if (await Linking.canOpenURL(url)) {
        await Linking.openURL(url);
        return;
      }
    } catch {
      // Fall through to copying.
    }
    await Clipboard.setStringAsync(value);
    toast(t("contact.copied", { value }), "done", `copied-${value}`);
  };

  const rows: { key: string; icon: LucideIcon; label: string; value: string; url: string }[] = [
    { key: "email", icon: Mail, label: t("contact.email"), value: SUPPORT.email, url: links.email },
    { key: "phone", icon: Phone, label: t("contact.call"), value: formatSupportPhone(SUPPORT.phone), url: links.phone },
    { key: "whatsapp", icon: MessageCircle, label: t("contact.whatsapp"), value: formatSupportPhone(SUPPORT.whatsapp), url: links.whatsapp },
  ];

  return (
    <View className="gap-4">
      <View className="gap-2">
        <SectionHeading section="support" title={t("contact.support")} />
        <Card className="px-4 py-0.5">
          {rows.map((row, index) => (
            <PressableScale
              key={row.key}
              accessibilityRole="link"
              accessibilityLabel={`${row.label}, ${row.value}`}
              onPress={() => void open(row.url, row.value)}
              className={`min-h-16 flex-row items-center gap-3 py-2.5 ${index < rows.length - 1 ? "border-b border-border" : ""}`}
            >
              <View className="h-[42px] w-[42px] items-center justify-center rounded-full bg-tint">
                <Icon as={row.icon} size="md" className="text-strong" />
              </View>
              <View className="flex-1 gap-0.5">
                <Text variant="label">{row.label}</Text>
                <Text variant="caption" className="text-muted-foreground">
                  {row.value}
                </Text>
              </View>
              <Icon as={ArrowUpRight} size="md" className="text-muted-foreground" />
            </PressableScale>
          ))}
        </Card>
      </View>

      <View className="gap-2">
        <SectionHeading section="hours" title={t("contact.hours")} />
        <Card className="min-h-16 justify-center gap-0.5 px-4 py-3">
          <Text variant="label">{t("contact.hoursValue")}</Text>
          <Text variant="caption" className="text-muted-foreground">
            {t("contact.reply")}
          </Text>
        </Card>
      </View>

      <View className="flex-row items-start gap-2.5 px-0.5">
        <Icon as={Info} size="sm" className="mt-0.5 text-muted-foreground" />
        <Text variant="caption" className="flex-1 text-muted-foreground">
          {code ? t("contact.hospitalIdKnown", { code }) : t("contact.hospitalIdTip")}
        </Text>
      </View>

      {version ? (
        <Text variant="caption" className="pt-2 text-center text-muted-foreground">
          {t("contact.version", { version })}
        </Text>
      ) : null}
    </View>
  );
}
