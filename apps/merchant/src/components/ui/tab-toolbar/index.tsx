import React from 'react';
import { View } from 'react-native';

// The block between a tab's header and its list (plan 36; designs 06, 11, 28):
// the date strip, which bleeds to the edges itself, then the search, 16px apart.
// One place, so Today, Bookings, Patients and Staff line up when switching tabs.
function TabToolbar({ children }: { children: React.ReactNode }) {
  return <View className="gap-4 px-4 pb-3 pt-2">{children}</View>;
}

export { TabToolbar };
