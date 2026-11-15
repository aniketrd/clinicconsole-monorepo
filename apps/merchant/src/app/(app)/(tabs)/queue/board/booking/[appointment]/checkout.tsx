import { useLocalSearchParams } from "expo-router";

import { CheckoutVisit } from "@/components/booking/checkout-visit";

// Plan 21: the Session Board's routes in the doctor's My queue tab, so every link stays in this tab.
// 17 Checkout.
export default function BoardCheckoutRoute() {
  const { appointment } = useLocalSearchParams<{ appointment: string }>();
  return <CheckoutVisit id={appointment} />;
}
