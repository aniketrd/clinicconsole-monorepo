import type { LucideIcon } from '@/components/icons';
import React from 'react';
import { ScrollView, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { HIT_SLOP, PressableScale } from '@/components/ui/pressable-scale';
import { Text } from '@/components/ui/text';

type ChipProps = Omit<React.ComponentProps<typeof PressableScale>, 'children'> & {
  label: string;
  selected?: boolean;
  icon?: LucideIcon;
  count?: number;
  // Status filters tint their count (Live mint, Paused butter).
  countTone?: 'mint' | 'butter' | 'neutral' | 'rose';
};

const COUNT_TONES = {
  mint: 'bg-mint text-mint-foreground',
  butter: 'bg-butter text-butter-foreground',
  neutral: 'bg-neutral text-neutral-foreground',
  rose: 'bg-rose text-rose-foreground',
} as const;

// Filters and short choices. Selected is a strong outline on white; peach is
// never used for selection.
function Chip({ label, selected = false, icon, count, countTone, className, ...props }: ChipProps) {
  const [countFill, countInk] = countTone
    ? COUNT_TONES[countTone].split(' ')
    : selected
      ? ['bg-tint', 'text-strong']
      : ['bg-tonal', 'text-foreground'];
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityState={{ selected }}
      hitSlop={HIT_SLOP}
      className={`min-h-10 flex-row items-center gap-2 self-start rounded-full bg-card px-3.5 shadow-rest ${
        selected ? 'border-[1.5px] border-strong' : 'border-[1.5px] border-transparent'
      } ${className ?? ''}`}
      {...props}
    >
      {icon ? (
        <Icon as={icon} size="sm" className={selected ? 'text-strong' : 'text-foreground'} />
      ) : null}
      <Text variant="button-sm" className={selected ? 'text-strong' : 'text-foreground'}>
        {label}
      </Text>
      {count === undefined ? null : (
        <View className={`min-w-[22px] items-center justify-center rounded-full px-1.5 ${countFill}`}>
          <Text variant="badge" className={countInk}>
            {count}
          </Text>
        </View>
      )}
    </PressableScale>
  );
}

// A sideways-scrolling row that bleeds to the screen edge but keeps the
// 16pt gutter on its first and last chip.
function ChipRow({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      className={`-mx-4 grow-0 ${className ?? ''}`}
      contentContainerClassName="gap-2 px-4 py-1"
    >
      {children}
    </ScrollView>
  );
}

export { Chip, ChipRow };
