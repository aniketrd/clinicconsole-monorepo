import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { Check, CircleAlert, UserX, X } from "@/components/icons";
import { DoctorLinkRow } from "@/components/doctor/doctor-link-row";
import { HintLine } from "@/components/staff/hint-line";
import { InnerScreen } from "@/components/staff/inner-screen";
import { PersonCard, PersonCardSkeleton } from "@/components/staff/person-card";
import { RoleOptions } from "@/components/staff/role-options";
import { Badge, BadgeText } from "@/components/ui/badge";
import { Button, ButtonIcon, ButtonSpinner, ButtonText } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Notice, NoticeBody, NoticeIcon, NoticeTitle } from "@/components/ui/notice";
import type { StaffRole } from "@/components/ui/person-icon";
import { SwitchRow } from "@/components/ui/switch";
import { Text } from "@/components/ui/text";
import { useCurrentMember } from "@/hooks/use-current-member";
import { useDoneToast } from "@/hooks/use-done-toast";
import { useRefreshStaff, useStaffMembers, type StaffMember } from "@/hooks/use-staff";
import { errorMessage } from "@/lib/error-message";
import { formatDayMonth, relativeTime } from "@/lib/format-date";
import { callRpc } from "@/lib/rpc";

// An owner's role cards start on what they'd become if Make owner went off.
const baseRole = (person: StaffMember): StaffRole =>
  person.role === "owner" ? (person.doctor_active ? "doctor" : "admin") : (person.role as StaffRole);

// 25 Staff Member: role, Make owner (owners only), Deactivate, Save/Discard.
export default function StaffMemberScreen() {
  const { t, i18n } = useTranslation();
  const { member: me } = useCurrentMember();
  const { member: memberId } = useLocalSearchParams<{ member: string }>();
  const staff = useStaffMembers(me?.hospital_id);
  const refresh = useRefreshStaff(me?.hospital_id);
  const toast = useDoneToast();
  const person = staff.data?.find((row) => row.member_id === memberId);

  // Only unsaved edits are kept; everything else comes from the saved record.
  const [edits, setEdits] = useState<{ role?: StaffRole; owner?: boolean }>({});
  const [busy, setBusy] = useState<"save" | "deactivate" | null>(null);
  const [failure, setFailure] = useState<string | null>(null);

  const title = t("staff.memberTitle");
  if (!person) {
    return (
      <InnerScreen title={title}>
        {staff.isPending ? (
          <PersonCardSkeleton />
        ) : (
          <Card className="items-start">
            <Text variant="body">{staff.isError ? errorMessage(staff.error, t) : t("staff.notFound")}</Text>
            {staff.isError ? (
              <Button variant="tonal" size="sm" onPress={() => staff.refetch()}>
                <ButtonText>{t("common.retry")}</ButtonText>
              </Button>
            ) : null}
          </Card>
        )}
      </InnerScreen>
    );
  }

  const isSelf = person.member_id === me?.member_id;
  const callerIsOwner = me?.role === "owner";
  const readOnly = isSelf ? t("staff.isYou") : person.role === "owner" && !callerIsOwner ? t("staff.ownerOnly") : null;

  const wasOwner = person.role === "owner";
  const role = edits.role ?? baseRole(person);
  const owner = edits.owner ?? wasOwner;
  const setRole = (next: StaffRole) => setEdits((current) => ({ ...current, role: next }));
  const setOwner = (next: boolean) => setEdits((current) => ({ ...current, owner: next }));
  const changed = owner !== wasOwner || (!owner && role !== baseRole(person));

  const footer = [
    t("staff.joined", { date: formatDayMonth(new Date(person.created_at), i18n.language) }),
    person.last_seen_at
      ? t("staff.lastActive", { when: relativeTime(new Date(person.last_seen_at), t, i18n.language) })
      : t("staff.neverActive"),
  ].join(" · ");

  const run = async (kind: "save" | "deactivate", action: () => Promise<unknown>, done: string) => {
    setBusy(kind);
    setFailure(null);
    try {
      await action();
      await refresh();
      setEdits({});
      toast(done);
      if (kind === "deactivate") router.back();
    } catch (error) {
      setFailure(errorMessage(error, t));
    } finally {
      setBusy(null);
    }
  };

  const save = () =>
    run(
      "save",
      () =>
        owner && !wasOwner
          ? callRpc("member_make_owner", { p_member: person.member_id })
          : callRpc("member_set_role", { p_member: person.member_id, p_role: role }),
      t("staff.saved"),
    );

  const deactivate = () =>
    run(
      "deactivate",
      () => callRpc("member_deactivate", { p_member: person.member_id }),
      t("staff.deactivated", { name: person.full_name }),
    );

  const card = (
    <PersonCard
      person={person}
      name={person.full_name}
      email={person.email}
      footer={footer}
      badge={
        <Badge variant="mint" dot>
          <BadgeText>{t("enums.member_status.active")}</BadgeText>
        </Badge>
      }
    />
  );

  if (readOnly) {
    return (
      <InnerScreen title={title}>
        {card}
        {person.doctor_id ? <DoctorLinkRow doctorId={person.doctor_id} /> : null}
        <HintLine>{readOnly}</HintLine>
      </InnerScreen>
    );
  }

  return (
    <InnerScreen
      title={title}
      primary={
        <Button variant="primary" size="dock" onPress={save} isDisabled={!changed || busy !== null}>
          {busy === "save" ? <ButtonSpinner /> : <ButtonIcon as={Check} />}
          <ButtonText>{t("staff.save")}</ButtonText>
        </Button>
      }
      secondary={
        <Button variant="tonal" size="dock" className="flex-1" onPress={() => router.back()} isDisabled={busy !== null}>
          <ButtonIcon as={X} />
          <ButtonText>{t("staff.discard")}</ButtonText>
        </Button>
      }
    >
      {card}
      {person.doctor_id ? <DoctorLinkRow doctorId={person.doctor_id} /> : null}
      <RoleOptions value={role} onChange={setRole} disabled={owner || busy !== null} />

      {callerIsOwner ? (
        <Card className="gap-2.5 px-[18px] pb-4 pt-1">
          <SwitchRow
            label={t("staff.makeOwner")}
            helper={t("staff.makeOwnerHint")}
            value={owner}
            onValueChange={setOwner}
            disabled={busy !== null}
            className="min-h-[60px]"
          />
          <HintLine>{t("staff.oneOwner")}</HintLine>
        </Card>
      ) : null}

      <View className="mt-1 gap-2">
        <Button variant="destructive" size="dock" onPress={deactivate} isDisabled={busy !== null}>
          {busy === "deactivate" ? <ButtonSpinner /> : <ButtonIcon as={UserX} />}
          <ButtonText>{t("staff.deactivate")}</ButtonText>
        </Button>
        <Text variant="caption" className="text-center text-muted-foreground">
          {t("staff.deactivateHint")}
        </Text>
      </View>

      {failure ? (
        <Notice variant="error">
          <NoticeIcon as={CircleAlert} />
          <NoticeBody>
            <NoticeTitle>{failure}</NoticeTitle>
          </NoticeBody>
        </Notice>
      ) : null}
    </InnerScreen>
  );
}
