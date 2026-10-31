import type { LucideIcon } from 'lucide-react-native';
import React from 'react';
import { Pressable } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';

type ChipProps = Omit<React.ComponentProps<typeof Pressable>, 'children'> & {
  label: string;
  selected?: boolean;
  icon?: LucideIcon;
};

function Chip({ label, selected = false, icon, className, ...props }: ChipProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      className={`min-h-10 flex-row items-center gap-1.5 self-start rounded-full px-3.5 active:opacity-70 ${
        selected ? 'bg-primary' : 'border-[1.5px] border-border bg-card'
      } ${className ?? ''}`}
      {...props}
    >
      {icon ? (
        <Icon
          as={icon}
          size="sm"
          className={selected ? 'text-primary-foreground' : 'text-strong'}
        />
      ) : null}
      <Text
        variant="button-sm"
        className={selected ? 'text-primary-foreground' : 'text-foreground'}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export { Chip };
