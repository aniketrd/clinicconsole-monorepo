import React, { Fragment } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Check } from '@/components/icons';
import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';

type StepsProps = {
  labels: string[];
  // 0-based index of the step in progress; earlier steps show as done.
  current: number;
};

// The three-step progress card on Register Hospital (04a–04c). Done: mint
// with a check. Current: primary with a 5px tint-strong ring drawn behind it,
// so the ring doesn't push the layout. Upcoming: tonal with its number.
function Steps({ labels, current }: StepsProps) {
  const { t } = useTranslation();
  return (
    <Card
      className="flex-row items-start gap-0 px-[18px] pb-3.5 pt-4"
      accessibilityLabel={t('register.stepOf', { step: current + 1, total: labels.length })}
    >
      {labels.map((label, index) => {
        const done = index < current;
        const now = index === current;
        return (
          <Fragment key={label}>
            {index > 0 ? (
              <View className={`mt-[17px] h-[3px] flex-1 rounded-full ${done || now ? 'bg-mint' : 'bg-tonal'}`} />
            ) : null}
            <View className="w-16 items-center gap-1.5">
              <View className="h-9 w-9 items-center justify-center">
                {now ? <View className="absolute -inset-[5px] rounded-full bg-tint-strong" /> : null}
                <View
                  className={`h-9 w-9 items-center justify-center rounded-full ${
                    done ? 'bg-mint' : now ? 'bg-primary' : 'border-[1.5px] border-border bg-tonal'
                  }`}
                >
                  {done ? (
                    <Icon as={Check} size="md" className="text-mint-foreground" />
                  ) : (
                    <Text variant="section" className={now ? 'text-primary-foreground' : 'text-muted-foreground'}>
                      {index + 1}
                    </Text>
                  )}
                </View>
              </View>
              <Text
                variant={done || now ? 'badge' : 'caption'}
                numberOfLines={1}
                className={done ? 'text-mint-foreground' : now ? 'text-foreground' : 'text-muted-foreground'}
              >
                {label}
              </Text>
            </View>
          </Fragment>
        );
      })}
    </Card>
  );
}

export { Steps };
