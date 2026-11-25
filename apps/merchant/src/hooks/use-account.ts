import { useQuery } from "@tanstack/react-query";

import { AppError } from "@/lib/app-error";
import { callRpc } from "@/lib/rpc";
import { myProfileKey, hospitalProfileKey } from "@/lib/data-keys";
import { supabase } from "@/lib/supabase";

// Account (26) and Hospital Settings (27), plan 26. Reads are plain selects under the row
// rules (members read their own hospital and its staff); writes go through RPCs. Nothing
// here is saved to the phone.

function throwIf(error: { message: string } | null) {
  if (error) throw new AppError("unknown", error.message);
}

// The caller's own staff record in this hospital.
export function useMyProfile(memberId: string | undefined) {
  return useQuery({
    queryKey: myProfileKey(memberId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("hospital_members")
        .select("id, full_name, phone, role")
        .eq("id", memberId as string)
        .single();
      throwIf(error);
      return data;
    },
    enabled: Boolean(memberId),
  });
}

const HOSPITAL_FIELDS =
  "id, name, type, address_line, city, state, pin, phone, code, time_zone, booking_window_days, late_arrival_gap, verification_status, hfr_id, cea_reg_no, close_requested_at, close_requested_by";

// The hospital's profile, plus who asked to close it (by name) and how many active staff
// it has (the closure sheet's "14 staff").
export function useHospitalProfile(hospitalId: string | undefined) {
  return useQuery({
    queryKey: hospitalProfileKey(hospitalId),
    queryFn: async () => {
      const { data, error } = await supabase.from("hospitals").select(HOSPITAL_FIELDS).eq("id", hospitalId as string).maybeSingle();
      throwIf(error);
      if (!data) throw new AppError("not_found");
      const [requester, staff] = await Promise.all([
        data.close_requested_by
          ? supabase
              .from("hospital_members")
              .select("full_name")
              .eq("hospital_id", data.id)
              .eq("user_id", data.close_requested_by)
              .maybeSingle()
          : Promise.resolve({ data: null, error: null }),
        supabase
          .from("hospital_members")
          .select("id", { count: "exact", head: true })
          .eq("hospital_id", data.id)
          .eq("status", "active"),
      ]);
      throwIf(requester.error);
      throwIf(staff.error);
      return { ...data, requestedByName: requester.data?.full_name ?? null, staffCount: staff.count ?? 0 };
    },
    enabled: Boolean(hospitalId),
  });
}

export type HospitalProfile = NonNullable<ReturnType<typeof useHospitalProfile>["data"]>;

export const updateMyProfile = (hospitalId: string, fields: { full_name?: string; phone?: string }) =>
  callRpc("member_update_self", { p_hospital: hospitalId, p_fields: fields });

export const updateHospital = (hospitalId: string, fields: Record<string, string | number | null>) =>
  callRpc("hospital_update", { p_hospital: hospitalId, p_fields: fields });

export const requestClosure = (hospitalId: string, confirmName: string) =>
  callRpc("hospital_request_close", { p_hospital: hospitalId, p_confirm_name: confirmName });

export const withdrawClosure = (hospitalId: string) => callRpc("hospital_withdraw_close", { p_hospital: hospitalId });

export const setIAmDoctor = (hospitalId: string, on: boolean) =>
  callRpc("set_i_am_doctor", { p_hospital: hospitalId, p_on: on });
