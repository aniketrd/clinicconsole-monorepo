import React from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import {
  Actionsheet,
  ActionsheetBackdrop,
  ActionsheetContent,
  ActionsheetDragIndicator,
  ActionsheetDragIndicatorWrapper,
} from '@/components/ui/actionsheet';
import { OptionCard } from '@/components/ui/option-card';
import { Text } from '@/components/ui/text';
import { LANGUAGE_NAMES, LANGUAGES, useLanguageStore } from '@/stores/language-store';

type LanguageSheetProps = {
  isOpen: boolean;
  onClose: () => void;
};

// Opened from the EN▾ pill. Picking a language applies it and closes the sheet.
function LanguageSheet({ isOpen, onClose }: LanguageSheetProps) {
  const { t } = useTranslation();
  const language = useLanguageStore((state) => state.language);
  const setLanguage = useLanguageStore((state) => state.setLanguage);

  return (
    <Actionsheet isOpen={isOpen} onClose={onClose}>
      <ActionsheetBackdrop />
      <ActionsheetContent>
        <ActionsheetDragIndicatorWrapper>
          <ActionsheetDragIndicator />
        </ActionsheetDragIndicatorWrapper>
        <View className="w-full gap-3 pb-4">
          <Text variant="section" accessibilityRole="header">
            {t('common.language')}
          </Text>
          <View accessibilityRole="radiogroup" className="gap-2.5">
            {LANGUAGES.map((value) => (
              <OptionCard
                key={value}
                title={LANGUAGE_NAMES[value]}
                selected={value === language}
                onPress={() => {
                  setLanguage(value);
                  onClose();
                }}
              />
            ))}
          </View>
        </View>
      </ActionsheetContent>
    </Actionsheet>
  );
}

export { LanguageSheet };
