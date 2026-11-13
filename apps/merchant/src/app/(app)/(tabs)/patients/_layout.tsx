import { Stack } from "expo-router";

// Patients (11) with Patient (19), New Patient (19b) and Edit Patient (19c) on top,
// inside the tab so the tab bar stays visible as designed. Every working role.
export default function PatientsLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
