import React from 'react';
import { View } from 'react-native';

type SessionProgressProps = {
  done: number;
  waiting: number;
  booked: number;
  // Token limit; the rest of the bar shows free capacity.
  capacity: number;
  className?: string;
  accessibilityLabel?: string;
};

// The session bar: Done (live edge), Waiting (paused edge), Booked but not
// arrived (booked segment), then free capacity (neutral). These edge colours
// are used only here and on session card edges.
function SessionProgress({
  done,
  waiting,
  booked,
  capacity,
  className,
  accessibilityLabel,
}: SessionProgressProps) {
  const total = Math.max(capacity, done + waiting + booked, 1);
  const free = total - done - waiting - booked;
  const segments = [
    { key: 'done', size: done, className: 'bg-live-edge' },
    { key: 'waiting', size: waiting, className: 'bg-paused-edge' },
    { key: 'booked', size: booked, className: 'bg-booked-seg' },
    { key: 'free', size: free, className: 'bg-neutral' },
  ].filter((segment) => segment.size > 0);

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: total, now: done + waiting + booked }}
      className={`h-2 w-full flex-row gap-[3px] ${className ?? ''}`}
    >
      {segments.map((segment) => (
        <View
          key={segment.key}
          className={`h-full rounded-full ${segment.className}`}
          style={{ flexGrow: segment.size, flexBasis: 0 }}
        />
      ))}
    </View>
  );
}

export { SessionProgress };
