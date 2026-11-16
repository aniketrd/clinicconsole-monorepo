import { router, type Href } from 'expo-router';
import React from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppHeader } from '@/components/ui/app-header';
import { ContactFooter } from '@/components/ui/contact-footer';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';

type AuthScreenProps = {
  title?: string;
  // A muted line 8px under the title (02b "Signed in as …").
  subtitle?: string;
  // No back button when left out (04c, 04d).
  onBack?: () => void;
  // "Contact us" at the bottom; off on Contact us itself (02f, plan 32).
  footer?: boolean;
  children: React.ReactNode;
};

const CONTACT = '/contact' as Href;

// Auth and onboarding frame (DESIGN.md layouts): auth header, page title,
// content with 16px gaps, then "Contact us" at the very bottom. Scrolls, and
// keeps the focused field above the keyboard.
function AuthScreen({ title, subtitle, onBack, footer = true, children }: AuthScreenProps) {
  const insets = useSafeAreaInsets();
  return (
    <View className="flex-1 bg-background">
      <AppHeader variant="auth" onBack={onBack} />
      <ScrollView
        className="flex-1"
        contentContainerClassName="grow gap-4 px-4 pt-5"
        contentContainerStyle={{ paddingBottom: insets.bottom + 16 }}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        {title ? (
          <View className="gap-2">
            <Heading variant="page-title" accessibilityRole="header">
              {title}
            </Heading>
            {subtitle ? (
              <Text variant="body" className="text-muted-foreground">
                {subtitle}
              </Text>
            ) : null}
          </View>
        ) : null}
        {children}
        {footer ? (
          <View className="mt-auto gap-2 pt-2">
            <View className="h-[1.5px] bg-border" />
            <ContactFooter onPress={() => router.push(CONTACT)} />
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

export { AuthScreen };
