import React from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { CircleAlert } from '@/components/icons';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';

// A field's error under it: rose word plus icon. `message` is a translation key;
// `text` is already translated (a server error from errorMessage).
function FieldError({ message, text }: { message?: string; text?: string }) {
  const { t } = useTranslation();
  if (!message && !text) return null;
  return (
    <View className="flex-row items-start gap-1.5">
      <Icon as={CircleAlert} size="sm" className="mt-px text-rose-foreground" />
      <Text variant="caption" className="flex-1 text-rose-foreground">
        {text ?? t(message as string)}
      </Text>
    </View>
  );
}

export { FieldError };
