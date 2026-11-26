import type { Database } from "@clinicconsole/db-types";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";

import { AppError } from "@/lib/app-error";
import { callRpc } from "@/lib/rpc";
import { staffKey, invitesKey, hospitalCodeKey, membershipsKey } from "@/lib/data-keys";
import { supabase } from "@/lib/supabase";

export type StaffMember = Database["public"]["Functions"]["staff_members"]["Returns"][number];

// Staff data is never saved on the phone; it is refetched when a screen opens.
export function useStaffMembers(hospitalId: string | undefined) {
  return useQuery({
    queryKey: staffKey(hospitalId),
    queryFn: () => callRpc("staff_members", { p_hospital: hospitalId as string }),
    enabled: Boolean(hospitalId),
  });
}

const INVITE_COLUMNS =
  "id, full_name, email, role, code, status, expires_at, created_at, doctor_id, inviter:hospital_members!invites_invited_by_fkey(full_name)";

async function fetchInvites(hospitalId: string) {
  const { data, error } = await supabase
    .from("invites")
    .select(INVITE_COLUMNS)
    .eq("hospital_id", hospitalId)
    .eq("status", "pending")
    .order("created_at", { ascending: false });
  if (error) throw new AppError("unknown", error.message);
  return data;
}

export type PendingInvite = Awaited<ReturnType<typeof fetchInvites>>[number];

export const invitesQuery = (hospitalId: string | undefined) => ({
  queryKey: invitesKey(hospitalId),
  queryFn: () => fetchInvites(hospitalId as string),
  enabled: Boolean(hospitalId),
});

// Pending invites, expired ones included (25b offers New Code for them).
export function usePendingInvites(hospitalId: string | undefined) {
  return useQuery(invitesQuery(hospitalId));
}

// The Hospital ID people type on Join (05a), for the share text.
export function useHospitalCode(hospitalId: string | undefined) {
  return useQuery({
    queryKey: hospitalCodeKey(hospitalId),
    queryFn: async () => {
      const { data, error } = await supabase.from("hospitals").select("code").eq("id", hospitalId as string).single();
      if (error) throw new AppError("unknown", error.message);
      return data.code;
    },
    enabled: Boolean(hospitalId),
    staleTime: Infinity,
  });
}

// After any staff or invite change: both lists, and your own memberships.
export function useRefreshStaff(hospitalId: string | undefined) {
  const queryClient = useQueryClient();
  return useCallback(
    () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: staffKey(hospitalId) }),
        queryClient.invalidateQueries({ queryKey: invitesKey(hospitalId) }),
        queryClient.invalidateQueries({ queryKey: membershipsKey() }),
      ]),
    [queryClient, hospitalId],
  );
}
