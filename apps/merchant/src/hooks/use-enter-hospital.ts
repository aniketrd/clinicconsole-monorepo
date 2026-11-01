import { useEffect } from "react";

import { callRpc } from "@/lib/rpc";

// Records the last-used hospital. A failed update changes nothing the person sees.
export function useEnterHospital(hospitalId: string | undefined) {
  useEffect(() => {
    if (hospitalId) callRpc("member_touch", { p_hospital: hospitalId }).catch(() => {});
  }, [hospitalId]);
}
