import React from 'react';
import { View } from 'react-native';

import { Text } from '@/components/ui/text';
import { TokenStub } from '@/components/ui/token-stub';

type QueueRowProps = {
  token: number;
  now?: boolean;
  name: string;
  // "54 M", "48 F · 4 min"
  meta?: string;
  // A Badge, or a small add-style Button (Check In, Call Next) when the
  // action belongs to this row.
  trailing?: React.ReactNode;
  className?: string;
};

// One patient in a queue, in call order (priority first, then token).
function QueueRow({ token, now = false, name, meta, trailing, className }: QueueRowProps) {
  return (
    <View
      className={`flex-row items-center gap-3 rounded-xl bg-card py-2.5 pl-2.5 pr-3 shadow-card ${
        className ?? ''
      }`}
    >
      {/* In a row card the stub runs the row's full height (plan 24). */}
      <TokenStub value={token} now={now} className="self-stretch" />
      <View className="flex-1 gap-0.5">
        <Text variant="row-title" numberOfLines={1}>
          {name}
        </Text>
        {meta ? (
          <Text variant="caption" numberOfLines={1} className="text-muted-foreground">
            {meta}
          </Text>
        ) : null}
      </View>
      {/* Badges are self-start by default; in a row they sit on its centre line. */}
      {trailing ? <View className="self-center">{trailing}</View> : null}
    </View>
  );
}

export { QueueRow };
