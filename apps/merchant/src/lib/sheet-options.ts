import type { Stack } from "expo-router";
import type { ComponentProps } from "react";

type ScreenOptions = NonNullable<ComponentProps<typeof Stack.Screen>["options"]>;

// Checkout (17, 17b; plan 23) opens as a native form sheet over the queue: almost full
// height, a grabber, swipe down to cancel. One route per stack, so links don't change.
export const CHECKOUT_SHEET = {
  presentation: "formSheet" as const,
  sheetAllowedDetents: [0.92],
  sheetGrabberVisible: true,
  sheetCornerRadius: 24,
} satisfies ScreenOptions;
