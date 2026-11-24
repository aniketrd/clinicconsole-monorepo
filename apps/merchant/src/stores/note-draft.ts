import { create } from "zustand";

// The doctor's unsaved note per appointment (plan 23): typed in Now seeing, edited on the
// Checkout sheet, saved when the visit is checked out, then cleared. Memory only: never
// persisted, so it's gone when the app restarts.
type NoteDraftState = {
  drafts: Record<string, string>;
  setDraft: (appointmentId: string, text: string) => void;
  clearDraft: (appointmentId: string) => void;
  clearAllDrafts: () => void;
};

export const useNoteDraft = create<NoteDraftState>()((set) => ({
  drafts: {},
  setDraft: (appointmentId, text) => set((state) => ({ drafts: { ...state.drafts, [appointmentId]: text } })),
  clearDraft: (appointmentId) =>
    set((state) => {
      const drafts = { ...state.drafts };
      delete drafts[appointmentId];
      return { drafts };
    }),
  clearAllDrafts: () =>
    set((state) => {
      const drafts = {};
      return { drafts };
    }),
}));
