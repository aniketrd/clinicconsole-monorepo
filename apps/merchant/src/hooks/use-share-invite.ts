import { useCallback } from "react";
import { useTranslation } from "react-i18next";

import { useCurrentMember } from "@/hooks/use-current-member";
import { useHospitalCode, type PendingInvite } from "@/hooks/use-staff";
import { shareInvite } from "@/lib/share-invite";

// Opens the share sheet with an invite's code and the Hospital ID (24, 25b).
export function useShareInvite() {
  const { t, i18n } = useTranslation();
  const { member } = useCurrentMember();
  const hospitalCode = useHospitalCode(member?.hospital_id);
  return useCallback(
    (invite: PendingInvite) =>
      shareInvite(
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
