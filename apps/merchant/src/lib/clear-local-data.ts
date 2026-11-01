import { queryClient, queryPersister } from "@/lib/query-client";
import { supabase } from "@/lib/supabase";
import { useHospitalStore } from "@/stores/hospital-store";

// Reception phones are shared, so nothing from this person stays behind.
export async function signOutAndClear() {
  await supabase.auth.signOut({ scope: "local" });
  queryClient.clear();
  await queryPersister.removeClient();
  useHospitalStore.getState().setHospitalId(null);
}
