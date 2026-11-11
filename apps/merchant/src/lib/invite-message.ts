import type { TFunction } from "i18next";

import { formatDate } from "@/lib/format-date";
import { formatInviteCode } from "@/lib/invite-code";

type InviteDetails = { email: string; role: string; code: string; expires_at: string };

// The text Copy puts on the clipboard on 25b: who invited them, the Hospital ID and
// the code. No share sheet (user, 10 Nov 2026); plan 18 brings invite emails.
export function inviteMessage(
  invite: InviteDetails,
  details: { inviter: string; hospital: string; hospitalCode: string },
  t: TFunction,
  locale: string,
): string {
  return t("staff.inviteMessage", {
    ...details,
    role: t(`enums.member_role.${invite.role}`),
    email: invite.email,
    code: formatInviteCode(invite.code),
    date: formatDate(new Date(invite.expires_at), locale),
  });
}
