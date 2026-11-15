import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { ChevronDown, type LucideIcon } from '@/components/icons';
import {
  Actionsheet,
  ActionsheetBackdrop,
  ActionsheetContent,
  ActionsheetDragIndicator,
  ActionsheetDragIndicatorWrapper,
} from '@/components/ui/actionsheet';
import { Icon } from '@/components/ui/icon';
import { OptionCard } from '@/components/ui/option-card';
import { PressableScale } from '@/components/ui/pressable-scale';
import { SheetTitle } from '@/components/ui/section-heading';
import { Text } from '@/components/ui/text';

type Option = { value: string; label: string };

type SheetSelectProps = {
  // The sheet's title, and the field's accessible name.
  title: string;
  options: Option[];
  value: string | null;
  onChange: (value: string) => void;
  icon?: LucideIcon;
  placeholder?: string;
  isInvalid?: boolean;
  disabled?: boolean;
};

// 20b/20c: a field that looks like Input "plain" with a ⌄, opening a bottom sheet
// of radio cards (as the language sheet). Picking one closes it.
function SheetSelect({ title, options, value, onChange, icon, placeholder, isInvalid, disabled }: SheetSelectProps) {
  const [open, setOpen] = useState(false);
  const current = options.find((option) => option.value === value);
  return (
    <>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={`${title}: ${current?.label ?? placeholder ?? ''}`}
        accessibilityState={{ disabled, expanded: open }}
        disabled={disabled}
        onPress={() => setOpen(true)}
        className={`min-h-[52px] w-full flex-row items-center gap-3 rounded-lg bg-card px-3.5 shadow-rest ${
          open ? 'border-2 border-strong' : isInvalid ? 'border-2 border-rose-foreground' : 'border-[1.5px] border-transparent'
        } ${disabled ? 'opacity-50' : ''}`}
      >
        {icon ? <Icon as={icon} className="h-5 w-5 text-muted-foreground" /> : null}
        <Text
          variant="body"
          numberOfLines={1}
          className={`flex-1 ${current ? 'text-foreground' : 'text-muted-foreground'}`}
        >
          {current?.label ?? placeholder ?? ''}
        </Text>
        <Icon as={ChevronDown} className="h-5 w-5 text-muted-foreground" />
      </PressableScale>

      <Actionsheet isOpen={open} onClose={() => setOpen(false)}>
        <ActionsheetBackdrop />
        <ActionsheetContent className="max-h-[80%]">
          <ActionsheetDragIndicatorWrapper>
            <ActionsheetDragIndicator />
          </ActionsheetDragIndicatorWrapper>
          <View className="w-full flex-shrink gap-3 pb-4">
            <SheetTitle title={title} icon={icon} />
            <ScrollView accessibilityRole="radiogroup" contentContainerClassName="gap-2.5 pb-1">
              {options.map((option) => (
                <OptionCard
                  key={option.value}
                  title={option.label}
                  selected={option.value === value}
                  onPress={() => {
                    onChange(option.value);
                    setOpen(false);
                  }}
                />
              ))}
            </ScrollView>
          </View>
        </ActionsheetContent>
      </Actionsheet>
    </>
  );
}

export { SheetSelect };
