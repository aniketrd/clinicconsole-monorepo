import { create } from "zustand";

// The invite checked on 05a, for 05b. Kept in memory only: the code is a secret.
export type CheckedInvite = {
  code: string;
  email: string;
  full_name: string;
  role: string;
  hospital_name: string;
  hospital_city: string;
  invited_by: string | null;
  has_account: boolean;
};

type JoinState = {
  invite: CheckedInvite | null;
  setInvite: (invite: CheckedInvite | null) => void;
};

export const useJoinStore = create<JoinState>()((set) => ({
  invite: null,
  setInvite: (invite) => set({ invite }),
}));
