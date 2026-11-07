import React from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable } from 'react-native';

import { Headset } from '@/components/icons';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';

// "Contact us" at the very bottom of every auth and onboarding screen.
function ContactFooter({ onPress }: { onPress: () => void }) {
  const { t } = useTranslation();
  return (
    <Pressable
      accessibilityRole="link"
      onPress={onPress}
      className="min-h-11 flex-row items-center justify-center gap-1.5 self-center active:opacity-60"
    >
      <Icon as={Headset} size="sm" className="text-strong" />
      <Text variant="button-sm" className="text-strong">
        {t('common.contactUs')}
      </Text>
    </Pressable>
  );
}

export { ContactFooter };
