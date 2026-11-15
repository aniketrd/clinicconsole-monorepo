import React, { Fragment } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Check, type LucideIcon } from '@/components/icons';
import { Badge, BadgeIcon, BadgeText } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { SectionHeading, type SectionKey } from '@/components/ui/section-heading';
import { Text } from '@/components/ui/text';

export type InfoRow = {
  key: string;
  icon: LucideIcon;
  text: string;
  caption?: string;
  // A badge or small action on the right.
  trailing?: React.ReactNode;
};

type InfoListProps = {
  title: string;
  rows: InfoRow[];
  // Shows the mint "Completed" badge beside the title.
  completed?: boolean;
  // The heading's icon (DESIGN.md "Section heading").
  section?: SectionKey;
};

// A titled summary card (Owner, Hospital, Team on 04b–04d): icon rows split by
// 1.5px dividers. The first row is the entry's name, so it is set heavier.
function InfoList({ title, rows, completed = false, section }: InfoListProps) {
  const { t } = useTranslation();
  return (
    <View className="gap-2">
      <SectionHeading
        title={title}
        section={section}
        right={
          completed ? (
            <Badge variant="mint">
              <BadgeIcon as={Check} />
              <BadgeText>{t('register.completed')}</BadgeText>
            </Badge>
          ) : null
        }
      />
      <Card className="gap-0 px-4 py-3.5">
        {rows.map((row, index) => (
          <Fragment key={row.key}>
            {index > 0 ? <View className="my-3 h-[1.5px] bg-border" /> : null}
            <View className="flex-row items-start gap-3">
              <Icon as={row.icon} size="lg" className="mt-px text-strong" />
              <View className="flex-1">
                <Text variant={index === 0 || row.caption ? 'label' : 'body'}>{row.text}</Text>
                {row.caption ? (
                  <Text variant="caption" className="text-muted-foreground">
                    {row.caption}
                  </Text>
                ) : null}
              </View>
              {row.trailing}
            </View>
          </Fragment>
        ))}
      </Card>
    </View>
  );
}

export { InfoList };
