import { zodResolver } from "@hookform/resolvers/zod";
import { router, type Href } from "expo-router";
import { useMemo, useState } from "react";
import { Controller, useFieldArray, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import { z } from "zod";

import {
  CircleAlert,
  Hospital,
  IdCard,
  Mail,
  MapPin,
  Phone,
  Send,
  ShieldCheck,
  Stethoscope,
  UserPlus,
  UserRound,
  X,
} from "@/components/icons";
import { AuthScreen } from "@/components/ui/auth-screen";
import { Button, ButtonIcon, ButtonSpinner, ButtonText } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { FieldError } from "@/components/ui/field-error";
import { Icon } from "@/components/ui/icon";
import { InfoList } from "@/components/ui/info-list";
import { Input, InputField, InputIcon } from "@/components/ui/input";
import { Notice, NoticeBody, NoticeIcon, NoticeTitle } from "@/components/ui/notice";
import { HIT_SLOP } from "@/components/ui/pressable-scale";
import { Skeleton } from "@/components/ui/skeleton";
import { Steps } from "@/components/ui/steps";
import { SectionHeading } from "@/components/ui/section-heading";
import { Text } from "@/components/ui/text";
import { useRegisteredHospital } from "@/hooks/use-registration";
import { AppError } from "@/lib/app-error";
import { errorMessage } from "@/lib/error-message";
import { formatAddress, formatPhone } from "@/lib/format-hospital";
import { callRpc } from "@/lib/rpc";
import { useAuthStore } from "@/stores/auth-store";
import { useHospitalStore } from "@/stores/hospital-store";

const DONE = "/register/done" as Href;

// Display screens are added later from Staff, so registration offers three roles.
const ROLES = [
  { value: "doctor", icon: Stethoscope, label: "register.roleDoctor" },
  { value: "staff", icon: IdCard, label: "register.roleStaff" },
  { value: "admin", icon: ShieldCheck, label: "register.roleAdmin" },
] as const;

type Role = (typeof ROLES)[number]["value"];
type Member = { name: string; email: string; role: Role };

const EMPTY: Member = { name: "", email: "", role: "doctor" };
const isEmpty = (member: Member) => !member.name.trim() && !member.email.trim();
const emailOf = (member: Member) => member.email.trim().toLowerCase();

// Empty cards are ignored. The rest need a name and a valid email that isn't
// the owner's or listed twice. Messages are translation keys.
function teamSchema(ownerEmail: string) {
  return z
    .object({
      members: z.array(
        z.object({ name: z.string(), email: z.string(), role: z.enum(["doctor", "staff", "admin"]) }),
      ),
    })
    .superRefine(({ members }, ctx) => {
      const issue = (index: number, field: keyof Member, message: string) =>
        ctx.addIssue({ code: "custom", path: ["members", index, field], message });
      members.forEach((member, index) => {
        if (isEmpty(member)) return;
        if (!member.name.trim()) issue(index, "name", "register.memberNameRequired");
        const email = emailOf(member);
        if (!email) issue(index, "email", "signIn.emailRequired");
        else if (!z.email().safeParse(email).success) issue(index, "email", "errors.invalid_email");
        else if (email === ownerEmail) issue(index, "email", "register.memberIsOwner");
        else if (members.findIndex((other) => emailOf(other) === email) < index)
          issue(index, "email", "register.memberEmailTwice");
      });
    });
}

export default function RegisterTeam() {
  const { t } = useTranslation();
  const user = useAuthStore((state) => state.session?.user);
  const hospitalId = useHospitalStore((state) => state.hospitalId);
  const hospital = useRegisteredHospital(hospitalId);
  const ownerEmail = (user?.email ?? "").toLowerCase();
  const schema = useMemo(() => teamSchema(ownerEmail), [ownerEmail]);

  // Emails already saved as invites, so a retry doesn't send them twice.
  const [saved, setSaved] = useState<Set<string>>(new Set());
  // Server errors per card, already translated.
  const [cardErrors, setCardErrors] = useState<Record<number, string>>({});

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<{ members: Member[] }>({
    resolver: zodResolver(schema),
    defaultValues: { members: [EMPTY] },
  });
  const { fields, append, remove, update } = useFieldArray({ control, name: "members" });

  const submit = handleSubmit(async ({ members }) => {
    if (!hospitalId) return;
    setCardErrors({});
    const done = new Set(saved);
    const failed: Record<number, string> = {};
    for (const [index, member] of members.entries()) {
      const email = emailOf(member);
      if (isEmpty(member) || done.has(email)) continue;
      try {
        await callRpc("invite_create", {
          p_hospital: hospitalId,
          p_full_name: member.name.trim(),
          p_email: email,
          p_role: member.role,
        });
        done.add(email);
      } catch (error) {
        // A lost reply to an earlier try: the invite is already there.
        if (error instanceof AppError && error.code === "invite_exists" && saved.has(email)) continue;
        failed[index] = errorMessage(error, t);
      }
    }
    setSaved(done);
    if (Object.keys(failed).length > 0) return setCardErrors(failed);
    router.replace(DONE);
  });

  const ownerName = typeof user?.user_metadata?.full_name === "string" ? user.user_metadata.full_name : "";
  const data = hospital.data;

  return (
    <AuthScreen title={t("register.title")}>
      <Steps
        labels={[t("register.stepOwner"), t("register.stepHospital"), t("register.stepTeam")]}
        current={2}
      />

      <InfoList
        section="owner"
        title={t("register.owner")}
        completed
        rows={[
          ...(ownerName ? [{ key: "name", icon: UserRound, text: ownerName }] : []),
          { key: "email", icon: Mail, text: user?.email ?? "" },
        ]}
      />

      {data ? (
        <InfoList
          section="hospital"
          title={t("register.hospital")}
          completed
          rows={[
            { key: "name", icon: Hospital, text: data.name },
            { key: "address", icon: MapPin, text: formatAddress(data) },
            { key: "phone", icon: Phone, text: formatPhone(data.phone) },
          ]}
        />
      ) : hospital.isError ? (
        <Notice variant="error">
          <NoticeIcon as={CircleAlert} />
          <NoticeBody>
            <NoticeTitle>{errorMessage(hospital.error, t)}</NoticeTitle>
          </NoticeBody>
          <Button variant="tonal" size="sm" onPress={() => hospital.refetch()}>
            <ButtonText>{t("common.retry")}</ButtonText>
          </Button>
        </Notice>
      ) : (
        <Skeleton className="h-40 rounded-2xl" />
      )}

      <SectionHeading section="team" title={t("register.team")} />

      {fields.map((field, index) => {
        const fieldErrors = errors.members?.[index];
        const number = index + 1;
        return (
          <View key={field.id} className="gap-3 rounded-2xl bg-tint-2 p-4">
            <View className="flex-row items-center justify-between">
              <Text variant="label">{t("register.memberN", { n: number })}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t("register.removeMember", { n: number })}
                hitSlop={HIT_SLOP}
                disabled={isSubmitting}
                onPress={() => (fields.length > 1 ? remove(index) : update(0, EMPTY))}
                className="-my-1 -mr-1.5 h-11 w-11 items-center justify-center active:opacity-60"
              >
                <Icon as={X} size="lg" className="text-foreground" />
              </Pressable>
            </View>

            <View className="gap-2">
              <Text variant="label" nativeID={`member-${field.id}-name`}>
                {t("register.name")}
              </Text>
              <Controller
                control={control}
                name={`members.${index}.name`}
                render={({ field: { value, onChange, onBlur } }) => (
                  <Input isInvalid={Boolean(fieldErrors?.name)} isDisabled={isSubmitting}>
                    <InputIcon as={UserRound} />
                    <InputField
                      accessibilityLabelledBy={`member-${field.id}-name`}
                      value={value}
                      onChangeText={onChange}
                      onBlur={onBlur}
                      autoCapitalize="words"
                      autoComplete="off"
                    />
                  </Input>
                )}
              />
              <FieldError message={fieldErrors?.name?.message} />
            </View>

            <View className="gap-2">
              <Text variant="label" nativeID={`member-${field.id}-email`}>
                {t("register.email")}
              </Text>
              <Controller
                control={control}
                name={`members.${index}.email`}
                render={({ field: { value, onChange, onBlur } }) => (
                  <Input isInvalid={Boolean(fieldErrors?.email || cardErrors[index])} isDisabled={isSubmitting}>
                    <InputIcon as={Mail} />
                    <InputField
                      accessibilityLabelledBy={`member-${field.id}-email`}
                      value={value}
                      onChangeText={onChange}
                      onBlur={onBlur}
                      autoCapitalize="none"
                      autoCorrect={false}
                      autoComplete="off"
                      keyboardType="email-address"
                    />
                  </Input>
                )}
              />
              <FieldError message={fieldErrors?.email?.message} text={cardErrors[index]} />
            </View>

            <View className="gap-2">
              <Text variant="label">{t("register.role")}</Text>
              <Controller
                control={control}
                name={`members.${index}.role`}
                render={({ field: { value, onChange } }) => (
                  <View accessibilityRole="radiogroup" className="flex-row gap-2">
                    {ROLES.map((role) => (
                      <Chip
                        key={role.value}
                        label={t(role.label)}
                        icon={role.icon}
                        selected={value === role.value}
                        disabled={isSubmitting}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: value === role.value }}
                        onPress={() => onChange(role.value)}
                        className="min-h-11 flex-1 justify-center self-auto px-2"
                      />
                    ))}
                  </View>
                )}
              />
            </View>
          </View>
        );
      })}

      <Button variant="add" onPress={() => append(EMPTY)} isDisabled={isSubmitting}>
        <ButtonIcon as={UserPlus} />
        <ButtonText>{t("register.addMember")}</ButtonText>
      </Button>

      <Button variant="primary" size="auth" onPress={() => submit()} isDisabled={isSubmitting || !hospitalId}>
        {isSubmitting ? <ButtonSpinner /> : <ButtonIcon as={Send} />}
        <ButtonText>{t("register.inviteTeam")}</ButtonText>
      </Button>

      <Button variant="ghost" onPress={() => router.replace(DONE)} isDisabled={isSubmitting} className="-mt-2">
        <ButtonText>{t("register.skip")}</ButtonText>
      </Button>
    </AuthScreen>
  );
}
