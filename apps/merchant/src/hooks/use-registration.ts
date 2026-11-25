import { useQuery } from "@tanstack/react-query";

import { AppError } from "@/lib/app-error";
import { registeredHospitalKey, registeredInvitesKey } from "@/lib/data-keys";
import { supabase } from "@/lib/supabase";

// The new hospital, for the summaries on 04c and 04d. Not saved for offline:
// registration needs a connection anyway.
export function useRegisteredHospital(hospitalId: string | null) {
  return useQuery({
    queryKey: registeredHospitalKey(hospitalId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("hospitals")
        .select("id, name, code, address_line, city, state, pin, phone")
        .eq("id", hospitalId as string)
        .single();
      if (error) throw new AppError(error.code === "PGRST116" ? "not_allowed" : "unknown", error.message);
      return data;
    },
    enabled: Boolean(hospitalId),
  });
}

// Invites saved during registration (04d). Owners and admins can read them.
export function useRegisteredInvites(hospitalId: string | null) {
  return useQuery({
    queryKey: registeredInvitesKey(hospitalId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("invites")
        .select("id, full_name, email, role")
        .eq("hospital_id", hospitalId as string)
        .eq("status", "pending")
        .order("created_at");
      if (error) throw new AppError(error.code === "PGRST116" ? "not_allowed" : "unknown", error.message);
      return data;
    },
    enabled: Boolean(hospitalId),
  });
}
