import { queryClient, queryPersister } from "@/lib/query-client";
import { savedStorage } from "@/lib/saved-storage";
import { setRememberDevice } from "@/lib/session-storage";
import { supabase } from "@/lib/supabase";
import { useHospitalStore } from "@/stores/hospital-store";
import { useNoteDraft } from "@/stores/note-draft";

// Set while a session that shouldn't be remembered is live, so the next start
// knows to clear what that person left behind.
const FORGET_KEY = "clinicconsole-forget-device";

async function clearLocalData() {
  queryClient.clear();
  await queryPersister.removeClient();
  useHospitalStore.getState().setHospitalId(null);
  useNoteDraft.getState().clearAllDrafts();
  await savedStorage.removeItem(FORGET_KEY);
}

// Call before signing in.
export async function rememberDevice(remember: boolean) {
  setRememberDevice(remember);
  if (remember) await savedStorage.removeItem(FORGET_KEY);
  else await savedStorage.setItem(FORGET_KEY, "1");
}

// An unremembered session ended with the app, so its cached data goes too.
export async function clearIfForgotten() {
  if (await savedStorage.getItem(FORGET_KEY)) await clearLocalData();
}

// Reception phones are shared, so nothing from this person stays behind.
export async function signOutAndClear() {
  await supabase.auth.signOut({ scope: "local" });
  await clearLocalData();
}
