import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { savedStorage } from "@/lib/saved-storage";

type HospitalState = {
  hospitalId: string | null;
  setHospitalId: (hospitalId: string | null) => void;
};

export const useHospitalStore = create<HospitalState>()(
  persist(
    (set) => ({
      hospitalId: null,
      setHospitalId: (hospitalId) => set({ hospitalId }),
    }),
    { name: "clinicconsole-hospital", storage: createJSONStorage(() => savedStorage) },
  ),
);
