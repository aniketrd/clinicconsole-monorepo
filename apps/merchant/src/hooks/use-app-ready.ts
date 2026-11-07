import { useCurrentMember } from "@/hooks/use-current-member";

// True once the app knows which screen to open: the session has been read
// and, when signed in, the member lookup has settled (loaded, failed or
// paused offline). The splash covers everything until then, so start-up work
// adds its condition here instead of drawing its own loading screen.
export function useAppReady(): boolean {
  return useCurrentMember().state !== "loading";
}
