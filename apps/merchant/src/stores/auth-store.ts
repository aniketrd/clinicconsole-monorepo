import type { Session } from "@supabase/supabase-js";
import { create } from "zustand";

import { supabase } from "@/lib/supabase";

type AuthState = {
  session: Session | null;
  ready: boolean;
};

export const useAuthStore = create<AuthState>()(() => ({ session: null, ready: false }));

// INITIAL_SESSION fires once storage has loaded, so nothing routes on a missing
// session before that.
supabase.auth.onAuthStateChange((_event, session) => {
  useAuthStore.setState({ session, ready: true });
});
