import React, { useEffect, useRef } from 'react';
import { ScrollView, type LayoutChangeEvent } from 'react-native';

import { HIT_SLOP, PressableScale } from '@/components/ui/pressable-scale';
import { Text } from '@/components/ui/text';

type DateChip = {
  key: string;
  // Today / Tomorrow / weekday
  top: string;
  // "6 Nov", from formatDate's day and month
  middle: string;
  // Only when it adds something: the weekday after Today, or "+7 days".
  bottom?: string;
};

type DateChipStripProps = {
  days: DateChip[];
  value: string;
  onChange: (key: string) => void;
  className?: string;
  // Scrolled to the start of the view once, without animation, when the strip has
  // earlier days (Today after the history on 22 and 29; plan 13).
  scrollTo?: string;
  // Bump it to scroll back to `scrollTo` (animated), e.g. tapping 29's title.
  scrollNonce?: number;
};

// The date strip shared by New Booking, Checkout follow-up, Change a Day,
// Bookings and Schedule. Selected is a strong border and text on
// selected-fill. Pair it with a calendar button beside the section label.
function DateChipStrip({ days, value, onChange, className, scrollTo, scrollNonce }: DateChipStripProps) {
  const ref = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const scrolled = useRef(false);
  const targetX = useRef<number | null>(null);
  const onChipLayout = (key: string) => (event: LayoutChangeEvent) => {
    if (key !== scrollTo) return;
    // 16 = the strip's side padding, so the chip lines up with the page gutter.
    targetX.current = Math.max(0, event.nativeEvent.layout.x - 16);
    if (scrolled.current) return;
    scrolled.current = true;
    ref.current?.scrollTo({ x: targetX.current, animated: false });
  };
  useEffect(() => {
    if (scrollNonce && targetX.current !== null) ref.current?.scrollTo({ x: targetX.current, animated: true });
  }, [scrollNonce]);
  return (
    <ScrollView
      ref={ref}
      horizontal
      showsHorizontalScrollIndicator={false}
      className={`-mx-4 grow-0 ${className ?? ''}`}
      contentContainerClassName="gap-2 px-4 py-1"
    >
      {days.map((day) => {
        const selected = day.key === value;
        const tone = selected ? 'text-strong' : 'text-foreground';
        return (
          <PressableScale
            key={day.key}
            onLayout={scrollTo ? onChipLayout(day.key) : undefined}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            hitSlop={HIT_SLOP}
            onPress={() => onChange(day.key)}
            className={`min-w-[76px] items-center justify-center rounded-lg px-3 py-2 ${
              selected
                ? 'border-[1.5px] border-strong bg-selected-fill'
                : 'border-[1.5px] border-transparent bg-card shadow-rest'
            }`}
          >
            <Text variant="caption" className={selected ? 'text-strong' : 'text-muted-foreground'}>
              {day.top}
            </Text>
            <Text variant="row-title" className={tone}>
              {day.middle}
            </Text>
            {day.bottom ? (
              <Text variant="caption" className={selected ? 'text-strong' : 'text-muted-foreground'}>
                {day.bottom}
              </Text>
            ) : null}
          </PressableScale>
        );
      })}
    </ScrollView>
  );
}

export { DateChipStrip, type DateChip };
