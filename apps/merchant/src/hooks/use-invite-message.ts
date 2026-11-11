import { useCallback } from "react";
import { useTranslation } from "react-i18next";

import { useCurrentMember } from "@/hooks/use-current-member";
import { useHospitalCode, type PendingInvite } from "@/hooks/use-staff";
import { inviteMessage } from "@/lib/invite-message";

// The invite text for Copy on 25b: code, Hospital ID and who invited them.
export function useInviteMessage() {
  const { t, i18n } = useTranslation();
  const { member } = useCurrentMember();
  const hospitalCode = useHospitalCode(member?.hospital_id);
  return useCallback(
    (invite: PendingInvite) =>
      inviteMessage(
        invite,
        {
          inviter: invite.inviter?.full_name ?? "",
          hospital: member?.hospital_name ?? "",
          hospitalCode: hospitalCode.data ?? "",
        },
        t,
        i18n.language,
      ),
    [t, i18n.language, member?.hospital_name, hospitalCode.data],
  );
}
