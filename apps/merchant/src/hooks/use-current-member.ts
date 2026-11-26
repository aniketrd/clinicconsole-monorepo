import type { Database } from "@clinicconsole/db-types";
import { useQuery } from "@tanstack/react-query";

import { callRpc } from "@/lib/rpc";
import { rejoinInvitesKey, membershipsKey } from "@/lib/data-keys";
import { useAuthStore } from "@/stores/auth-store";
import { useHospitalStore } from "@/stores/hospital-store";

export type Membership = Database["public"]["Functions"]["my_memberships"]["Returns"][number];
export type RejoinInvite = Database["public"]["Functions"]["my_rejoin_invites"]["Returns"][number];

export type MemberState =
  | "loading"
  | "error"
  | "offline"
  | "signed-out"
  | "no-hospital"
  | "removed"
  | "rejoin"
  | "choose-hospital"
  | "ready";

const isUsable = (membership: Membership) =>
  membership.member_status === "active" && membership.hospital_status !== "closed";

function resolve(memberships: Membership[], hospitalId: string | null) {
  if (memberships.length === 0) return { state: "no-hospital" as const, member: null };

  const usable = memberships.filter(isUsable);
  if (usable.length === 0) return { state: "removed" as const, member: null };

  const member =
    usable.find((membership) => membership.hospital_id === hospitalId) ??
    (usable.length === 1 ? usable[0] : null);
  return member
    ? { state: "ready" as const, member }
    : { state: "choose-hospital" as const, member: null };
}

// Holds no patient data, so it is saved for offline starts.
export function useCurrentMember() {
  const userId = useAuthStore((state) => state.session?.user.id);
  const authReady = useAuthStore((state) => state.ready);
  const hospitalId = useHospitalStore((state) => state.hospitalId);

  const { data, isError, fetchStatus, refetch } = useQuery({
    queryKey: membershipsKey(),
    queryFn: () => callRpc("my_memberships"),
    enabled: Boolean(userId),
    meta: { persist: true },
  });

  const resolved = data ? resolve(data, hospitalId) : null;

  // Removed everywhere: is one of those hospitals inviting them back? (02c or 02d).
  // Not saved to the phone: it's about a code they're waiting for.
  const rejoin = useQuery({
    queryKey: rejoinInvitesKey(userId),
    queryFn: () => callRpc("my_rejoin_invites"),
    enabled: resolved?.state === "removed",
  });

  const base = { memberships: data ?? [], rejoinInvites: rejoin.data ?? [], refetch };
  if (!authReady) return { ...base, state: "loading" as MemberState, member: null };
  if (!userId) return { ...base, state: "signed-out" as MemberState, member: null };
  if (resolved?.state === "removed") {
    if (rejoin.data) return { ...base, state: (rejoin.data.length > 0 ? "rejoin" : "removed") as MemberState, member: null };
    // Without the answer, the plain Access removed screen is the safe fallback.
    if (rejoin.isError || rejoin.fetchStatus === "paused") return { ...base, state: "removed" as MemberState, member: null };
    return { ...base, state: "loading" as MemberState, member: null };
  }
  if (resolved) return { ...base, ...resolved };
  // A paused query never finishes by itself, so it can't count as loading.
  if (fetchStatus === "paused") return { ...base, state: "offline" as MemberState, member: null };
  return { ...base, state: (isError ? "error" : "loading") as MemberState, member: null };
}
