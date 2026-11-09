import type { TFunction } from "i18next";
import { Share } from "react-native";

import { formatDate } from "@/lib/format-date";
import { formatInviteCode } from "@/lib/invite-code";

type ShareableInvite = { email: string; role: string; code: string; expires_at: string };

// Code and Hospital ID only until plan 18 brings invite emails and a web link.
// Resolves whether or not the person picked an app; cancelling is not an error.
export async function shareInvite(
  invite: ShareableInvite,
  details: { inviter: string; hospital: string; hospitalCode: string },
  t: TFunction,
  locale: string,
) {
  const message = t("staff.shareMessage", {
    ...details,
    role: t(`enums.member_role.${invite.role}`),
    email: invite.email,
    code: formatInviteCode(invite.code),
    date: formatDate(new Date(invite.expires_at), locale),
  });
  await Share.share({ message });
}
