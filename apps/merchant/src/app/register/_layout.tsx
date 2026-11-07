import { Stack } from "expo-router";

// Register Hospital (plan 08): owner → hospital → team → done. Swiping back is
// off after the owner step: going back there means signing out (04b), and the
// hospital already exists on 04c and 04d.
export default function RegisterLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="hospital" options={{ gestureEnabled: false }} />
      <Stack.Screen name="team" options={{ gestureEnabled: false }} />
      <Stack.Screen name="done" options={{ gestureEnabled: false }} />
    </Stack>
  );
}
