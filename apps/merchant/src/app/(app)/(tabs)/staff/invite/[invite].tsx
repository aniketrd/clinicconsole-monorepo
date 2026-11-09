import { useQueryClient } from "@tanstack/react-query";
import * as Clipboard from "expo-clipboard";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { Check, CircleAlert, CircleX, Copy, RefreshCw, Send, Share2, X } from "@/components/icons";
import { InnerScreen } from "@/components/staff/inner-screen";
import { PersonCard, PersonCardSkeleton } from "@/components/staff/person-card";
import { RoleOptions } from "@/components/staff/role-options";
import { Badge, BadgeText } from "@/components/ui/badge";
import { Button, ButtonIcon, ButtonSpinner, ButtonText } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Notice, NoticeBody, NoticeIcon, NoticeTitle } from "@/components/ui/notice";
import type { StaffRole } from "@/components/ui/person-icon";
import { Text } from "@/components/ui/text";
import { useCurrentMember } from "@/hooks/use-current-member";
import { useDoneToast } from "@/hooks/use-done-toast";
import { useShareInvite } from "@/hooks/use-share-invite";
import { invitesQuery, usePendingInvites, useRefreshStaff } from "@/hooks/use-staff";
import { errorMessage } from "@/lib/error-message";
import { relativeTime } from "@/lib/format-date";
import { formatInviteCode } from "@/lib/invite-code";
import { callRpc } from "@/lib/rpc";

type Busy = "save" | "renew" | "revoke" | "share" | null;

// 25b Staff Member (pending): the invite code with Copy, Share, Resend and
// New Code; the role; Revoke Invite; Save/Discard.
export default function PendingInviteScreen() {
  const { t, i18n } = useTranslation();
  const { member: me } = useCurrentMember();
  const hospitalId = me?.hospital_id;
  const { invite: inviteId } = useLocalSearchParams<{ invite: string }>();
  const invites = usePendingInvites(hospitalId);
  const queryClient = useQueryClient();
  const refresh = useRefreshStaff(hospitalId);
  const share = useShareInvite();
  const toast = useDoneToast();
  const invite = invites.data?.find((row) => row.id === inviteId);

  // The unsaved role, if changed; otherwise the invite's own.
  const [edited, setRole] = useState<StaffRole | null>(null);
  const [busy, setBusy] = useState<Busy>(null);
  // The time the screen opened, for "Code expired"; a render must not read the clock.
  const [openedAt] = useState(() => Date.now());
  const [failure, setFailure] = useState<string | null>(null);

  const title = t("staff.memberTitle");
  if (!invite) {
    return (
      <InnerScreen title={title}>
        {invites.isPending ? (
          <PersonCardSkeleton />
        ) : (
          <Card className="items-start">
            <Text variant="body">{invites.isError ? errorMessage(invites.error, t) : t("staff.notFound")}</Text>
            {invites.isError ? (
              <Button variant="tonal" size="sm" onPress={() => invites.refetch()}>
                <ButtonText>{t("common.retry")}</ButtonText>
              </Button>
            ) : null}
          </Card>
        )}
      </InnerScreen>
    );
  }

  const role = edited ?? (invite.role as StaffRole);
  const expired = new Date(invite.expires_at).getTime() <= openedAt;
  const footer = t(expired ? "staff.invitedExpired" : "staff.invitedBy", {
    when: relativeTime(new Date(invite.created_at), t, i18n.language),
    name: invite.inviter?.full_name ?? "",
  });

  const run = async (kind: Exclude<Busy, null>, action: () => Promise<void>) => {
    setBusy(kind);
    setFailure(null);
    try {
      await action();
    } catch (error) {
      setFailure(errorMessage(error, t));
    } finally {
      setBusy(null);
    }
  };

  const save = () =>
    run("save", async () => {
      await callRpc("invite_set_role", { p_invite: invite.id, p_role: role });
      await refresh();
      setRole(null);
      toast(t("staff.saved"));
    });

  const renew = () =>
    run("renew", async () => {
      await callRpc("invite_renew", { p_invite: invite.id });
      await refresh();
      toast(t("staff.newCodeDone"));
      const fresh = (await queryClient.fetchQuery(invitesQuery(hospitalId))).find((row) => row.id === invite.id);
      if (fresh) await share(fresh);
    });

  const revoke = () =>
    run("revoke", async () => {
      await callRpc("invite_revoke", { p_invite: invite.id });
      await refresh();
      toast(t("staff.revoked"));
      router.back();
    });

  const resend = () => run("share", () => share(invite));

  const copy = async () => {
    await Clipboard.setStringAsync(formatInviteCode(invite.code));
    toast(t("staff.codeCopied"));
  };

  return (
    <InnerScreen
      title={title}
      primary={
        <Button variant="primary" size="dock" onPress={save} isDisabled={role === invite.role || busy !== null}>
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
      <PersonCard
        person={invite}
        name={invite.full_name}
        email={invite.email}
        footer={footer}
        badge={
          <Badge variant="butter" dot>
            <BadgeText>{t("staff.invited")}</BadgeText>
          </Badge>
        }
      />

      <View className="gap-2">
        <Text variant="section" accessibilityRole="header">
          {t("staff.inviteCode")}
        </Text>
        <Card className="gap-3">
          <View className="flex-row items-center justify-between gap-3 rounded-2xl bg-tint px-4 py-3.5">
            <Text variant="invite-code" className="shrink text-strong" selectable accessibilityLabel={invite.code.split("").join(" ")}>
              {formatInviteCode(invite.code)}
            </Text>
            <View className="flex-row gap-2">
              <Button variant="surface" size="icon" onPress={copy} accessibilityLabel={t("staff.copyCode")}>
                <ButtonIcon as={Copy} />
              </Button>
              <Button variant="surface" size="icon" onPress={resend} isDisabled={busy !== null} accessibilityLabel={t("staff.shareCode")}>
                <ButtonIcon as={Share2} />
              </Button>
            </View>
          </View>
          <Text variant="caption" className="text-muted-foreground">
            {t("staff.codeHint")}
          </Text>
          <View className="flex-row gap-2">
            <Button variant="tonal" size="dock" className="flex-1" onPress={resend} isDisabled={busy !== null}>
              {busy === "share" ? <ButtonSpinner /> : <ButtonIcon as={Send} />}
              <ButtonText>{t("staff.resend")}</ButtonText>
            </Button>
            <Button variant="tonal" size="dock" className="flex-1" onPress={renew} isDisabled={busy !== null}>
              {busy === "renew" ? <ButtonSpinner /> : <ButtonIcon as={RefreshCw} />}
              <ButtonText>{t("staff.newCode")}</ButtonText>
            </Button>
          </View>
          <Text variant="caption" className="text-muted-foreground">
            {t("staff.newCodeHint")}
          </Text>
        </Card>
      </View>

      <RoleOptions value={role} onChange={setRole} disabled={busy !== null} />

      <View className="mt-1 gap-2">
        <Button variant="destructive" size="dock" onPress={revoke} isDisabled={busy !== null}>
          {busy === "revoke" ? <ButtonSpinner /> : <ButtonIcon as={CircleX} />}
          <ButtonText>{t("staff.revoke")}</ButtonText>
        </Button>
        <Text variant="caption" className="text-center text-muted-foreground">
          {t("staff.revokeHint")}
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
