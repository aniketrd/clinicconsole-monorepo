import type { Session } from "@supabase/supabase-js";
import { create } from "zustand";

import { clearIfForgotten } from "@/lib/clear-local-data";
import { supabase } from "@/lib/supabase";

type AuthState = {
  session: Session | null;
  ready: boolean;
};

export const useAuthStore = create<AuthState>()(() => ({ session: null, ready: false }));

// INITIAL_SESSION fires once storage has loaded, so nothing routes on a missing
// session before that. A start with no session first clears data left by an
// unremembered one.
supabase.auth.onAuthStateChange((event, session) => {
  if (event !== "INITIAL_SESSION" || session) {
    useAuthStore.setState({ session, ready: true });
    return;
  }
  clearIfForgotten()
    .catch(() => {})
    .finally(() => useAuthStore.setState({ ready: true }));
});
