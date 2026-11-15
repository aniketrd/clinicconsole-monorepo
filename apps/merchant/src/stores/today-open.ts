import { create } from "zustand";

// Which Today cards are open (plan 24). Several can be open; opening one never closes
// another. Memory only: a fresh app start shows them short again.
type TodayOpenState = {
  open: Record<string, boolean>;
  setOpen: (sessionId: string, value: boolean) => void;
};

export const useTodayOpen = create<TodayOpenState>()((set) => ({
  open: {},
  setOpen: (sessionId, value) => set((state) => ({ open: { ...state.open, [sessionId]: value } })),
}));
