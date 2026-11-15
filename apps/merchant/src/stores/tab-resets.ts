import { create } from "zustand";

// Pressing a tab brings its screen back to today (plan 24, user: "all the tab clicks
// should go to the relevant today section"). Each press bumps that tab's counter; screens
// with a date strip (Today, Bookings, Schedule) show today again and scroll it into view.
type TabResetsState = {
  resets: Record<string, number>;
  reset: (tab: string) => void;
};

export const useTabResets = create<TabResetsState>()((set) => ({
  resets: {},
  reset: (tab) => set((state) => ({ resets: { ...state.resets, [tab]: (state.resets[tab] ?? 0) + 1 } })),
}));
