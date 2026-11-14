import { useLocalSearchParams } from "expo-router";

import { CheckoutVisit } from "@/components/booking/checkout-visit";

// 17 Checkout + follow-up (plan 20).
export default function CheckoutScreen() {
  const { appointment } = useLocalSearchParams<{ appointment: string }>();
  return <CheckoutVisit id={appointment} />;
}
